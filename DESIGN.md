---
name: Solis Connect
description: Workplace app for hospital staff. Calm, exact, readable at a glance on a phone or a ward computer.
colors:
  ground: "oklch(0.968 0.008 235)"
  surface: "oklch(1 0 0)"
  sunken: "oklch(0.945 0.012 235)"
  ink: "oklch(0.26 0.04 240)"
  soft: "oklch(0.43 0.035 240)"
  faint: "oklch(0.51 0.03 240)"
  line: "oklch(0.9 0.014 235)"
  line-strong: "oklch(0.62 0.03 238)"
  primary: "oklch(0.42 0.095 238)"
  primary-hover: "oklch(0.36 0.09 238)"
  tint: "oklch(0.94 0.03 232)"
  accent: "oklch(0.545 0.175 38)"
  sun: "#f15a24"
  rail: "oklch(0.3 0.06 238)"
  ok: "oklch(0.45 0.1 158)"
  warn: "oklch(0.47 0.1 68)"
  bad: "oklch(0.5 0.18 25)"
  night: "oklch(0.86 0.035 238)"
  day: "oklch(0.955 0.03 85)"
typography:
  headline: { fontFamily: "Atkinson Hyperlegible Next", fontSize: "1.625rem", fontWeight: 700, lineHeight: 1.2, letterSpacing: "-0.015em" }
  title: { fontFamily: "Atkinson Hyperlegible Next", fontSize: "1.0625rem", fontWeight: 700, lineHeight: 1.35 }
  body: { fontFamily: "Atkinson Hyperlegible Next", fontSize: "0.9375rem", fontWeight: 400, lineHeight: 1.5 }
  label: { fontFamily: "Atkinson Hyperlegible Next", fontSize: "0.875rem", fontWeight: 650 }
  small: { fontFamily: "Atkinson Hyperlegible Next", fontSize: "0.8125rem", fontWeight: 400 }
rounded: { badge: "0.375rem", control: "0.5rem", panel: "0.75rem", dialog: "0.875rem" }
components:
  button-primary: { backgroundColor: "{colors.primary}", textColor: "#ffffff", rounded: "{rounded.control}", height: "2.5rem", padding: "0 0.9375rem" }
  button-secondary: { backgroundColor: "{colors.surface}", textColor: "{colors.ink}", rounded: "{rounded.control}", height: "2.5rem", padding: "0 0.9375rem" }
  input: { backgroundColor: "{colors.surface}", textColor: "{colors.ink}", rounded: "{rounded.control}", height: "2.625rem", padding: "0.5rem 0.75rem" }
  panel: { backgroundColor: "{colors.surface}", rounded: "{rounded.panel}" }
---

# Design System: Solis Connect

The values above are the light theme, copied from `app/globals.css`. That file is the source of truth, including the dark theme.

## Overview

Staff open Solis Connect between tasks, often on a phone, sometimes at 03:00. Every screen answers one question first: what needs me now?

**One signature element: the day band.** A hospital runs 24 hours, so the day is drawn as one strip of night and daylight with the shift worked, tasks due and an orange "now" marker. It appears on Today, Attendance and the sign-in page. It always shows real data. Do not use it as decoration, and do not add a second signature.

Everything else is deliberately familiar: a grouped sidebar, lists, tables, forms and dialogs that behave the way people expect.

## Colors

Use token names, never raw values, so both themes stay correct.

- **Blue (`primary`)**: actions, links and the current choice. **Rail**: the sidebar and the signed-out panels.
- **Orange (`accent`)**: unread counts and "now". It means "look here", so use it for nothing else. **Sun**: the logo orange, only for the dot of the now marker.
- **`ok`, `warn`, `bad`**: status only, always with words or an icon, never colour alone.
- **`ground`, `surface`, `sunken`**: page, panel, and table headers or hover.
- **`ink`, `soft`, `faint`**: main text, supporting text, and dates or hints. All three reach 4.5:1 on every surface they are used on. Control borders use `line-strong` (3:1).

## Typography

Atkinson Hyperlegible Next, for everything. It was drawn to keep similar characters apart (0 and O, 1 and l and I), which matters for employee IDs and temporary passwords, and it covers Ɛ, Ɔ and Ŋ in Ghanaian names. Numbers that people compare use `tabular-nums`. Body text stays under about 70 characters a line.

Times are 24-hour. Write "Today", "Yesterday" or "Sat 2 Jan" before a full date.

## Layout

- **1100 px and up**: full sidebar, which people can collapse. **768 to 1099 px**: icon rail. **Below 768 px**: top bar, five-item tab bar, and a "More" sheet with every page.
- One page header, then panels. A panel holds one kind of thing. Do not nest panels.
- Tables become labelled cards on a phone. Columns marked `minor` only show from 1024 px. Lists longer than 50 rows load in batches.
- Touch targets are at least 44 px for controls, and text links get a larger touch area.

## Elevation & Depth

Flat. Panels use a 1 px border. Only things that float (dialogs, menus, toasts) have a shadow.

## Shapes

Corners: 6 px badges, 8 px controls, 12 px panels, 14 px dialogs. No pills except unread counts.

## Components

All in `src/components`. Reuse these before writing new markup.

| Need | Use |
| --- | --- |
| Page title, button, field, badge, avatar, panel, tabs | `ui.js` |
| Loading, empty, error and no-access states | `Loaded` in `ui.js` |
| Dialog, side drawer, form, confirmation, "New…" button | `dialog.js` |
| Row menu or small panel | `menu.js` |
| Table | `data-table.js` |
| "It worked" message | `toast.js` |
| Reading and saving data | `use-api.js` |
| Dates, times, plurals | `format.js` |
| Pages in the menu and who sees them | `navigation.js` |

Icons come from `lucide-react` only, and sit beside words unless the button has an `aria-label`.

Motion is short (150 to 200 ms), shows where something came from, and is off when the device asks for reduced motion.

## Do's and Don'ts

- Do say what happened and what to do next in an error, beside the control that caused it. Keep what the person typed.
- Do confirm before removing access or switching something off, and name the person or thing.
- Do hide what a role cannot use, and still check the permission on the server.
- Do not show a number unless someone acts on it.
- Do not imply something is live when it is not. A channel without live updates says "Updates every 15 seconds".
- Do not use gradients, glass, decorative icons, small capitals above headings, or cards inside cards.
