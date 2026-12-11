# Communities: rules check (11 December 2026)

Design: https://www.figma.com/design/vV57exQbHXVAHRx1rmnLwQ. Research, not legal advice: have a lawyer confirm before a wide launch.

## 1. Indian law

| Rule | What it asks | KinnFit today | Needed |
|---|---|---|---|
| IT Rules 3(2)(a), changed by the Gazette in force 20 Feb 2026 | Acknowledge complaints in 24 hours, resolve in **7 days** (was 15); some content-removal complaints in 36 hours | Privacy and terms pages say 15 days | **Fix now**, applies to the live app |
| 3(2)(b) | Intimate or fake-intimate images: **2 hours** (was 24) | Privacy page says 24 hours | **Fix now**, plus an instant hide for these reports |
| 3(1)(d) | Government or court order: **3 hours** (was 36) | No written steps | Add to the runbook |
| 3(1)(c) | Remind users of the rules every **3 months** | Not done | Add a reminder card |
| 3(2)(a) | Publish the Grievance Officer's name | Says "the KinnFit team" | **Owner decides whose name** |
| 3(1)(g), (h) | Keep removed unlawful content, and sign-up details after an account closes, for **180 days** | Deleting an account deletes at once | Design with a lawyer (pulls against DPDP erasure) |
| 3(1)(j) | Help authorised agencies within 72 hours | No written steps | Add to the runbook |
| 3(3) AI content | Labels, if the platform offers tools for it | KinnFit has no AI image tool, so it probably does not apply | House rule: say when a photo is AI-made |
| DPDP Rules 2025 | Notice, breach report, 1-year logs, 90-day replies; main duties from **13 May 2027** | Consent, download, delete and 18+ already there | Add Communities to the privacy page, ask people to agree again |

Sources: Gazette text of the Feb 2026 amendment (read: https://www.livelaw.in/pdf_upload/2026/02/10/it-rules-2026-amendment-655195.pdf);
itlaw.in copy of the 2021 rules; PIB note and AZB Partners on DPDP. Not verified: CERT-In's incident deadline.

App stores (Apple 1.2, Google Play user content): agree to terms before posting, content filter, report, block, published contact, real moderation.

## 2. Security: what the rules must gain

Already right: only members read the chat, people list and meeting point; removed people cannot rejoin; suspended people cannot post;
phone and email are never in a club.

| # | Gap today | Fix |
|---|---|---|
| 1 | Roles are only owner and member; nothing limits who may post | Admin and mentor roles, and post/photo/link settings, enforced in `firestore.rules` |
| 2 | No speed limit in club chat | Slow mode on the server, for example one message every 5 seconds |
| 3 | A reported chat message is not copied, so the sender can delete the proof | Save a copy with the report |
| 4 | Three reports hide a Discover post, but not a club message | Same rule for community posts and chat |
| 5 | The bad-word check runs only on the phone | A changed app can skip it: keep reports and slow mode on the server |
| 6 | App Check key is empty | Turn on before Communities, stops bots |

## 3. Speed and cost at 1,000 members

The free Firebase plan allows 50,000 reads a day for the **whole app**. Past that, the app stops working until the quota resets; it is not billed.

- Today, opening a club reads up to 300 members, and its chat 60 messages: about 360 reads. 50,000 / 360 = about **140 opens a day**.
- 1,000 members opening it once a day = 360,000 reads, **7 times over**.
- With the fix (30 messages, sender's name kept on the message, members only when that tab is opened): about 33 reads an open, so 1,000 opens = 33,000. Live messages add one read per person watching, e.g. 200 messages x 100 watching = 20,000. **Total about 53,000: one busy 1,000-person community alone passes the free plan.**
- 200 members, same fix: under 10,000 a day.
- Photos: up to 220 KB each. One photo seen by 1,000 people = 220 MB; about 45 such photos a month use up the free 10 GiB of traffic. Use small copies.
- Alerts: announcements only, chat quiet by default.

These are estimates, not measurements.

## 4. Recommended order

1. Fix the live complaint times and name a Grievance Officer.
2. Build Communities v1 capped at 200 members: roles and posting controls, house rules on joining, feed, chat, events, reports. No photos in chat.
3. Measure real reads for two weeks, then raise the cap. Going to 1,000 likely needs the paid plan, with a budget alert (an alert does not stop the bill).

Firestore rules publish needed: yes (when built).
