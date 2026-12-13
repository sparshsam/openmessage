# Design Direction

## Metaphor

**A private correspondence table.** Not an inbox, not a feed, not a dashboard.
Messages are notes placed on a shared surface. The interface is quiet enough for
a family to think, and tactile enough to feel authored.

## Identity

- **Ink and paper.** Dark mode is black ink with warm cream text. Light mode is
  warm paper with deep ink. Kovina green `#099019` is the single accent, used for
  actions, seals and status.
- **Typographic hierarchy.** Inter variable carries the voice; Geist Mono carries
  timestamps, delivery states, invite tokens and recovery keys.
- **Hairlines and space.** No shadowed cards, no gradients, no dashboard chrome.
  Rows are separated by barely visible rules and generous spacing.
- **The seal.** The send control is a small wax-seal-like round action. It presses,
  sends, and settles. It is the one memorable interaction.
- **Monograms.** People are identified by warm, deterministic monogram tiles, not
  generic gray avatar circles or stock photography.

## Tokens

| Token | Dark | Light |
|---|---|---|
| canvas | `#000000` | `#f6f2e8` |
| surface | `#0c0d0a` | `#efe9dc` |
| raised | `#151612` | `#e6dfcf` |
| text | `#f3eee2` | `#1b1914` |
| secondary | `#a6a195` | `#575247` |
| muted | `#858075` | `#676258` |
| border | `rgba(243,238,226,.08)` | `rgba(27,25,20,.10)` |
| accent text | `#17b02c` | `#067312` |
| accent fill | `#067312` | `#067312` |
| accent fill hover | `#07801a` | `#07801a` |
| accent fill active | `#08851b` | `#08851b` |
| accent focus ring | `#0baa24` | `#056a10` |
| accent ink | `#ffffff` | `#ffffff` |

Primary buttons use white text on a darker interactive green (`#067312`).
Hover (`#07801a`) and pressed (`#08851b`) are brighter while still meeting
4.5:1 with white. Light-mode accent text uses a darker green for contrast.

## Layout

- Mobile: single canvas, 16–20px gutters, bottom navigation with three
  destinations. Chat hides navigation and uses a back affordance.
- Desktop: conversation rail (≈380px) and a reading column capped near 760px.
  No third pane unless a real need appears.
- Composer docked with safe-area padding. Message line length under 70 characters
  where practical.

```
Desktop
┌───────────────┬──────────────────────────────┐
│ the table     │  The Family Table            │
│ conversation  │  ─────────────────────────   │
│ rows          │  day stamp                   │
│               │  notes…                      │
│               │  [ composer            ][seal]│
└───────────────┴──────────────────────────────┘

Mobile
┌─────────────────────┐
│ OpenMessage   status│
│ The Family Table    │
│ ─────────────────── │
│ notes…              │
│ [ composer     ][seal]│
│ Chats  Search  Settings│
└─────────────────────┘
```

## Motion and feedback

- Message entry: 180ms opacity/translate, disabled under reduced motion.
- Seal press: 90ms scale to 0.96; optional 8ms haptic on supported Android.
- No ambient animation, no decorative loops, no gamification.
- Sound is deferred; haptics are optional and default on only where supported.

## Copy

Plain, warm, specific. “Write to the family.” “The table is quiet.” “Saved to this
device.” No “Welcome back,” no hype, no engagement language. Errors say what
happened and what to do next.

## Accessibility

WCAG 2.1 AA intent; 44px minimum targets; visible focus; semantic landmarks;
screen-reader labels for message states, reactions and voice controls; 200%
browser zoom/reflow; reduced-motion support; no color-only status.
