# KinnFit feature inventory (v3.13.0, from src/app.js)

Tabs: home (feed + stories), people (crew, Clubs), track (food, gym, progress), chats, me (profile + settings), alerts; extra views: couple, friends, admin.

| # | Area | Functions (data-act / sheet names) |
|---|---|---|
| F1 | Auth and onboarding | welcome carousel (3), sign up (name, email, password, DOB, consent), log in, reset password, verify email (`resend`, `verified`), onboarding profile and targets (`onboard`, `profile`), install prompt (`install`, `installnow`), push prompt (`pushask`, `push*`), starter 21-day challenge (`starter`, `starterend`) |
| F2 | Home feed and stories | feed (`feedrefresh`, `r` reactions, `reactors`, `cmts`, `cmtdel`, `cmtreport`, `postreport`), stories (`story*`, `openStoryCompose`), achievements/wins (`achieve`, `win*`, `winshare`, `winsharebyevent`, `sharerecap`), shout-outs (`shout`, `shoutpick`), nudges (`nudge`, `nonudge`) |
| F3 | Food logging | day log (`fooddate`, `addfood`, `foodadd`, `foodadddone`, `qfood`, `qty`, `rmfood`, `quick`, `repeatlast`, `sameyday`, `sameallyday`, `pslot`), custom foods (`custom`), water (`water`), sleep (`sleep`) |
| F4 | Gym workouts | session (`exopen`, `logset`, `rmset`, `setopen`, `setback`, `endworkout`, `wdone`, `undo`), exercises (`addex`, `exgroup`, `customex`), templates (`tpl*`, `starttpl`, `savetpl`, `deltpl`), rest timer (`rest*`), timer (`timer`, `tmr*`, `opentimer`), warm-up (`warmup`, `warmgroup`, `openwarmup`) |
| F5 | Activities and runs | activities (`activity`, `addact`, `akind`, `amin`, `actall`, `rmact`, `ndur`, `nint`), GPS runs (`startrun`, `runstart2`, `runkind`, `pace`, `runfinish`, `runhistory`, `rundetailopen`, `rundelete`, `runwm`, watermark `wm*`) |
| F6 | Progress and goals | progress (`progseg`, `progrange`, calendar `calprev`/`calnext`), weight (`w`), targets (`body`, `plan` settings), challenges (`challenges`, `openchallenges`), birthday goal (`bgoal`, `bgtype`, `bgdone`) |
| F7 | Crew (friends) | add by username (`f-adduser`), requests (`accept`, `decline`, `cancelreq`), friend profile (`friend`, `fmenu`, `favfriend`, `unfriend`, `freport`, `block`, `unblock`, `blocked`), invites (`shareuser`, `import`), birthdays (`birthdays`, `bdaywish`) |
| F8 | Chats | list, DM (`dm`, `openchat`, `msg`, `msgmore`, `delmsg`, `report`, `chatphoto`), groups (`newgroup`, `group`, `groupinfo`, `gremove`, `leave`, nicknames), plans in chats (`newplan`, `planin`, `plancancel`, `plankind`, `pin`/`unpin`) |
| F9 | Clubs (huddles) | discover list and map (`clubseg`, `clubtype`, `clubdist`, `hudloc*`, `hudhere`), Club page (`hudopen`, `hmenu`), join or ask (`hjoin`, `hsafeok`, `hunask`, `hcancelask`), host (`hudhost`, `hoststep`, `hcapstep`, `hkpick`, `hpinme`, `hedit`, `hcancelyes`), requests (`hyes`, `hno`, `hremoveask`, `hremoveyes`), invite (`hinvite`, `hudinvite`), Club chat (`hudchat`, `hudmsg`, `hdelmsg`, `hudreport`), leave (`hleave`), report/block host (`hreport`, `hblockhost`) |
| F10 | Couples | request (`partnerreq`, `partnerreqyes`), accept (`partneraccept`), couple page (shared food/water/sleep/weight), end (`askendcouple`, `partnerend`) |
| F11 | Notifications | alerts list (`notifopen`, `notifmore`), 20 kinds (reaction, comment, shout-out, accepted, plan, partner, Club invite, activity nudges...), push settings (`pushkind`, `remn`) |
| F12 | Profile and settings | avatar and photo (`av*`), profile, sections: appearance (`theme`), body, plan, privacy (`privacy`, `sharefeed`, `sharebday`), sharing, people, notifications, account and data (`export`, `signout`, `delete`) |
| F13 | Safety and moderation | report sheet (`report`, `rreason`), block/unblock, blocked list, owner dashboard (`admin`: stats, feedback, reports, `admcheck`, `admremove`, `admdone`, `admpurge`) |
| F14 | Feedback and support | feedback sheet (`feedback`, `fbtype`), legal pages (terms, privacy, guidelines) |
| F15 | System states | splash, loading skeletons, offline, update available (`reload`), toasts, confirm dialogs (`confirmno`), errors |
| F16 | Retired | People nearby (`nearby*`): code is dead, should be removed from the design |

Known gaps from reviews (see `bugs/BUGS.md`, `docs/STORE-READINESS.md`, `docs/DESIGN-SYSTEM-REVIEW.md`): group add without consent (SEC-17), group posts from blocked people still visible, no in-app suspension, report has no follow-up for the reporter, no image moderation, notification overwrite, plans not validated, Clubs listable worldwide with exact venue and names, venue change rules, no email change flow, no password change in app, no undo for many deletes, small tap targets, emoji action icons, weak press feedback.
