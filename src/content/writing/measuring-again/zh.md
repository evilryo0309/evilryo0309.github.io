---
title: 答案看起來都對，重新量一次才發現錯了
summary: 我把自己的 OSTEP 作業重新量了一次，更正了九題。錯得最大的兩題，一題把 L1 快取當成 TLB，另一題把執行緒互搶快取行的時間，算成了迴圈的成本。
found: 我把自己的 OSTEP 作業重新量了一次，更正了九題。
kind: article
work: ostep-homework
date: 2026-12-23
---

作業系統教科書 [Operating Systems: Three Easy Pieces](https://pages.cs.wisc.edu/~remzi/OSTEP/)（OSTEP）有一題，要你寫個小程式量出 TLB 有多大。TLB 是 CPU 裡的一張小表，記著最近用過的記憶體頁放在哪裡。程式在每一頁碰一個數字，計時，再慢慢增加頁數。頁數多到 TLB 裝不下時，每次存取就應該變慢。

我的圖在 8 頁之後跳了一次，256 頁之後又跳一次。書上的圖也有兩次跳升，第一次同樣在 8 頁之後。所以我寫下結論：我的 TLB 有兩層，上限是 8 頁和 256 頁。兩個數字都錯了。時間真的有跳，但原因在 CPU 的另一個地方。

2026 年 12 月，我在一台筆電上把 11 題重新量了完整的兩輪，其中九題要更正。這篇講錯得最大的兩題，其他的簡短列在後面。

## 第一次跳升是 L1 快取

第一次量的時候，頁數每次加倍，8 頁之後就是 16 頁，所以我只知道跳升在兩者之間。這次我補量了 10、12、13、14 頁。時間在 12 頁和 13 頁之間跳升，第一輪從 1.50 到 3.00 ns，第二輪從 0.70 到 2.21 ns。

這顆 CPU 裡剛好有一個 12。它的 L1 資料快取有 48 KB，每條快取行 64 bytes，每一組放得下 12 條。算起來一共 64 組，合起來是 4,096 bytes，正好是一頁的大小。我的程式每次都碰一頁開頭的幾個 bytes，所以每次都落在同一組。到了第 13 頁，這一組就放不下了。

為了驗證，我只改一個地方。[新版程式](https://github.com/evilryo0309/ostep-homework/blob/a43d9e31524f4e86c4ad960e8897a55feb6c7db7/vm-tlbs/hw/tlb.c)碰的頁數一樣多，但每一頁換一條快取行。如果跳升是 TLB 造成的，頁數沒變，它就應該還在。結果它不見了。

<figure class="chart">
<p>每次存取的時間（ns）</p>
<p class="chart-key"><span class="chart-old">原本的程式，每一頁都碰同一個位置</span><span class="chart-new">新版，每一頁換一條快取行</span></p>
<div class="chart-runs" role="img" aria-label="兩輪測量的折線圖。原本的程式在 12 頁到 13 頁之間突然變慢，第一輪從 1.50 到 3.00 ns，第二輪從 0.70 到 2.21 ns。新版到 1,024 頁都大致持平，之後才變慢。">
<div class="chart-run"><p>第 1 輪</p><div class="chart-plot"><svg viewBox="0 0 13 21" preserveAspectRatio="none"><g transform="matrix(1 0 0 -1 0 21)"><path class="chart-grid" d="M0 0H13M0 5H13M0 10H13M0 15H13M0 20H13"/><path class="chart-mark" d="M3.58 0V21"/><g class="chart-old"><path class="chart-band" d="M0 2.31L1 1.44L2 1L3 1.1L3.32 1.06L3.58 1.18L3.7 2.74L3.81 3.37L4 3.53L5 4L6 4.02L7 4L8 4.01L9 4.56L10 6.24L11 6.45L12 9.53L13 15.3L13 20.09L12 12.53L11 9.73L10 9.52L9 6.84L8 6.19L7 5.31L6 5.44L5 5.2L4 5.1L3.81 5.27L3.7 3.76L3.58 1.96L3.32 1.5L3 1.66L2 1.15L1 1.94L0 2.9Z"/><path d="M0 2.45L1 1.61L2 1.05L3 1.17L3.32 1.18L3.58 1.5L3.7 3L3.81 4.66L4 3.71L5 4.43L6 4.85L7 4.98L8 4.41L9 5.56L10 6.62L11 7.01L12 10.24L13 16.48"/><path class="chart-dot" d="M0 2.45h0M1 1.61h0M2 1.05h0M3 1.17h0M3.32 1.18h0M3.58 1.5h0M3.7 3h0M3.81 4.66h0M4 3.71h0M5 4.43h0M6 4.85h0M7 4.98h0M8 4.41h0M9 5.56h0M10 6.62h0M11 7.01h0M12 10.24h0M13 16.48h0"/></g><g class="chart-new"><path class="chart-band" d="M0 2.3L1 1.78L2 1.25L3 1.26L3.32 1.2L3.58 1.26L3.7 1.2L3.81 1.27L4 1.35L5 1.51L6 1.49L7 1.39L8 1.48L9 1.51L10 1.73L11 3.16L12 7.1L13 8.31L13 12.14L12 10.18L11 4.75L10 2.61L9 2.33L8 2.22L7 2.56L6 2.01L5 1.95L4 1.99L3.81 1.48L3.7 1.61L3.58 2.08L3.32 2.03L3 1.79L2 2.21L1 2.67L0 3.56Z"/><path d="M0 2.96L1 2.07L2 1.67L3 1.32L3.32 1.54L3.58 1.6L3.7 1.35L3.81 1.36L4 1.64L5 1.64L6 1.57L7 1.81L8 2L9 1.71L10 2.08L11 3.62L12 7.97L13 10.56"/><path class="chart-dot" d="M0 2.96h0M1 2.07h0M2 1.67h0M3 1.32h0M3.32 1.54h0M3.58 1.6h0M3.7 1.35h0M3.81 1.36h0M4 1.64h0M5 1.64h0M6 1.57h0M7 1.81h0M8 2h0M9 1.71h0M10 2.08h0M11 3.62h0M12 7.97h0M13 10.56h0"/></g></g></svg><div class="chart-y"><span style="bottom:0%">0</span><span style="bottom:23.81%">5</span><span style="bottom:47.62%">10</span><span style="bottom:71.43%">15</span><span style="bottom:95.24%">20</span></div><div class="chart-x"><span style="left:0%">1</span><span style="left:15.38%">4</span><span style="left:27.58%">12</span><span style="left:46.15%">64</span><span style="left:69.23%">512</span><span style="left:100%">8,192</span></div></div></div>
<div class="chart-run"><p>第 2 輪</p><div class="chart-plot"><svg viewBox="0 0 13 21" preserveAspectRatio="none"><g transform="matrix(1 0 0 -1 0 21)"><path class="chart-grid" d="M0 0H13M0 5H13M0 10H13M0 15H13M0 20H13"/><path class="chart-mark" d="M3.58 0V21"/><g class="chart-old"><path class="chart-band" d="M0 1.35L1 0.99L2 0.61L3 0.74L3.32 0.68L3.58 0.59L3.7 1.99L3.81 2.09L4 2.54L5 3.2L6 2.69L7 2.73L8 2.79L9 3.45L10 4.6L11 4.39L12 6.89L13 10.27L13 10.85L12 7.74L11 4.87L10 5.07L9 3.72L8 3.15L7 3.08L6 3L5 3.51L4 2.88L3.81 2.55L3.7 2.35L3.58 0.78L3.32 0.93L3 0.82L2 0.74L1 1.27L0 1.45Z"/><path d="M0 1.4L1 1.11L2 0.66L3 0.79L3.32 0.83L3.58 0.7L3.7 2.21L3.81 2.21L4 2.71L5 3.35L6 2.9L7 3L8 2.95L9 3.56L10 4.83L11 4.61L12 7.58L13 10.57"/><path class="chart-dot" d="M0 1.4h0M1 1.11h0M2 0.66h0M3 0.79h0M3.32 0.83h0M3.58 0.7h0M3.7 2.21h0M3.81 2.21h0M4 2.71h0M5 3.35h0M6 2.9h0M7 3h0M8 2.95h0M9 3.56h0M10 4.83h0M11 4.61h0M12 7.58h0M13 10.57h0"/></g><g class="chart-new"><path class="chart-band" d="M0 1.38L1 1.07L2 0.83L3 0.73L3.32 0.78L3.58 0.65L3.7 0.66L3.81 0.68L4 0.69L5 0.94L6 0.81L7 0.82L8 0.79L9 0.8L10 0.96L11 1.73L12 5.41L13 5.11L13 5.79L12 5.96L11 2.05L10 1.15L9 1.03L8 0.99L7 1.01L6 0.99L5 1.12L4 0.9L3.81 0.84L3.7 0.78L3.58 0.85L3.32 0.98L3 0.88L2 1.07L1 1.26L0 1.58Z"/><path d="M0 1.48L1 1.18L2 0.97L3 0.77L3.32 0.82L3.58 0.74L3.7 0.69L3.81 0.71L4 0.79L5 1L6 0.89L7 0.96L8 0.89L9 0.93L10 1.01L11 1.82L12 5.55L13 5.58"/><path class="chart-dot" d="M0 1.48h0M1 1.18h0M2 0.97h0M3 0.77h0M3.32 0.82h0M3.58 0.74h0M3.7 0.69h0M3.81 0.71h0M4 0.79h0M5 1h0M6 0.89h0M7 0.96h0M8 0.89h0M9 0.93h0M10 1.01h0M11 1.82h0M12 5.55h0M13 5.58h0"/></g></g></svg><div class="chart-y"><span style="bottom:0%">0</span><span style="bottom:23.81%">5</span><span style="bottom:47.62%">10</span><span style="bottom:71.43%">15</span><span style="bottom:95.24%">20</span></div><div class="chart-x"><span style="left:0%">1</span><span style="left:15.38%">4</span><span style="left:27.58%">12</span><span style="left:46.15%">64</span><span style="left:69.23%">512</span><span style="left:100%">8,192</span></div></div></div>
</div>
<figcaption>橫軸是碰過的頁數，用對數刻度。折線是中位數，淡色的帶子是中間一半的結果。直線是 12 頁。</figcaption>
</figure>

16 頁時，原本的程式在兩輪各要 3.71 和 2.71 ns，新版只要 1.64 和 0.79 ns。

## TLB 的上限在哪裡

這種迴圈其實不適合用來找 TLB。每次存取都不必等前一次，CPU 可以同時處理好幾個，慢的那一個就被蓋過去了。所以我另外寫了[第二個程式](https://github.com/evilryo0309/ostep-homework/blob/a43d9e31524f4e86c4ad960e8897a55feb6c7db7/vm-tlbs/hw/tlb_chase.c)，每次讀出來的值就是下一次的位址，CPU 只能一個一個等。它比較兩種放法，用的快取行一樣多：一種每頁只放一條，另一種每頁塞滿 64 條。多花的時間，就是多出來的頁數造成的。

<figure class="chart">
<p>每次讀取的時間（ns，對數刻度）</p>
<p class="chart-key"><span class="chart-old">64 條擠在同一頁</span><span class="chart-new">每一頁只放一條</span></p>
<div class="chart-runs" role="img" aria-label="兩輪測量的折線圖。64 條以前兩種放法差不多。每頁只放一條時，96 到 112 條之間突然變慢，第一輪從 2.48 到 4.02 ns，第二輪從 1.48 到 2.62 ns，接近 2,048 條時又變慢一次。">
<div class="chart-run"><p>第 1 輪</p><div class="chart-plot"><svg viewBox="4 0 9 7.2" preserveAspectRatio="none"><g transform="matrix(1 0 0 -1 0 7.2)"><path class="chart-grid" d="M4 0H13M4 2H13M4 4H13M4 6H13"/><path class="chart-mark" d="M6.58 0V7.2M11 0V7.2"/><g class="chart-old"><path class="chart-band" d="M4 0.59L5 0.59L6 0.63L6.32 0.57L6.58 0.61L6.81 0.58L7 0.59L8 0.58L9 0.72L10 2.41L10.58 2.41L11 2.45L11.58 2.63L12 2.61L13 2.96L13 3.38L12 3.06L11.58 3.01L11 2.86L10.58 2.63L10 2.68L9 0.94L8 0.85L7 0.85L6.81 0.85L6.58 0.96L6.32 0.66L6 0.85L5 0.96L4 0.83Z"/><path d="M4 0.67L5 0.66L6 0.69L6.32 0.59L6.58 0.69L6.81 0.67L7 0.64L8 0.68L9 0.85L10 2.48L10.58 2.48L11 2.69L11.58 2.77L12 2.87L13 3.19"/><path class="chart-dot" d="M4 0.67h0M5 0.66h0M6 0.69h0M6.32 0.59h0M6.58 0.69h0M6.81 0.67h0M7 0.64h0M8 0.68h0M9 0.85h0M10 2.48h0M10.58 2.48h0M11 2.69h0M11.58 2.77h0M12 2.87h0M13 3.19h0"/></g><g class="chart-new"><path class="chart-band" d="M4 0.62L5 0.57L6 0.67L6.32 0.76L6.58 1.12L6.81 1.81L7 1.92L8 1.9L9 2.19L10 3.05L10.58 3.35L11 3.99L11.58 4.6L12 4.84L13 5.22L13 7.11L12 5.11L11.58 4.85L11 4.48L10.58 3.79L10 3.32L9 2.6L8 2.15L7 2.26L6.81 2.15L6.58 1.42L6.32 1L6 0.79L5 0.86L4 0.69Z"/><path d="M4 0.65L5 0.66L6 0.75L6.32 0.91L6.58 1.31L6.81 2.01L7 2.04L8 2L9 2.49L10 3.26L10.58 3.47L11 4.1L11.58 4.7L12 5.05L13 6.56"/><path class="chart-dot" d="M4 0.65h0M5 0.66h0M6 0.75h0M6.32 0.91h0M6.58 1.31h0M6.81 2.01h0M7 2.04h0M8 2h0M9 2.49h0M10 3.26h0M10.58 3.47h0M11 4.1h0M11.58 4.7h0M12 5.05h0M13 6.56h0"/></g></g></svg><div class="chart-y"><span style="bottom:0%">1</span><span style="bottom:27.78%">4</span><span style="bottom:55.56%">16</span><span style="bottom:83.33%">64</span></div><div class="chart-x"><span style="left:0%">16</span><span style="left:28.72%">96</span><span style="left:55.56%">512</span><span style="left:77.78%">2,048</span><span style="left:100%">8,192</span></div></div></div>
<div class="chart-run"><p>第 2 輪</p><div class="chart-plot"><svg viewBox="4 0 9 7.2" preserveAspectRatio="none"><g transform="matrix(1 0 0 -1 0 7.2)"><path class="chart-grid" d="M4 0H13M4 2H13M4 4H13M4 6H13"/><path class="chart-mark" d="M6.58 0V7.2M11 0V7.2"/><g class="chart-old"><path class="chart-band" d="M4 0.08L5 0.09L6 0.08L6.32 0.09L6.58 0.1L6.81 0.08L7 0.08L8 0.1L9 0.24L10 1.98L10.58 1.95L11 1.96L11.58 2.01L12 2.1L13 2.29L13 2.61L12 2.31L11.58 2.24L11 2.16L10.58 2.14L10 2.21L9 0.46L8 0.27L7 0.35L6.81 0.29L6.58 0.21L6.32 0.26L6 0.39L5 0.39L4 0.23Z"/><path d="M4 0.13L5 0.19L6 0.24L6.32 0.16L6.58 0.15L6.81 0.15L7 0.1L8 0.13L9 0.32L10 2.04L10.58 2.11L11 2.06L11.58 2.21L12 2.19L13 2.49"/><path class="chart-dot" d="M4 0.13h0M5 0.19h0M6 0.24h0M6.32 0.16h0M6.58 0.15h0M6.81 0.15h0M7 0.1h0M8 0.13h0M9 0.32h0M10 2.04h0M10.58 2.11h0M11 2.06h0M11.58 2.21h0M12 2.19h0M13 2.49h0"/></g><g class="chart-new"><path class="chart-band" d="M4 0.08L5 0.11L6 0.22L6.32 0.19L6.58 0.41L6.81 1.23L7 1.51L8 1.56L9 1.54L10 2.55L10.58 2.85L11 3.43L11.58 4.04L12 4.22L13 4.36L13 4.52L12 4.45L11.58 4.14L11 3.55L10.58 2.99L10 2.73L9 1.74L8 1.76L7 1.7L6.81 1.57L6.58 0.73L6.32 0.75L6 0.59L5 0.29L4 0.37Z"/><path d="M4 0.23L5 0.13L6 0.28L6.32 0.44L6.58 0.57L6.81 1.39L7 1.58L8 1.69L9 1.7L10 2.63L10.58 2.9L11 3.46L11.58 4.07L12 4.29L13 4.39"/><path class="chart-dot" d="M4 0.23h0M5 0.13h0M6 0.28h0M6.32 0.44h0M6.58 0.57h0M6.81 1.39h0M7 1.58h0M8 1.69h0M9 1.7h0M10 2.63h0M10.58 2.9h0M11 3.46h0M11.58 4.07h0M12 4.29h0M13 4.39h0"/></g></g></svg><div class="chart-y"><span style="bottom:0%">1</span><span style="bottom:27.78%">4</span><span style="bottom:55.56%">16</span><span style="bottom:83.33%">64</span></div><div class="chart-x"><span style="left:0%">16</span><span style="left:28.72%">96</span><span style="left:55.56%">512</span><span style="left:77.78%">2,048</span><span style="left:100%">8,192</span></div></div></div>
</div>
<figcaption>橫軸是讀取的快取行數，也用對數刻度。折線是中位數，淡色的帶子是中間一半的結果。直線是 96 條和 2,048 條。</figcaption>
</figure>

64 頁以前，兩種放法差不多。每頁只放一條時，96 頁到 112 頁之間突然變慢，第一輪從 2.48 到 4.02 ns，第二輪從 1.48 到 2.62 ns。接近 2,048 頁時又往上升。這符合第一層大約 96 筆、第二層大約 2,048 筆的 TLB。兩種放法在 512 條到 1,024 條之間也都會變慢，因為 48 KB 的 L1 快取放不下了。

## 拖慢計數器的不是迴圈

另一題要做一個近似計數器。很多執行緒同時計數，每條執行緒先加在自己的計數器上，用自己的鎖。累積到門檻，才加進共用的總數。門檻夠高時，執行緒很少互相等待，時間應該接近只有一條執行緒的時候。

我的計數器離那個時間還很遠，就不再變快了。我當時寫，數字和書上「完全吻合」，剩下的時間是跑迴圈的成本。但我從來沒有量過迴圈要多久。一條執行緒加完一百萬次，第一輪 22 ms，第二輪 14 ms。八條執行緒在八顆 CPU 上各加一百萬次，卻要 287 和 233 ms。

原因是計數器在記憶體裡的位置。CPU 核心之間傳遞記憶體，一次就是一條 64 bytes 的快取行。我的計數器彼此只隔 8 bytes，所以八個擠在同一條，鎖也一樣擠在一起。計數的時候，沒有執行緒會去碰別人的計數器，但每寫一次，整條快取行就會從其他核心手上被搶走。這叫偽共享（false sharing）。

[新的排法](https://github.com/evilryo0309/ostep-homework/blob/a43d9e31524f4e86c4ad960e8897a55feb6c7db7/threads-locks-usage/hw/q3.c)讓每個計數器和它的鎖獨佔 128 bytes：

```c
typedef struct
{
    long long value;
    pthread_mutex_t lock;
} __attribute__((aligned(128))) slot_t;
```

<figure class="chart">
<p>全部做完的時間（ms）</p>
<p class="chart-key"><span class="chart-old">原本的排法，計數器相隔 8 bytes</span><span class="chart-new">新版，相隔 128 bytes</span></p>
<div class="chart-runs" role="img" aria-label="兩輪測量的折線圖，門檻都是 1024。8 條執行緒時，原本的排法要 287 和 233 ms，新版要 45 和 27 ms。">
<div class="chart-run"><p>第 1 輪</p><div class="chart-plot"><svg viewBox="0 0 4 380" preserveAspectRatio="none"><g transform="matrix(1 0 0 -1 0 380)"><path class="chart-grid" d="M0 0H4M0 100H4M0 200H4M0 300H4"/><g class="chart-old"><path class="chart-band" d="M0 19.83L1 76.33L2 105.66L3 274.46L4 331.66L4 365.98L3 297.71L2 128.33L1 91.06L0 25.81Z"/><path d="M0 22.29L1 81.98L2 123.78L3 287.14L4 348.51"/><path class="chart-dot" d="M0 22.29h0M1 81.98h0M2 123.78h0M3 287.14h0M4 348.51h0"/></g><g class="chart-new"><path class="chart-band" d="M0 25.23L1 20.76L2 26.29L3 41.85L4 64.69L4 80.98L3 62.51L2 38.9L1 28.23L0 40.32Z"/><path d="M0 31.36L1 22.81L2 29L3 44.5L4 67.67"/><path class="chart-dot" d="M0 31.36h0M1 22.81h0M2 29h0M3 44.5h0M4 67.67h0"/></g></g></svg><div class="chart-y"><span style="bottom:0%">0</span><span style="bottom:26.32%">100</span><span style="bottom:52.63%">200</span><span style="bottom:78.95%">300</span></div><div class="chart-x"><span style="left:0%">1</span><span style="left:25%">2</span><span style="left:50%">4</span><span style="left:75%">8</span><span style="left:100%">16</span></div></div></div>
<div class="chart-run"><p>第 2 輪</p><div class="chart-plot"><svg viewBox="0 0 4 380" preserveAspectRatio="none"><g transform="matrix(1 0 0 -1 0 380)"><path class="chart-grid" d="M0 0H4M0 100H4M0 200H4M0 300H4"/><g class="chart-old"><path class="chart-band" d="M0 13.49L1 73.04L2 106.36L3 227.45L4 298.64L4 319.91L3 244.87L2 120.44L1 78.78L0 15.5Z"/><path d="M0 14.26L1 76.46L2 113.07L3 233.44L4 311.74"/><path class="chart-dot" d="M0 14.26h0M1 76.46h0M2 113.07h0M3 233.44h0M4 311.74h0"/></g><g class="chart-new"><path class="chart-band" d="M0 13.02L1 14.16L2 15.84L3 22.05L4 38.9L4 42.47L3 27.67L2 17.56L1 17.84L0 14.75Z"/><path d="M0 14.23L1 15.53L2 16.37L3 26.52L4 40.71"/><path class="chart-dot" d="M0 14.23h0M1 15.53h0M2 16.37h0M3 26.52h0M4 40.71h0"/></g></g></svg><div class="chart-y"><span style="bottom:0%">0</span><span style="bottom:26.32%">100</span><span style="bottom:52.63%">200</span><span style="bottom:78.95%">300</span></div><div class="chart-x"><span style="left:0%">1</span><span style="left:25%">2</span><span style="left:50%">4</span><span style="left:75%">8</span><span style="left:100%">16</span></div></div></div>
</div>
<figcaption>橫軸是執行緒數，用對數刻度，每條各加一百萬次。折線是中位數，淡色的帶子是中間一半的結果。</figcaption>
</figure>

其他地方都沒有改。8 條執行緒、門檻 1024 時，第一輪從 287 降到 45 ms，第二輪從 233 降到 27 ms，快了 6 到 9 倍。

## 其他更正

有兩個數字時，依序是第一輪和第二輪。

- **只有一把鎖的計數器。** 我說執行緒比 CPU 多，就會慢很多。我忘了每多一條執行緒，就多一百萬次要加。平均每加一次，8 條執行緒要 68 和 54 ns，100 條要 65 和 49 ns。
- **檢查碼。** 我說 Fletcher 比 XOR 慢 6 到 8 倍，但那個時間包含讀檔。扣掉讀檔，在 100 MiB 的檔案上，Fletcher 花的時間是 XOR 的 9 到 10 倍。
- **`ls` 需要幾頁。** 我說快取要 50 到 100 頁，才能讓 95% 的記憶體存取命中。在完整的 865,103 次存取上，用 LRU 只要 8 頁就夠了。
- **LRU 和隨機淘汰。** 我說 LRU 好很多。這次用 5,000 次模擬的存取來量，其中 80% 集中在 20% 的頁。用我當時的 10 頁快取，LRU 命中 31.2%，隨機淘汰是 29.9%。快取大一點才拉得開，40 頁時是 83.9% 和 74.8%。
- **非同步檔案伺服器。** 我說它在傳大檔的同時，能立刻送出小檔。實際上要大約 10 ms，還是比一次只服務一個人的版本好得多，那個版本要 1.7 和 1.2 秒。但我的輪詢迴圈讓它傳 1 MiB 要 10 秒以上，另一個版本不到 3 ms。
- **計時器。** 我說 `gettimeofday()` 慢，因為它是系統呼叫。在這台機器上，它根本不進核心。呼叫一次是 24 和 17 ns，真的系統呼叫是 125 和 88 ns。

九題更正裡，檢查碼占了兩題。另外量的兩題，答案沒有錯。每個節點各有一把鎖的鏈結串列，從 1 條到 16 條執行緒，都比只有一把鎖的慢。每個桶各有一把鎖的雜湊表，在 16 條執行緒時，比只有一把鎖的快 8 到 9 倍。

## 還不知道的事

- TLB 的上限是從時間跳升的位置讀出來的。我用的虛擬機沒有硬體計數器，沒辦法直接確認。
- 原本的 TLB 程式在 256 頁之後也會變慢，新版要到 1,024 頁之後才會。所以那一段也不是 TLB 造成的，但真正的原因我還沒有測。
- 8 條執行緒時，新的計數器花的時間，第一輪是一條執行緒的 1.4 倍，第二輪是 1.9 倍。我還沒有找原因。
- 這些都來自同一台筆電，CPU 是 Intel Core Ultra 9 185H，Linux 跑在虛擬機裡，量的時候還開著其他程式。第一輪比第二輪慢，也比較不穩，所以我只在同一輪裡互相比較。換一顆 CPU，上限也會不一樣。

## 現在我會這樣檢查答案

兩個錯都有一張形狀符合預期的圖，和一個聽起來合理的解釋，我就停在那裡了。找出它們的是這幾個檢查：

- **先量基準。** 要說剩下的時間花在哪裡，就把那一段單獨拿出來量。只用一條執行緒跑一次，就會知道不是迴圈的問題。
- **看兩點之間。** 每次加倍，適合找出跳升大概在哪裡。找到以後，再一格一格量。
- **問自己還有什麼跟著變了。** 頁數變多時，擠在同一組的快取行也變多了。只改其中一個，並且先想好，看到什麼結果就代表自己錯了。

每一筆結果、程式，還有畫出原始圖表的程式碼，都在[重新測量的資料夾](https://github.com/evilryo0309/ostep-homework/tree/a43d9e31524f4e86c4ad960e8897a55feb6c7db7/remeasure)裡，也有一張[所有中位數的表](https://github.com/evilryo0309/ostep-homework/blob/a43d9e31524f4e86c4ad960e8897a55feb6c7db7/remeasure/results.md)。舊答案都還留著，更正寫在下面，例如 [TLB](https://github.com/evilryo0309/ostep-homework/blob/a43d9e31524f4e86c4ad960e8897a55feb6c7db7/vm-tlbs/hw/questions.md) 和[計數器](https://github.com/evilryo0309/ostep-homework/blob/a43d9e31524f4e86c4ad960e8897a55feb6c7db7/threads-locks-usage/hw/questions.md)。

這本書和[書裡的作業](https://github.com/remzi-arpacidusseau/ostep-homework)，作者是 Remzi H. Arpaci-Dusseau 和 Andrea C. Arpaci-Dusseau。書可以在網路上免費讀。
