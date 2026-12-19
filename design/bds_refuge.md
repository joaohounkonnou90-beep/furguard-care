# FurGuard & Care — brand and design system v3 "Night shelter"

Source of truth: `docs/elevate.css` (tokens at the top). Previous editorial system: `bds_refuge_v2_montserrat.md`.

## Palette
| Token | Hex | Use |
|---|---|---|
| Midnight Navy | #101B2D | hero, AI engine, security lab, footer; primary text on light |
| Warm Ivory | #F8F6F0 | page background, text on navy |
| Electric Orange | #FF7545 | the one action (fill, navy text on it), risk, highlights on navy |
| Orange ink | #B8461F | orange as text on ivory/white (5.2:1) |
| Soft Mint | #A8DCC8 | money that reaches the shelter, "Demo profile" pill, kickers on navy |
| Mint ink | #2F7D62 | money colour on light (4.9:1) |
| Slate Blue | #52657D | secondary text on light |

## Type
Manrope ExtraBold (titles, tight tracking) · Inter (UI and body) · Space Grotesk (every number, kickers).

## Components
Circular risk gauge (`.ring`), demo-profile pill, full-bleed navy portrait cards with hover lift and zoom,
KPI strip, interactive factor bars (mean |SHAP| from notebook §6, labelled approximate), donut that mirrors the bill,
ledger with status column, security-layer chips lit from real Worker answers, 5-column navy footer.

## Illustrations
Semi-realistic SVG portraits generated from each demo profile's data (coat colours, fur length, age greying,
markings), one consistent light: navy studio background, orange rim glow, soft key light from top left.
Every fictional animal carries a visible "Demo profile" label.

## Motion
Hero reveal, ring sweep, word-by-word titles, bar growth, counters, card lift, new ledger rows slide in.
All motion is off under `prefers-reduced-motion`.
