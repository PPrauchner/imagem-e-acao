# Issue tracker: GitHub

Issues and PRDs for this repo live as GitHub issues. Use the `gh` CLI for all operations.

## Conventions

- **Create an issue**: `MSYS_NO_PATHCONV=1 gh issue create --title "..." --body "..."`. Use a heredoc for multi-line bodies. The prefix is required in Git Bash on Windows, where a title or body starting with `/` (e.g. `/triage …`) is rewritten into a Windows path (`C:/Program Files/Git/triage …`); it is harmless elsewhere. Same for any `gh issue edit --title`.
- **Read an issue**: `bash "${ARK_HOME:-.claude}/scripts/trusted-issue.sh" <number>` — the issue as JSON (`number`, `title`, `body`, `comments`), keeping only the comments whose author has write access to the repo; one line on stderr says how many it dropped. Fetch labels apart with `gh issue view <number> --json labels` when needed.
- **List issues**: `gh issue list --state open --json number,title,body,labels --jq '[.[] | {number, title, body, labels: [.labels[].name]}]'` with appropriate `--label` and `--state` filters. No comments here: read them per issue, as in **Read an issue**.
- **Comment on an issue**: `gh issue comment <number> --body "..."`
- **Apply / remove labels**: `gh issue edit <number> --add-label "..."` / `--remove-label "..."`
- **Close**: `gh issue close <number> --comment "..."`

Infer the repo from `git remote -v` — `gh` does this automatically when run inside a clone.

## When a skill says "publish to the issue tracker"

Create a GitHub issue.

## When a skill says "fetch the relevant ticket"

Run `bash "${ARK_HOME:-.claude}/scripts/trusted-issue.sh" <number>`, as in **Read an issue**.
