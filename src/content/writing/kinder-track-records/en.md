---
title: How a school app with no server protects its records
summary: This kindergarten roll-call app has no server of its own. Someone with the skills can skip its screens and send requests straight to the database. This page says what they would try, and what stops them.
found: The access rules at the database are what decide.
---

## I attack it first

The app is a web page, and its code goes to every device that opens it. A button missing from the screen does not mean that nobody can do what the button does. Anyone can write a small program that sends requests straight to the database.

I have 419 tests that do exactly this. They never open the app. They talk to the database directly, and check that it refuses what it should refuse and still accepts what it should accept. Here are eight of the attacks.

### Someone who was never invited signs in

With their own Google account, they learn only that they are not on the list. They cannot read the staff list, the school settings or a class, and they cannot add themselves to the list.

### A teacher has left, but is still signed in

The office turns the account off and does not have to wait for a sign-out. The database checks the account again on every request, so it refuses the next one.

### A teacher wants to see another class

She cannot read the other class\'s children, today\'s marks or the history of changes. If she leaves the class out of the request to get everything at once, the database refuses that too.

### A teacher tries to join the office staff

Only the office can change who has access. The database refuses a teacher who edits her own role, and a person whose account is off cannot turn it back on.

### A teacher wants to change yesterday\'s roll call

Teachers can mark only today. The server\'s time decides which day is today, so changing the tablet\'s clock does nothing. If yesterday\'s mark is wrong, she can use the app to ask the office to fix it.

### Someone marks under another name, or picks the time

The name on a mark must be the person signed in, and the time must be the server\'s. With anything else, nothing is saved.

### Someone changes a mark and wants no trace

Every mark is saved together with a line of history that says who changed what, to what, and when. Without that line, the mark is not saved either. Nobody can delete a mark or its history, and that includes the office.

### Someone adds a photo without the parents\' consent

Even the office cannot do it. When parents withdraw consent, the photo has to go in the same save, or the database refuses that save.

## Two ways in, one gate

The app has checks too, but they are there to tell a teacher early that she pressed the wrong thing. The access rules at the database are what decide. Google hosts the database and the rules are part of it, so a person who skips the app still meets them.

<figure class="routes">
<div class="routes-map">
<p class="routes-who">Teachers and office staff</p>
<p class="routes-who">Someone who skips the app</p>
<p class="routes-app"><strong>The app</strong> checks once, to point out a slip early</p>
<div class="routes-gate"><strong>The access rules at the database</strong><span>Who are you? Is your account still on? Is this your class? Is it today? Did the history line come along?</span></div>
<p class="routes-end"><strong>Every answer is right</strong> The mark and its history are saved together</p>
<p class="routes-end"><strong>One answer is wrong</strong> Refused, and the data stays as it was</p>
</div>
<figcaption>Saving one mark, as an example. Both ways lead to the same gate.</figcaption>
</figure>

## Take a protection away, and a test must fail

A set of tests can also pass because it is not looking. So in a scratch copy I took away one protection at a time and ran the tests that go with it.

I tried nine. For eight of them, tests failed as soon as the protection was gone. Without \"teachers can mark only today\", for example, 3 tests failed.

The ninth was \"the time must be the server\'s\". The tests still passed without it, because two places check the time, and the one that was left still refused the attack. When I took both away, a test failed.

## The numbers, and what they leave out

These are from a fresh run on my computer on 2026-12-23. Everything passed.

- 419 tests send requests straight to the database. Of these, 148 are about colour themes and personal settings, not about the children.
- Another 396 tests make the app\'s own code read and write the database. Together that is 815 tests. They all use a local copy of the database service, with the app\'s real access rules and made-up data.
- 2,287 tests need no database, and their coverage is 100%.

That 100% leaves out an important part. Of the 152 source files, 19 are not counted. The 396 tests above run 13 of those, the ones that talk to the database. The other 6 either need a real browser, for signing in, shrinking a photo or downloading a file, or only connect the parts to each other.

Coverage does not count the access rules either, because they are not written in TypeScript. So the 100% cannot tell you whether the children\'s records are safe. The 419 tests can, together with the experiment above.

## Why there is no server, and what that costs

The school pays no hosting bill for this app, and I have no server to update and look after. This is the price.

- **Each rule is written twice.** One copy is in the app and one is at the database. So 17 sets of behaviour tests run two times, once on a stand-in that lives in memory and once on the local database with the real rules. If the two give different results for one of those behaviours, a test fails.
- **The rules cannot check everything.** They cannot compare one child with the rest of the class, so only the app stops two children in a class from sharing a seat number. Getting around that makes the data untidy, but it shows nobody anything new.
- **It trusts the person who is signed in.** Someone who picks up a teacher\'s signed-in tablet can do what that teacher can do. The history records which account made a change, but it cannot say who was holding the tablet.
