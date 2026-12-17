---
name: git-workflow
description: "Use for Git operations, branching, commits, pull requests, conflict resolution, and safe repository hygiene."
---

# Git Workflow

## Procedure
1. Inspect `git status`, current branch, recent commits, and diff before changing history.
2. Preserve user changes. Never reset, clean, checkout-over, or force-push unreviewed work.
3. Use focused commits with imperative, meaningful messages.
4. Keep generated files and secrets out of commits unless explicitly required.
5. Resolve conflicts by understanding both sides and re-running relevant tests.
6. Review staged diff before commit.
7. For PRs, summarize intent, behavior, tests, migrations, risks, and screenshots where useful.
8. Confirm branch and remote before push.

## Guardrails
Ask before destructive history rewrites, deleting branches, force pushing, or discarding uncommitted work.
