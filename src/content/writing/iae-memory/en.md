---
title: Drawing less of the map barely saved any memory
summary: The iae map used too much memory on an integrated GPU. I guessed that it drew too much, and I was wrong. It went over the limit because it kept up to 128 copies of the same font image.
found: It went over the limit because it kept up to 128 copies of the same font image.
---

iae draws code as a map you can zoom. Before I built the real version, I wanted to know one thing. Could web technology draw a very large codebase without running out of memory?

I wrote a generator that makes up a company. It has 1 million files and about 100 million lines, and a program produced every file name and size. I also wrote the limits down before I measured anything. The view could use at most 1,536 MB of memory, and the GPU at most 1,024 MB.

My laptop has two GPUs. The separate one, an RTX 4070, passed. The integrated one, an Intel Arc, stood in for weaker laptops, and it failed. There the view used 2,033 MB and the GPU used 1,285 MB.

## My first guess was that it drew too much

The map holds a lot of things, so drawing fewer of them should save memory. I merged regions that were too small into the level above and stopped drawing them on their own. With the map zoomed all the way out, each frame went from 73,879 regions to 6,531, which is 91% fewer.

Memory fell by only 7%, and both numbers were still over their limits.

My plan had one option left, which was to give up web technology and write a native renderer. I estimated several weeks of work. For the time being, I recorded the test as failed.

## The breakdown pointed at the font

Before rewriting anything, I split the GPU memory into its parts.

The map is cut into tiles, and it keeps up to 128 tiles you have already seen. Each tile has names on it, and the letters come from one font image. That was the problem. Every tile stored its own identical copy of the font image, so there could be 128 copies.

This also explains why my first guess was wrong. However few regions I drew, there were just as many tiles, and so just as many copies of the font image.

The drawing library counted 1.3 MB for each copy. When I compared memory before and after the fix, each copy I removed had saved about 4 MB on the Intel Arc, three times what the library counted. The extra memory is outside what the library counts, and I did not look into why there is so much of it. The numbers from the library alone would have made the problem look smaller than it was.

## One copy shared by every tile

The fix was a single change. All tiles now share one font image. I compared the opening map on the Intel Arc, and every pixel was the same as before.

| Highest value on the Intel Arc | View (MB) | GPU (MB) |
| --- | --- | --- |
| At first | 2,033 | 1,285 |
| Drawing far fewer regions | 1,891 | 1,199 |
| Sharing one font image | 1,333 | 668 |
| Limit | 1,536 | 1,024 |

Both GPUs passed, and I did not have to rewrite the renderer.

I tried three more fixes, among them keeping fewer tiles and turning off edge smoothing. With all of them, memory fell to 972 MB and 433 MB. But the edges on the map became jagged, and places you went back to had to load again. The map already passed, so I left them out.

The margin is small. By the strictest way of counting, the view used 1,527 MB, only 9 MB under the limit. I also measured on just one Windows laptop.

## What is still there today

These numbers belong to the flat map I had at the time. In December 2026 I removed that map and its tiles. The star chart and the tilted map took its place. Neither has had its memory measured in the same way, so 1,333 MB is not what iae uses today.

Two decisions remain. iae still draws its map with web technology, and the names still share a font image.

I nearly lost the second one. After I removed the old map, I added a test that counts how many copies of a font image the GPU holds. The answer should be 1. The star chart had 6, and the tilted map had 2. The new maps stored another copy whenever new characters appeared, and some of the text never used the shared image at all. I fixed both and kept the test. If a second copy ever comes back, the test fails.

## What I learned

My first guess sounded reasonable, so I acted on it before I asked where the memory was going. Next time I will break the memory down first and then decide what to change.

I also learned that writing a decision down does not keep it true. I decided to share one image in October. In December a test counted the copies, and only then did I find out that the decision no longer held.
