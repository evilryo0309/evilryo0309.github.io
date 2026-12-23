using System;
using System.Collections;
using System.Linq;
using UnityEngine;
using UnityEngine.Networking;
using UnityEngine.Rendering;
using UnityEngine.SceneManagement;

public class Booth : MonoBehaviour
{
    [Serializable]
    class Shot
    {
        public int size;
        public int fps;
        public string ground;
        public string scene;
        public string[] keep;
        public string material;
        public bool sceneCamera;
        public bool sky;
        public float yaw;
        public float zoom;
        public float swing;
        public float start;
        public float speed;
        public int frames;
    }

    static string Url(string path) => new Uri(new Uri(Application.absoluteURL), path).AbsoluteUri;

    IEnumerator Start()
    {
        DontDestroyOnLoad(gameObject);
        using var get = UnityWebRequest.Get(Url("shot.json"));
        yield return get.SendWebRequest();
        yield return Take(JsonUtility.FromJson<Shot>(get.downloadHandler.text));
        yield return Post("done", null);
    }

    IEnumerator Take(Shot shot)
    {
        Time.captureDeltaTime = 1f / shot.fps;
        yield return SceneManager.LoadSceneAsync(shot.scene);
        foreach (var script in FindObjectsByType<MonoBehaviour>(FindObjectsSortMode.None))
            if (script != this) Destroy(script);

        var all = FindObjectsByType<Renderer>(FindObjectsSortMode.None);
        var kept = all.Where(r => shot.keep.Length == 0 || shot.keep.Contains(r.name)).ToArray();
        foreach (var other in all.Except(kept)) other.enabled = false;
        if (kept.Length == 0) Debug.LogError($"Nothing in {shot.scene} is called {string.Join(", ", shot.keep)}");
        if (!string.IsNullOrEmpty(shot.material))
            foreach (var r in kept) r.sharedMaterial = Resources.Load<Material>(shot.material);

        var bounds = kept[0].bounds;
        foreach (var r in kept) bounds.Encapsulate(r.bounds);

        var target = new RenderTexture(shot.size, shot.size, 24, RenderTextureFormat.ARGB32) { antiAliasing = 4 };
        var camera = FindFirstObjectByType<Camera>();
        camera.targetTexture = target;
        ColorUtility.TryParseHtmlString(shot.ground, out var ground);
        camera.backgroundColor = ground;
        if (!shot.sky) camera.clearFlags = CameraClearFlags.SolidColor;
        if (shot.sceneCamera)
            camera.fieldOfView = 2 * Mathf.Rad2Deg * Mathf.Atan(Mathf.Tan(camera.fieldOfView * Mathf.Deg2Rad / 2) / shot.zoom);
        else
        {
            var looking = Quaternion.Euler(0, shot.yaw, 0) * camera.transform.rotation;
            var distance = bounds.extents.magnitude / Mathf.Sin(camera.fieldOfView * Mathf.Deg2Rad / 2) / shot.zoom;
            camera.transform.SetPositionAndRotation(bounds.center - looking * Vector3.forward * distance, looking);
        }

        yield return LightFromSky();
        while (Time.timeSinceLevelLoad < shot.start) yield return null;
        Time.captureDeltaTime = shot.speed / shot.fps;

        var copy = new Texture2D(shot.size, shot.size, TextureFormat.RGBA32, false);
        var roots = kept.Select(r => r.transform).Where(t => !kept.Any(k => k.transform != t && t.IsChildOf(k.transform))).ToArray();
        for (var frame = 0; frame < shot.frames; frame++)
        {
            Time.timeScale = 1;
            yield return null;
            Time.timeScale = 0;
            yield return new WaitForEndOfFrame();
            RenderTexture.active = target;
            copy.ReadPixels(new Rect(0, 0, shot.size, shot.size), 0, 0);
            RenderTexture.active = null;
            yield return Post("frame", copy.GetRawTextureData());
            var turn = Swing(shot, frame + 1) - Swing(shot, frame);
            foreach (var root in roots) root.RotateAround(bounds.center, Vector3.up, turn);
        }
    }

    static float Swing(Shot shot, int frame) => shot.swing * Mathf.Sin(2 * Mathf.PI * frame / shot.frames);

    /// The editor bakes the sky into the ambient light and the default reflection. A build without that bake reflects garbage.
    static IEnumerator LightFromSky()
    {
        DynamicGI.UpdateEnvironment();
        var probe = new GameObject("Sky").AddComponent<ReflectionProbe>();
        probe.mode = ReflectionProbeMode.Realtime;
        probe.refreshMode = ReflectionProbeRefreshMode.ViaScripting;
        probe.timeSlicingMode = ReflectionProbeTimeSlicingMode.NoTimeSlicing;
        probe.clearFlags = RenderSettings.skybox ? ReflectionProbeClearFlags.Skybox : ReflectionProbeClearFlags.SolidColor;
        probe.backgroundColor = Color.black;
        probe.cullingMask = 0;
        probe.hdr = true;
        probe.size = Vector3.one * 1000;
        var render = probe.RenderProbe();
        do yield return null; while (!probe.IsFinishedRendering(render));
        for (var i = 0; i < 5; i++) yield return null;
    }

    static IEnumerator Post(string path, byte[] body)
    {
        using var post = new UnityWebRequest(Url(path), "POST") { downloadHandler = new DownloadHandlerBuffer() };
        if (body != null) post.uploadHandler = new UploadHandlerRaw(body);
        yield return post.SendWebRequest();
        if (post.result != UnityWebRequest.Result.Success) Debug.LogError($"{path}: {post.error}");
    }
}
