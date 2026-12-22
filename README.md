# evilryo0309.github.io

我較早的部落格，用 Jekyll 架在 GitHub Pages 上。現在的文章寫在 [blog](https://github.com/evilryo0309/blog)。

*English: My earlier blog, a Jekyll site for GitHub Pages started in April 2021, which the [blog](https://github.com/evilryo0309/blog) repo has since replaced.*

## 這是什麼

2021 年 4 月開的 Jekyll 部落格，副標是「Journey of my game development. 我的遊戲開發之旅。」內容不多：

- `_posts/` 有一篇文章〈Learning Footprint - 學習足跡〉，中英對照，寫下開這個部落格的原因：做完教學卻沒留下原始碼和筆記很可惜，所以從這裡重新開始。
- `_drafts/` 有兩篇草稿：一篇是 Jekyll 內建的範例文章，一篇只有標題。
- `about.markdown` 列了十一個遊戲系列的名稱，中英對照。

## 我做了什麼

用 Jekyll 的預設樣板起站，改了 `_config.yml` 的站台設定，寫了第一篇文章。commit 集中在 2021 年 4 月 5 日到 17 日。

## 技術

- Jekyll，透過 `github-pages` gem
- `minima` 佈景主題
- `jekyll-feed` 外掛

## 怎麼執行

需要 Ruby 與 Bundler。

```
bundle install
bundle exec jekyll serve
```
