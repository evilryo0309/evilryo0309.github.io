using System;
using System.IO;
using System.Linq;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;

public static class BoothBuild
{
    const string Folder = "Assets/Booth";

    public static void Build()
    {
        MatchDesktop();
        Directory.CreateDirectory($"{Folder}/Resources");
        AssetDatabase.CreateAsset(AllProps(), $"{Folder}/Resources/AllProps.mat");

        var booth = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        new GameObject("Booth").AddComponent<Booth>();
        EditorSceneManager.SaveScene(booth, $"{Folder}/Booth.unity");

        PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;
        PlayerSettings.WebGL.exceptionSupport = WebGLExceptionSupport.FullWithoutStacktrace;
        PlayerSettings.SplashScreen.show = false;
        PlayerSettings.stripEngineCode = false;

        var scenes = AssetDatabase.FindAssets("t:Scene", new[] { "Assets" }).Select(AssetDatabase.GUIDToAssetPath)
            .Where(path => !path.StartsWith(Folder));
        var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
        {
            scenes = scenes.Prepend($"{Folder}/Booth.unity").ToArray(),
            locationPathName = Argument("-boothOut"),
            target = BuildTarget.WebGL,
            targetGroup = BuildTargetGroup.WebGL,
        });
        if (report.summary.result != BuildResult.Succeeded)
            throw new BuildFailedException($"The build ended as {report.summary.result} with {report.summary.totalErrors} errors");
    }

    /// No material in the repo uses AllProps.shader, so this one fills its slots from the repo's own pictures.
    static Material AllProps()
    {
        var material = new Material(AssetDatabase.LoadAssetAtPath<Shader>("Assets/CH2/AllProps.shader"));
        material.SetTexture("_myTex", AssetDatabase.LoadAssetAtPath<Texture>("Assets/Common/BunnyDiffuse.png"));
        material.SetTexture("_myCube", AssetDatabase.LoadAssetAtPath<Cubemap>("Assets/Common/EveningSky.hdr"));
        return material;
    }

    static void MatchDesktop()
    {
        // Compressed HDR on the web keeps its brightness in the alpha channel, and these shaders read only the colour.
        var sky = (TextureImporter)AssetImporter.GetAtPath("Assets/Common/EveningSky.hdr");
        sky.SetPlatformTextureSettings(new TextureImporterPlatformSettings { name = "WebGL", overridden = true, maxTextureSize = 1024, format = TextureImporterFormat.RGBAHalf });
        sky.SaveAndReimport();

        // ColourVF never fills its vertex colour. Direct3D compiles that with a warning. WebGL draws black.
        const string shader = "Assets/CH7/ColourVF.shader";
        File.WriteAllText(shader, File.ReadAllText(shader).Replace("v2f o;", "v2f o = (v2f)0;"));
        AssetDatabase.ImportAsset(shader, ImportAssetOptions.ForceUpdate);
    }

    static string Argument(string name)
    {
        var all = Environment.GetCommandLineArgs();
        return all[Array.IndexOf(all, name) + 1];
    }
}
