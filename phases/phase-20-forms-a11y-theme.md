# Phase 20 — Forms, accessibility, theme

Status: 🟡 Mostly done (15 Dec). Source: QA `fe-guide-2-corporate.md` and
`ui-ux-guide.md` (sections 3, 3a, 6).

**Not type-checked here:** the second half was written while the shell on the
Mac was unavailable. Run `npm run lint && npm run typecheck && npm run build`.

## Done

- **FE-140 Skip link**: the first Tab on every page shows "Skip to content"
  and jumps to the main area (`protected-layout.tsx`).
- **FE-148 One date format**: "23 Nov 2026" and "23 Nov 2026, 15:40"
  everywhere, through `shared/lib/dates.ts`. Fixed: locations (the raw
  `2026-11-23T15:40`), bill dates (were "Nov 23, 2026"), bulk upload, pickup
  time / preferred delivery / ship date on request and shipment pages,
  estimated arrival on rate cards, KYC dates.
- **Default ship date** now uses the local date (UTC gave yesterday before
  05:45 in Nepal, which the "not in the past" rule refused).
- **FE-129 / FE-130 Forms**: `noValidate` on every form except login and
  device tokens (those rely on the browser). The user form now checks in code:
  every problem under its field at once, the first one is scrolled to and
  focused. New rule: phone 6–15 digits.
- **FE-132 Combobox names**: `Combobox` and `AsyncCombobox` take `id`,
  `aria-label`, `aria-labelledby`, `aria-describedby`; without a label they
  are named by the placeholder plus the current choice ("Country: Nepal").
  An `id` lets a field label point at them and focus-first-error reach them.
- **FE-133 Contrast** (UI/UX guide section 3):
  - "Needs attention" badge: white on amber-500 (2.1:1) → white on #b45309 (5.0:1).
  - Muted text `--muted-foreground`: #64748b → #475569.
  - Orange titles `--brand-orange`: #e2661a (3.4:1) → #b4470f (5.5:1).
  - Notification badge was already #b3261e (6.5:1).
- **Pickup date** cannot be in the past (API contract).
- **Dashboard**: Quick actions moved above the date filter.
- **Number cards** (dashboard, billing report, statement): the number sizes to
  the card's width and wraps as a last resort, so long amounts stay inside.

## Left

- **FE-158 One theme file**: the corporate colours already live in
  `globals.css`; still to do is moving them to `theme.css` with QA's names
  (`--button-primary`, …), pointing `button.tsx` and the other shared
  components at them, removing the 143 colours typed into pages, and a lint
  rule. Needs the shell (search and type-check across the project).
- **FE-132 rest**: pass `id` from each form field to its combobox, and
  `aria-label` on icon-only buttons; check with axe.
- Touch targets and page headings on the 3 pages without one.

## Verify

1. Load any page, press Tab once → "Skip to content" appears; Enter → focus
   in the page.
2. Locations tab of a shipment → times read "23 Nov 2026, 15:40".
3. Users → Create, submit empty → errors under first name, last name, email,
   password; focus on first name. Phone "12" → "Enter 6 to 15 digits".
4. Book a pickup with yesterday's date → "cannot be in the past".
5. Header "Needs attention" badge is dark amber.
