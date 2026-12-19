# Refuge design tokens
> Style name: Refuge
> Created: 2026-12-18 | Version: 1.0
> Source: the FurGuard & Care site (docs/*.html + docs/elevate.css). Use: web. Modes: light and dark.

## Brand Colors

| Token | HEX | Role |
|------|-----|------|
| primary | #1F2F57 | Brand navy: headers, selected chips, footer |
| secondary | #2F7D6D | Teal: money reaching the shelter, risk-lowering factors, progress |
| accent | #E8553E | Coral: risk figures, highlights, selection ring |
| accent-600 (action) | #CC3D26 | Coral for filled buttons; white text = 4.9:1 (AA) |

### Tint scales (50 → 900, 500 = base)

| Step | Primary | Secondary | Accent |
|------|---------|-----------|--------|
| 50 | #F4F5F7 | #F5F8F8 | #FEF6F5 |
| 100 | #E4E6EB | #E6EFED | #FCEBE8 |
| 200 | #C5C9D3 | #C9DDD9 | #F9D3CD |
| 300 | #9AA1B3 | #A1C4BD | #F5B2A8 |
| 400 | #626D89 | #6DA499 | #EF8878 |
| 500 | #1F2F57 | #2F7D6D | #E8553E |
| 600 | #1A284A | #286A5D | #CC3D26 |
| 700 | #16213D | #21584C | #A23B2B |
| 800 | #111A30 | #1A453C | #802F22 |
| 900 | #0C1323 | #13322C | #5D2219 |

## Neutrals

| Token | Light | Dark |
|------|-------|------|
| neutral-100 (disabled bg) | #F6F7FB | #1A2030 |
| neutral-300 (border) | #E9EBF1 | #283048 |
| neutral-500 (disabled text) | #8A91A3 | #6F778C |
| neutral-700 (text sub) | #5B6275 | #A9AFC0 |
| neutral-900 (text main) | #1B2030 | #EEF0F6 |

## Semantic (web)

| Token | Light | Dark | Note |
|------|-------|------|------|
| success | #2F7D6D | #5CC2AB | = secondary |
| warning | #B45309 | #F59E0B | |
| error | #C0392B | #F87171 | kept distinct from the coral call to action |
| info | #3B6FD8 | #7AA7FF | |

## Semantic Alias

| Alias | Value | Meaning |
|------|-------|---------|
| interactive | #CC3D26 (accent-600) | Main call to action, as on the site (not the navy) |
| selected | #1F2F57 (primary) | Pressed chips and toggles |
| focus-ring | #E8553E (accent) | 3px outline / 4px soft halo on fields |
| destructive | #C0392B (error) | Accent passes 3:1 on white, but coral already means "act", so a deep red is kept apart |
| positive | #2F7D6D (success) | |
| placeholder | #5B6275 / #A9AFC0 | Text sub |
| disabled-bg | #F6F7FB / #1A2030 | neutral-100 |
| disabled-text | #8A91A3 / #6F778C | neutral-500 |

## Surface / Text / Border

| Token | Light | Dark |
|------|-------|------|
| surface.page | #FFFFFF | #121622 |
| surface.card | #F6F7FB | #1A2030 |
| surface.raised | #FFFFFF + shadow-sm | #121622 + shadow-sm |
| surface.hero | #1F2F57 with coral and teal radial glows | same |
| overlay | rgba(15,23,42,.45) | rgba(0,0,0,.6) |
| text.main | #1B2030 | #EEF0F6 |
| text.sub | #5B6275 | #A9AFC0 |
| text.caption | #5B6275 at 13–14px | #A9AFC0 |
| text.disabled | #8A91A3 | #6F778C |
| text.on-hero | #FFFFFF / #D6DCF0 | same |
| border.strong | #C3C9D8 | #3E4864 |
| border.default | #E9EBF1 | #283048 |
| border.light | #F1F3F7 | #222A3D |

## Typography

- Heading Font: Nunito (800)
- Body Font: Nunito (500, 700 for emphasis)
- Google Fonts URL: https://fonts.googleapis.com/css2?family=Nunito:wght@500;700;800&display=swap
- ※ Web fonts load only online; fallback system-ui, sans-serif
- Numbers that are compared (risk, fees, ledger): `font-variant-numeric: tabular-nums`

| Level | Size | Weight | Line height | Tracking | Sample |
|------|------|------|------|------|------|
| Display | 68px | 800 | 1.02 | -0.03em | 28% |
| H1 | 50px | 800 | 1.05 | -0.03em | Meet the pets most likely to be overlooked |
| H2 | 32px | 800 | 1.1 | -0.02em | Three pets for you |
| H3 | 24px | 700 | 1.2 | -0.02em | Bella |
| H4 | 18px | 700 | 1.3 | 0 | Where your money goes |
| Body | 16px | 500 | 1.55 | 0 | A monthly gift covers Bella's care while she waits. |
| Caption | 13px | 500 | 1.45 | 0 | Demo profiles: pets and names are invented. |
| Kicker | 13px | 800, uppercase | 1.2 | 0.08em | SPONSOR A WAITING PET |

Line heights: tight 1.05 · normal 1.55 · relaxed 1.7

## Named Radius

| Element | Radius |
|------|------|
| badge | 100px (pill; also all buttons and chips) |
| box | 12px (inputs, small tiles) |
| callout | 16px (cards, bill, result panel, quiz card) |
| table | 8px |

## Spacing

- Base unit: 4px (web)
- Component gaps: 8 / 12 / 16 / 20px
- Card padding: 16–24px
- Section padding: 48–80px vertical (`clamp(48px,7vw,80px)`), side `max(5vw,16px)`
- Max content width: 1240px
- Touch targets: min 44px high

## Shadow

Level: sm (navy-tinted, soft)
- sm: `0 1px 2px rgba(15,23,42,.05), 0 2px 8px rgba(31,47,87,.05)` — cards at rest
- md: `0 2px 4px rgba(15,23,42,.05), 0 12px 28px rgba(31,47,87,.10)` — card hover, selected card
- lg: `0 8px 16px rgba(15,23,42,.06), 0 24px 48px rgba(31,47,87,.14)` — floating quiz card
- action: `0 6px 16px rgba(204,61,38,.28)` — coral buttons only
- Dark mode: same levels in black at .35–.45

## Motion

- Colours and borders: 150ms ease-out
- Lift and shadow: 200ms ease-out, cards rise 3px on hover, buttons press 1px
- Respect `prefers-reduced-motion`: no transforms

## Brand Personality
Warm · Trustworthy · Clear
- Warm: coral and rounded pet portraits make the cause feel close and kind.
- Trustworthy: deep navy, exact fees and a public ledger show where every ringgit goes.
- Clear: one main action per section, plain-language reasons, tabular numbers.

## Token Hierarchy
#CC3D26 (accent-600) → interactive → "Every main call to action: Sponsor, Find a pet, Choose photos"
#1F2F57 (primary-500) → selected → "Pressed chips, current amount, current nav item"
#E8553E (accent-500) → focus-ring → "Keyboard focus and active field halo"
#C0392B (error) → destructive → "Errors and actions that cannot be undone"
#5B6275 (neutral-700) → placeholder → "Hints and secondary text"
#F6F7FB (neutral-100) → disabled-bg → "Disabled controls and quiet card surfaces"

## Component Hints
Card: bg=#FFFFFF (light) / #121622 (dark), radius=16px, border=#E9EBF1, shadow=sm (md on hover)
Badge: bg=#FCEBE8 (accent-100), text=#A23B2B (accent-700), radius=100px
Input: border=#E9EBF1, radius=12px, focus=#E8553E with 4px halo rgba(232,85,62,.14)
Button primary: bg=#CC3D26, text=#FFFFFF, radius=100px, min-height=44px, shadow=action
Button secondary: bg=transparent, border=1px #E9EBF1, text=#1B2030, hover bg=#F4F6FA
Chip selected: bg=#1F2F57, text=#FFFFFF, radius=100px
