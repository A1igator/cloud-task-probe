# Shell loop breaks on filenames with spaces

(Invented sample data. No real person, post or community.)

- Subreddit: r/trial_scripting
- Posted: 2026-12-17
- Permalink: https://www.reddit.com/r/trial_scripting/comments/trial006/loop_breaks_on_filenames_with_spaces/
- Author: u/sample_plover
- Status: open, all comments shown below

## Post

`for f in $(ls *.txt)` splits 'my notes.txt' into two words. How do I loop over the files properly?

## Replies

- u/sample_egret (2026-12-17): Rename the files to have no spaces.
  - u/sample_plover (2026-12-18): I can't, other people create them.
- u/sample_teal (2026-12-20): Do not parse ls. Use `for f in *.txt; do ... "$f" ...; done` and keep the quotes around "$f". Add `[ -e "$f" ] || continue` in case nothing matches.
