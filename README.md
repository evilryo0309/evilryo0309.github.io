# evilryo0309.github.io

Ian Ho 的作品展：<https://evilryo0309.github.io>。從 2014 年開始的 side project，做出新的就加上去。

*English: Ian Ho's gallery of side projects since 2014. It opens in Chinese, with a switch to English. Each work is one file in `src/content/works/`.*

## 加一件作品

在 `src/content/works/` 放一個 YAML 檔，檔名就是網址。`paper-boat.yaml` 會變成 `/work/paper-boat/`。最少要寫這些：

```yaml
name: paper-boat
date: 2027-02-14          # 只知道年份就寫 2027
visibility: public        # public、private，或沒有上傳過的 unpublished
repo: https://github.com/evilryo0309/paper-boat   # 只有 public 能寫，而且一定要寫
stack: [Unity, "C#"]
zh: 一句話說它是什麼。
en: One line saying what it is.
```

首頁、清單、作品頁、封面和分享圖都會自己長出來。沒有圖片時，封面用日期畫一張。

以前做過、後來重做的作品，`date` 寫第一次做的年份，重做的時間寫在 `dateNote`，用完整的句子寫。

要再多寫一點，可以加下面這些欄位。每個欄位的格式在 `src/content.config.ts`，寫錯時 build 會停下來，並說是哪個欄位。

| 欄位 | 用途 |
| --- | --- |
| `site`、`demo` | 上線的網站、可以玩的 demo。放在 [demos](https://github.com/evilryo0309/demos) 的寫成 `/demos/paper-boat/`，作品頁會有試玩的按鈕，英文頁會自己加上 `?lang=en`。有好幾個時寫成清單，每個寫 `name` 和 `href` |
| `demoInChinese` | demo 沒有英文版時寫 `true`，英文頁就不加 `?lang=en` |
| `demoNote` | 寫在試玩按鈕下面的說明，例如資料是虛構的、沒有連到真的後端 |
| `built`、`learned` | 做了什麼、學到什麼 |
| `gallery` | 連到另一頁畫廊的連結，和放在連結上面的幾張圖 |
| `code` | 一段真的程式碼，和它的說明 |
| `images` | 畫面截圖，放在 `src/assets/shots/`，只用示範資料。英文介面的那一張寫在 `fileEn`，英文頁會換成它 |
| `clip` | 一段操作的 GIF 或會動的 WebP（`file`）和它的一格靜止畫面（`still`），放在 `src/assets/clips/`，只用示範資料。有好幾段時寫成清單。捲到附近才載入，關掉動畫時只顯示靜止畫面 |
| `cover` | 封面的底色、色相和動畫（`src/core/scenes/`）。`images` 的前三張會放在封面上，寫 `only: true` 時下面就不再放一次 |
| `branch` | 作品不在預設分支時，寫分支的名字。程式碼連結和 `code` 的檔案連結都會指到那裡 |
| `credit` | 跟著誰的教材做的 |
| `pending` | 還沒放上來的東西，頁面會寫明還沒有。寫 `gif`、`demo`、`pictures`、`learned`、`article` 或 `case`，東西放上來後會自己消失；也可以用自己的話寫，放上來後自己刪 |
| `mentions` | 文字裡連到的其他 repo。只有 public 的作品能寫 |
| `highlight`、`remaking` | 放進首頁的精選、標成「重製中」 |

`zh`、`en` 和其他文字欄位可以寫 `[字](網址)` 的連結。連到這個網站自己的檔案時從 `/` 寫起，例如 `[shader](/shaders/)`。不要寫完整的網址，那樣在上線前和本機預覽時打不開，`npm test` 會擋下來。

`/demos/` 底下是 [demos](https://github.com/evilryo0309/demos) 那個 repo 發布的，不在這裡的 build 裡，所以 build 不檢查那些連結，本機預覽時也打不開。demo 上線以後，才把連結寫進作品。`/three-shops/` 也一樣，它是 [three-shops](https://github.com/evilryo0309/three-shops) 那個 repo 發布的結果頁。

## 加一篇文章或案例頁

在 `src/content/writing/` 開一個資料夾，放 `zh.md` 和 `en.md`。兩個檔都要有 `title` 和 `summary`，`zh.md` 還要有這三行：

```yaml
kind: article      # article 或 case
work: tdd-practice # 它在講哪件作品，寫作品檔的檔名
date: 2027-02-14
```

文章在 `/articles/<資料夾>/`，案例在 `/cases/<資料夾>/`。作品頁、首頁和清單會自己連過去。

首頁和清單在標題下面用一句話說它決定了什麼、發現了什麼。這句話寫在兩個檔的 `found`，從自己的內文照抄一句，`npm test` 會檢查。沒寫 `found` 時用 `summary`。

## 分享圖

把連結貼到別的地方時會跳出一張 1200×630 的圖。每件作品、每篇文章和案例都有自己的一張，用它的封面、名字和年份畫成，其他頁面用 `share.png`。圖由 `scripts/build-share.ts` 在每次 build 前畫好，放在 `public/share/`，不進 git。

## Shader 畫廊

`/shaders/` 每個 shader 一格。說明寫在 `src/content/shaders.yaml`，畫面在 `src/assets/shaders/`，檔名和 shader repo 的 `Assets/` 一樣。`npm test` 會擋下少一格、多一格或少一張圖的情況。

畫面是 Unity 拍的，不是手動截圖。重拍要有 Unity 6.7 和它的 WebGL 模組、Chrome 和 ffmpeg：

```
node scripts/shaders/shoot.ts <shader repo 的資料夾>             # 全部重拍
node scripts/shaders/shoot.ts <shader repo 的資料夾> CH8/Glass   # 只拍一個
```

它會把 repo 複製到暫存資料夾再 build，不會動到原本的專案。全部重拍時一定重新 build，只拍一個時用上次的 build，所以改過 shader 要全部重拍。鏡頭、轉動和影片長度在 `scripts/shaders/shots.ts`。shader repo 多了或少了檔案時，它會停下來說是哪一個。

## build 會擋下來的事

- 私有作品的檔案或頁面裡出現 GitHub repo 的連結。
- 2026-12-23 以前的作品不在 `src/core/agreed.ts` 的名單裡。那天我看過所有舊作品，選出要放的。想放別的舊作品，要先加進名單。那天之後做的新作品不用動名單。
- 連到我自己的某個 repo，但沒有作品把它寫在 `repo` 或 `mentions`。
- 站內連結或圖片打不開、作品沒有自己的頁面、頁面裡有 email。
- 作品、文章或案例沒有自己的分享圖。

## 怎麼執行

需要 Node 22.22 以上。瀏覽器測試用電腦上的 Chrome。

```
npm ci
npm run dev            # 開發
npm run build          # 產生 dist/，並檢查連結和上面的規則
npm test               # 規則和計算的測試
npm run test:build     # 用一份複製品，加一個檔再 build
npm run test:browser   # 用 Chrome 看 dist/，要先 build
```

## 怎麼上線

`main` 有新的 commit 時，`.github/workflows/site.yml` 會 build、跑完所有測試，再放上 GitHub Pages。測試沒過就不會上線。PR 只跑測試。

第一次要先改一個設定：這個 repo 的 Settings → Pages → Source 選「GitHub Actions」。

## 技術

Astro 產生靜態頁面，封面動畫是 canvas，沒有前端框架，也沒有伺服器。字型是 Anybody、思源黑體和思源宋體，每次 build 只留用到的字。
**只有網站的程式碼用 [MIT 授權](LICENSE)，我寫的文章和網站上其他所有文字都不授權轉用。** 文字包括首頁、作品頁和圖片說明，大多放在 `src/content/`，其餘寫在 `src/pages/` 和其他程式檔裡，一樣不授權。`src/assets/` 的圖片和影片，以及作品頁引用的程式碼也不在授權內，因為有些來自課程或別人的專案；字型是 OFL 1.1。***Only the site's code is under the MIT licence. My articles and all other text on the site are not licensed for reuse.** That text includes the home page, work pages and captions. Most of it is in `src/content/`. The rest is inside `src/pages/` and other code files, and is not licensed either. The licence also leaves out the pictures and clips in `src/assets/` and the code quoted on work pages, because some come from courses or other people's projects. The fonts are under OFL 1.1.*

2021 年這裡是我的 Jekyll 部落格，唯一的一篇文章還在[原來的網址](https://evilryo0309.github.io/diary/2021/04/07/learning-footprint.html)。
