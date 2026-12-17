# AI Feature Workflow

1. `brainstorming` and `architecture`: decide whether an LLM is necessary and define trust boundaries.
2. `ai-ml-engineering`: define model contract, evaluation, retrieval, fallback, and monitoring.
3. `security-review`: inspect prompt injection, data access, secret handling, and privacy.
4. `backend-api` and `database-engineering`: enforce server-side authorization and durable state.
5. `testing`: test quality, latency, cost, failure, and access-control boundaries.
6. `verification`: report measured behavior and known limitations.

**Exit condition:** representative evaluation exists, secrets are server-side, access is enforced, and failure modes are handled.
