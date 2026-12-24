---
title: My answers looked right until I measured them again
summary: I measured my OSTEP homework again and corrected nine answers. In the two biggest mistakes, I took the L1 cache for the TLB, and I blamed a loop for time that threads spent taking cache lines from each other.
found: I measured my OSTEP homework again and corrected nine answers.
---

One homework question in [Operating Systems: Three Easy Pieces](https://pages.cs.wisc.edu/~remzi/OSTEP/) asks you to find the size of the TLB with a small program. The TLB is a small table in the CPU that remembers where recently used memory pages are. The program touches one number in each page and times it, with more and more pages. Once the pages no longer fit in the TLB, each access should get slower.

My graph jumped after 8 pages and again after 256. The graph in the book also has two jumps, and its first one comes after 8 pages too. So I wrote that my TLB has two levels, with limits at 8 and 256 pages. Both numbers are wrong. The jump was real, but it came from a different part of the CPU.

In December 2026 I measured 11 of my answers again, in two full runs on one laptop. Nine needed a correction. This article explains the two biggest mistakes and lists the rest briefly.

## The first jump was the L1 cache

The first time, I doubled the number of pages at each step. After 8 came 16, so all I knew was that the jump was somewhere between them. This time I added 10, 12, 13, and 14 pages. The jump is between 12 and 13. The time goes from 1.50 to 3.00 ns in run 1, and from 0.70 to 2.21 ns in run 2.

This CPU has a 12 in it. Its L1 data cache holds 48 KB in lines of 64 bytes, and each set of the cache has room for 12 lines. That gives 64 sets, which together cover 4,096 bytes, exactly one page. My program touched the first bytes of every page, so every access landed in the same set. The 13th page had no room left.

To test that, I changed one thing. The [new version](https://github.com/evilryo0309/ostep-homework/blob/a43d9e31524f4e86c4ad960e8897a55feb6c7db7/vm-tlbs/hw/tlb.c) touches the same number of pages, but a different cache line in each one. If the TLB caused the jump, it would still be there, because the number of pages has not changed. It went away.

<figure class="chart">
<p>Time per access (ns)</p>
<p class="chart-key"><span class="chart-old">Original program, same place in every page</span><span class="chart-new">New version, a different cache line in every page</span></p>
<div class="chart-runs" role="img" aria-label="Line charts of both runs. The original program suddenly gets slower between 12 and 13 pages, from 1.50 to 3.00 ns in run 1 and from 0.70 to 2.21 ns in run 2. The new version stays about level up to 1,024 pages and gets slower after that.">
<div class="chart-run"><p>Run 1</p><div class="chart-plot"><svg viewBox="0 0 13 21" preserveAspectRatio="none"><g transform="matrix(1 0 0 -1 0 21)"><path class="chart-grid" d="M0 0H13M0 5H13M0 10H13M0 15H13M0 20H13"/><path class="chart-mark" d="M3.58 0V21"/><g class="chart-old"><path class="chart-band" d="M0 2.31L1 1.44L2 1L3 1.1L3.32 1.06L3.58 1.18L3.7 2.74L3.81 3.37L4 3.53L5 4L6 4.02L7 4L8 4.01L9 4.56L10 6.24L11 6.45L12 9.53L13 15.3L13 20.09L12 12.53L11 9.73L10 9.52L9 6.84L8 6.19L7 5.31L6 5.44L5 5.2L4 5.1L3.81 5.27L3.7 3.76L3.58 1.96L3.32 1.5L3 1.66L2 1.15L1 1.94L0 2.9Z"/><path d="M0 2.45L1 1.61L2 1.05L3 1.17L3.32 1.18L3.58 1.5L3.7 3L3.81 4.66L4 3.71L5 4.43L6 4.85L7 4.98L8 4.41L9 5.56L10 6.62L11 7.01L12 10.24L13 16.48"/><path class="chart-dot" d="M0 2.45h0M1 1.61h0M2 1.05h0M3 1.17h0M3.32 1.18h0M3.58 1.5h0M3.7 3h0M3.81 4.66h0M4 3.71h0M5 4.43h0M6 4.85h0M7 4.98h0M8 4.41h0M9 5.56h0M10 6.62h0M11 7.01h0M12 10.24h0M13 16.48h0"/></g><g class="chart-new"><path class="chart-band" d="M0 2.3L1 1.78L2 1.25L3 1.26L3.32 1.2L3.58 1.26L3.7 1.2L3.81 1.27L4 1.35L5 1.51L6 1.49L7 1.39L8 1.48L9 1.51L10 1.73L11 3.16L12 7.1L13 8.31L13 12.14L12 10.18L11 4.75L10 2.61L9 2.33L8 2.22L7 2.56L6 2.01L5 1.95L4 1.99L3.81 1.48L3.7 1.61L3.58 2.08L3.32 2.03L3 1.79L2 2.21L1 2.67L0 3.56Z"/><path d="M0 2.96L1 2.07L2 1.67L3 1.32L3.32 1.54L3.58 1.6L3.7 1.35L3.81 1.36L4 1.64L5 1.64L6 1.57L7 1.81L8 2L9 1.71L10 2.08L11 3.62L12 7.97L13 10.56"/><path class="chart-dot" d="M0 2.96h0M1 2.07h0M2 1.67h0M3 1.32h0M3.32 1.54h0M3.58 1.6h0M3.7 1.35h0M3.81 1.36h0M4 1.64h0M5 1.64h0M6 1.57h0M7 1.81h0M8 2h0M9 1.71h0M10 2.08h0M11 3.62h0M12 7.97h0M13 10.56h0"/></g></g></svg><div class="chart-y"><span style="bottom:0%">0</span><span style="bottom:23.81%">5</span><span style="bottom:47.62%">10</span><span style="bottom:71.43%">15</span><span style="bottom:95.24%">20</span></div><div class="chart-x"><span style="left:0%">1</span><span style="left:15.38%">4</span><span style="left:27.58%">12</span><span style="left:46.15%">64</span><span style="left:69.23%">512</span><span style="left:100%">8,192</span></div></div></div>
<div class="chart-run"><p>Run 2</p><div class="chart-plot"><svg viewBox="0 0 13 21" preserveAspectRatio="none"><g transform="matrix(1 0 0 -1 0 21)"><path class="chart-grid" d="M0 0H13M0 5H13M0 10H13M0 15H13M0 20H13"/><path class="chart-mark" d="M3.58 0V21"/><g class="chart-old"><path class="chart-band" d="M0 1.35L1 0.99L2 0.61L3 0.74L3.32 0.68L3.58 0.59L3.7 1.99L3.81 2.09L4 2.54L5 3.2L6 2.69L7 2.73L8 2.79L9 3.45L10 4.6L11 4.39L12 6.89L13 10.27L13 10.85L12 7.74L11 4.87L10 5.07L9 3.72L8 3.15L7 3.08L6 3L5 3.51L4 2.88L3.81 2.55L3.7 2.35L3.58 0.78L3.32 0.93L3 0.82L2 0.74L1 1.27L0 1.45Z"/><path d="M0 1.4L1 1.11L2 0.66L3 0.79L3.32 0.83L3.58 0.7L3.7 2.21L3.81 2.21L4 2.71L5 3.35L6 2.9L7 3L8 2.95L9 3.56L10 4.83L11 4.61L12 7.58L13 10.57"/><path class="chart-dot" d="M0 1.4h0M1 1.11h0M2 0.66h0M3 0.79h0M3.32 0.83h0M3.58 0.7h0M3.7 2.21h0M3.81 2.21h0M4 2.71h0M5 3.35h0M6 2.9h0M7 3h0M8 2.95h0M9 3.56h0M10 4.83h0M11 4.61h0M12 7.58h0M13 10.57h0"/></g><g class="chart-new"><path class="chart-band" d="M0 1.38L1 1.07L2 0.83L3 0.73L3.32 0.78L3.58 0.65L3.7 0.66L3.81 0.68L4 0.69L5 0.94L6 0.81L7 0.82L8 0.79L9 0.8L10 0.96L11 1.73L12 5.41L13 5.11L13 5.79L12 5.96L11 2.05L10 1.15L9 1.03L8 0.99L7 1.01L6 0.99L5 1.12L4 0.9L3.81 0.84L3.7 0.78L3.58 0.85L3.32 0.98L3 0.88L2 1.07L1 1.26L0 1.58Z"/><path d="M0 1.48L1 1.18L2 0.97L3 0.77L3.32 0.82L3.58 0.74L3.7 0.69L3.81 0.71L4 0.79L5 1L6 0.89L7 0.96L8 0.89L9 0.93L10 1.01L11 1.82L12 5.55L13 5.58"/><path class="chart-dot" d="M0 1.48h0M1 1.18h0M2 0.97h0M3 0.77h0M3.32 0.82h0M3.58 0.74h0M3.7 0.69h0M3.81 0.71h0M4 0.79h0M5 1h0M6 0.89h0M7 0.96h0M8 0.89h0M9 0.93h0M10 1.01h0M11 1.82h0M12 5.55h0M13 5.58h0"/></g></g></svg><div class="chart-y"><span style="bottom:0%">0</span><span style="bottom:23.81%">5</span><span style="bottom:47.62%">10</span><span style="bottom:71.43%">15</span><span style="bottom:95.24%">20</span></div><div class="chart-x"><span style="left:0%">1</span><span style="left:15.38%">4</span><span style="left:27.58%">12</span><span style="left:46.15%">64</span><span style="left:69.23%">512</span><span style="left:100%">8,192</span></div></div></div>
</div>
<figcaption>Across: pages touched, on a log scale. Lines are medians. The pale bands hold the middle half of the results. The vertical line is at 12 pages.</figcaption>
</figure>

At 16 pages, the original program takes 3.71 ns in run 1 and 2.71 ns in run 2. The new version takes 1.64 ns and 0.79 ns.

## Where the TLB limits show up

This kind of loop is a poor way to find the TLB. No access waits for the one before it, so the CPU can work on several at once and hide a slow one. I wrote [a second program](https://github.com/evilryo0309/ostep-homework/blob/a43d9e31524f4e86c4ad960e8897a55feb6c7db7/vm-tlbs/hw/tlb_chase.c) in which each load gives the address of the next, so the CPU has to wait. It compares two layouts with the same number of cache lines. One puts a single line in each page, and the other packs 64 lines into each page. Any extra time then comes from the extra pages.

<figure class="chart">
<p>Time per load (ns, log scale)</p>
<p class="chart-key"><span class="chart-old">64 lines packed into each page</span><span class="chart-new">One line in each page</span></p>
<div class="chart-runs" role="img" aria-label="Line charts of both runs. The two layouts cost about the same up to 64 lines. With one line in each page, loads suddenly get slower between 96 and 112 lines, from 2.48 to 4.02 ns in run 1 and from 1.48 to 2.62 ns in run 2, and slower again near 2,048 lines.">
<div class="chart-run"><p>Run 1</p><div class="chart-plot"><svg viewBox="4 0 9 7.2" preserveAspectRatio="none"><g transform="matrix(1 0 0 -1 0 7.2)"><path class="chart-grid" d="M4 0H13M4 2H13M4 4H13M4 6H13"/><path class="chart-mark" d="M6.58 0V7.2M11 0V7.2"/><g class="chart-old"><path class="chart-band" d="M4 0.59L5 0.59L6 0.63L6.32 0.57L6.58 0.61L6.81 0.58L7 0.59L8 0.58L9 0.72L10 2.41L10.58 2.41L11 2.45L11.58 2.63L12 2.61L13 2.96L13 3.38L12 3.06L11.58 3.01L11 2.86L10.58 2.63L10 2.68L9 0.94L8 0.85L7 0.85L6.81 0.85L6.58 0.96L6.32 0.66L6 0.85L5 0.96L4 0.83Z"/><path d="M4 0.67L5 0.66L6 0.69L6.32 0.59L6.58 0.69L6.81 0.67L7 0.64L8 0.68L9 0.85L10 2.48L10.58 2.48L11 2.69L11.58 2.77L12 2.87L13 3.19"/><path class="chart-dot" d="M4 0.67h0M5 0.66h0M6 0.69h0M6.32 0.59h0M6.58 0.69h0M6.81 0.67h0M7 0.64h0M8 0.68h0M9 0.85h0M10 2.48h0M10.58 2.48h0M11 2.69h0M11.58 2.77h0M12 2.87h0M13 3.19h0"/></g><g class="chart-new"><path class="chart-band" d="M4 0.62L5 0.57L6 0.67L6.32 0.76L6.58 1.12L6.81 1.81L7 1.92L8 1.9L9 2.19L10 3.05L10.58 3.35L11 3.99L11.58 4.6L12 4.84L13 5.22L13 7.11L12 5.11L11.58 4.85L11 4.48L10.58 3.79L10 3.32L9 2.6L8 2.15L7 2.26L6.81 2.15L6.58 1.42L6.32 1L6 0.79L5 0.86L4 0.69Z"/><path d="M4 0.65L5 0.66L6 0.75L6.32 0.91L6.58 1.31L6.81 2.01L7 2.04L8 2L9 2.49L10 3.26L10.58 3.47L11 4.1L11.58 4.7L12 5.05L13 6.56"/><path class="chart-dot" d="M4 0.65h0M5 0.66h0M6 0.75h0M6.32 0.91h0M6.58 1.31h0M6.81 2.01h0M7 2.04h0M8 2h0M9 2.49h0M10 3.26h0M10.58 3.47h0M11 4.1h0M11.58 4.7h0M12 5.05h0M13 6.56h0"/></g></g></svg><div class="chart-y"><span style="bottom:0%">1</span><span style="bottom:27.78%">4</span><span style="bottom:55.56%">16</span><span style="bottom:83.33%">64</span></div><div class="chart-x"><span style="left:0%">16</span><span style="left:28.72%">96</span><span style="left:55.56%">512</span><span style="left:77.78%">2,048</span><span style="left:100%">8,192</span></div></div></div>
<div class="chart-run"><p>Run 2</p><div class="chart-plot"><svg viewBox="4 0 9 7.2" preserveAspectRatio="none"><g transform="matrix(1 0 0 -1 0 7.2)"><path class="chart-grid" d="M4 0H13M4 2H13M4 4H13M4 6H13"/><path class="chart-mark" d="M6.58 0V7.2M11 0V7.2"/><g class="chart-old"><path class="chart-band" d="M4 0.08L5 0.09L6 0.08L6.32 0.09L6.58 0.1L6.81 0.08L7 0.08L8 0.1L9 0.24L10 1.98L10.58 1.95L11 1.96L11.58 2.01L12 2.1L13 2.29L13 2.61L12 2.31L11.58 2.24L11 2.16L10.58 2.14L10 2.21L9 0.46L8 0.27L7 0.35L6.81 0.29L6.58 0.21L6.32 0.26L6 0.39L5 0.39L4 0.23Z"/><path d="M4 0.13L5 0.19L6 0.24L6.32 0.16L6.58 0.15L6.81 0.15L7 0.1L8 0.13L9 0.32L10 2.04L10.58 2.11L11 2.06L11.58 2.21L12 2.19L13 2.49"/><path class="chart-dot" d="M4 0.13h0M5 0.19h0M6 0.24h0M6.32 0.16h0M6.58 0.15h0M6.81 0.15h0M7 0.1h0M8 0.13h0M9 0.32h0M10 2.04h0M10.58 2.11h0M11 2.06h0M11.58 2.21h0M12 2.19h0M13 2.49h0"/></g><g class="chart-new"><path class="chart-band" d="M4 0.08L5 0.11L6 0.22L6.32 0.19L6.58 0.41L6.81 1.23L7 1.51L8 1.56L9 1.54L10 2.55L10.58 2.85L11 3.43L11.58 4.04L12 4.22L13 4.36L13 4.52L12 4.45L11.58 4.14L11 3.55L10.58 2.99L10 2.73L9 1.74L8 1.76L7 1.7L6.81 1.57L6.58 0.73L6.32 0.75L6 0.59L5 0.29L4 0.37Z"/><path d="M4 0.23L5 0.13L6 0.28L6.32 0.44L6.58 0.57L6.81 1.39L7 1.58L8 1.69L9 1.7L10 2.63L10.58 2.9L11 3.46L11.58 4.07L12 4.29L13 4.39"/><path class="chart-dot" d="M4 0.23h0M5 0.13h0M6 0.28h0M6.32 0.44h0M6.58 0.57h0M6.81 1.39h0M7 1.58h0M8 1.69h0M9 1.7h0M10 2.63h0M10.58 2.9h0M11 3.46h0M11.58 4.07h0M12 4.29h0M13 4.39h0"/></g></g></svg><div class="chart-y"><span style="bottom:0%">1</span><span style="bottom:27.78%">4</span><span style="bottom:55.56%">16</span><span style="bottom:83.33%">64</span></div><div class="chart-x"><span style="left:0%">16</span><span style="left:28.72%">96</span><span style="left:55.56%">512</span><span style="left:77.78%">2,048</span><span style="left:100%">8,192</span></div></div></div>
</div>
<figcaption>Across: cache lines read, also on a log scale. Lines are medians. The pale bands hold the middle half of the results. The vertical lines are at 96 and 2,048 lines.</figcaption>
</figure>

Up to 64 pages, the two layouts cost about the same. Between 96 and 112 pages, the one-line-per-page layout jumps from 2.48 to 4.02 ns in run 1, and from 1.48 to 2.62 ns in run 2. Near 2,048 pages it climbs again. That fits a first TLB level of about 96 entries and a second of about 2,048. Both layouts also get slower between 512 and 1,024 lines, where the lines stop fitting in the 48 KB L1 cache.

## The counter was not slowed down by its loop

Another question asks for an approximate counter. Many threads count at the same time, and each one adds to its own local counter under its own lock. Only when the local count reaches a threshold does the thread add it to the shared total. With a high threshold, threads rarely wait for each other, so the time should come close to that of a single thread.

Mine stopped improving long before that. I wrote that the numbers \"perfectly match\" the book, and that the time left over was the cost of running the loop. I had never measured what the loop costs. One thread finishes its million increments in 22 ms in run 1 and 14 ms in run 2. Eight threads on eight CPUs, each with the same million to do, took 287 ms and 233 ms.

The reason is where the counters sit in memory. CPU cores pass memory around in lines of 64 bytes. My local counters were 8 bytes apart, so eight of them shared one line. The locks were packed together too. No thread ever touched another thread\'s counter while it was counting, but every write took the whole line away from the other cores. This is called false sharing.

In the [new layout](https://github.com/evilryo0309/ostep-homework/blob/a43d9e31524f4e86c4ad960e8897a55feb6c7db7/threads-locks-usage/hw/q3.c), each counter and its lock get 128 bytes of their own:

```c
typedef struct
{
    long long value;
    pthread_mutex_t lock;
} __attribute__((aligned(128))) slot_t;
```

<figure class="chart">
<p>Time to finish (ms)</p>
<p class="chart-key"><span class="chart-old">Original layout, counters 8 bytes apart</span><span class="chart-new">New layout, 128 bytes apart</span></p>
<div class="chart-runs" role="img" aria-label="Line charts of both runs, with a threshold of 1024. With 8 threads, the original layout takes 287 and 233 ms, and the new one takes 45 and 27 ms.">
<div class="chart-run"><p>Run 1</p><div class="chart-plot"><svg viewBox="0 0 4 380" preserveAspectRatio="none"><g transform="matrix(1 0 0 -1 0 380)"><path class="chart-grid" d="M0 0H4M0 100H4M0 200H4M0 300H4"/><g class="chart-old"><path class="chart-band" d="M0 19.83L1 76.33L2 105.66L3 274.46L4 331.66L4 365.98L3 297.71L2 128.33L1 91.06L0 25.81Z"/><path d="M0 22.29L1 81.98L2 123.78L3 287.14L4 348.51"/><path class="chart-dot" d="M0 22.29h0M1 81.98h0M2 123.78h0M3 287.14h0M4 348.51h0"/></g><g class="chart-new"><path class="chart-band" d="M0 25.23L1 20.76L2 26.29L3 41.85L4 64.69L4 80.98L3 62.51L2 38.9L1 28.23L0 40.32Z"/><path d="M0 31.36L1 22.81L2 29L3 44.5L4 67.67"/><path class="chart-dot" d="M0 31.36h0M1 22.81h0M2 29h0M3 44.5h0M4 67.67h0"/></g></g></svg><div class="chart-y"><span style="bottom:0%">0</span><span style="bottom:26.32%">100</span><span style="bottom:52.63%">200</span><span style="bottom:78.95%">300</span></div><div class="chart-x"><span style="left:0%">1</span><span style="left:25%">2</span><span style="left:50%">4</span><span style="left:75%">8</span><span style="left:100%">16</span></div></div></div>
<div class="chart-run"><p>Run 2</p><div class="chart-plot"><svg viewBox="0 0 4 380" preserveAspectRatio="none"><g transform="matrix(1 0 0 -1 0 380)"><path class="chart-grid" d="M0 0H4M0 100H4M0 200H4M0 300H4"/><g class="chart-old"><path class="chart-band" d="M0 13.49L1 73.04L2 106.36L3 227.45L4 298.64L4 319.91L3 244.87L2 120.44L1 78.78L0 15.5Z"/><path d="M0 14.26L1 76.46L2 113.07L3 233.44L4 311.74"/><path class="chart-dot" d="M0 14.26h0M1 76.46h0M2 113.07h0M3 233.44h0M4 311.74h0"/></g><g class="chart-new"><path class="chart-band" d="M0 13.02L1 14.16L2 15.84L3 22.05L4 38.9L4 42.47L3 27.67L2 17.56L1 17.84L0 14.75Z"/><path d="M0 14.23L1 15.53L2 16.37L3 26.52L4 40.71"/><path class="chart-dot" d="M0 14.23h0M1 15.53h0M2 16.37h0M3 26.52h0M4 40.71h0"/></g></g></svg><div class="chart-y"><span style="bottom:0%">0</span><span style="bottom:26.32%">100</span><span style="bottom:52.63%">200</span><span style="bottom:78.95%">300</span></div><div class="chart-x"><span style="left:0%">1</span><span style="left:25%">2</span><span style="left:50%">4</span><span style="left:75%">8</span><span style="left:100%">16</span></div></div></div>
</div>
<figcaption>Across: threads, on a log scale, with a million increments each. Lines are medians. The pale bands hold the middle half of the results.</figcaption>
</figure>

Nothing else changed. With 8 threads and a threshold of 1024, the time fell from 287 to 45 ms in run 1, and from 233 to 27 ms in run 2. That is 6 to 9 times faster.

## The smaller corrections

Where there are two numbers, they are run 1 and run 2.

- **A counter with one lock.** I said that having more threads than CPUs made it much slower. I had forgotten that every thread also brings a million more increments. One increment costs 68 and 54 ns with 8 threads, and 65 and 49 ns with 100.
- **Checksums.** I said Fletcher was 6 to 8 times slower than XOR, but my times included reading the file. Without the reading, it is 9 to 10 times slower on a 100 MiB file.
- **Pages for `ls`.** I said it needs a cache of 50 to 100 pages to find 95% of its memory references there. Over the whole trace of 865,103 references, 8 pages with LRU are enough.
- **LRU against random eviction.** I said LRU was much better. I measured it on 5,000 made-up references, where 80% go to 20% of the pages. With the 10 pages I had used, LRU finds 31.2% of the references and random eviction finds 29.9%. The gap is wide only with a bigger cache, 83.9% against 74.8% with 40 pages.
- **An asynchronous file server.** I said it served a small file instantly while a big one was being sent. It takes about 10 ms, which is still far better than the 1.7 and 1.2 s of the blocking server. But my polling loop makes it take more than 10 s to send 1 MiB, and the blocking server needs less than 3 ms.
- **Timers.** I said `gettimeofday()` was slow because it is a system call. Here it never enters the kernel. A call takes 24 and 17 ns, and a real system call takes 125 and 88 ns.

The checksums covered two of the nine corrected answers. The other two answers I measured held. A linked list with a lock on every node is slower than one with a single lock, at every thread count from 1 to 16. A hash table with a lock on every bucket is 8 to 9 times faster than one with a single lock, with 16 threads.

## What I still do not know

- I read the TLB limits from where the time jumps. The virtual machine I measured in has no hardware counters that could confirm them.
- The original TLB program also gets slower after 256 pages, and the new version does not until after 1,024. So the TLB does not explain that rise either, but I have not tested what does.
- With 8 threads, the new counter still takes 1.4 times as long as with one thread in run 1, and 1.9 times in run 2. I have not looked for the reason.
- All of this is one laptop with an Intel Core Ultra 9 185H, running Linux in a virtual machine while other programs were open. Run 1 was slower and noisier than run 2, so I compare numbers only within a run. Your CPU will have other limits.

## How I would check an answer now

Both mistakes came with a graph of the expected shape and a reason that sounded right, and I stopped there. These are the checks that found them:

- **Measure the baseline.** Before you say what the remaining time is, time that part alone. One run with a single thread would have shown that the loop was not the cause.
- **Look between the points.** Doubling is good for finding the area of a jump. Then measure every step inside it.
- **Ask what else changed.** More pages also meant more lines in one cache set. Change only one of the two, and decide beforehand which result would prove you wrong.

Every result, the programs, and the code that draws the original graphs are in [the remeasuring folder](https://github.com/evilryo0309/ostep-homework/tree/a43d9e31524f4e86c4ad960e8897a55feb6c7db7/remeasure), with [a table of every median](https://github.com/evilryo0309/ostep-homework/blob/a43d9e31524f4e86c4ad960e8897a55feb6c7db7/remeasure/results.md). The old answers are still there, each with its correction below it, for example [the TLB](https://github.com/evilryo0309/ostep-homework/blob/a43d9e31524f4e86c4ad960e8897a55feb6c7db7/vm-tlbs/hw/questions.md) and [the counters](https://github.com/evilryo0309/ostep-homework/blob/a43d9e31524f4e86c4ad960e8897a55feb6c7db7/threads-locks-usage/hw/questions.md).

The book and [its homework](https://github.com/remzi-arpacidusseau/ostep-homework) are by Remzi H. Arpaci-Dusseau and Andrea C. Arpaci-Dusseau. The book is free to read online.
