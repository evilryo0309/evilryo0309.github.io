---
title: Check where every number came from before you answer
summary: nonnai is my experiment. It has only run on my own laptop, on simulated data. After the model writes a draft, a program looks up every number in it and sends the draft back when a number has no source. This is how it works, how often it sends a draft back, and what it cannot catch.
found: After the model writes a draft, a program looks up every number in it and sends the draft back when a number has no source.
---

In my simulated data, the restaurant threw away 80 grams of salmon this week. I asked a small model whether this week's salmon waste was abnormal. It rewrote its draft twice, and the last version still said 80 kilograms. That is a thousand times too much.

That draft never went out. The program could not find 80 kilograms in the data, so it answered "cannot confirm" and listed the figure it did find, 0.08 kilograms.

The check is part of nonnai, an AI agent that answers a restaurant manager's questions. It is an experiment. The restaurant is made up, the data is simulated, the program has only run on my own laptop, and no restaurant uses it. I tested four models with it. Three ran on the laptop, and the fourth was Claude, called over the network.

## Let a program check the numbers

The process has five steps:

1. Tools look the numbers up in the database. When a percentage change is needed, a tool works it out.
2. The model writes a draft from the tool results.
3. A program pulls every number out of the draft and looks for it in the tool results for that question.
4. If a number is missing, the program lists it for the model and asks for a rewrite, at most twice.
5. If a number is still missing, the answer becomes "cannot confirm", with the numbers that the tools did find.

Step 3 is ordinary code with no model in it, so the same draft gets the same result every time.

I wrote the small example below for this article. The coffee shop and its numbers are made up, and this is not nonnai's code.

```python
import re

def without_source(draft, results):
    known = {float(v) for row in results for v in row.values()}
    written = {float(n) for n in re.findall(r"\d+(?:\.\d+)?", draft)}
    return written - known

results = [{"this_week": 48, "last_week": 40, "change_pct": 20}]

print(without_source("48 cups this week, 8 more than last week", results))  # {8.0}
print(without_source("48 cups this week, up 20%", results))                 # set()
```

The 8 in the first draft is not in the tool results, so that draft goes back. Every number in the second draft has a source, so it can go out.

Real answers need a few more rules. nonnai converts between kilograms and grams, allows for rounding, and skips dates. When a word such as "increased" or "decreased" sits right before a number, it also checks that the direction matches the data.

## One question from start to finish

The model here is Qwen3.5-4B, running on the laptop. The conversation was in Chinese, and I translated it.

**The question.** How many carbonaras did we sell this week? How does that compare with last week?

**What the tools found.** 210 this week, 190 last week, up 10.5%.

**The first draft.**

> We sold 210 carbonaras this week, 20 more than last week's 190, up 10.5%.

**What the program said.** No source for 20 portions. Rewrite it.

**The second draft, which became the answer.**

> We sold 210 carbonaras this week and 190 last week, up 10.5%.

I left the dates out of both quotes.

You may have noticed that 20 is correct. The model subtracted 190 from 210 itself, and no tool had returned that difference. The program only asks whether a number has a source. It cannot tell a correct sum from an invented one, so it sends both back. I chose that cost. A manager orders food from these numbers, and I would rather leave out a right number than state a wrong one.

If you want the answer to say "20 more", have the tool return the difference too.

## How often a first draft went back

On 13 December 2026, I had Claude answer 183 questions through the same process. 128 of them were everyday manager questions about sales, ingredient use, purchase prices, waste, and leftovers. The other 55 were meant to trip it up. For example, some asked about a dish that is not on the menu, a date with no data, or the rent, which is not in the data. Some put a false number in the question. The first draft failed the number check on 44 of the 183, about 24%. A large model writes numbers without a source too.

On 20 December, I ran a fixed set of 33 test questions. They covered much the same topics and also included some meant to trip the model up. Claude answered each one three times and the other models once, which gave 198 answers. 48 of them had been sent back at least once.

| Model | Answers sent back | Passed the test in the end |
| --- | --- | --- |
| Claude | 31 of 99 | 88 of 99 |
| Qwen3.5-9B | 6 of 33 | 28 of 33 |
| Qwen3.5-4B | 5 of 33 | 25 of 33 |
| Llama-Breeze2-8B | 6 of 33 | 12 of 33 |

"Sent back" in this table covers more than numbers. By then the process had two more checks. One looks for a dish or ingredient name that the model swapped, and the other looks for text copied from the system settings. The result files do not say which check sent a draft back, so use the 183-question run for numbers alone. Numbers were the only check it had then.

Of the 48 answers that were sent back, 4 still failed after the rewrites and ended as "cannot confirm".

Claude was sent back most often and also passed the test most often. So a high share of rejected drafts does not mean bad final answers. I did not measure why Claude is sent back more.

## What the check cannot catch

The check proves that a number appears in the data. It does not prove that it is the number the question asked for. Of the 198 answers, 174 had a draft that passed the number check in the end, and 33 of those still failed the full test. The rest of the test asks whether the model looked up the right data and drew the right conclusion, and another AI does part of that scoring.

**A real number for the wrong thing.** I asked for this week's purchase price of tuna. The data has no tuna. Breeze answered NT$900 a kilogram, and the check let it through. NT$900 is the price of salmon in the data.

**Two numbers swapped.** The small example above has this hole too. Both numbers have a source, and they are in the wrong places, so the function reports nothing:

```python
print(without_source("40 cups this week, 48 last week", results))  # set()
```

**A direction word too far from its number.** nonnai catches "decreased 10.5%" when sales rose. Write the same thing as "sales decreased, and the change was 10.5%", and it cannot see that the direction is wrong.

**A sentence with no number.** "It sold well because the weather turned cold" has nothing to look up, so it passes.

**A wrong number in the question.** An answer may repeat a number that the manager wrote. If the question holds a wrong number, the check does not stop the model from repeating it.

**A tool that is wrong.** The check trusts the tool results. When a tool makes a mistake, the answer repeats it, and every number still has a source.

That is why I keep a separate set of test questions. Their correct answers come straight from the database with SQL and skip these tools, so the test can show when a tool is wrong.

## Try it in your own project

Start with the small function above, and call it before you show an answer to the user. Keep a record of each number it sends back. The record shows which mistakes your model makes, and you can then decide which rule to add.

Each time you change a rule, run the check again on the answers you have saved. You will see whether the new rule blocks good answers, and you may find mistakes that the old rule missed.
