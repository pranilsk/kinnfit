# ADR 0007: Communities grow out of clubs (v4.6.0)

Status: accepted, 11 Dec 2026.

**Context.** The owner wants communities to replace WhatsApp groups: a page with posts, chat, events and rules, found by area, with no phone numbers shown. KinnFit already had lasting clubs (ADR 0002). It runs on the free Firebase plan (50,000 reads and 20,000 writes a day).

**Decision.**
- A community **is** a club document. New optional fields: `rules, post, talk, photos, links, slow, pin`. Missing fields keep the old behaviour, so old clubs and older apps keep working.
- New `clubs/{id}/posts` (feed) and `clubs/{id}/last/{uid}` (speed stamps). Member roles gain `admin` and `mentor`; only the owner gives them.
- The rules check name and role on every post against the member document, so nobody can pose as an admin. A post needs a 30-second stamp in the same batch; slow chat uses the same.
- 200 members at most. Feed reads 20 at a time, chat 30, members only on their own screen. A bigger cap needs the paid plan.
- Photos are allowed in the feed, not in the chat. Phone numbers are stopped by the app; links by the rules when the owner turns them off.
- Posts and chat messages use the v4.5.0 anonymous flag pattern: 3 reports hide. The words stay stored so the owner can review and restore; the app hides them from members.

**Not done.** Cover photos, comments on posts, push alerts for posts, several owners, admins removing people (only the owner can), over 200 members.
