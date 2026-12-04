# Owner decisions for the v2 reskin on top of KinnFit v4

The spec in this folder was written against the v3 code. KinnFit v4.0.0 moved most screens into
`src/ui4/`. The owner settled these points on 4 Dec 2026, before any reskin code was written.
Where they differ from the spec, they win.

1. **Tabs: follow the new design.** The tab bar becomes Kin / Club / + / Track / Chats, with Inbox and
   Profile in the header (spec flow 03 and the shell section). v4's Home / Crew / + Log / Clubs / You
   tabs and the bell-only Alerts entry are replaced. Routes and data stay the same.
2. **Partner weight sharing: keep v4.** The opt-in weight switch in partner sharing stays as it is.
3. **Waitlist (30b) and challenges (52):** the spec tags them NEW, but v4 already has them. They are
   reskinned as existing screens, not parked.
4. **v4-only screens** (Safety centre, reports, privacy checkup, alert settings, take a break, owner
   queue) get the new components and tokens, with no layout redesign.

Everything else tagged **NEW** in `03-screens.md` waits for the owner's approval (Phase E).

## Way of working

- Branch `feature/ui-v2-reskin`, one commit per step, following `04-implementation-order.md`.
- After each phase the owner reviews the changes before the next one starts.
- Only reskin: all logic, data and routes keep working.
