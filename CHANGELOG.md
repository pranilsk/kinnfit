# Changelog

All notable changes to KinnFit. Newest first.

## v3.11.1 - 28 Nov 2026 (security, safety and privacy)
Rules publish needed: yes.

### Security
- Fixed stored XSS: a story's comment count is now always shown as a number, and the rules reject non-numeric counts (SEC-01).
- Couple page now converts and escapes a partner's water and sleep values (SEC-02).

### Safety
- Report added to comments, stories and friend profiles; titles match what is reported; new reasons (under 18 first, threats, sexual content, scam, impersonation); screenshot tip before blocking (TS-01).
- People nearby data closed in the rules (the feature was already retired); owners can only delete their old entry (TS-02).

### Privacy
- Account deletion now also removes your chat and Club chat messages, your last-message preview, your username and reports you sent (PR-02).
- Privacy Policy names OpenFreeMap, Google Fonts and all push services; deletion and report retention text corrected (PR-01).
- New breach runbook in docs/BREACH-RUNBOOK.md (PR-03).
