# Server disk says 95% full but folder sizes only add up to half

(Invented sample data. No real person, post or community.)

- Subreddit: r/trial_selfhosting
- Posted: 2026-12-19
- Permalink: https://www.reddit.com/r/trial_selfhosting/comments/trial007/disk_full_but_cannot_find_what/
- Author: u/sample_ibis
- Status: open, all comments shown below

## Post

`df` shows the root disk at 95%. Adding up the top level folders with `du` gives about half of that. I deleted a huge old log file yesterday and the number did not move.

## Replies

- u/sample_crane (2026-12-19): Run du again as root, you may be missing folders.
  - u/sample_ibis (2026-12-20): I did run it with sudo. Same totals.
