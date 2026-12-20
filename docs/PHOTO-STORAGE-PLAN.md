# Moving photos out of the database (BUG-071)

Status: started and paused. The local branch `feat/photo-storage` (10 Dec 2026, not on GitHub) has the Worker half: upload,
delete and delete-all routes with tests, and a $10 a month spending cap that stops uploads and falls back to the old way. The app
half is not started, and nothing is set up on Cloudflare. Needs the owner's go-ahead.

## Why
Each post photo is about 0.2 MB of text inside Firestore, and a public post keeps a second copy for Discover. About 2,500
public photo posts fill the free 1 GiB. About 51,000 photo views use the free 10 GiB of downloads a month.

## Recommended: Cloudflare R2, served by a small new Worker
KinnFit already runs on Cloudflare, R2 does not charge for downloads, and the free amount is 10 GB of storage.
Firebase Storage is the other choice: it needs the paid (Blaze) plan switched on for new buckets and charges for downloads.
Check both price pages again on the day of the decision.

## What has to be built (step 1 and part of 4 exist on that branch)
1. A Worker with `PUT /p/<uid>/<id>` (the person's own login, image types only, size limit, a daily count) and `GET /p/<uid>/<id>`.
2. Reading: crew and close-friend photos must stay private, so a photo address needs a signed, expiring link that the Worker gives only
   after it checks the post with the reader's own login. Public posts may be cached.
3. App: upload first, then save the post with the photo's id; keep showing old photos that are inside posts.
4. Delete: removing a post, going private, blocking and deleting the account must also remove the file.
5. Rules: accept a short photo id next to the old inline photo. Rules publish needed: yes.
6. Privacy policy: name where photos are stored. Content rule (`_headers`): allow the new address.
7. Moving old photos: each person's own app moves its own posts, a few per visit.

## Owner's steps (only after saying yes)
1. Cloudflare > R2 > turn it on (it asks for a payment card, also for the free amount).
2. Create a private bucket named `kinnfit-photos`.
3. Deploy the new Worker with the steps that will come with it.
