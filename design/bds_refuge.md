# Refuge design tokens
> Style name: Refuge (editorial × data journal)
> Created: 2026-12-18 | Version: 2.1 (final, Montserrat) | Updated: 2026-12-19
> Source: the FurGuard & Care site (docs/*.html + docs/elevate.css). Use: web. Mode: light only.
> Previous version (navy/coral/Nunito, v1.0): bds_refuge_prev.md and the *_prev showcase files

## Idea in one line
Ivory paper, white cards, 1px rules. Forest green means trust, selection and money reaching the shelter.
Terracotta means the main action, risk and the one emphasised word of each title. The only dark surface is the security console.

## Brand colours

| Token | HEX | Role |
|------|-----|------|
| forest | #1B4332 | Selected states, money reaching the shelter, positive bars, links |
| forest-hover | #143326 | Hover on forest buttons |
| forest-soft | #E6EEEA | Selection ring, focus halo |
| terracotta | #B34620 | Filled main buttons (white text 5.51:1), eyebrows |
| terracotta-hover | #963818 | Hover on main buttons |
| terracotta-accent | #C2552F | Risk figures, risk bars, active-tab underline (large text / graphics only on ivory: 4.13:1) |
| terracotta-soft | #F9EBE5 | Soft warning backgrounds |
| ochre | #8C6A4A | Third accent (middle credibility card), 4.91:1 on white |

## Surfaces and text

| Token | HEX | Role |
|------|-----|------|
| bg | #F7F4EE | Page (ivory paper) |
| surface | #FFFFFF | Cards, quiz, bill, ledger |
| surface-tint | #EFEAE0 | Pet picture area, hover |
| surface-muted | #EAE4D8 | "How it works" band, footer, status badges |
| border | #DFD9CE | Every 1px rule |
| border-strong | #C9C0B1 | Inputs, outline buttons |
| ink | #181B18 | Headings, figures |
| ink-secondary | #3E403A | Body text (9.57:1 on ivory) |
| ink-muted | #5E5950 | Captions, labels (5.49:1 even on surface-muted) |
| bar track | #E8E2D6 | Empty part of 4px bars |

## Terminal (security console only)

| Token | HEX | Role |
|------|-----|------|
| terminal-bg | #111513 | Console block |
| terminal-surface | #1A201D | Log window |
| terminal-border | #2C3530 | Log border |
| terminal-ink | #E6EAE7 | Text |
| terminal-muted | #9AA39C | Secondary text (6.38:1) |
| terminal-block | #F08A6C | "blocked" lines (6.75:1) |
| terminal-pass | #6FCF97 | Passed lines |

## Typography

| Role | Font | Size / line height |
|------|------|------|
| H1 | Montserrat 700, one italic word in `<em>` set in terracotta | clamp(2rem, 4.6vw, 3.25rem) / 1.12, letter-spacing -0.025em |
| H2 | Montserrat 600 | clamp(1.5rem, 2.8vw, 2rem) / 1.2 |
| H3, legends, card titles | Montserrat 600 | 1.25–1.45rem / 1.25 |
| Body | Montserrat 400 | 15.5px / 1.6, ink-secondary |
| Eyebrow | JetBrains Mono 500, uppercase, 0.08em | 0.72rem, terracotta, no pill |
| Figures (risk, money, KPIs, table numbers) | JetBrains Mono 600, tabular-nums | context size |

Fonts: Google Fonts, Montserrat (400/500/600/700, italic 600/700) and JetBrains Mono (400/500/600). The embeddable widget falls back to Inter or the system font when the host page has not loaded Montserrat.

## Shape, depth, motion

- Radius: 6px (inputs, small), 10px (buttons, small cards), 14px (large cards, console)
- Shadow: one only, `0 1px 2px rgba(24,27,24,.04)`. Depth comes from 1px rules, not shadows.
- Transitions: 180ms ease on colour and border. Dots in the 28% card cascade in (4ms step) only under `prefers-reduced-motion: no-preference`.
- No glass, no backdrop-filter, no gradients except the tester risk meter (forest → #B88A2E → terracotta-accent).

## Components

- **Header**: opaque ivory with a bottom rule; sticky from 768px only. Active tab: 2px terracotta-accent underline. Under 768px: brand on its own line, then a 2×2 grid of bordered tabs, all 4 fully visible.
- **Main button**: terracotta fill, white 600 text, " →" arrow, hover terracotta-hover. Full width on mobile.
- **Secondary button**: white, border-strong outline. **Selected** (aria-pressed): forest fill, white text.
- **Pet card**: white, 1px border, radius 14. Mono file header ("Demo profile · #NN" + tag). Selected: 1.5px forest border + forest-soft ring + forest "SELECTED" tag. Portrait stroke 1.8 (2.8 in the 76px widget).
- **Bars**: 4px, track #E8E2D6, fill terracotta-accent (risk) or forest (money raised).
- **Amounts**: 2×2 grid, equal height (54px), gap 0.65rem; "Other" input full width below.
- **Bill**: label left, mono amount right with no wrapping; sub-labels small ink-muted; net line forest.
- **Ledger**: KPI strip of 4 cells split by 1px rules (2×2 on mobile); flat badges on surface-muted with a status dot (terracotta when > 0); table headers mono uppercase, numbers right-aligned. On phones each row is a labelled record (`data-l`).
- **Security console**: two columns on terminal-bg; log window in terminal-surface; blocked lines in terminal-block.
- **Credibility cards**: on the surface-muted band, white cards with a 3px top accent (forest / ochre / terracotta-accent).

## Accessibility notes
- All body text pairs pass AA; terracotta-accent is kept for large figures and graphics.
- Focus: 2px forest outline, 2px offset. Inputs: forest border + forest-soft 3px halo.
- Touch targets ≥ 44px; `touch-action: manipulation`; skip link kept.
- Tested at 360, 390, 768 and 1280 px: no horizontal scroll, no cut labels.
