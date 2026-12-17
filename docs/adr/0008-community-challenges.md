# 0008 - Monthly community challenges

Status: accepted, 17 Dec 2026 (v5.1.0)

**Context.** The redesign spec asks for community challenges with server-checked scores. KinnFit has no server that can check logs.

**Decision.** One challenge per community per calendar month, at `clubs/{cid}/chal/{YYYY-MM}`: title, metric, target, by, at. The dates come from the id. The owner or an admin starts or deletes it; nobody edits it. Each member who taps Join writes one total at `scores/{uid}` from their own logs. Rules check the member, their name, a per-month ceiling and the month itself.

**Consequences.** Joining is the consent to show one total to members. Scores are self-reported, so the app says so and asks for no prizes. Leaving, removal, or deleting the account or community removes the scores.
