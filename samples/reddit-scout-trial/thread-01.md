# Nightly job works by hand but not from cron

(Invented sample data. No real person, post or community.)

- Subreddit: r/trial_scripting
- Posted: 2026-12-14
- Permalink: https://www.reddit.com/r/trial_scripting/comments/trial001/nightly_job_runs_by_hand_not_from_cron/
- Author: u/sample_heron
- Status: open, all comments shown below

## Post

My backup script works when I run it in a terminal. From cron it does nothing and I see no output.

## Replies

- u/sample_otter (2026-12-14): Cron has a much smaller PATH. Log `env` from inside the job and compare it with your shell, or use full paths.
  - u/sample_heron (2026-12-15): That was it. The archive tool was not on cron's PATH. Full path fixed it, it ran last night. Solved, thank you!
