# Voidcaster development

- Keep the science-fiction setting and cosmic horror. The core is a tactical deckbuilding roguelite.
- Preserve seeded gameplay. Presentation randomness must never change combat results.
- Card descriptions, previews and execution must agree. Never hide a cost or hostile modifier.
- Run state changes update refs before persistence. Resume must preserve cards, RNG and pending enemy actions.
- Add mechanics as typed content/rules; bound triggered effects and particle counts.
- Validate changes with typecheck, content validation, engine regression tests and targeted simulations. Inspect UI changes in a real browser at desktop and mobile widths.
- Keep diagnostics development-only. Do not publish or add remote services without a user request.
- Document product decisions, save compatibility and known limitations in docs. Commit logical, recoverable milestones.
