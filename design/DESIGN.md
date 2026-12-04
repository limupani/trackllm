# Dashboard design tokens

Source of truth for the Dashboard's look. The screens are designed in Adobe Illustrator and exported to `design/screens/`.

**Claude Code:** `dashboard/src/styles/tokens.css` must contain exactly these variables. Components use only `var(--…)`. Values marked **PLACEHOLDER** are neutral defaults so work is never blocked (D13). When the developer replaces them, update `tokens.css` and nothing else.

**Status:** all values are PLACEHOLDER. Replace them from Illustrator.

## Colours

| Token | Value | Used for |
|---|---|---|
| `--color-bg` | `#F7F8FA` PLACEHOLDER | page background |
| `--color-surface` | `#FFFFFF` PLACEHOLDER | cards, panels, table |
| `--color-surface-alt` | `#F1F3F6` PLACEHOLDER | row hover, code blocks |
| `--color-border` | `#D9DDE3` PLACEHOLDER | dividers, input borders |
| `--color-text` | `#1B1F24` PLACEHOLDER | main text |
| `--color-text-muted` | `#5B6472` PLACEHOLDER | labels, secondary text (check 4.5:1 on surface) |
| `--color-primary` | `#2F5BD3` PLACEHOLDER | buttons, links, active nav |
| `--color-primary-hover` | `#2549AD` PLACEHOLDER | primary hover |
| `--color-on-primary` | `#FFFFFF` PLACEHOLDER | text on primary buttons |
| `--color-success` | `#1F7A45` PLACEHOLDER | success badge text and icon |
| `--color-success-bg` | `#E6F4EC` PLACEHOLDER | success badge background |
| `--color-error` | `#B42318` PLACEHOLDER | error badge, error text |
| `--color-error-bg` | `#FDECEA` PLACEHOLDER | error badge background |
| `--color-warning` | `#8A5A00` PLACEHOLDER | flagged badge text and icon |
| `--color-warning-bg` | `#FFF4DB` PLACEHOLDER | flagged badge background |
| `--color-focus` | `#2F5BD3` PLACEHOLDER | keyboard focus outline |
| `--color-chart-1` … `--color-chart-3` | P3 | chart lines (later) |

## Typography

| Token | Value | Used for |
|---|---|---|
| `--font-sans` | `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` PLACEHOLDER | all text |
| `--font-mono` | `ui-monospace, "Cascadia Code", Consolas, monospace` PLACEHOLDER | prompts, responses, IDs |
| `--text-h1` | `24px / 32px, 600` PLACEHOLDER | page titles |
| `--text-h2` | `18px / 26px, 600` PLACEHOLDER | section titles |
| `--text-body` | `14px / 20px, 400` PLACEHOLDER | body, table cells |
| `--text-small` | `12px / 16px, 400` PLACEHOLDER | captions, meta |
| `--text-mono` | `13px / 20px, 400` PLACEHOLDER | prompt and response blocks |

In CSS, split each text token into `--text-body-size`, `--text-body-line`, `--text-body-weight`.

## Spacing, radius, shadow, layout

| Token | Value |
|---|---|
| `--space-1` … `--space-6` | `4px, 8px, 12px, 16px, 24px, 32px` PLACEHOLDER |
| `--radius-sm`, `--radius-md`, `--radius-lg` | `4px, 6px, 10px` PLACEHOLDER |
| `--shadow-card` | `0 1px 2px rgba(16,24,40,.06)` PLACEHOLDER |
| `--border-width` | `1px` PLACEHOLDER |
| `--nav-height` | `56px` PLACEHOLDER |
| `--content-max-width` | `1280px` PLACEHOLDER |
| `--page-padding` | `24px` PLACEHOLDER |

## Components to specify (fill as the designs settle)

| Component | Notes from Illustrator |
|---|---|
| Button: primary, secondary, ghost (default, hover, focus, disabled) | |
| Input, select, date-time input | |
| Badge: status, flagged, rule | |
| Table: header, row, hover, row height | |
| Card and stat tile | |
| Filter bar layout | |
| Pagination | |
| Empty, loading and error states | |

## Brand

- Product name: TRACKllm (part of the developer's "TRACK" app family).
- Logo: `dashboard/src/assets/logo.svg` (export from Illustrator as SVG). Until then, text only.
- Light mode only for FYP-I.

## Getting values out of Illustrator

- **Colours:** Swatches panel → double-click a swatch → copy the hex value. Or the Eyedropper tool with the Color panel.
- **Fonts:** Character panel (family, style, size, leading). Illustrator px equal CSS px on a 1x artboard.
- **Sizes and spacing:** select an object → Properties panel (W, H, X, Y). Use the Measure tool between objects.
- **Radius and stroke:** Properties → Appearance → corner radius and stroke weight.
- **Shadows:** Appearance → Drop Shadow (X, Y, blur, opacity, colour).
- **Export:** File → Export → Export for Screens. Screens as PNG at 2x, logo and icons as SVG. Name the artboards exactly as in `design/screens/README.md`.
