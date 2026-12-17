---
name: accessibility
description: "Use when building or auditing accessible web interfaces, keyboard interaction, semantic structure, and assistive-technology support."
---

# Accessibility Engineering

## Procedure
1. Use semantic elements and a logical heading structure.
2. Ensure every control has an accessible name, role, state, and keyboard behavior.
3. Maintain visible focus and predictable focus order.
4. Support keyboard-only operation and avoid keyboard traps.
5. Provide labels, instructions, and useful validation errors for forms.
6. Use sufficient contrast and do not communicate status by color alone.
7. Add text alternatives for meaningful images and captions/transcripts where relevant.
8. Respect reduced motion and user zoom preferences.
9. Test with automated checks plus manual keyboard and screen-reader review.

## Guardrails
Automated scores are not proof of accessibility. Do not add ARIA where native semantics already work.
