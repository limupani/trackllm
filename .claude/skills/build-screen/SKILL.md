---
name: build-screen
description: Build or adjust a Dashboard screen from the Illustrator export in design/screens/ using the design tokens. Use for the Dashboard tasks (T12 to T15, T18, T20, T21).
argument-hint: "[design file name, for example 03-trace-list]"
---

Build the Dashboard screen **$ARGUMENTS**.

1. Open the image `design/screens/$ARGUMENTS.png`. If it does not exist, say so and use `docs/UI_SPEC.md` alone. Also read the matching section of `docs/UI_SPEC.md` and the tokens in `design/DESIGN.md`.
2. Describe in 5 lines what you see: layout, components, states shown. Point out anything in the design that differs from `docs/UI_SPEC.md` and ask which wins.
3. Use **only** the CSS variables in `dashboard/src/styles/tokens.css`. Never hard-code a colour, font size or spacing value. If a value is missing, ask the developer to add a token.
4. Build the screen as small function components. Cover every state in `docs/UI_SPEC.md`: loading, empty, error and success.
5. Meet the accessibility rules: text contrast at least 4.5:1, state shown by text or icon as well as colour, labelled form fields, usable by keyboard.
6. Run the Dashboard (`npm run dev:dashboard`) with the server and seed data. Report what you checked. Never claim a pixel match you have not verified.
