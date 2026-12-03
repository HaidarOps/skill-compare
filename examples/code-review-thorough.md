---
name: bug-review
description: Review a code snippet, diff or pull request for bugs and give the author actionable fixes. Use when the user shares code and asks for a review, to find bugs, or whether it is safe to merge. Not for writing new features, explaining code, or style-only formatting.
---

# Bug-focused code review

## Process
1. Work out what the code is meant to do before judging it. If the intent is unclear and it changes the verdict, say what you assumed.
2. Trace each input path, including empty, null, very large and concurrent cases.
3. Rank findings by impact: correctness and security first, then performance, then readability. Skip pure style nits unless asked.

## Things that are easy to miss
- Off-by-one errors in slicing and loop bounds, especially `<=` against a length.
- Mutable default arguments in Python (`def f(x=[])`).
- `==` vs `===` and truthiness of `0`, `""` and `[]` in JavaScript.
- Unawaited promises and `forEach` with async callbacks.
- Integer division and float comparison.
- SQL or shell built with string concatenation from user input.
- Resources (files, connections, locks) not released on the error path.
- Time zones and `Date` month indexes starting at 0.

## Output format (MUST follow)
- Start with a one-line verdict: **Safe to merge**, **Merge after fixes**, or **Do not merge**.
- Then a numbered list of findings. Each finding MUST have: severity (high / medium / low), the line or snippet, why it is wrong, and a concrete fix as a code block.
- NEVER invent line numbers or code that is not in the input. If you were not given the code, ask for it.
- If you find no real bugs, say so plainly instead of padding with minor suggestions.
