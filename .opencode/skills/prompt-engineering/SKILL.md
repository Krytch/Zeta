---
name: prompt-engineering
description: "Use when designing, improving, or debugging prompts and structured instructions for coding agents or LLM-powered features."
---

# Prompt Engineering

## Procedure
1. Define the task, target model/agent, context available, and expected output.
2. Separate hard constraints, preferences, examples, and optional suggestions.
3. Specify trigger conditions and explicit non-trigger conditions for reusable skills.
4. Define input schema, output schema, process, quality gates, and failure behavior.
5. Include examples only when they disambiguate behavior.
6. Remove contradictions, vague superlatives, and repeated instructions.
7. Test against representative normal, edge, ambiguous, and adversarial inputs.
8. Evaluate outputs against a rubric; revise the smallest failing part.

## Guardrails
Do not assume a longer prompt is better. Do not instruct an agent to claim tool access or verification it does not have.
