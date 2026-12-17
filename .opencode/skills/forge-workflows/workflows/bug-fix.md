# Bug Fix Workflow

1. `repo-analysis` to map the failing code path.
2. `debugging` to reproduce and prove the root cause.
3. `testing` to add a regression test that fails before the patch.
4. `implementation` to apply the smallest root-cause fix.
5. `verification` to rerun the reproducer and relevant suite.

**Exit condition:** regression test passes and the original symptom is no longer reproducible in the tested environment.
