---
title: 偏心的排程器
summary: 三個一樣忙的行程搶一顆 CPU。在 Linux 核心裡把其中一個的優先權調得很高，它從 9.4 秒縮短到 3.0 秒。
found: 優先權改變的是誰先做完。
kind: case
work: linux-scheduler
date: '2026-12-23'
---

## 想知道的事

一顆 CPU 同一時間只能跑一個行程。大家一樣忙的時候，Linux 的排程器讓它們輪流，每個分到一樣多。如果在核心裡把其中一個的優先權調得很高，CPU 會變成誰的？其他行程要付出什麼？

## 結果

A、B、C 三個行程做一樣多的計算，在只有一顆 CPU 的虛擬機上跑 Linux 6.8。

<table style="width:100%;max-width:600px;border-collapse:collapse;font-size:16px;line-height:1.5">
<thead><tr><th scope="col" style="padding:10px 14px 10px 0;border-top:1px solid var(--line);text-align:left;vertical-align:top;border-top:0;font-weight:400;font-size:14px;color:var(--soft)">情況</th><th scope="col" style="padding:10px 14px 10px 0;border-top:1px solid var(--line);text-align:left;vertical-align:top;border-top:0;font-weight:400;font-size:14px;color:var(--soft)">C 做完</th><th scope="col" style="padding:10px 14px 10px 0;border-top:1px solid var(--line);text-align:left;vertical-align:top;border-top:0;font-weight:400;font-size:14px;color:var(--soft)">A 和 B 做完</th><th scope="col" style="padding:10px 14px 10px 0;border-top:1px solid var(--line);text-align:left;vertical-align:top;border-top:0;font-weight:400;font-size:14px;color:var(--soft)">C 執行時拿到的 CPU</th></tr></thead>
<tbody>
<tr><th scope="row" style="padding:10px 14px 10px 0;border-top:1px solid var(--line);text-align:left;vertical-align:top;font-weight:400">一視同仁</th><td style="padding:10px 14px 10px 0;border-top:1px solid var(--line);text-align:left;vertical-align:top;white-space:nowrap">9.4 秒</td><td style="padding:10px 14px 10px 0;border-top:1px solid var(--line);text-align:left;vertical-align:top;white-space:nowrap">9.4 秒</td><td style="padding:10px 14px 10px 0;border-top:1px solid var(--line);text-align:left;vertical-align:top;white-space:nowrap">33.3%</td></tr>
<tr><th scope="row" style="padding:10px 14px 10px 0;border-top:1px solid var(--line);text-align:left;vertical-align:top;font-weight:400">偏心 C</th><td style="padding:10px 14px 10px 0;border-top:1px solid var(--line);text-align:left;vertical-align:top;white-space:nowrap">3.0 秒</td><td style="padding:10px 14px 10px 0;border-top:1px solid var(--line);text-align:left;vertical-align:top;white-space:nowrap">9.4 秒</td><td style="padding:10px 14px 10px 0;border-top:1px solid var(--line);text-align:left;vertical-align:top;white-space:nowrap">99.9%</td></tr>
</tbody>
</table>

秒數來自同一次錄下來的執行。兩種情況後來又各跑三次，C 平均從 9.1 秒縮短到 2.9 秒。CPU 的比例來自下面時間軸的那次執行。

## 誰在什麼時候拿到 CPU

<figure>
<div role="img" aria-label="時間軸，三個行程同時起跑。一視同仁時，A、B、C 從頭到尾各拿到大約三分之一的 CPU，分別在 2.68、2.67、2.69 秒做完。偏心 C 時，C 獨佔 CPU，0.88 秒就做完；A 和 B 在那之前完全沒有輪到，之後各拿一半，在 2.69 和 2.73 秒做完。" style="max-width:600px">
<p style="margin-top:0px;font-size:16px">一視同仁</p>
<div style="display:flex;justify-content:space-between;margin-top:8px;font-size:14px;line-height:1.5"><span>行程 A</span><span>2.68 秒做完</span></div><svg viewBox="0 0 70 100" preserveAspectRatio="none" width="100%" height="34" style="display:block;background:oklch(0.23 0.03 var(--h))"><path d="M0 100V65H1V66H2V67H3H4H5V65H6V69H7V67H8V66H9V65H10V68H11V67H12V65H13V69H14V65H15V68H16V66H17H18H19V68H20H21V64H22V68H23V67H24H25V66H26V67H27H28V68H29V64H30V66H31V68H32V66H33V68H34V66H35V67H36V66H37V68H38V65H39V68H40H41V66H42H43H44V68H45V65H46V68H47V67H48H49H50H51V65H52V67H53V65H54V68H55V65H56V69H57V66H58V68H59V66H60V67H61H62V65H63V67H64H65H66V68H67V100H68H69H70V100Z" style="fill:var(--soft)"/></svg>
<div style="display:flex;justify-content:space-between;margin-top:8px;font-size:14px;line-height:1.5"><span>行程 B</span><span>2.67 秒做完</span></div><svg viewBox="0 0 70 100" preserveAspectRatio="none" width="100%" height="34" style="display:block;background:oklch(0.23 0.03 var(--h))"><path d="M0 100V66H1H2H3H4H5V68H6V65H7V67H8H9H10V65H11V68H12H13V64H14V69H15V67H16V66H17H18H19H20V65H21V70H22V66H23V67H24V65H25V67H26H27V65H28V66H29V68H30H31V66H32H33V67H34H35V66H36H37H38V68H39V66H40V64H41V68H42H43H44V66H45V67H46V66H47H48V65H49V67H50V69H51V65H52V67H53H54V66H55V68H56V66H57V67H58V66H59V67H60V65H61V69H62V67H63V65H64V68H65V66H66V86H67V100H68H69H70V100Z" style="fill:var(--soft)"/></svg>
<div style="display:flex;justify-content:space-between;margin-top:8px;font-size:14px;line-height:1.5"><span>行程 C</span><span>2.69 秒做完</span></div><svg viewBox="0 0 70 100" preserveAspectRatio="none" width="100%" height="34" style="display:block;background:oklch(0.23 0.03 var(--h))"><path d="M0 100V70H1V69H2V67H3V66H4V67H5H6V66H7H8V67H9H10H11V66H12V67H13V68H14V66H15V65H16V68H17V67H18V68H19V66H20H21H22H23H24V68H25V67H26V66H27V68H28V66H29V68H30V66H31H32V68H33V65H34V67H35V68H36H37V66H38V67H39V66H40V67H41V66H42V67H43H44V66H45V68H46V66H47H48V68H49V66H50V64H51V70H52V65H53V68H54V65H55V68H56V65H57V67H58V66H59V67H60V68H61V64H62V69H63V68H64V66H65V67H66V72H67V83H68V100H69H70V100Z" style="fill:var(--tint)"/></svg>
<p style="margin-top:26px;font-size:16px">偏心 C</p>
<div style="display:flex;justify-content:space-between;margin-top:8px;font-size:14px;line-height:1.5"><span>行程 A</span><span>2.69 秒做完</span></div><svg viewBox="0 0 70 100" preserveAspectRatio="none" width="100%" height="34" style="display:block;background:oklch(0.23 0.03 var(--h))"><path d="M0 100V100H1H2H3H4H5H6H7H8H9H10H11H12H13H14H15H16H17H18H19H20H21H22V53H23V49H24V51H25V48H26V51H27V52H28V49H29V50H30H31V48H32V52H33V49H34V50H35H36V51H37V47H38V49H39H40V51H41V50H42V47H43V52H44V51H45V49H46V50H47H48V51H49V50H50H51H52H53H54V51H55V49H56V51H57V50H58V49H59V50H60V51H61V49H62V51H63V48H64V51H65V50H66V51H67V82H68V100H69H70V100Z" style="fill:var(--soft)"/></svg>
<div style="display:flex;justify-content:space-between;margin-top:8px;font-size:14px;line-height:1.5"><span>行程 B</span><span>2.73 秒做完</span></div><svg viewBox="0 0 70 100" preserveAspectRatio="none" width="100%" height="34" style="display:block;background:oklch(0.23 0.03 var(--h))"><path d="M0 100V100H1H2H3H4H5H6H7H8H9H10H11H12H13H14H15H16H17H18H19H20H21H22V52H23V51H24V50H25V52H26V49H27V48H28V51H29V50H30H31V52H32V48H33V51H34V50H35H36V49H37V53H38V51H39H40V49H41V50H42V53H43V48H44V49H45V51H46V50H47H48H49H50H51H52H53H54V49H55V51H56V49H57V50H58V51H59V50H60V49H61V51H62V49H63V52H64V50H65H66V49H67V48H68V83H69V100H70V100Z" style="fill:var(--soft)"/></svg>
<div style="display:flex;justify-content:space-between;margin-top:8px;font-size:14px;line-height:1.5"><span>行程 C</span><span>0.88 秒做完</span></div><svg viewBox="0 0 70 100" preserveAspectRatio="none" width="100%" height="34" style="display:block;background:oklch(0.23 0.03 var(--h))"><path d="M0 100V0H1H2H3H4H5V1H6V0H7H8H9H10H11H12H13H14H15H16H17H18H19H20H21H22V95H23V100H24H25H26H27H28H29H30H31H32H33H34H35H36H37H38H39H40H41H42H43H44H45H46H47H48H49H50H51H52H53H54H55H56H57H58H59H60H61H62H63H64H65H66H67H68H69H70V100Z" style="fill:var(--tint)"/></svg>
<div style="position:relative;height:22px;margin-top:6px;font-size:13px;line-height:18px;color:var(--soft)"><span style="position:absolute;left:0.00%;border-left:1px solid var(--soft);padding-left:5px">0 秒</span><span style="position:absolute;left:35.71%;border-left:1px solid var(--soft);padding-left:5px">1</span><span style="position:absolute;left:71.43%;border-left:1px solid var(--soft);padding-left:5px">2</span></div>
</div>
<figcaption style="margin-top:12px;color:var(--soft)">色塊的高度是那一刻拿到多少 CPU，滿格就是獨佔。資料來自核心自己記下的每一次切換。這次的工作量比表格裡的小，所以秒數比較短。</figcaption>
</figure>

一視同仁時，每個行程輪到大約 900 次，每次大約千分之一秒，所以看起來像同時在跑。偏心 C 時，C 只分 4 次就跑完，A 和 B 在前 0.88 秒完全沒有輪到。

電腦沒有因此變快。全部做完的時間幾乎一樣，是 2.69 秒和 2.73 秒。優先權改變的是誰先做完，代價是 A 和 B 得先等 C。
