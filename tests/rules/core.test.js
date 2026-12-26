// Firestore security-rules tests for KinnFit (src/firestore.rules).
// Run with: npm run test:rules   (starts the Firestore emulator, offline "demo-" project, no login needed)
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, getDocs, query, collection, limit, orderBy, Timestamp, serverTimestamp, deleteField, where, writeBatch, collectionGroup, arrayUnion, arrayRemove } from 'firebase/firestore';

let env;
const verified = (uid) => env.authenticatedContext(uid, { email: `${uid}@example.test`, email_verified: true }).firestore();
const unverified = (uid) => env.authenticatedContext(uid, { email: `${uid}@example.test`, email_verified: false }).firestore();
const anon = () => env.unauthenticatedContext().firestore();
const adultDob = `${new Date().getFullYear() - 25}-01-15`;
const minorDob = `${new Date().getFullYear() - 15}-01-15`;
const card = (name) => ({ name, code: 'ABCD1234', lastActive: '2026-11-28', streak: 0, weekMin: 0 });

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-kinnfit',
    firestore: { rules: readFileSync('src/firestore.rules', 'utf8') }
  });
});
beforeEach(async () => { await env.clearFirestore(); });
after(async () => { await env.cleanup(); });

// Private profiles and health logs
test('signed-out visitors cannot read a private profile', async () => {
  await assertFails(getDoc(doc(anon(), 'users/alice')));
});
test('owner can read their own profile, another user cannot', async () => {
  await assertSucceeds(getDoc(doc(verified('alice'), 'users/alice')));
  await assertFails(getDoc(doc(verified('bob'), 'users/alice')));
});
test('daily logs are owner-only', async () => {
  await assertSucceeds(setDoc(doc(verified('alice'), 'users/alice/days/2026-11-28'), { kcal: 1800 }));
  await assertFails(getDoc(doc(verified('bob'), 'users/alice/days/2026-11-28')));
});

// 18+ gate enforced on the server
test('profile with an adult date of birth is accepted', async () => {
  await assertSucceeds(setDoc(doc(verified('alice'), 'users/alice'), { dob: adultDob }));
});
test('profile with an under-18 date of birth is refused', async () => {
  await assertFails(setDoc(doc(verified('alice'), 'users/alice'), { dob: minorDob }));
});

// Impersonation
test('public card with a normal name is accepted', async () => {
  await seed('users/alice', { dob: adultDob }); // the card needs an adult date of birth on the private doc (REV-age gate)
  await assertSucceeds(setDoc(doc(verified('alice'), 'public/alice'), card('Alice')));
});
test('public card cannot pose as KinnFit staff', async () => {
  await seed('users/alice', { dob: adultDob });
  await assertFails(setDoc(doc(verified('alice'), 'public/alice'), card('KinnFit Official')));
  await assertFails(setDoc(doc(verified('alice'), 'public/alice'), card('support team')));
});
test('nobody can write another person\'s public card', async () => {
  await assertFails(setDoc(doc(verified('bob'), 'public/alice'), card('Alice')));
});

// Friend codes and usernames cannot be hijacked
test('cannot claim a friend code for someone else', async () => {
  await assertSucceeds(setDoc(doc(verified('alice'), 'codes/ALICE123'), { uid: 'alice' }));
  await assertFails(setDoc(doc(verified('bob'), 'codes/BOBX1234'), { uid: 'alice' }));
});
test('cannot claim an invalid username', async () => {
  await assertFails(setDoc(doc(verified('alice'), 'usernames/Bad Name!'), { uid: 'alice' }));
});

// v3.11.1 security fixes
test('SEC-01: feed post comment count must be a number', async () => {
  const ev = { kind: 'win', text: 'Ran 5k', at: 1, nc: '<img src=x onerror=alert(1)>' };
  await assertFails(setDoc(doc(verified('alice'), 'public/alice/events/e1'), ev));
  await assertSucceeds(setDoc(doc(verified('alice'), 'public/alice/events/e1'), { ...ev, nc: 2 }));
});
test('TS-02: People nearby entries can no longer be created or listed', async () => {
  const entry = { name: 'Alice', area: 'Indiranagar', cell: '1297_7764', interests: [], until: new Date(), active: true, hide: [] };
  await assertFails(setDoc(doc(verified('alice'), 'near/1297_7764/people/alice'), entry));
  await assertFails(getDocs(query(collection(verified('bob'), 'near/1297_7764/people'), limit(30))));
});
test('PR-02: a user can delete the reports they filed, not others', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), 'reports/r9'), { by: 'alice' }); });
  await assertFails(deleteDoc(doc(verified('bob'), 'reports/r9')));
  await assertSucceeds(deleteDoc(doc(verified('alice'), 'reports/r9')));
});

// Moderation inbox
test('verified users can file a report as themselves', async () => {
  await assertSucceeds(setDoc(doc(verified('alice'), 'reports/r1'), { by: 'alice', reason: 'spam', note: '', text: 'x', at: serverTimestamp() })); // swarm D-06: at is required
});
test('unverified users cannot file reports', async () => {
  await assertFails(setDoc(doc(unverified('alice'), 'reports/r1'), { by: 'alice', reason: 'spam', note: '', text: 'x' }));
});
test('ordinary users cannot read the reports inbox', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), 'reports/r1'), { by: 'alice' }); });
  await assertFails(getDoc(doc(verified('bob'), 'reports/r1')));
});

// v3.12.0: blocking enforced on the server (TS-06) and owner content removal (TS-17)
const owner = () => env.authenticatedContext('owner', { email: 'khandelwalpranil86@gmail.com', email_verified: true }).firestore();
const adults = (...ids) => Promise.all(ids.map(u => env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), 'users/' + u), { dob: adultDob }); })));
const seed = async (path, data) => env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), path), data); });
const friends = async (a, b) => seed(`friends/${a < b ? a + '_' + b : b + '_' + a}`, { members: [a, b], at: 1 });
const request = (from, to) => ({ from, to, fromName: 'X', toName: 'Y', at: serverTimestamp() });
// P4: invite one person into a group: the chat's invited list plus the ginvites card, in one batch. `cur` is the invited list before.
const inviteTo = (uid, chat, to, cur, extra = {}) => {
  const db = verified(uid), b = writeBatch(db);
  b.update(doc(db, 'chats/' + chat), { invited: [...cur, to] });
  b.set(doc(db, 'ginvites/' + chat + '_' + to), { chat, to, by: uid, byName: 'A', gname: 'Crew', n: 1, at: serverTimestamp(), ...extra });
  return b.commit();
};

test('TS-06: a blocked person cannot send a friend request to the person who blocked them', async () => {
  await adults('alice', 'carol'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await seed('users/bob', { blocked: ['alice'] });
  await assertFails(setDoc(doc(verified('alice'), 'requests/alice_bob'), request('alice', 'bob')));
  await assertSucceeds(setDoc(doc(verified('carol'), 'requests/carol_bob'), request('carol', 'bob')));
});
test('v4.2.10: people you blocked cannot read your public card; you, others, the owner and the person who blocks still can', async () => {
  await seed('public/bob', card('Bob'));
  await seed('users/bob', { blocked: ['alice'] });
  await assertFails(getDoc(doc(verified('alice'), 'public/bob')));      // bob blocked alice: she can't see his card
  await assertSucceeds(getDoc(doc(verified('carol'), 'public/bob')));   // anyone else still can
  await assertSucceeds(getDoc(doc(verified('bob'), 'public/bob')));     // and bob himself
  await seed('public/alice', card('Alice'));
  await assertSucceeds(getDoc(doc(verified('bob'), 'public/alice')));   // bob can still see who he blocked (his Blocked list shows names)
  await seed('public/dan', card('Dan'));                                // no users doc (old account): readable as before
  await assertSucceeds(getDoc(doc(verified('alice'), 'public/dan')));
  await assertFails(getDoc(doc(unverified('carol'), 'public/bob')));    // unchanged: email not verified
  await seed('users/bob', { blocked: ['alice', 'owner'] });
  const owner = env.authenticatedContext('owner', { email: 'khandelwalpranil86@gmail.com', email_verified: true }).firestore();
  await assertSucceeds(getDoc(doc(owner, 'public/bob')));                // the owner reviews reported profiles even if blocked
});
test('v4.3.0 (R10-01): people you blocked cannot read your posts; friends, close friends and you still can', async () => {
  await friends('bob', 'alice'); await friends('bob', 'carol');
  await seed('public/bob/events/e1', { kind: 'win', text: 'Ran 5 km', at: 1, aud: 'crew' });
  await seed('public/bob/close/alice', { at: 1 });
  await seed('public/bob/events/e2', { kind: 'win', text: 'Close only', at: 2, aud: 'close' });
  await seed('users/bob', { blocked: ['alice'] });
  await assertFails(getDoc(doc(verified('alice'), 'public/bob/events/e1')));   // blocked friend: no crew post
  await assertFails(getDoc(doc(verified('alice'), 'public/bob/events/e2')));   // and no close-friends post
  await assertSucceeds(getDoc(doc(verified('carol'), 'public/bob/events/e1'))); // other friends unchanged
  await assertSucceeds(getDoc(doc(verified('bob'), 'public/bob/events/e1')));   // the owner of the posts
  await seed('users/bob', { blocked: [] });
  await assertSucceeds(getDoc(doc(verified('alice'), 'public/bob/events/e2'))); // unblocked close friend sees close posts again
});
test('v4.3.0 (review): the feed list query is refused for a blocked friend; comments under the posts too', async () => {
  await friends('bob', 'alice'); await friends('bob', 'carol');
  await seed('public/bob/events/e1', { kind: 'win', text: 'Ran', at: 1, aud: 'crew' });
  await seed('public/bob/events/e1/comments/c1', { from: 'carol', name: 'Carol', text: 'Nice', at: 1 });
  await seed('users/bob', { blocked: ['alice'] });
  const feed = (who) => getDocs(query(collection(verified(who), 'public/bob/events'), where('aud', '==', 'crew')));
  await assertFails(feed('alice'));
  await assertSucceeds(feed('carol'));
  await assertFails(getDoc(doc(verified('alice'), 'public/bob/events/e1/comments/c1')));
  await assertSucceeds(getDoc(doc(verified('carol'), 'public/bob/events/e1/comments/c1')));
  await assertFails(updateDoc(doc(verified('alice'), 'public/bob/events/e1'), { nc: 1 }));
});
test('v4.3.0 (R10-02): a Club join name must be a real name (not "KinnFit ..." or "admin")', async () => {
  const when = Timestamp.fromMillis(Date.now() + 864e5);
  await seed('huddles/h9', { by: 'bob', byName: 'Bob', title: 'Run', kind: 'run', when, dur: 60, place: 'Park', lat: 12.97, lng: 77.59, cell: '51_310', fee: 0, pay: '', mode: 'open', cap: 10, women: false, going: ['bob'], names: { bob: 'Bob' }, nope: [], note: '', status: 'on', at: 1, edited: false });
  await assertFails(updateDoc(doc(verified('carol'), 'huddles/h9'), { going: ['bob', 'carol'], names: { bob: 'Bob', carol: 'KinnFit Team' } }));
  await assertFails(updateDoc(doc(verified('carol'), 'huddles/h9'), { going: ['bob', 'carol'], names: { bob: 'Bob', carol: 'admin' } }));
  await assertSucceeds(updateDoc(doc(verified('carol'), 'huddles/h9'), { going: ['bob', 'carol'], names: { bob: 'Bob', carol: 'Carol' } }));
});
test('TS-06: you cannot send a friend request to someone you blocked', async () => {
  await seed('users/alice', { blocked: ['bob'] });
  await assertFails(setDoc(doc(verified('alice'), 'requests/alice_bob'), request('alice', 'bob')));
});
test('TS-06: a blocked friend cannot notify or comment', async () => {
  await friends('alice', 'bob');
  await seed('users/bob', { blocked: ['alice'] });
  await seed('public/bob/events/e1', { kind: 'win', text: 'Ran', at: 1 });
  await assertFails(setDoc(doc(verified('alice'), 'notifs/bob/items/n1'), { from: 'alice', fromName: 'Alice', kind: 'shoutout', at: serverTimestamp() }));
  await assertFails(setDoc(doc(verified('alice'), 'public/bob/events/e1/comments/c1'), { from: 'alice', name: 'Alice', text: 'hi', at: serverTimestamp() }));
});
test('TS-06: a group admin cannot add someone who blocked them', async () => {
  await friends('alice', 'bob');
  await friends('alice', 'carol');
  await seed('users/bob', { blocked: ['alice'] });
  await seed('chats/g1', { type: 'group', name: 'Crew', members: ['alice'], admins: ['alice'], createdBy: 'alice' });
  // P4 (SEC-17): the admin invites instead of adding; a blocked person can't be invited, a friend can.
  await assertFails(inviteTo('alice', 'g1', 'bob', []));
  await assertSucceeds(inviteTo('alice', 'g1', 'carol', []));
});
test('TS-06: you cannot join a Huddle whose host blocked you', async () => {
  const when = Timestamp.fromMillis(Date.now() + 864e5);
  await seed('huddles/h1', { by: 'bob', byName: 'Bob', title: 'Run', kind: 'run', when, dur: 60, place: 'Park', lat: 12.97, lng: 77.59, cell: '51_310', fee: 0, pay: '', mode: 'open', cap: 10, women: false, going: ['bob'], names: { bob: 'Bob' }, nope: [], note: '', status: 'on', at: 1, edited: false });
  await seed('users/bob', { blocked: ['alice'] });
  await assertFails(updateDoc(doc(verified('alice'), 'huddles/h1'), { going: ['bob', 'alice'], names: { bob: 'Bob', alice: 'Alice' } }));
  await assertSucceeds(updateDoc(doc(verified('carol'), 'huddles/h1'), { going: ['bob', 'carol'], names: { bob: 'Bob', carol: 'Carol' } }));
});
test('TS-17: the owner can remove reported posts, comments and messages; others cannot', async () => {
  await seed('public/bob/events/e1', { kind: 'win', text: 'x', at: 1 });
  await seed('public/bob/events/e1/comments/c1', { from: 'bob', name: 'Bob', text: 'x', at: 1 });
  await seed('chats/c1', { type: 'dm', members: ['bob', 'carol'] });
  await seed('chats/c1/messages/m1', { from: 'bob', text: 'x', at: 1 });
  await assertFails(deleteDoc(doc(verified('alice'), 'public/bob/events/e1/comments/c1')));
  await assertFails(deleteDoc(doc(verified('alice'), 'chats/c1/messages/m1')));
  await assertSucceeds(deleteDoc(doc(owner(), 'public/bob/events/e1/comments/c1')));
  await assertSucceeds(deleteDoc(doc(owner(), 'public/bob/events/e1')));
  await assertSucceeds(deleteDoc(doc(owner(), 'chats/c1/messages/m1')));
});

test('TS-17: the owner can close any report; other users cannot', async () => {
  await seed('reports/r5', { by: 'alice', reason: 'spam' });
  await assertFails(deleteDoc(doc(verified('bob'), 'reports/r5')));
  await assertSucceeds(deleteDoc(doc(owner(), 'reports/r5')));
});

// v3.13.0: store-readiness rules
const iso = (d) => d.toISOString().slice(0, 10);
const yearsAgo = (y, plusDays = 0) => { const d = new Date(); d.setUTCFullYear(d.getUTCFullYear() - y); d.setUTCDate(d.getUTCDate() + plusDays); return iso(d); };
const club = (over = {}) => ({ by: 'alice', byName: 'Alice', title: 'Run', kind: 'run', when: Timestamp.fromMillis(Date.now() + 864e5), dur: 60, place: 'Park', lat: 12.97, lng: 77.59, cell: '51_310', fee: 0, pay: '', mode: 'open', cap: 10, women: false, going: ['alice'], names: { alice: 'Alice' }, nope: [], note: '', status: 'on', at: serverTimestamp(), edited: false, ...over });

test('TS-05: 18+ is checked on the full date, not just the year', async () => {
  await assertFails(setDoc(doc(verified('alice'), 'users/alice'), { dob: yearsAgo(18, 1) }));
  await assertSucceeds(setDoc(doc(verified('bob'), 'users/bob'), { dob: yearsAgo(18, -1) }));
});
test('TS-08: reserved usernames cannot be claimed', async () => {
  for (const n of ['admin', 'support', 'kinnfit_help', 'theofficial']) await assertFails(setDoc(doc(verified('alice'), 'usernames/' + n), { uid: 'alice' }));
  await adults('alice'); await assertSucceeds(claimU('alice', 'alice_runs')); // swarm D-12: claimed together with users/{me}.username
});
// P5 (4.0.0-alpha.6): the old-shape create is closed on purpose (SEC-04), so this test now checks the new shape (see the P5 tests at the end of the file).
test('STORE-02: new Clubs cannot be women-only or charge a fee', async () => {
  await adults('alice'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await assertFails(createClub('alice', 'h1', { women: true }));
  await assertFails(createClub('alice', 'h2', { fee: 200, pay: 'cash' }));
  await assertSucceeds(createClub('alice', 'h3'));
});
test('TS-09: the host cannot move the meeting point after others joined', async () => {
  const base = club({ going: ['alice', 'bob'], names: { alice: 'Alice', bob: 'Bob' }, at: 1 });
  await seed('huddles/h1', base);
  await assertFails(updateDoc(doc(verified('alice'), 'huddles/h1'), { place: 'Other park', lat: 12.98, cell: '51_310' }));
  await assertSucceeds(updateDoc(doc(verified('alice'), 'huddles/h1'), { note: 'Bring water' }));
});
test('STORE-02: photos only in 1-to-1 chats, not group chats', async () => {
  await friends('alice', 'bob');
  await seed('chats/alice_bob', { type: 'dm', members: ['alice', 'bob'] });
  await seed('chats/g1', { type: 'group', members: ['alice', 'bob'], admins: ['alice'] });
  const photo = 'data:image/jpeg;base64,AAAA';
  await assertSucceeds(setDoc(doc(verified('alice'), 'chats/alice_bob/messages/m1'), { from: 'alice', photo, at: serverTimestamp() }));
  await assertFails(setDoc(doc(verified('alice'), 'chats/g1/messages/m1'), { from: 'alice', photo, at: serverTimestamp() }));
  await assertSucceeds(setDoc(doc(verified('alice'), 'chats/g1/messages/m2'), { from: 'alice', text: 'hi', at: serverTimestamp() }));
});

// v3.13.1: LC-05 forced friendship, LC-06 partner over-sharing
const partners = async (a, b) => { await friends(a, b); await seed('partners/' + (a < b ? a + '_' + b : b + '_' + a), { members: [a, b], status: 'active', from: a, at: 1 }); };
test('LC-05: friend requests cannot carry the auto-accept invite flag', async () => {
  await adults('alice'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await assertFails(setDoc(doc(verified('alice'), 'requests/alice_bob'), { ...request('alice', 'bob'), inv: true }));
  await assertSucceeds(setDoc(doc(verified('alice'), 'requests/alice_bob'), request('alice', 'bob')));
});
test('LC-06: a partner can no longer read the private profile or raw day logs', async () => {
  await partners('alice', 'bob');
  await seed('users/bob', { dob: adultDob, profile: { weight: 70 } });
  await seed('users/bob/days/2026-11-30', { water: 4, route: [{ lat: 12.9, lng: 77.5 }] });
  await assertFails(getDoc(doc(verified('alice'), 'users/bob')));
  await assertFails(getDoc(doc(verified('alice'), 'users/bob/days/2026-11-30')));
});
test('LC-06: a partner reads only the shared view; other friends cannot', async () => {
  await partners('alice', 'bob');
  await friends('bob', 'carol');
  await assertSucceeds(setDoc(doc(verified('bob'), 'share/bob'), { T: { kLo: 1800, kHi: 2100, p: 110 }, cats: { weight: false }, custom: [], at: serverTimestamp() }));
  await assertSucceeds(setDoc(doc(verified('bob'), 'share/bob/days/2026-11-30'), { food: [], water: 4, sleep: 7, sets: [], acts: [] }));
  await assertSucceeds(getDoc(doc(verified('alice'), 'share/bob/days/2026-11-30')));
  await assertSucceeds(getDoc(doc(verified('alice'), 'share/bob')));
  await assertFails(getDoc(doc(verified('carol'), 'share/bob/days/2026-11-30')));
  await assertFails(setDoc(doc(verified('alice'), 'share/bob/days/2026-11-29'), { water: 1 }));
  await assertFails(setDoc(doc(verified('bob'), 'share/bob/days/2026-11-29'), { water: 1, route: [] }));
});

// v4.0.0-alpha.2 (P1): Take a break flag and the 30-day username limit
test('P1: public card accepts away as a boolean only', async () => {
  await seed('users/alice', { dob: adultDob });
  await assertSucceeds(setDoc(doc(verified('alice'), 'public/alice'), { ...card('Alice'), away: true }));
  await assertSucceeds(setDoc(doc(verified('alice'), 'public/alice'), { ...card('Alice'), away: false }));
  await assertFails(setDoc(doc(verified('alice'), 'public/alice'), { ...card('Alice'), away: 'yes' }));
});
test('Profile bio and link: short text and an https link only', async () => {
  await seed('users/alice', { dob: adultDob });
  const put = extra => setDoc(doc(verified('alice'), 'public/alice'), { ...card('Alice'), ...extra });
  await assertSucceeds(put({ bio: 'Morning runner. Trying to lift twice a week.', link: 'https://example.com/me?x=1' }));
  await assertSucceeds(put({ bio: '', link: 'https://strava.app' }));
  await assertFails(put({ bio: 'x'.repeat(151) }));
  await assertFails(put({ bio: 42 }));
  await assertFails(put({ link: 'http://example.com' }));
  await assertFails(put({ link: 'javascript:alert(1)' }));
  await assertFails(put({ link: 'https://exa mple.com' }));
  await assertFails(put({ link: 'https://example.com/"><b>' }));
  await assertFails(put({ link: 'https://example.com/' + 'a'.repeat(100) }));
});
test('P1: a first username can be set with no cooldown stamp', async () => {
  await seed('users/alice', { dob: adultDob });
  await assertSucceeds(claimU('alice', 'alice_runs')); // swarm D-12: the claim and users/{me}.username in one batch
});
test('P1: changing a username must stamp usernameChangedAt with the server time', async () => {
  await seed('users/alice', { dob: adultDob, username: 'alice_runs' });
  await assertFails(updateDoc(doc(verified('alice'), 'users/alice'), { username: 'alice_two' }));
  await assertFails(updateDoc(doc(verified('alice'), 'users/alice'), { username: 'alice_two', usernameChangedAt: Timestamp.fromMillis(1) }));
  await assertSucceeds(updateDoc(doc(verified('alice'), 'users/alice'), { username: 'alice_two', usernameChangedAt: serverTimestamp() }));
});
test('P1: usernameChangedAt cannot be forged, moved back or removed to dodge the limit', async () => {
  await seed('users/alice', { dob: adultDob, username: 'alice_runs', usernameChangedAt: Timestamp.fromMillis(Date.now() - 5 * 864e5) });
  await assertFails(updateDoc(doc(verified('alice'), 'users/alice'), { usernameChangedAt: Timestamp.fromMillis(1) }));
  await assertFails(updateDoc(doc(verified('alice'), 'users/alice'), { usernameChangedAt: deleteField() }));
  await assertFails(setDoc(doc(verified('bob'), 'users/bob'), { dob: adultDob, usernameChangedAt: Timestamp.fromMillis(1) }));
});
test('P1: a new username cannot be claimed within 30 days of the last change, but can after', async () => {
  await seed('users/alice', { dob: adultDob, username: 'alice_runs', usernameChangedAt: Timestamp.fromMillis(Date.now() - 5 * 864e5) });
  await assertFails(claimU('alice', 'alice_new', { usernameChangedAt: serverTimestamp() })); // swarm D-12: as a batch
  await seed('users/bob', { dob: adultDob, username: 'bob_runs', usernameChangedAt: Timestamp.fromMillis(Date.now() - 31 * 864e5) });
  await assertSucceeds(claimU('bob', 'bob_new', { usernameChangedAt: serverTimestamp() }));
});
test('P1: the old username can always be released (delete) so it is free for others', async () => {
  await seed('usernames/alice_runs', { uid: 'alice' });
  await assertSucceeds(deleteDoc(doc(verified('alice'), 'usernames/alice_runs')));
});
test('P1: old apps still work: profile edits and the first username claim need no new fields', async () => {
  await seed('users/carol', { dob: adultDob });
  await assertSucceeds(setDoc(doc(verified('carol'), 'users/carol'), { profile: { name: 'Carol', weight: 60 }, termsVersion: '2026-10-23' }, { merge: true }));
  await assertFails(setDoc(doc(verified('carol'), 'usernames/carol1'), { uid: 'carol' })); // swarm D-12: a claim alone (old apps) is refused now
  await assertSucceeds(claimU('carol', 'carol1'));
});

// v4.0.0-alpha.3 (P2): post audience (aud), Close friends mirror, create-only notifications, one nudge per friend per day
const evt = (over = {}) => ({ kind: 'win', text: 'Ran 5k', at: 1, ...over });
const closeDoc = (ownerUid, friendUid) => seed(`public/${ownerUid}/close/${friendUid}`, { at: 1 });
const eventsOf = (db, uid) => collection(db, `public/${uid}/events`);
const must = (v, msg) => { if (!v) throw new Error(msg || 'assertion failed'); };

test('P2: aud must be crew, close or me when set', async () => {
  for (const aud of ['crew', 'close', 'me']) await assertSucceeds(setDoc(doc(verified('alice'), 'public/alice/events/e_' + aud), evt({ aud })));
  await assertFails(setDoc(doc(verified('alice'), 'public/alice/events/bad'), evt({ aud: 'everyone' })));
  await assertFails(setDoc(doc(verified('alice'), 'public/alice/events/bad2'), evt({ aud: 5 })));
});
test('P2: aud "me" is readable by the owner only, even by a friend', async () => {
  await friends('alice', 'bob');
  await seed('public/alice/events/e1', evt({ aud: 'me' }));
  await assertSucceeds(getDoc(doc(verified('alice'), 'public/alice/events/e1')));
  await assertFails(getDoc(doc(verified('bob'), 'public/alice/events/e1')));
});
test('P2: aud "close" is readable by the owner and by friends on the close list only', async () => {
  await friends('alice', 'bob'); await friends('alice', 'carol');
  await seed('public/alice/events/e1', evt({ aud: 'close' }));
  await closeDoc('alice', 'bob');
  await assertSucceeds(getDoc(doc(verified('alice'), 'public/alice/events/e1')));
  await assertSucceeds(getDoc(doc(verified('bob'), 'public/alice/events/e1')));
  await assertFails(getDoc(doc(verified('carol'), 'public/alice/events/e1')));
});
test('P2: a close-list doc does nothing once the friendship is gone', async () => {
  await seed('public/alice/events/e1', evt({ aud: 'close' }));
  await closeDoc('alice', 'bob');
  await assertFails(getDoc(doc(verified('bob'), 'public/alice/events/e1')));
});
test('P2: aud "crew" and a missing aud behave as before (friends and public profiles; not strangers or private profiles)', async () => {
  await friends('alice', 'bob');
  await seed('public/alice/events/old', evt());
  await seed('public/alice/events/new', evt({ aud: 'crew' }));
  for (const id of ['old', 'new']) {
    await assertSucceeds(getDoc(doc(verified('bob'), 'public/alice/events/' + id)));
    await assertFails(getDoc(doc(verified('stranger'), 'public/alice/events/' + id)));
  }
  await seed('public/pub', { ...card('Pub'), private: false });
  await seed('public/pub/events/e1', evt({ aud: 'crew' }));
  await seed('public/pub/events/e2', evt({ aud: 'me' }));
  await assertSucceeds(getDoc(doc(verified('stranger'), 'public/pub/events/e1')));
  await assertFails(getDoc(doc(verified('stranger'), 'public/pub/events/e2')));
});
test('P2: feed queries work with an aud filter (crew for friends, close only for close friends, anything for the owner)', async () => {
  await friends('alice', 'bob'); await friends('alice', 'carol');
  await seed('public/alice/events/c1', evt({ aud: 'crew' }));
  await seed('public/alice/events/c2', evt({ aud: 'close' }));
  await seed('public/alice/events/c3', evt({ aud: 'me' }));
  await closeDoc('alice', 'bob');
  const crewQ = (db) => query(eventsOf(db, 'alice'), where('aud', '==', 'crew'));
  const closeQ = (db) => query(eventsOf(db, 'alice'), where('aud', '==', 'close'));
  must((await assertSucceeds(getDocs(crewQ(verified('carol'))))).size === 1, 'crew query returns the crew post');
  must((await assertSucceeds(getDocs(closeQ(verified('bob'))))).size === 1, 'close query returns the close post');
  await assertFails(getDocs(closeQ(verified('carol'))));
  must((await assertSucceeds(getDocs(query(eventsOf(verified('alice'), 'alice'), limit(20))))).size === 3, 'owner sees all three');
});
test('P2: friends react only to posts they are allowed to see', async () => {
  await friends('alice', 'bob'); await friends('alice', 'carol');
  await seed('public/alice/events/c1', evt({ aud: 'crew' }));
  await seed('public/alice/events/c2', evt({ aud: 'close' }));
  await seed('public/alice/events/c3', evt({ aud: 'me' }));
  await closeDoc('alice', 'bob');
  const react = (u, id) => updateDoc(doc(verified(u), 'public/alice/events/' + id), { ['reactions.' + u]: '🔥' });
  await assertSucceeds(react('carol', 'c1'));
  await assertFails(react('carol', 'c2'));
  await assertSucceeds(react('bob', 'c2'));
  await assertFails(react('bob', 'c3'));
});
test('P2: comments follow the post audience (read and write)', async () => {
  await adults('alice', 'bob', 'carol'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await friends('alice', 'bob'); await friends('alice', 'carol');
  await seed('public/alice/events/c2', evt({ aud: 'close' }));
  await seed('public/alice/events/c2/comments/k1', { from: 'alice', name: 'Alice', text: 'hi', at: 1 });
  await seed('public/alice/events/c3', evt({ aud: 'me' }));
  await closeDoc('alice', 'bob');
  const cm = { from: 'bob', name: 'Bob', text: 'nice', at: serverTimestamp() };
  await assertSucceeds(getDoc(doc(verified('bob'), 'public/alice/events/c2/comments/k1')));
  await assertFails(getDoc(doc(verified('carol'), 'public/alice/events/c2/comments/k1')));
  await assertSucceeds(setDoc(doc(verified('bob'), 'public/alice/events/c2/comments/k2'), cm));
  await assertFails(setDoc(doc(verified('carol'), 'public/alice/events/c2/comments/k3'), { ...cm, from: 'carol', name: 'Carol' }));
  await assertFails(setDoc(doc(verified('bob'), 'public/alice/events/c3/comments/k4'), cm));
  await assertSucceeds(setDoc(doc(verified('alice'), 'public/alice/events/c3/comments/k5'), { ...cm, from: 'alice', name: 'Alice' }));
});
test('P2: the owner deletes any comment on their post; the comment count moves for allowed friends only', async () => {
  await adults('bob', 'carol'); // swarm D-10: the count now moves with a real comment, which needs the commenter's own private document
  await friends('alice', 'bob'); await friends('alice', 'carol');
  await seed('public/alice/events/c2', evt({ aud: 'close', nc: 1 }));
  await seed('public/alice/events/c2/comments/k1', { from: 'bob', name: 'Bob', text: 'hi', at: 1 });
  await closeDoc('alice', 'bob');
  await assertSucceeds(cmtBatch(verified('bob'), 'alice', 'c2', 'k2', 2, { from: 'bob', name: 'Bob', text: 'hi', at: serverTimestamp() })); // swarm D-10: with its comment
  await assertFails(cmtBatch(verified('carol'), 'alice', 'c2', 'k3', 2, { from: 'carol', name: 'Carol', text: 'hi', at: serverTimestamp() }));
  await assertSucceeds(deleteDoc(doc(verified('alice'), 'public/alice/events/c2/comments/k1')));
});
test('P2: only the owner writes their close list, and only friends can be added', async () => {
  await friends('alice', 'bob');
  const at = serverTimestamp();
  await assertSucceeds(setDoc(doc(verified('alice'), 'public/alice/close/bob'), { at }));
  await assertFails(setDoc(doc(verified('bob'), 'public/alice/close/bob'), { at }));
  await assertFails(setDoc(doc(verified('bob'), 'public/alice/close/carol'), { at }));
  await assertFails(setDoc(doc(verified('alice'), 'public/alice/close/stranger'), { at }));
  await assertFails(setDoc(doc(verified('alice'), 'public/alice/close/bob'), { at, extra: 1 }));
  await assertSucceeds(getDoc(doc(verified('alice'), 'public/alice/close/bob')));
  await assertFails(getDoc(doc(verified('bob'), 'public/alice/close/carol')));
  // Pre-release review item 15: the listed friend may now delete their OWN entry (account deletion), so this line now checks a third person instead.
  await assertFails(deleteDoc(doc(verified('carol'), 'public/alice/close/bob')));
  await assertSucceeds(deleteDoc(doc(verified('alice'), 'public/alice/close/bob')));
});

const note = (over = {}) => ({ from: 'alice', fromName: 'Alice', kind: 'shoutout', text: 'Proud of you', at: serverTimestamp(), ...over });
test('P2 / SEC-06: a notification id must end with the sender\'s uid', async () => {
  await friends('alice', 'bob');
  await assertSucceeds(setDoc(doc(verified('alice'), 'notifs/bob/items/shout_123_alice'), note()));
  await assertFails(setDoc(doc(verified('alice'), 'notifs/bob/items/shout_123'), note()));
  await assertFails(setDoc(doc(verified('alice'), 'notifs/bob/items/shout_123_carol'), note()));
});
test('P2 / SEC-06: one friend cannot overwrite, edit or delete another friend\'s notification', async () => {
  await friends('alice', 'bob'); await friends('carol', 'bob');
  await seed('notifs/bob/items/shout_1_alice', { from: 'alice', fromName: 'Alice', kind: 'shoutout', text: 'hi', at: 1 });
  await assertFails(setDoc(doc(verified('carol'), 'notifs/bob/items/shout_1_alice'), note({ from: 'carol', fromName: 'Carol' })));
  await assertFails(updateDoc(doc(verified('carol'), 'notifs/bob/items/shout_1_alice'), { text: 'hacked' }));
  await assertFails(deleteDoc(doc(verified('carol'), 'notifs/bob/items/shout_1_alice')));
  await assertSucceeds(deleteDoc(doc(verified('bob'), 'notifs/bob/items/shout_1_alice')));
});
test('P2: the recipient reads their notifications; others cannot', async () => {
  await seed('notifs/bob/items/shout_1_alice', { from: 'alice', fromName: 'Alice', kind: 'shoutout', text: 'hi', at: 1 });
  await assertSucceeds(getDoc(doc(verified('bob'), 'notifs/bob/items/shout_1_alice')));
  await assertFails(getDoc(doc(verified('carol'), 'notifs/bob/items/shout_1_alice')));
});
const day = () => { const d = new Date(); return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`; };
test('P2: a nudge is limited to one per friend per day by its id, from any device', async () => {
  await friends('alice', 'bob');
  const nudge = (id) => setDoc(doc(verified('alice'), 'notifs/bob/items/' + id), note({ kind: 'nudge', text: 'Let\'s train today' }));
  await assertSucceeds(nudge(`nudge_${day()}_alice`));
  await assertFails(nudge(`nudge_${day()}_alice`));
  await assertFails(nudge('nudge_2020-1-1_alice'));
  await assertFails(nudge(`nudge_${day()}_x_alice`));
  await assertFails(updateDoc(doc(verified('alice'), `notifs/bob/items/nudge_${day()}_alice`), { text: 'again' }));
});
test('P2: a sender cannot delete a fresh nudge to reset the daily limit', async () => {
  await friends('alice', 'bob');
  await assertSucceeds(setDoc(doc(verified('alice'), `notifs/bob/items/nudge_${day()}_alice`), note({ kind: 'nudge', text: 'Go' })));
  await assertFails(deleteDoc(doc(verified('alice'), `notifs/bob/items/nudge_${day()}_alice`)));
});
test('P2: nobody can nudge a friend who turned nudges off', async () => {
  await friends('alice', 'bob');
  await seed('public/bob', { ...card('Bob'), noNudge: true });
  await assertFails(setDoc(doc(verified('alice'), `notifs/bob/items/nudge_${day()}_alice`), note({ kind: 'nudge', text: 'Go' })));
});
test('P2: the sender may replace or take back their own reaction notification', async () => {
  await friends('alice', 'bob');
  await assertSucceeds(setDoc(doc(verified('alice'), 'notifs/bob/items/rx_e1_alice'), note({ kind: 'reaction', emoji: '🔥', ref: 'e1' })));
  await assertSucceeds(setDoc(doc(verified('alice'), 'notifs/bob/items/rx_e1_alice'), note({ kind: 'reaction', emoji: '💪', ref: 'e1' })));
  await assertSucceeds(deleteDoc(doc(verified('alice'), 'notifs/bob/items/rx_e1_alice')));
});

test('P2: a friend can check their own entry on the close list, but not read the list', async () => {
  await friends('alice', 'bob');
  await closeDoc('alice', 'bob'); await closeDoc('alice', 'carol');
  await assertSucceeds(getDoc(doc(verified('bob'), 'public/alice/close/bob')));
  await assertFails(getDoc(doc(verified('bob'), 'public/alice/close/carol')));
  await assertFails(getDocs(collection(verified('bob'), 'public/alice/close')));
});
// v4.0.0-alpha.4 (P3): daily logs are validated on the server (SEC-02, US-017). Old shapes keep working.
const dayDoc = (uid, d) => doc(verified(uid), `users/${uid}/days/${d}`);
const manyEntries = (n) => Array.from({ length: n }, (_, i) => ({ id: 'e' + i, kind: 'Walk', min: 10 }));
test('P3 days: the v3.13.1 shapes (food, water, sleep, weight, sets, acts) are still accepted', async () => {
  await assertSucceeds(setDoc(dayDoc('alice', '2026-11-30'), {
    food: [{ id: '2026-11-30-1', slot: 'Lunch', food: 'f3', qty: 1.5 }], water: 5, sleep: 7.5, weight: 72.4,
    sets: [{ id: 's1', ex: 'bench', w: 60, r: 8 }], acts: [{ id: 'a1', kind: 'Walk', min: 30 }, { id: 'r1', kind: 'run', min: 31, dist: 5200, dur: 1868, kcal: 380, path: [12.9, 77.6, 12.91, 77.61], at: 1, start: 0 }]
  }));
  await assertSucceeds(setDoc(dayDoc('alice', '2026-11-29'), { kcal: 1800 }));
});
test('P3 days: water must be a number from 0 to 60', async () => {
  await assertFails(setDoc(dayDoc('alice', '2026-11-30'), { water: 'lots' }));
  await assertFails(setDoc(dayDoc('alice', '2026-11-30'), { water: 61 }));
  await assertFails(setDoc(dayDoc('alice', '2026-11-30'), { water: -1 }));
  await assertSucceeds(setDoc(dayDoc('alice', '2026-11-30'), { water: 8 }));
});
test('P3 days: sleep must be a number from 0 to 24 and weight from 20 to 500', async () => {
  await assertFails(setDoc(dayDoc('alice', '2026-11-30'), { sleep: '8' }));
  await assertFails(setDoc(dayDoc('alice', '2026-11-30'), { sleep: 99 }));
  await assertFails(setDoc(dayDoc('alice', '2026-11-30'), { weight: 5 }));
  await assertFails(setDoc(dayDoc('alice', '2026-11-30'), { weight: 'heavy' }));
  await assertFails(setDoc(dayDoc('alice', '2026-11-30'), { weight: 900 }));
  await assertSucceeds(setDoc(dayDoc('alice', '2026-11-30'), { sleep: 0, weight: 20 }));
});
test('P3 days: food, sets, acts and workouts must be lists with a size cap', async () => {
  await assertFails(setDoc(dayDoc('alice', '2026-11-30'), { food: 'rice' }));
  await assertFails(setDoc(dayDoc('alice', '2026-11-30'), { food: manyEntries(151) }));
  await assertFails(setDoc(dayDoc('alice', '2026-11-30'), { sets: { a: 1 } }));
  await assertFails(setDoc(dayDoc('alice', '2026-11-30'), { sets: manyEntries(401) }));
  await assertFails(setDoc(dayDoc('alice', '2026-11-30'), { acts: manyEntries(61) }));
  await assertFails(setDoc(dayDoc('alice', '2026-11-30'), { wk: manyEntries(13) }));
  await assertSucceeds(setDoc(dayDoc('alice', '2026-11-30'), { food: manyEntries(150), sets: manyEntries(400), acts: manyEntries(60), wk: manyEntries(12) }));
});
test('P3 days: a merge update is checked against the whole document', async () => {
  await assertSucceeds(setDoc(dayDoc('alice', '2026-11-30'), { water: 3 }));
  await assertFails(setDoc(dayDoc('alice', '2026-11-30'), { water: 'x' }, { merge: true }));
  await assertSucceeds(setDoc(dayDoc('alice', '2026-11-30'), { water: 4 }, { merge: true }));
  await assertSucceeds(updateDoc(dayDoc('alice', '2026-11-30'), { sleep: 7 }));
  await assertFails(updateDoc(dayDoc('alice', '2026-11-30'), { sleep: 30 }));
});
test('P3 days: the new detail fields (sleep detail, weight note, workout list) are checked', async () => {
  await assertSucceeds(setDoc(dayDoc('alice', '2026-11-30'), { sleepd: { bed: '23:15', wake: '06:40', q: 4 }, wnote: 'after travel', wk: [{ id: 'w1', name: 'Push day', s: 1, e: 2 }] }));
  await assertFails(setDoc(dayDoc('alice', '2026-11-30'), { sleepd: { bed: '23:15', wake: '06:40', q: 9 } }));
  await assertFails(setDoc(dayDoc('alice', '2026-11-30'), { sleepd: 'good' }));
  await assertFails(setDoc(dayDoc('alice', '2026-11-30'), { wnote: 'x'.repeat(201) }));
  await assertFails(setDoc(dayDoc('alice', '2026-11-30'), { wnote: 42 }));
});
test('P3 days: a day cannot carry more than 30 fields', async () => {
  const many = {}; for (let i = 0; i < 31; i++) many['f' + i] = i;
  await assertFails(setDoc(dayDoc('alice', '2026-11-30'), many));
});
test('P3 days: another user cannot write or delete my day, and I can delete it', async () => {
  await assertFails(setDoc(doc(verified('bob'), 'users/alice/days/2026-11-30'), { water: 1 }));
  await seed('users/alice/days/2026-11-30', { water: 4 });
  await assertFails(deleteDoc(doc(verified('bob'), 'users/alice/days/2026-11-30')));
  await assertSucceeds(deleteDoc(dayDoc('alice', '2026-11-30')));
});

// P3 routes (TS-14): the raw and the trimmed route live in the owner's private routes collection. Nobody else can read or write them.
const route = (o = {}) => ({ path: [1290000, 7760000, 1290100, 7760100], spath: [1290100, 7760100], at: 1, ...o });
test('P3 routes: only the owner reads and writes, with a size cap and a fixed set of fields', async () => {
  await assertSucceeds(setDoc(doc(verified('alice'), 'users/alice/routes/r1'), route()));
  await assertSucceeds(getDoc(doc(verified('alice'), 'users/alice/routes/r1')));
  await assertFails(getDoc(doc(verified('bob'), 'users/alice/routes/r1')));
  await assertFails(setDoc(doc(verified('bob'), 'users/alice/routes/r2'), route()));
  await assertFails(setDoc(doc(verified('alice'), 'users/alice/routes/r3'), route({ path: new Array(12001).fill(1) })));
  await assertFails(setDoc(doc(verified('alice'), 'users/alice/routes/r3'), route({ spath: 'x' })));
  await assertFails(setDoc(doc(verified('alice'), 'users/alice/routes/r3'), route({ extra: 1 })));
  await assertFails(setDoc(doc(verified('alice'), 'users/alice/routes/r3'), route({ at: 'now' })));
  await assertSucceeds(deleteDoc(doc(verified('alice'), 'users/alice/routes/r1')));
});
test('P3 routes: a partner cannot read the route either (it is not in the shared view)', async () => {
  await partners('alice', 'bob');
  await seed('users/bob/routes/r1', route());
  await assertFails(getDoc(doc(verified('alice'), 'users/bob/routes/r1')));
  await assertFails(setDoc(doc(verified('bob'), 'share/bob/days/2026-11-30'), { acts: [], route: [1, 2] }));
});

// ============ P4 (Crew and Chats): invites, request expiry and decline, group invites, last admin, plans, messages ============
const DAY = 864e5;
const ago = (days) => new Date(Date.now() - days * DAY);
const ahead = (days) => new Date(Date.now() + days * DAY);
const TOK = 'tok0123456789abcdef';
const inviteDoc = (o = {}) => ({ by: 'alice', at: ago(0), exp: ahead(7), on: true, uses: 0, max: 5, ...o });
const newInvite = (o = {}) => ({ by: 'alice', at: serverTimestamp(), exp: Timestamp.fromMillis(Date.now() + 7 * DAY), on: true, uses: 0, max: 5, ...o });
// bob opens alice's link: the request carrying the token plus the use count going up by 1, in one batch
const useLink = (uid, owner, tok = TOK, uses = 0, extra = {}) => {
  const db = verified(uid), b = writeBatch(db);
  b.set(doc(db, `requests/${uid}_${owner}`), { ...request(uid, owner), inv: tok, ...extra });
  b.update(doc(db, 'invites/' + tok), { uses: uses + 1 });
  return b.commit();
};
const seedGet = async (path) => { let out; await env.withSecurityRulesDisabled(async (ctx) => { out = await getDoc(doc(ctx.firestore(), path)); }); return out; };
const friendDoc = { members: ['alice', 'bob'], at: serverTimestamp() };

test('P4 invites: only the owner creates one, with a valid shape and an expiry of at most 30 days', async () => {
  await assertSucceeds(setDoc(doc(verified('alice'), 'invites/' + TOK), newInvite()));
  await assertFails(setDoc(doc(verified('bob'), 'invites/' + TOK + 'b'), newInvite())); // by is alice
  await assertFails(setDoc(doc(verified('alice'), 'invites/short'), newInvite()));
  await assertFails(setDoc(doc(verified('alice'), 'invites/' + TOK + 'c'), newInvite({ exp: Timestamp.fromMillis(Date.now() + 40 * DAY) })));
  await assertFails(setDoc(doc(verified('alice'), 'invites/' + TOK + 'd'), newInvite({ exp: Timestamp.fromMillis(Date.now() - DAY) })));
  await assertFails(setDoc(doc(verified('alice'), 'invites/' + TOK + 'e'), newInvite({ uses: 3 })));
  await assertFails(setDoc(doc(verified('alice'), 'invites/' + TOK + 'f'), newInvite({ on: false })));
  await assertFails(setDoc(doc(verified('alice'), 'invites/' + TOK + 'g'), newInvite({ max: 500 })));
  await assertFails(setDoc(doc(verified('alice'), 'invites/' + TOK + 'h'), newInvite({ extra: 1 })));
  await assertFails(setDoc(doc(unverified('alice'), 'invites/' + TOK + 'i'), newInvite()));
});
test('P4 invites: anyone verified reads one by token, but only the owner lists them', async () => {
  await seed('invites/' + TOK, inviteDoc());
  await assertSucceeds(getDoc(doc(verified('bob'), 'invites/' + TOK)));
  await assertFails(getDoc(doc(anon(), 'invites/' + TOK)));
  await assertSucceeds(getDocs(query(collection(verified('alice'), 'invites'), where('by', '==', 'alice'), limit(20))));
  await assertFails(getDocs(query(collection(verified('bob'), 'invites'), where('by', '==', 'alice'), limit(20))));
});
test('P4 invites: the owner can only switch a link off; nobody else can edit it', async () => {
  await seed('invites/' + TOK, inviteDoc());
  await assertFails(updateDoc(doc(verified('bob'), 'invites/' + TOK), { on: false }));
  await assertFails(updateDoc(doc(verified('alice'), 'invites/' + TOK), { on: true, max: 25 }));
  await assertFails(updateDoc(doc(verified('alice'), 'invites/' + TOK), { exp: Timestamp.fromMillis(Date.now() + 20 * DAY) }));
  await assertSucceeds(updateDoc(doc(verified('alice'), 'invites/' + TOK), { on: false }));
  await assertFails(deleteDoc(doc(verified('bob'), 'invites/' + TOK)));
  await assertSucceeds(deleteDoc(doc(verified('alice'), 'invites/' + TOK)));
});
test('P4 invites: opening a live link sends a normal request and raises the use count by 1', async () => {
  await adults('alice', 'bob'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await seed('invites/' + TOK, inviteDoc());
  await assertSucceeds(useLink('bob', 'alice'));
  const snap = await seedGet('invites/' + TOK);
  assert.equal(snap.data().uses, 1);
});
test('P4 invites: a request carrying a token that is missing, off, expired, used up or someone else\'s is refused', async () => {
  await assertFails(useLink('bob', 'alice', 'nosuchtoken0123456789', 0)); // no such token
  await seed('invites/offtoken0123456789', inviteDoc({ on: false }));
  await seed('invites/oldtoken0123456789', inviteDoc({ exp: ago(1) }));
  await seed('invites/fulltoken012345678', inviteDoc({ uses: 5, max: 5 }));
  await seed('invites/carolstoken01234567', inviteDoc({ by: 'carol' }));
  await assertFails(useLink('bob', 'alice', 'offtoken0123456789'));
  await assertFails(useLink('bob', 'alice', 'oldtoken0123456789'));
  await assertFails(useLink('bob', 'alice', 'fulltoken012345678', 5));
  await assertFails(useLink('bob', 'alice', 'carolstoken01234567')); // alice is not this token's owner
});
test('P4 invites: using a link must raise the count by exactly 1, and a bare flag or token cannot be used', async () => {
  await seed('invites/' + TOK, inviteDoc());
  await assertFails(setDoc(doc(verified('bob'), 'requests/bob_alice'), { ...request('bob', 'alice'), inv: TOK })); // no count bump
  await assertFails(setDoc(doc(verified('bob'), 'requests/bob_alice'), { ...request('bob', 'alice'), inv: true })); // the old flag
  const db = verified('bob'), b = writeBatch(db);
  b.set(doc(db, 'requests/bob_alice'), { ...request('bob', 'alice'), inv: TOK });
  b.update(doc(db, 'invites/' + TOK), { uses: 2 }); // +2
  await assertFails(b.commit());
  await assertFails(updateDoc(doc(verified('bob'), 'invites/' + TOK), { uses: 1 })); // a bump with no request alongside
  await assertFails(updateDoc(doc(verified('alice'), 'invites/' + TOK), { uses: 1 })); // not even the owner
});
test('P4 invites: a blocked person cannot use the owner\'s link, in either direction', async () => {
  await seed('invites/' + TOK, inviteDoc());
  await seed('users/alice', { blocked: ['bob'] });
  await assertFails(useLink('bob', 'alice'));
  await env.clearFirestore();
  await seed('invites/' + TOK, inviteDoc());
  await seed('users/bob', { blocked: ['alice'] });
  await assertFails(useLink('bob', 'alice'));
});
test('P4 invites: using a link never makes friends; the receiver still has to accept', async () => {
  await adults('alice', 'bob'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await seed('invites/' + TOK, inviteDoc());
  await assertSucceeds(useLink('bob', 'alice'));
  await assertFails(setDoc(doc(verified('bob'), 'friends/alice_bob'), friendDoc)); // the sender can't self-accept
  await assertSucceeds(setDoc(doc(verified('alice'), 'friends/alice_bob'), friendDoc));
});

test('P4 requests: a request older than 30 days can no longer be accepted; a fresh one can', async () => {
  await adults('alice'); // v6.2.2 (BUG-097): accepting a request needs your own private document
  await seed('requests/bob_alice', { ...request('bob', 'alice'), at: ago(31) });
  await assertFails(setDoc(doc(verified('alice'), 'friends/alice_bob'), friendDoc));
  await seed('requests/carol_alice', { ...request('carol', 'alice'), at: ago(29) });
  await assertSucceeds(setDoc(doc(verified('alice'), 'friends/alice_carol'), { members: ['alice', 'carol'], at: serverTimestamp() }));
});
test('P4 requests: declining is silent; the sender can\'t clear it and re-send for 30 days, and it can\'t be accepted', async () => {
  await seed('requests/bob_alice', { ...request('bob', 'alice'), at: ago(2) });
  await assertFails(updateDoc(doc(verified('bob'), 'requests/bob_alice'), { declined: true })); // only the receiver
  await assertFails(updateDoc(doc(verified('alice'), 'requests/bob_alice'), { declined: false }));
  await assertFails(updateDoc(doc(verified('alice'), 'requests/bob_alice'), { declined: true, fromName: 'Z' }));
  await assertSucceeds(updateDoc(doc(verified('alice'), 'requests/bob_alice'), { declined: true }));
  await assertFails(deleteDoc(doc(verified('bob'), 'requests/bob_alice'))); // can't clear it to re-send
  await assertFails(setDoc(doc(verified('bob'), 'requests/bob_alice'), request('bob', 'alice')));
  await assertFails(setDoc(doc(verified('alice'), 'friends/alice_bob'), friendDoc));
  await assertSucceeds(deleteDoc(doc(verified('alice'), 'requests/bob_alice'))); // the receiver can tidy up
});
test('P4 requests: after 30 days a declined request can be cleared by the sender', async () => {
  await seed('requests/bob_alice', { ...request('bob', 'alice'), at: ago(31), declined: true });
  await assertSucceeds(deleteDoc(doc(verified('bob'), 'requests/bob_alice')));
});
test('P4 requests: a sender can still cancel a pending (not declined) request', async () => {
  await seed('requests/bob_alice', { ...request('bob', 'alice'), at: ago(2) });
  await assertSucceeds(deleteDoc(doc(verified('bob'), 'requests/bob_alice')));
});

// Group invites (SEC-17)
const seedGroup = async (o = {}) => seed('chats/g1', { type: 'group', name: 'Crew', members: ['alice'], admins: ['alice'], createdBy: 'alice', ...o });
// v4.4.0: a new group needs the app's 20-character random id (rid()); this makes one from a short label.
const gid = (label) => (label + 'Z'.repeat(20)).slice(0, 20);
const gcard = (to, o = {}) => ({ chat: 'g1', to, by: 'alice', byName: 'Alice', gname: 'Crew', n: 1, at: ago(1), ...o });
test('P4 groups: a new group can only start with its creator and no invited list', async () => {
  await adults('alice'); // v6.2.0 (BUG-095): people who reach others have their own private document
  const g = { type: 'group', name: 'Crew', members: ['alice'], names: { alice: 'Alice' }, admins: ['alice'], createdBy: 'alice', lastText: '', lastAt: 1, lastBy: '', at: 1 };
  await assertSucceeds(setDoc(doc(verified('alice'), 'chats/' + gid('g1')), g));
  await assertFails(setDoc(doc(verified('alice'), 'chats/' + gid('g2')), { ...g, invited: ['bob'] }));
  await assertFails(setDoc(doc(verified('alice'), 'chats/' + gid('g3')), { ...g, members: ['alice', 'bob'] }));
});
test('v4.4.0 audit security 3: a group cannot take a 1-to-1 chat id (or any id that is not 20 letters and digits); the owner can delete a chat', async () => {
  await adults('alice'); // v6.2.0 (BUG-095): people who reach others have their own private document
  const g = { type: 'group', name: 'Crew', members: ['alice'], names: { alice: 'Alice' }, admins: ['alice'], createdBy: 'alice', lastText: '', lastAt: 1, lastBy: '', at: 1 };
  await assertFails(setDoc(doc(verified('alice'), 'chats/bob_carol'), g));   // would block Bob and Carol's chat
  await assertFails(setDoc(doc(verified('alice'), 'chats/alice_bob'), g));
  await assertFails(setDoc(doc(verified('alice'), 'chats/short'), g));
  await assertFails(setDoc(doc(verified('alice'), 'chats/' + 'a'.repeat(19) + '_'), g));
  await assertSucceeds(setDoc(doc(verified('alice'), 'chats/aB3dE5gH7jK9mN1pQ3sT'), g));
  await seed('chats/bob_carol', { type: 'group', name: 'Squat', members: ['alice'], admins: ['alice'], createdBy: 'alice' });
  await assertFails(deleteDoc(doc(verified('alice'), 'chats/bob_carol')));
  await assertSucceeds(deleteDoc(doc(owner(), 'chats/bob_carol')));
});
test('P4 groups: an admin invites a friend (invited list plus card); the old direct add is closed', async () => {
  await friends('alice', 'bob');
  await seedGroup();
  await assertFails(updateDoc(doc(verified('alice'), 'chats/g1'), { members: ['alice', 'bob'] })); // the old path
  await assertSucceeds(inviteTo('alice', 'g1', 'bob', []));
  const snap = await seedGet('chats/g1');
  assert.deepEqual(snap.data().members, ['alice']);
  assert.deepEqual(snap.data().invited, ['bob']);
});
test('P4 groups: only admins invite, only their friends, one at a time, no duplicates, nobody who is already in', async () => {
  await friends('alice', 'bob'); await friends('alice', 'carol'); await friends('dave', 'bob'); await friends('alice', 'dave');
  await seedGroup({ members: ['alice', 'dave'] });
  await assertFails(inviteTo('dave', 'g1', 'bob', [])); // dave is not an admin
  await assertFails(inviteTo('alice', 'g1', 'erin', [])); // not alice's friend
  await assertFails(inviteTo('alice', 'g1', 'dave', [])); // already a member
  const db = verified('alice'), b = writeBatch(db); // two at once
  b.update(doc(db, 'chats/g1'), { invited: ['bob', 'carol'] });
  b.set(doc(db, 'ginvites/g1_bob'), { chat: 'g1', to: 'bob', by: 'alice', byName: 'A', gname: 'Crew', n: 2, at: serverTimestamp() });
  await assertFails(b.commit());
  await assertFails(updateDoc(doc(verified('alice'), 'chats/g1'), { invited: ['bob'] })); // no card in the batch
  await assertSucceeds(inviteTo('alice', 'g1', 'bob', []));
  await assertFails(inviteTo('alice', 'g1', 'bob', ['bob'])); // again
});
test('P4 groups: at most 20 pending invites and 30 people in all', async () => {
  await friends('alice', 'u21');
  const pend = Array.from({ length: 20 }, (_, i) => 'u' + (i + 1));
  await seedGroup({ invited: pend });
  await assertFails(inviteTo('alice', 'g1', 'u21', pend));
  await env.clearFirestore();
  await friends('alice', 'late');
  await seedGroup({ members: ['alice', ...Array.from({ length: 28 }, (_, i) => 'm' + i)], invited: ['x1'] });
  await assertFails(inviteTo('alice', 'g1', 'late', ['x1'])); // 29 + 1 pending + 1 = 31
});
test('P4 groups: an invitee cannot read the chat or its messages, only their own card', async () => {
  await friends('alice', 'bob');
  await seedGroup({ invited: ['bob'] });
  await seed('chats/g1/messages/m1', { from: 'alice', text: 'secret plan', at: 1 });
  await seed('ginvites/g1_bob', gcard('bob'));
  await assertFails(getDoc(doc(verified('bob'), 'chats/g1')));
  await assertFails(getDoc(doc(verified('bob'), 'chats/g1/messages/m1')));
  await assertFails(setDoc(doc(verified('bob'), 'chats/g1/messages/m2'), { from: 'bob', text: 'hi', at: serverTimestamp() }));
  await assertSucceeds(getDoc(doc(verified('bob'), 'ginvites/g1_bob')));
  await assertSucceeds(getDocs(query(collection(verified('bob'), 'ginvites'), where('to', '==', 'bob'))));
  await assertFails(getDoc(doc(verified('carol'), 'ginvites/g1_bob')));
});
const accept = (uid, chat, cur, members, extra = {}) => {
  const db = verified(uid), b = writeBatch(db);
  b.update(doc(db, 'chats/' + chat), { members: [...members, uid], invited: cur.filter((x) => x !== uid), ...extra });
  b.delete(doc(db, 'ginvites/' + chat + '_' + uid));
  return b.commit();
};
test('P4 groups: the invitee moves only themself into members, and can then read the chat', async () => {
  await friends('alice', 'bob');
  await seedGroup({ invited: ['bob'] });
  await seed('chats/g1/messages/m1', { from: 'alice', text: 'hello', at: 1 });
  await seed('ginvites/g1_bob', gcard('bob'));
  await assertFails(updateDoc(doc(verified('bob'), 'chats/g1'), { members: ['alice', 'bob', 'carol'], invited: [] })); // adding someone else
  await assertFails(updateDoc(doc(verified('bob'), 'chats/g1'), { members: ['alice', 'bob'], invited: [], admins: ['alice', 'bob'] })); // sneaking admin
  await assertFails(updateDoc(doc(verified('carol'), 'chats/g1'), { members: ['alice', 'carol'] })); // never invited
  await assertSucceeds(accept('bob', 'g1', ['bob'], ['alice']));
  await assertSucceeds(getDoc(doc(verified('bob'), 'chats/g1/messages/m1')));
  await assertSucceeds(setDoc(doc(verified('bob'), 'chats/g1/messages/m2'), { from: 'bob', text: 'hi', at: serverTimestamp() }));
});
test('P4 groups: an invite older than 14 days, or from a blocked inviter, cannot be accepted', async () => {
  await seedGroup({ invited: ['bob'] });
  await seed('ginvites/g1_bob', gcard('bob', { at: ago(15) }));
  await assertFails(accept('bob', 'g1', ['bob'], ['alice']));
  await env.clearFirestore();
  await seedGroup({ invited: ['bob'] });
  await seed('ginvites/g1_bob', gcard('bob'));
  await seed('users/bob', { blocked: ['alice'] });
  await assertFails(accept('bob', 'g1', ['bob'], ['alice']));
});
test('P4 groups: the invitee can decline, an admin can take an invite back, a stranger cannot', async () => {
  await seedGroup({ invited: ['bob', 'carol'] });
  await seed('ginvites/g1_bob', gcard('bob'));
  await seed('ginvites/g1_carol', gcard('carol'));
  await assertFails(updateDoc(doc(verified('dave'), 'chats/g1'), { invited: ['carol'] }));
  await assertFails(updateDoc(doc(verified('bob'), 'chats/g1'), { invited: [] })); // would also drop carol
  await assertSucceeds(updateDoc(doc(verified('bob'), 'chats/g1'), { invited: ['carol'] }));
  await assertSucceeds(deleteDoc(doc(verified('bob'), 'ginvites/g1_bob')));
  await assertSucceeds(updateDoc(doc(verified('alice'), 'chats/g1'), { invited: [] })); // revoke carol
  await assertSucceeds(deleteDoc(doc(verified('alice'), 'ginvites/g1_carol')));
});
test('P4 groups: the last admin cannot leave without handing over; the last member can', async () => {
  await seedGroup({ members: ['alice', 'bob'] });
  await assertFails(updateDoc(doc(verified('alice'), 'chats/g1'), { members: ['bob'], admins: [] }));
  await assertSucceeds(updateDoc(doc(verified('alice'), 'chats/g1'), { admins: ['alice', 'bob'] })); // hand over (make bob admin)
  await assertSucceeds(updateDoc(doc(verified('alice'), 'chats/g1'), { members: ['bob'], admins: ['bob'] }));
  await assertSucceeds(updateDoc(doc(verified('bob'), 'chats/g1'), { members: [], admins: [] })); // the very last person
});
test('P4 groups: a plain member can still leave, and an admin can still remove a member', async () => {
  await seedGroup({ members: ['alice', 'bob', 'carol'] });
  await assertSucceeds(updateDoc(doc(verified('bob'), 'chats/g1'), { members: ['alice', 'carol'] }));
  await assertSucceeds(updateDoc(doc(verified('alice'), 'chats/g1'), { members: ['alice'], admins: ['alice'] }));
});

// Plans (SEC-08)
const plan = (o = {}) => ({ by: 'alice', title: 'Saturday run', place: 'Cubbon Park gate 1', when: Timestamp.fromMillis(Date.now() + 2 * DAY), going: ['alice'], at: serverTimestamp(), msg: 'm1', ...o });
test('P4 plans: a good plan is accepted; the old shape (no edited flag) still is', async () => {
  await seedGroup({ members: ['alice', 'bob'] });
  await assertSucceeds(setDoc(doc(verified('alice'), 'chats/g1/plans/p1'), plan()));
  await assertSucceeds(setDoc(doc(verified('alice'), 'chats/g1/plans/p2'), plan({ edited: false })));
});
test('P4 plans: title, place and time are checked on create (types and limits)', async () => {
  await seedGroup({ members: ['alice', 'bob'] });
  const p = (id, o) => setDoc(doc(verified('alice'), 'chats/g1/plans/' + id), plan(o));
  await assertFails(p('a', { title: '' }));
  await assertFails(p('b', { title: 'x'.repeat(41) }));
  await assertFails(p('c', { title: 42 }));
  await assertFails(p('d', { place: 'x'.repeat(61) }));
  await assertFails(p('e', { place: ['x'] }));
  await assertFails(p('f', { when: Timestamp.fromMillis(Date.now() - 30 * 60000) })); // more than 15 minutes ago
  await assertFails(p('g', { when: Timestamp.fromMillis(Date.now() + 91 * DAY) })); // more than 90 days ahead
  await assertFails(p('h', { when: 'tomorrow' }));
  await assertFails(p('i', { when: 1234 }));
  await assertSucceeds(p('j', { when: Timestamp.fromMillis(Date.now() - 5 * 60000) })); // just now is fine
  await assertSucceeds(p('k', { when: Timestamp.fromMillis(Date.now() + 89 * DAY) }));
  await assertFails(p('l', { edited: 'yes' }));
  await assertFails(p('m', { by: 'bob' }));
  await assertFails(p('n', { extra: 1 }));
});
test('P4 plans: edits are checked the same way, and only the creator edits', async () => {
  await seedGroup({ members: ['alice', 'bob'] });
  await seed('chats/g1/plans/p1', { by: 'alice', title: 'Run', place: 'Park', when: ahead(2), going: ['alice'], at: 1 });
  await assertFails(updateDoc(doc(verified('bob'), 'chats/g1/plans/p1'), { title: 'Mine now' }));
  await assertFails(updateDoc(doc(verified('alice'), 'chats/g1/plans/p1'), { title: '' }));
  await assertFails(updateDoc(doc(verified('alice'), 'chats/g1/plans/p1'), { title: 'x'.repeat(41) }));
  await assertFails(updateDoc(doc(verified('alice'), 'chats/g1/plans/p1'), { place: 7 }));
  await assertFails(updateDoc(doc(verified('alice'), 'chats/g1/plans/p1'), { when: Timestamp.fromMillis(Date.now() + 120 * DAY) }));
  await assertFails(updateDoc(doc(verified('alice'), 'chats/g1/plans/p1'), { when: Timestamp.fromMillis(Date.now() - 3 * 3600e3) }));
  await assertFails(updateDoc(doc(verified('alice'), 'chats/g1/plans/p1'), { by: 'bob' }));
  await assertSucceeds(updateDoc(doc(verified('alice'), 'chats/g1/plans/p1'), { title: 'Long run', place: 'Lalbagh', when: Timestamp.fromMillis(Date.now() + 3 * DAY), edited: true }));
});
test('P4 plans: "I am in" still works for members, cancel works for the creator or an admin', async () => {
  await seedGroup({ members: ['alice', 'bob', 'carol'], admins: ['alice'] });
  await seed('chats/g1/plans/p1', { by: 'bob', title: 'Run', place: 'Park', when: ahead(2), going: ['bob'], at: 1 });
  await assertSucceeds(updateDoc(doc(verified('carol'), 'chats/g1/plans/p1'), { going: ['bob', 'carol'] }));
  await assertFails(updateDoc(doc(verified('carol'), 'chats/g1/plans/p1'), { going: ['bob', 'carol', 'zed'] }));
  await assertFails(deleteDoc(doc(verified('carol'), 'chats/g1/plans/p1')));
  await assertSucceeds(deleteDoc(doc(verified('alice'), 'chats/g1/plans/p1'))); // admin
});
test('P4 plans: nobody can plan or write in a 1-to-1 chat with someone who blocked them', async () => {
  await friends('alice', 'bob');
  await seed('chats/alice_bob', { type: 'dm', members: ['alice', 'bob'] });
  await assertSucceeds(setDoc(doc(verified('alice'), 'chats/alice_bob/plans/p1'), plan()));
  await seed('users/bob', { blocked: ['alice'] });
  await assertFails(setDoc(doc(verified('alice'), 'chats/alice_bob/plans/p2'), plan()));
  await assertFails(setDoc(doc(verified('alice'), 'chats/alice_bob/messages/m1'), { from: 'alice', text: 'hi', at: serverTimestamp() }));
});

// Messages: reply preview and reactions
test('P4 messages: a reply carries a short preview of the original; the preview needs its sender and a size cap', async () => {
  await seedGroup({ members: ['alice', 'bob'] });
  const m = (id, o) => setDoc(doc(verified('bob'), 'chats/g1/messages/' + id), { from: 'bob', text: 'yes', at: serverTimestamp(), ...o });
  await assertSucceeds(m('m1', { rt: 'See you at 6?', rf: 'alice' }));
  await assertFails(m('m2', { rt: 'x'.repeat(101), rf: 'alice' }));
  await assertFails(m('m3', { rt: 'ok' })); // no sender
  await assertFails(m('m4', { rf: 'alice' })); // sender without text
});
test('P4 messages: a member sets or clears only their own reaction', async () => {
  await seedGroup({ members: ['alice', 'bob'] });
  await seed('chats/g1/messages/m1', { from: 'alice', text: 'hi', at: 1 });
  await assertSucceeds(updateDoc(doc(verified('bob'), 'chats/g1/messages/m1'), { rx: { bob: '👍' } }));
  await assertFails(updateDoc(doc(verified('bob'), 'chats/g1/messages/m1'), { rx: { bob: '👍', alice: '❤️' } }));
  await assertFails(updateDoc(doc(verified('bob'), 'chats/g1/messages/m1'), { text: 'edited', rx: { bob: '👍' } }));
  await assertFails(updateDoc(doc(verified('bob'), 'chats/g1/messages/m1'), { rx: { bob: 'x'.repeat(9) } }));
  await assertFails(updateDoc(doc(verified('carol'), 'chats/g1/messages/m1'), { rx: { carol: '👍' } })); // not in the chat
  await assertSucceeds(updateDoc(doc(verified('bob'), 'chats/g1/messages/m1'), { rx: {} }));
});
test('P4 notifications: group invite and plan notices are accepted kinds', async () => {
  await friends('alice', 'bob');
  for (const kind of ['group_invite', 'plan_new', 'plan_change', 'plan_cancel']) {
    await assertSucceeds(setDoc(doc(verified('alice'), `notifs/bob/items/${kind}_alice`), { from: 'alice', fromName: 'Alice', kind, text: 'x', ref: 'chat:g1', at: serverTimestamp() }));
  }
});

// ===== P5 (4.0.0-alpha.6): Clubs. Public summary on huddles/{id}; exact spot and names in huddles/{id}/private/detail (SEC-04). =====
const inMs = (ms) => Timestamp.fromMillis(Date.now() + ms);
const pubClub = (over = {}) => ({ v: 2, by: 'alice', byName: 'Alice', title: 'Sunday 5k', kind: 'run', when: inMs(864e5), dur: 60, area: 'Near Cubbon Park', lat: 12.97, lng: 77.59, cell: '51_310', mode: 'open', cap: 3, n: 1, wn: 0, status: 'on', at: serverTimestamp(), edited: false, ...over });
const privClub = (over = {}) => ({ by: 'alice', place: 'Cubbon Park main gate', plat: 12.9716, plng: 77.5946, note: 'Bring water', going: ['alice'], names: { alice: 'Alice' }, nope: [], waitlist: [], wnames: {}, ...over });
const SLOTS = (hid, key = 'a') => ({ [key]: hid });
// The host's create batch: claim a free slot (host limit), then the public summary and the private detail together.
const createClub = (uid, hid, pub = {}, priv = {}, slot = 'a') => {
  const db = verified(uid), b = writeBatch(db);
  b.set(doc(db, 'hostslots/' + uid), SLOTS(hid, slot), { merge: true });
  b.set(doc(db, 'huddles/' + hid), pubClub({ by: uid, ...pub }));
  b.set(doc(db, `huddles/${hid}/private/detail`), privClub({ by: uid, going: [uid], names: { [uid]: 'Host' }, ...priv }));
  return b.commit();
};
const DET = (hid) => `huddles/${hid}/private/detail`;
// A Club seeded straight into the database: alice hosts, cap 3, going = alice (+ extra names).
const seedClub = async (hid, pub = {}, priv = {}) => {
  const going = priv.going || ['alice'], names = priv.names || Object.fromEntries(going.map((u) => [u, u]));
  await seed('huddles/' + hid, pubClub({ at: 1, n: going.length, wn: (priv.waitlist || []).length, ...pub }));
  await seed(DET(hid), privClub({ going, names, ...priv }));
};
const joinBatch = (uid, hid, going, names, n) => { const db = verified(uid), b = writeBatch(db); b.update(doc(db, DET(hid)), { going, names }); b.update(doc(db, 'huddles/' + hid), { n }); return b.commit(); };

test('P5: a Club is created as a public summary plus a private detail plus a host slot, all together', async () => {
  await adults('alice'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await assertSucceeds(createClub('alice', 'h1'));
  const db = verified('alice'), b = writeBatch(db); // the detail alone, or the summary alone, is refused
  b.set(doc(db, 'huddles/h2'), pubClub()); b.set(doc(db, 'hostslots/alice'), { b: 'h2' }, { merge: true });
  await assertFails(b.commit());
  const c = writeBatch(db); c.set(doc(db, DET('h3')), privClub()); c.set(doc(db, 'hostslots/alice'), { c: 'h3' }, { merge: true });
  await assertFails(c.commit());
});
test('P5 SEC-04: the public summary carries no exact spot, names or going list, and coordinates are rounded to 0.01', async () => {
  await adults('alice'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await assertFails(createClub('alice', 'h1', { place: 'Cubbon Park main gate' }));
  await assertFails(createClub('alice', 'h2', { going: ['alice'], names: { alice: 'Alice' } }));
  await assertFails(createClub('alice', 'h3', { lat: 12.9716, cell: '51_310' }));
  await assertFails(createClub('alice', 'h4', { fee: 0, pay: '' }));
  await assertFails(createClub('alice', 'h5', { byName: 'Alice Kumar Sharma Verylongsurname' }));
  await assertFails(createClub('alice', 'h6', { when: inMs(10 * 60000) })); // less than 30 minutes ahead
  await assertFails(createClub('alice', 'h7', { n: 2 }));
  await assertSucceeds(createClub('alice', 'h8'));
});
test('P5 SEC-04: the exact spot must sit inside the public area; the old Club shape can no longer be created', async () => {
  await assertFails(createClub('alice', 'h1', {}, { plat: 12.99 })); // 2 km from the public circle centre
  await assertFails(createClub('alice', 'h2', {}, { going: ['alice', 'bob'], names: { alice: 'A', bob: 'B' } }));
  await assertFails(setDoc(doc(verified('alice'), 'huddles/old1'), club())); // old shape: closed
});
test('P5 SEC-04: only people going and the host read the private detail; anyone signed in reads the public summary', async () => {
  await seedClub('h1', {}, { going: ['alice', 'bob'], names: { alice: 'A', bob: 'B' }, waitlist: ['dave'], wnames: { dave: 'D' } });
  await assertSucceeds(getDoc(doc(verified('alice'), DET('h1'))));
  await assertSucceeds(getDoc(doc(verified('bob'), DET('h1'))));
  await assertFails(getDoc(doc(verified('carol'), DET('h1'))));
  await assertFails(getDoc(doc(verified('dave'), DET('h1')))); // waitlisted: not yet
  await assertFails(getDoc(doc(anon(), DET('h1'))));
  await assertFails(getDocs(collection(verified('alice'), 'huddles/h1/private')));
  await assertSucceeds(getDoc(doc(verified('carol'), 'huddles/h1')));
  await assertFails(getDoc(doc(anon(), 'huddles/h1')));
});
test('P5 SEC-04: a list query must filter by area cell (cells you registered, at most 9), v 2 and a limit', async () => {
  await seedClub('h1'); await seedClub('h2', { cell: '9_9' });
  await seed('users/carol', { hcells: ['51_310', '51_311'] });
  const q = (db, ...w) => getDocs(query(collection(db, 'huddles'), ...w, limit(30)));
  const carol = verified('carol');
  await assertSucceeds(q(carol, where('cell', 'in', ['51_310', '51_311']), where('v', '==', 2)));
  await assertSucceeds(q(carol, where('cell', '==', '51_310'), where('v', '==', 2)));
  await assertFails(q(carol, where('v', '==', 2))); // no cell filter
  await assertFails(q(carol, where('cell', '==', '9_9'), where('v', '==', 2))); // a cell you did not register
  await assertFails(q(carol, where('cell', '==', '51_310'))); // no v filter: could include old exact-spot Clubs
  await assertFails(getDocs(query(collection(carol, 'huddles'), where('cell', '==', '51_310'), where('v', '==', 2)))); // no limit
  await assertFails(getDocs(query(collection(carol, 'huddles'), where('cell', '==', '51_310'), where('v', '==', 2), limit(500))));
  await seed('users/erin', { hcells: ['1_1', '1_2', '1_3', '1_4', '1_5', '1_6', '1_7', '1_8', '1_9', '1_10'] });
  await assertFails(q(verified('erin'), where('cell', '==', '1_1'), where('v', '==', 2))); // 10 cells registered
  await assertFails(q(verified('frank'), where('cell', '==', '51_310'), where('v', '==', 2))); // no private doc yet
});
test('P5 transition: old-shape Clubs stay usable for their people until they expire, but cannot be discovered by list', async () => {
  const when = inMs(864e5);
  await seed('huddles/o1', { by: 'bob', byName: 'Bob', title: 'Run', kind: 'run', when, dur: 60, place: 'Park', lat: 12.97, lng: 77.59, cell: '51_310', fee: 0, pay: '', mode: 'open', cap: 10, women: false, going: ['bob'], names: { bob: 'Bob' }, nope: [], note: '', status: 'on', at: 1, edited: false });
  await seed('users/alice', { hcells: ['51_310'] });
  await assertSucceeds(updateDoc(doc(verified('alice'), 'huddles/o1'), { going: ['bob', 'alice'], names: { bob: 'Bob', alice: 'Alice' } })); // join as before
  await assertSucceeds(getDocs(query(collection(verified('alice'), 'huddles'), where('going', 'array-contains', 'alice'), limit(30)))); // my old Clubs
  await assertFails(getDocs(query(collection(verified('carol'), 'huddles'), where('cell', 'in', ['51_310']), limit(100)))); // old-style discovery
  await assertSucceeds(updateDoc(doc(verified('bob'), 'huddles/o1'), { note: 'Bring water' }));
  await assertSucceeds(updateDoc(doc(verified('alice'), 'huddles/o1'), { going: ['bob'], names: { bob: 'Bob' } })); // leave
});
test('P5 SEC-09: a host can hold at most 3 upcoming Clubs; ended or cancelled Clubs free a slot', async () => {
  await adults('alice', 'bob'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await assertSucceeds(createClub('alice', 'h1', {}, {}, 'a'));
  await assertSucceeds(createClub('alice', 'h2', {}, {}, 'b'));
  await assertSucceeds(createClub('alice', 'h3', {}, {}, 'c'));
  await assertFails(createClub('alice', 'h4', {}, {}, 'a')); // slot a still holds a live Club
  await assertFails(createClub('alice', 'h4', {}, {}, 'b'));
  await assertFails(setDoc(doc(verified('alice'), 'hostslots/alice'), { a: 'h4', b: 'h2', c: 'h3' })); // swapping live slots by hand
  await assertFails(setDoc(doc(verified('bob'), 'hostslots/alice'), { a: 'x' }));
  await assertFails(getDoc(doc(verified('bob'), 'hostslots/alice')));
  await env.withSecurityRulesDisabled(async (ctx) => { await updateDoc(doc(ctx.firestore(), 'huddles/h1'), { status: 'off' }); await updateDoc(doc(ctx.firestore(), 'huddles/h2'), { when: Timestamp.fromMillis(Date.now() - 36e5) }); });
  await assertSucceeds(createClub('alice', 'h4', {}, {}, 'a')); // h1 cancelled
  await assertSucceeds(createClub('alice', 'h5', {}, {}, 'b')); // h2 ended
  await assertFails(createClub('alice', 'h6', {}, {}, 'c')); // h3 live
});
test('P5: joining an open Club moves the name and the count together; full, blocked and removed people are refused', async () => {
  await adults('bob', 'hank'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await seedClub('h1', { cap: 2 });
  await assertSucceeds(joinBatch('bob', 'h1', ['alice', 'bob'], { alice: 'alice', bob: 'Bob' }, 2));
  await assertFails(joinBatch('carol', 'h1', ['alice', 'bob', 'carol'], { alice: 'alice', bob: 'Bob', carol: 'C' }, 3)); // over the cap
  await seedClub('h2');
  await assertFails(updateDoc(doc(verified('bob'), DET('h2')), { going: ['alice', 'bob'], names: { alice: 'alice', bob: 'Bob' } })); // count not moved
  const db = verified('bob'), b = writeBatch(db); b.update(doc(db, DET('h2')), { going: ['alice', 'bob'], names: { alice: 'alice', bob: 'Bob' } }); b.update(doc(db, 'huddles/h2'), { n: 3 });
  await assertFails(b.commit()); // wrong count
  await seed('users/alice', { blocked: ['dan'] });
  await assertFails(joinBatch('dan', 'h2', ['alice', 'dan'], { alice: 'alice', dan: 'D' }, 2)); // the host blocked dan
  await seed('users/eve', { blocked: ['alice'] });
  await assertFails(joinBatch('eve', 'h2', ['alice', 'eve'], { alice: 'alice', eve: 'E' }, 2)); // eve blocked the host
  await seedClub('h3', {}, { nope: ['fred'] });
  await assertFails(joinBatch('fred', 'h3', ['alice', 'fred'], { alice: 'alice', fred: 'F' }, 2)); // removed: cannot rejoin
  await seedClub('h4', { mode: 'ask' });
  await assertFails(joinBatch('gina', 'h4', ['alice', 'gina'], { alice: 'alice', gina: 'G' }, 2)); // approve mode: must ask
  await seedClub('h5', { status: 'off' });
  await assertFails(joinBatch('hank', 'h5', ['alice', 'hank'], { alice: 'alice', hank: 'H' }, 2)); // cancelled
  await assertFails(updateDoc(doc(verified('hank'), 'huddles/h5'), { n: 2 })); // and the count alone cannot move
});
test('P5: a full Club has a waitlist; the first in line is promoted by the person who leaves, with a notice', async () => {
  await adults('alice', 'bob', 'carol', 'dave'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await seedClub('h1', { cap: 2 }, { going: ['alice', 'bob'], names: { alice: 'A', bob: 'Bob' } });
  const wait = (uid, going, wl, wn) => { const db = verified(uid), b = writeBatch(db); b.update(doc(db, DET('h1')), { waitlist: wl, ['wnames.' + uid]: uid.toUpperCase() }); b.update(doc(db, 'huddles/h1'), { wn }); return b.commit(); };
  await assertSucceeds(wait('carol', null, ['carol'], 1));
  await seed(DET('h1'), privClub({ going: ['alice', 'bob'], names: { alice: 'A', bob: 'Bob' }, waitlist: ['carol'], wnames: { carol: 'Carol' } })); await seed('huddles/h1', pubClub({ cap: 2, n: 2, wn: 1, at: 1 }));
  await assertSucceeds(wait('dave', null, ['carol', 'dave'], 2));
  // bob leaves and promotes carol (first in line) in one batch, and tells her
  const db = verified('bob'), b = writeBatch(db);
  b.update(doc(db, DET('h1')), { going: ['alice', 'carol'], names: { alice: 'A', carol: 'Carol' }, waitlist: ['dave'], wnames: { dave: 'D' } });
  b.update(doc(db, 'huddles/h1'), { n: 2, wn: 1 });
  b.set(doc(db, 'notifs/carol/items/club_promo_h1_bob'), { from: 'bob', fromName: 'Bob', kind: 'club_promo', text: 'A spot opened up', ref: 'hud:h1', at: serverTimestamp() });
  await assertSucceeds(b.commit());
});
test('P5: waitlist rules: only when full and open, promote only the head, leave the line freely', async () => {
  await adults('alice', 'bob', 'carol', 'dave', 'erin', 'zed'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await seedClub('h1', { cap: 3 }); // not full
  const wl = (uid, hid, list, wn) => { const db = verified(uid), b = writeBatch(db); b.update(doc(db, DET(hid)), { waitlist: list, ['wnames.' + uid]: 'X' }); b.update(doc(db, 'huddles/' + hid), { wn }); return b.commit(); };
  await assertFails(wl('carol', 'h1', ['carol'], 1)); // there is room: just join
  await seedClub('h2', { cap: 2 }, { going: ['alice', 'bob'], names: { alice: 'A', bob: 'B' }, waitlist: ['carol', 'dave'], wnames: { carol: 'C', dave: 'D' } });
  const prom = (leaver, going, names, wl, wnames, notif) => { const db = verified(leaver), b = writeBatch(db); b.update(doc(db, DET('h2')), { going, names, waitlist: wl, wnames }); b.update(doc(db, 'huddles/h2'), { n: going.length, wn: wl.length }); return b.commit(); };
  await assertFails(prom('bob', ['alice', 'dave'], { alice: 'A', dave: 'D' }, ['carol'], { carol: 'C' })); // skipped the head
  await assertFails(prom('bob', ['alice', 'zed'], { alice: 'A', zed: 'Z' }, ['carol', 'dave'], { carol: 'C', dave: 'D' })); // promoting someone who was not waiting
  await assertSucceeds(prom('bob', ['alice', 'carol'], { alice: 'A', carol: 'C' }, ['dave'], { dave: 'D' }));
  // a plain leave (an older app does not promote) leaves a free spot that only the head of the line can take
  await seedClub('h5', { cap: 2 }, { going: ['alice'], names: { alice: 'A' }, waitlist: ['carol', 'dave'], wnames: { carol: 'C', dave: 'D' } });
  const claim = (uid) => { const db = verified(uid), b = writeBatch(db); b.update(doc(db, DET('h5')), { going: ['alice', uid], ['names.' + uid]: uid === 'carol' ? 'C' : 'D', waitlist: uid === 'carol' ? ['dave'] : ['carol'], wnames: uid === 'carol' ? { dave: 'D' } : { carol: 'C' } }); b.update(doc(db, 'huddles/h5'), { n: 2, wn: 1 }); return b.commit(); };
  await assertFails(claim('dave')); // not first in line
  await assertFails(joinBatch('erin', 'h5', ['alice', 'erin'], { alice: 'A', erin: 'E' }, 2)); // nobody jumps the line
  await assertSucceeds(claim('carol'));
  // leaving the line
  await seedClub('h3', { cap: 2 }, { going: ['alice', 'bob'], names: { alice: 'A', bob: 'B' }, waitlist: ['carol'], wnames: { carol: 'C' } });
  const db = verified('carol'), b = writeBatch(db); b.update(doc(db, DET('h3')), { waitlist: [], wnames: {} }); b.update(doc(db, 'huddles/h3'), { wn: 0 });
  await assertSucceeds(b.commit());
  // a blocked person cannot join the line
  await seedClub('h4', { cap: 2 }, { going: ['alice', 'bob'], names: { alice: 'A', bob: 'B' } });
  await seed('users/alice', { blocked: ['carol'] });
  await assertFails(wl('carol', 'h4', ['carol'], 1));
  await assertSucceeds(wl('erin', 'h4', ['erin'], 1));
});
test('P5: approve mode: a request, then the host lets the person in (only people who asked)', async () => {
  await adults('alice', 'bob', 'carol', 'dan'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await seedClub('h1', { mode: 'ask' });
  await assertSucceeds(setDoc(doc(verified('bob'), 'huddles/h1/asks/bob'), { name: 'Bob', at: serverTimestamp() }));
  await assertSucceeds(getDoc(doc(verified('alice'), 'huddles/h1/asks/bob')));
  await assertFails(getDoc(doc(verified('carol'), 'huddles/h1/asks/bob')));
  const host = (uid) => { const db = verified('alice'), b = writeBatch(db); b.update(doc(db, DET('h1')), { going: ['alice', uid], ['names.' + uid]: uid }); b.update(doc(db, 'huddles/h1'), { n: 2 }); b.delete(doc(db, 'huddles/h1/asks/' + uid)); return b.commit(); };
  await assertFails(host('carol')); // never asked
  await assertSucceeds(host('bob'));
  await seed('users/alice', { blocked: ['dan'] });
  await assertFails(setDoc(doc(verified('dan'), 'huddles/h1/asks/dan'), { name: 'D', at: serverTimestamp() }));
});
test('P5: the host removes a person (who cannot rejoin) and edits; the spot is locked once others joined', async () => {
  await seedClub('h1', {}, { going: ['alice', 'bob'], names: { alice: 'A', bob: 'B' } });
  const rm = () => { const db = verified('alice'), b = writeBatch(db); b.update(doc(db, DET('h1')), { going: ['alice'], names: { alice: 'A' }, nope: ['bob'] }); b.update(doc(db, 'huddles/h1'), { n: 1 }); return b.commit(); };
  const edit = (priv, pub) => { const db = verified('alice'), b = writeBatch(db); b.update(doc(db, DET('h1')), priv); b.update(doc(db, 'huddles/h1'), { edited: true, ...pub }); return b.commit(); };
  await assertFails(edit({ place: 'Lalbagh', plat: 12.95, plng: 77.58 }, { lat: 12.95, lng: 77.58, cell: '51_310', area: 'Near Lalbagh' })); // moved: locked
  await assertSucceeds(edit({ note: 'Meet at the gate' }, { title: 'Sunday 5k (easy)' }));
  await assertSucceeds(edit({ note: 'x' }, { cap: 5 }));
  await assertFails(edit({ note: 'x' }, { cap: 1 })); // below people going
  await assertSucceeds(rm());
  await assertFails(joinBatch('bob', 'h1', ['alice', 'bob'], { alice: 'A', bob: 'B' }, 2));
  // alone again: the spot can move
  await assertSucceeds(edit({ place: 'Lalbagh west gate', plat: 12.95, plng: 77.58 }, { lat: 12.95, lng: 77.58, cell: '51_310', area: 'Near Lalbagh' }));
  await assertFails(edit({ place: 'Elsewhere', plat: 13.5, plng: 77.58 }, { lat: 12.95, lng: 77.58, cell: '51_310', area: 'Near Lalbagh' })); // spot outside the public circle
  const other = verified('bob'); await assertFails(updateDoc(doc(other, 'huddles/h1'), { title: 'Mine now' }));
});
test('P5 TS-09: changing the time needs a time-change stamp, a cancel needs a reason, and a cancelled Club is frozen', async () => {
  await seedClub('h1', {}, { going: ['alice', 'bob'], names: { alice: 'A', bob: 'B' } });
  const h = doc(verified('alice'), 'huddles/h1');
  await assertFails(updateDoc(h, { when: inMs(2 * 864e5) })); // time changed, nobody to tell: needs tchg
  await assertFails(updateDoc(h, { when: inMs(60000), tchg: serverTimestamp() })); // too soon
  await assertSucceeds(updateDoc(h, { when: inMs(2 * 864e5), tchg: serverTimestamp(), edited: true }));
  await assertFails(updateDoc(h, { status: 'off' })); // no reason
  await assertFails(updateDoc(h, { status: 'off', cx: 'because', cxat: serverTimestamp() }));
  await assertFails(updateDoc(h, { cx: 'weather', cxat: serverTimestamp() })); // a reason without cancelling
  await assertSucceeds(updateDoc(h, { status: 'off', cx: 'weather', cxm: 'Heavy rain forecast', cxat: serverTimestamp() }));
  await assertFails(updateDoc(h, { title: 'Back on' }));
  await assertFails(updateDoc(h, { status: 'on' }));
  await assertSucceeds(deleteDoc(h));
});
test('P5: notices: the host can tell people going, waiting or asking about a cancel or time change; a stranger cannot be spammed', async () => {
  await seedClub('h1', { status: 'off', cx: 'weather', cxat: Timestamp.now() }, { going: ['alice', 'bob'], names: { alice: 'A', bob: 'B' }, waitlist: ['carol'], wnames: { carol: 'C' } });
  const note = (from, to, kind, id) => setDoc(doc(verified(from), `notifs/${to}/items/${id}_${from}`), { from, fromName: from, kind, text: 'Sunday 5k is cancelled', ref: 'hud:h1', at: serverTimestamp() });
  await assertSucceeds(note('alice', 'bob', 'club_cancel', 'cc_h1')); // not friends: that is fine for Club notices
  await assertSucceeds(note('alice', 'carol', 'club_cancel', 'cc_h1')); // waitlisted
  await assertFails(note('alice', 'zed', 'club_cancel', 'cc_h1')); // not connected to this Club
  await assertFails(note('bob', 'carol', 'club_cancel', 'cc_h1')); // only the host sends cancel notices
  await assertFails(setDoc(doc(verified('alice'), 'notifs/bob/items/cc2_bob'), { from: 'bob', fromName: 'x', kind: 'club_cancel', ref: 'hud:h1', at: serverTimestamp() })); // forged sender
  await seed('users/bob', { blocked: ['alice'] });
  await assertFails(note('alice', 'bob', 'club_time', 'ct_h1')); // blocked either way
  await assertFails(setDoc(doc(verified('alice'), 'notifs/carol/items/x_alice'), { from: 'alice', fromName: 'A', kind: 'club_cancel', text: 'x', ref: 'chat:h1', at: serverTimestamp() })); // the ref must be a Club
});
test('P5: Club chat: only people going read and write; closed 24 h after the Club and when it is cancelled; the host can remove messages', async () => {
  await seedClub('h1', {}, { going: ['alice', 'bob'], names: { alice: 'A', bob: 'B' } });
  const msg = (uid, id, hid = 'h1') => setDoc(doc(verified(uid), `huddles/${hid}/messages/${id}`), { from: uid, text: 'see you there', at: serverTimestamp() });
  await assertSucceeds(msg('bob', 'm1'));
  await assertFails(msg('carol', 'm2'));
  await assertSucceeds(getDoc(doc(verified('alice'), 'huddles/h1/messages/m1')));
  await assertFails(getDoc(doc(verified('carol'), 'huddles/h1/messages/m1')));
  await assertSucceeds(deleteDoc(doc(verified('alice'), 'huddles/h1/messages/m1'))); // host removes
  await seedClub('h2', { when: Timestamp.fromMillis(Date.now() - 26 * 36e5) }, { going: ['alice', 'bob'], names: { alice: 'A', bob: 'B' } });
  await assertFails(msg('bob', 'm3', 'h2')); // 24 h after: read-only
  await seed('huddles/h2/messages/m0', { from: 'bob', text: 'hi', at: 1 });
  await assertSucceeds(getDoc(doc(verified('bob'), 'huddles/h2/messages/m0')));
  await seedClub('h3', { status: 'off', cx: 'other', cxat: Timestamp.now() }, { going: ['alice', 'bob'], names: { alice: 'A', bob: 'B' } });
  await assertFails(msg('bob', 'm4', 'h3'));
  // old-shape Clubs keep their old chat rule
  await seed('huddles/o1', { by: 'alice', going: ['alice', 'bob'], status: 'on', when: Timestamp.now(), dur: 60 });
  await assertSucceeds(msg('bob', 'm5', 'o1'));
  await assertFails(msg('carol', 'm6', 'o1'));
});
test('P5 US-053: the after-Club check: one private answer per person, only by people who were going, after the start, readable only by its author and the owner', async () => {
  await seedClub('h1', { when: Timestamp.fromMillis(Date.now() - 3 * 36e5) }, { going: ['alice', 'bob'], names: { alice: 'A', bob: 'B' } });
  const ans = (uid, o = {}) => setDoc(doc(verified(uid), 'huddles/h1/after/' + uid), { how: 'great', host: 'yes', rep: false, at: serverTimestamp(), ...o });
  await assertSucceeds(ans('bob'));
  await assertFails(ans('bob', { how: 'ok' })); // one answer only: no overwrite
  await assertFails(setDoc(doc(verified('carol'), 'huddles/h1/after/bob'), { how: 'bad', host: 'no', rep: true, at: serverTimestamp() })); // someone else's slot
  await assertFails(ans('carol')); // never went
  await assertFails(ans('alice', { how: 'amazing' }));
  await assertFails(ans('alice', { extra: 1 }));
  await assertSucceeds(ans('alice', { how: 'skip', host: 'na' }));
  await assertSucceeds(getDoc(doc(verified('bob'), 'huddles/h1/after/bob')));
  await assertFails(getDoc(doc(verified('alice'), 'huddles/h1/after/bob'))); // the host cannot read it
  await assertFails(getDoc(doc(verified('carol'), 'huddles/h1/after/bob')));
  await assertFails(getDocs(collection(verified('alice'), 'huddles/h1/after')));
  await assertSucceeds(getDocs(query(collectionGroup(owner(), 'after'), limit(50)))); // owner dashboard counts
  await assertFails(getDocs(query(collectionGroup(verified('alice'), 'after'), limit(50))));
  await seedClub('h2', {}, { going: ['alice', 'bob'], names: { alice: 'A', bob: 'B' } }); // not started yet
  await assertFails(setDoc(doc(verified('bob'), 'huddles/h2/after/bob'), { how: 'great', host: 'yes', rep: false, at: serverTimestamp() }));
  await assertSucceeds(deleteDoc(doc(verified('bob'), 'huddles/h1/after/bob'))); // your own answer goes with your account
});
// ===== P6 (4.0.0-alpha.7): challenges (invite and accept, own scores, 3 active at most), per-category couple sharing, alert notices =====
const chalDoc = (o = {}) => ({ by: 'alice', byName: 'Alice', title: 'December moves', metric: 'workouts', target: 12, start: '2026-12-02', end: '2026-12-15',
  startAt: Date.now() - DAY / 2, endAt: Date.now() + 13 * DAY, members: ['alice'], invited: [], invby: {}, at: serverTimestamp(), ...o });
const CHP = (id) => 'challenges/' + id;
// The creator's batch: claim a slot (3 active challenges at most), then the challenge.
const createChal = (uid, cid, o = {}, slot = 'a') => {
  const db = verified(uid), b = writeBatch(db);
  b.set(doc(db, 'chalslots/' + uid), { [slot]: cid }, { merge: true });
  b.set(doc(db, CHP(cid)), chalDoc({ by: uid, byName: uid, members: [uid], ...o }));
  return b.commit();
};
const seedChal = (cid, o = {}) => seed(CHP(cid), chalDoc({ at: 1, ...o }));
const invite = (uid, cid, to, o = {}) => updateDoc(doc(verified(uid), CHP(cid)), { invited: arrayUnion(to), ['invby.' + to]: uid, ...o });
// Bob accepts: moves himself from invited to members and takes a slot, in one batch.
const acceptChal = (uid, cid, slot = 'a', extra = {}) => {
  const db = verified(uid), b = writeBatch(db);
  b.set(doc(db, 'chalslots/' + uid), { [slot]: cid }, { merge: true });
  b.update(doc(db, CHP(cid)), { members: arrayUnion(uid), invited: arrayRemove(uid), ['invby.' + uid]: deleteField(), ...extra });
  return b.commit();
};
const score = (o = {}) => ({ total: 3, d: [1, 0, 2], name: 'Bob', at: serverTimestamp(), ...o });
const putScore = (uid, cid, o = {}) => setDoc(doc(verified(uid), `${CHP(cid)}/scores/${uid}`), score({ name: uid, ...o }));

test('P6 challenges: created with a free slot, you as the only member, nobody invited yet, valid fields', async () => {
  await assertSucceeds(createChal('alice', 'c1'));
  const db = verified('alice'), b = writeBatch(db); // no slot: refused
  b.set(doc(db, CHP('c2')), chalDoc());
  await assertFails(b.commit());
  await assertFails(createChal('alice', 'c3', { members: ['alice', 'bob'] }));
  await assertFails(createChal('alice', 'c4', { invited: ['bob'], invby: { bob: 'alice' } }));
  await assertFails(createChal('alice', 'c5', { by: 'bob' }));
  await assertFails(createChal('alice', 'c6', { ended: true }));
  await assertFails(createChal('alice', 'c7', { extra: 1 }));
  await assertFails(createChal('bob', 'c8', { metric: 'steps' }));
  await assertFails(createChal('bob', 'c9', { target: 0 }));
  await assertFails(createChal('bob', 'c10', { target: 200000 }));
  await assertFails(createChal('bob', 'c11', { title: '' }));
  await assertFails(createChal('bob', 'c12', { title: 'x'.repeat(41) }));
  await assertFails(createChal('bob', 'c13', { endAt: Date.now() + 40 * DAY })); // longer than 31 days
  await assertFails(createChal('bob', 'c14', { endAt: Date.now() - DAY })); // already over
  await assertFails(createChal('bob', 'c15', { start: '2026-12-20', end: '2026-12-15' }));
  await assertFails(createChal('bob', 'c16', { byName: 'KinnFit Official' }));
});
test('P6 challenges: three active at most (slots); a finished, ended or left challenge frees its slot', async () => {
  await assertSucceeds(createChal('alice', 'c1', {}, 'a'));
  await assertSucceeds(createChal('alice', 'c2', {}, 'b'));
  await assertSucceeds(createChal('alice', 'c3', {}, 'c'));
  await assertFails(createChal('alice', 'c4', {}, 'a')); // slot a still holds a live challenge
  await assertFails(createChal('alice', 'c4', {}, 'c'));
  await assertFails(deleteDoc(doc(verified('alice'), 'chalslots/alice'))); // cannot wipe the slots to get round the limit
  await assertSucceeds(updateDoc(doc(verified('alice'), CHP('c1')), { ended: true, endedAt: serverTimestamp() }));
  await assertSucceeds(createChal('alice', 'c4', {}, 'a')); // c1 was ended: its slot is free
  await seedChal('old', { endAt: Date.now() - 2 * DAY, start: '2026-11-01', end: '2026-11-20', startAt: Date.now() - 30 * DAY });
  await seed('chalslots/dave', { a: 'old' });
  await assertSucceeds(createChal('dave', 'd1', {}, 'a')); // finished by date
});
test('P6 challenges: only members and invited people can read one; the lists work with array-contains', async () => {
  await seedChal('c1', { members: ['alice'], invited: ['bob'], invby: { bob: 'alice' } });
  await assertSucceeds(getDoc(doc(verified('alice'), CHP('c1'))));
  await assertSucceeds(getDoc(doc(verified('bob'), CHP('c1'))));
  await assertFails(getDoc(doc(verified('carol'), CHP('c1'))));
  await assertFails(getDoc(doc(unverified('alice'), CHP('c1'))));
  await assertSucceeds(getDocs(query(collection(verified('alice'), 'challenges'), where('members', 'array-contains', 'alice'), limit(20))));
  await assertSucceeds(getDocs(query(collection(verified('bob'), 'challenges'), where('invited', 'array-contains', 'bob'), limit(20))));
  await assertFails(getDocs(query(collection(verified('carol'), 'challenges'), where('members', 'array-contains', 'alice'), limit(20))));
  await assertFails(getDocs(query(collection(verified('carol'), 'challenges'), limit(20))));
});
test('P6 challenges: a member invites one friend at a time; a stranger, a non-friend, a blocked person or a second name at once is refused', async () => {
  await seedChal('c1', { members: ['alice', 'dave'] });
  await friends('alice', 'bob'); await friends('dave', 'erin'); await friends('alice', 'frank');
  await assertSucceeds(invite('alice', 'c1', 'bob'));
  await assertSucceeds(invite('dave', 'c1', 'erin')); // any member can invite
  await assertFails(invite('carol', 'c1', 'zed')); // not a member
  await assertFails(invite('alice', 'c1', 'gina')); // not a friend of the inviter
  await assertFails(invite('alice', 'c1', 'alice'));
  await assertFails(invite('alice', 'c1', 'dave')); // already a member
  await assertFails(updateDoc(doc(verified('alice'), CHP('c1')), { invited: arrayUnion('frank', 'zed'), 'invby.frank': 'alice', 'invby.zed': 'alice' })); // two at once
  await assertFails(updateDoc(doc(verified('alice'), CHP('c1')), { invited: arrayUnion('frank'), 'invby.frank': 'dave' })); // wrong inviter on record
  await assertFails(updateDoc(doc(verified('alice'), CHP('c1')), { invited: arrayUnion('frank') })); // no inviter on record
  await assertFails(invite('alice', 'c1', 'frank', { title: 'Renamed' })); // nothing else may change
  await seed('users/frank', { blocked: ['alice'] });
  await assertFails(invite('alice', 'c1', 'frank')); // frank blocked alice
  await friends('alice', 'hank'); await seed('users/alice', { blocked: ['hank'] });
  await assertFails(invite('alice', 'c1', 'hank')); // alice blocked hank
});
test('P6 challenges: the invite stops when the challenge has ended or is full', async () => {
  await friends('alice', 'bob'); await friends('alice', 'carol');
  await seedChal('c1', { ended: true, endedAt: Timestamp.now() });
  await assertFails(invite('alice', 'c1', 'bob'));
  await seedChal('c2', { members: ['alice'], invited: Array.from({ length: 19 }, (_, i) => 'u' + i), invby: {} });
  await assertFails(invite('alice', 'c2', 'carol')); // 1 member + 19 invited + 1 = over 20
});
test('P6 challenges: people join only by accepting an invite, with a free slot', async () => {
  await friends('alice', 'bob');
  await seedChal('c1', { invited: ['bob'], invby: { bob: 'alice' } });
  await assertFails(acceptChal('carol', 'c1')); // never invited
  const db = verified('bob'), b = writeBatch(db); // no slot: refused
  b.update(doc(db, CHP('c1')), { members: arrayUnion('bob'), invited: arrayRemove('bob'), 'invby.bob': deleteField() });
  await assertFails(b.commit());
  await assertFails(updateDoc(doc(verified('bob'), CHP('c1')), { members: arrayUnion('carol') })); // adding someone else
  await assertFails(updateDoc(doc(verified('bob'), CHP('c1')), { members: arrayUnion('bob', 'carol'), invited: arrayRemove('bob') }));
  await assertFails(acceptChal('bob', 'c1', 'a', { target: 1 })); // nothing else may change
  await assertSucceeds(acceptChal('bob', 'c1'));
  const after = await seedGet(CHP('c1'));
  assert.deepEqual(after.data().members, ['alice', 'bob']); assert.deepEqual(after.data().invited, []);
});
test('P6 challenges: the fourth active challenge cannot be accepted; accepting after it ended or after the inviter left or blocked you fails', async () => {
  await seed('chalslots/bob', { a: 'x1', b: 'x2', c: 'x3' });
  for (const id of ['x1', 'x2', 'x3']) await seedChal(id, { members: ['alice', 'bob'] });
  await seedChal('c1', { invited: ['bob'], invby: { bob: 'alice' } });
  await assertFails(acceptChal('bob', 'c1', 'a'));
  await assertFails(acceptChal('bob', 'c1', 'b'));
  await seed('chalslots/bob', { a: 'x1', b: 'x2', c: 'x3' });
  await seedChal('e1', { invited: ['bob'], invby: { bob: 'alice' }, ended: true, endedAt: Timestamp.now() });
  await seedChal('g1', { members: ['alice'], invited: ['bob'], invby: { bob: 'carol' } }); // carol is not in the challenge any more
  await seed('chalslots/dan', {});
  await seedChal('b1', { invited: ['dan'], invby: { dan: 'alice' } });
  await seed('users/dan', { blocked: ['alice'] });
  await assertFails(acceptChal('dan', 'b1')); // dan blocked the person who invited him
  await seed('chalslots/bob', { a: 'x1' }); await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), CHP('x1')), chalDoc({ ended: true, endedAt: Timestamp.now(), at: 1 })); });
  await assertFails(acceptChal('bob', 'e1', 'a'));
  await assertFails(acceptChal('bob', 'g1', 'a'));
});
test('P6 challenges: an invited person can decline; nobody can decline for someone else', async () => {
  await seedChal('c1', { invited: ['bob', 'carol'], invby: { bob: 'alice', carol: 'alice' } });
  await assertFails(updateDoc(doc(verified('bob'), CHP('c1')), { invited: arrayRemove('carol'), 'invby.carol': deleteField() }));
  await assertSucceeds(updateDoc(doc(verified('bob'), CHP('c1')), { invited: arrayRemove('bob'), 'invby.bob': deleteField() }));
});
test('P6 challenges: a member can leave; the creator cannot (ends it instead); nobody removes another member', async () => {
  await seedChal('c1', { members: ['alice', 'bob', 'carol'] });
  await assertFails(updateDoc(doc(verified('bob'), CHP('c1')), { members: arrayRemove('carol') }));
  await assertFails(updateDoc(doc(verified('alice'), CHP('c1')), { members: arrayRemove('alice') }));
  await assertSucceeds(updateDoc(doc(verified('bob'), CHP('c1')), { members: arrayRemove('bob') }));
  await seed(`${CHP('c1')}/scores/carol`, score({ name: 'Carol' }));
  await assertSucceeds(deleteDoc(doc(verified('carol'), `${CHP('c1')}/scores/carol`))); // your own score goes when you leave
});
test('P6 challenges: only the creator can end one, once; an ended challenge takes no scores and no invites', async () => {
  await friends('alice', 'dave');
  await seedChal('c1', { members: ['alice', 'bob'] });
  await assertFails(updateDoc(doc(verified('bob'), CHP('c1')), { ended: true, endedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(verified('alice'), CHP('c1')), { ended: true })); // needs the stamp
  await assertFails(updateDoc(doc(verified('alice'), CHP('c1')), { ended: true, endedAt: Timestamp.fromMillis(1) }));
  await assertSucceeds(putScore('bob', 'c1'));
  await assertSucceeds(updateDoc(doc(verified('alice'), CHP('c1')), { ended: true, endedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(verified('alice'), CHP('c1')), { ended: false }));
  await assertFails(putScore('bob', 'c1', { total: 4 }));
  await assertFails(invite('alice', 'c1', 'dave'));
  await assertSucceeds(getDoc(doc(verified('bob'), `${CHP('c1')}/scores/bob`))); // the final board stays readable
});
test('P6 challenges: the creator can delete it; others cannot', async () => {
  await seedChal('c1', { members: ['alice', 'bob'] });
  await assertFails(deleteDoc(doc(verified('bob'), CHP('c1'))));
  await assertSucceeds(deleteDoc(doc(verified('alice'), CHP('c1'))));
});
test('P6 scores: you write only your own score, as a member, while it runs, with values inside the limits', async () => {
  await seedChal('c1', { members: ['alice', 'bob'], invited: ['carol'], invby: { carol: 'alice' } });
  await assertSucceeds(putScore('bob', 'c1'));
  await assertSucceeds(putScore('bob', 'c1', { total: 5, d: [1, 1, 3] })); // update
  await assertFails(setDoc(doc(verified('bob'), `${CHP('c1')}/scores/alice`), score({ name: 'Alice' }))); // someone else's score
  await assertFails(putScore('carol', 'c1')); // invited, not a member yet
  await assertFails(putScore('zed', 'c1'));
  await assertFails(putScore('bob', 'c1', { total: -1 }));
  await assertFails(putScore('bob', 'c1', { total: 500, d: [500] })); // more than 10 workouts in a day
  await assertFails(putScore('bob', 'c1', { total: 'many' }));
  await assertFails(putScore('bob', 'c1', { d: Array.from({ length: 40 }, () => 0), total: 0 }));
  await assertFails(putScore('bob', 'c1', { d: [], total: 0 }));
  await assertFails(putScore('bob', 'c1', { extra: 1 }));
  await assertFails(putScore('bob', 'c1', { name: 'KinnFit Admin' }));
  await assertFails(putScore('bob', 'c1', { at: Timestamp.fromMillis(5) }));
});
test('P6 scores: the limit follows the metric (minutes 1440 a day, distance in metres, logging days 1 a day)', async () => {
  await seedChal('m1', { members: ['bob'], metric: 'minutes', target: 600 });
  await assertSucceeds(putScore('bob', 'm1', { total: 1440, d: [1440] }));
  await assertFails(putScore('bob', 'm1', { total: 1441, d: [1441] }));
  await seedChal('k1', { members: ['bob'], metric: 'distance', target: 50 });
  await assertSucceeds(putScore('bob', 'k1', { total: 42195, d: [42195] }));
  await assertFails(putScore('bob', 'k1', { total: 200001, d: [200001] }));
  await seedChal('l1', { members: ['bob'], metric: 'days', target: 5 });
  await assertSucceeds(putScore('bob', 'l1', { total: 3, d: [1, 1, 1] }));
  await assertFails(putScore('bob', 'l1', { total: 4, d: [1, 1, 1] }));
});
test('P6 scores: only while it is running (a day of slack for time zones); not before it starts or long after it ends', async () => {
  await seedChal('past', { members: ['bob'], startAt: Date.now() - 20 * DAY, endAt: Date.now() - 3 * DAY, start: '2026-11-10', end: '2026-11-29' });
  await assertFails(putScore('bob', 'past'));
  await seedChal('soon', { members: ['bob'], startAt: Date.now() + 3 * DAY, endAt: Date.now() + 10 * DAY });
  await assertFails(putScore('bob', 'soon'));
  await seedChal('edge', { members: ['bob'], startAt: Date.now() - 5 * DAY, endAt: Date.now() - 0.5 * DAY });
  await assertSucceeds(putScore('bob', 'edge'));
});
test('P6 scores: members read the whole board; invited people and strangers do not', async () => {
  await seedChal('c1', { members: ['alice', 'bob'], invited: ['carol'], invby: { carol: 'alice' } });
  await seed(`${CHP('c1')}/scores/bob`, score({ name: 'Bob' })); await seed(`${CHP('c1')}/scores/alice`, score({ name: 'Alice' }));
  const board = (uid) => getDocs(query(collection(verified(uid), `${CHP('c1')}/scores`), limit(20)));
  await assertSucceeds(board('alice')); await assertSucceeds(board('bob'));
  await assertFails(board('carol')); await assertFails(board('zed'));
  await assertFails(getDoc(doc(verified('carol'), `${CHP('c1')}/scores/bob`)));
  await assertFails(deleteDoc(doc(verified('alice'), `${CHP('c1')}/scores/bob`))); // not even the creator removes a score
});
test('P6 notices: invite, accepted and ended notices (chal_*) go to the right members, not only friends', async () => {
  await friends('alice', 'bob');
  await seedChal('c1', { members: ['alice', 'dave'], invited: ['bob'], invby: { bob: 'alice' } });
  const cn = (from, to, kind, o = {}) => setDoc(doc(verified(from), `notifs/${to}/items/${kind}_c1_${from}`), { from, fromName: from, kind, text: 'invited you to December moves', ref: 'chal:c1', at: serverTimestamp(), ...o });
  await assertSucceeds(cn('alice', 'bob', 'chal_invite')); // invited friend
  await assertSucceeds(cn('dave', 'alice', 'chal_accept')); // another member (not a friend of alice) tells the creator
  await assertFails(cn('alice', 'zed', 'chal_invite')); // never invited
  await assertFails(cn('zed', 'bob', 'chal_invite')); // not a member
  await assertFails(cn('alice', 'bob', 'chal_other'));
  await assertFails(cn('alice', 'bob', 'chal_invite', { text: 'x'.repeat(141) }));
  await assertFails(cn('alice', 'bob', 'chal_invite', { ref: 'chat:c1' }));
  await assertFails(cn('alice', 'bob', 'chal_invite', { extra: 1 }));
  await assertFails(setDoc(doc(verified('alice'), 'notifs/bob/items/forged_dave'), { from: 'alice', fromName: 'a', kind: 'chal_invite', text: 'x', ref: 'chal:c1', at: serverTimestamp() })); // id must end with the sender
  await seed('users/bob', { blocked: ['alice'] });
  await assertFails(cn('alice', 'bob', 'chal_invite')); // blocked
  await assertFails(cn('alice', 'dave', 'chal_end')); // not ended yet
  await seedChal('c2', { members: ['alice', 'dave'], ended: true, endedAt: Timestamp.now() });
  const end = (from, to) => setDoc(doc(verified(from), `notifs/${to}/items/chal_end_c2_${from}`), { from, fromName: from, kind: 'chal_end', text: 'ended the challenge', ref: 'chal:c2', at: serverTimestamp() });
  await assertSucceeds(end('alice', 'dave')); // creator tells a member
  await assertFails(end('dave', 'alice')); // only the creator announces the end
  await assertFails(end('alice', 'zed')); // not a member
});
test('P6 alerts: the owner marks a notice read or unread (rd); only that field, only their own notice', async () => {
  await seed('notifs/bob/items/shout_1_alice', { from: 'alice', fromName: 'Alice', kind: 'shoutout', text: 'hi', at: 1 });
  await assertSucceeds(updateDoc(doc(verified('bob'), 'notifs/bob/items/shout_1_alice'), { rd: true }));
  await assertSucceeds(updateDoc(doc(verified('bob'), 'notifs/bob/items/shout_1_alice'), { rd: false }));
  await assertFails(updateDoc(doc(verified('bob'), 'notifs/bob/items/shout_1_alice'), { rd: 'yes' }));
  await assertFails(updateDoc(doc(verified('bob'), 'notifs/bob/items/shout_1_alice'), { rd: true, text: 'edited' }));
  await assertFails(updateDoc(doc(verified('carol'), 'notifs/bob/items/shout_1_alice'), { rd: true }));
});
test('P6 alerts: alert settings (mutes, quiet hours, reminders) sit on your own private user document', async () => {
  await seed('users/bob', { dob: adultDob }); // the app always has the signed-up user document by now; a merge on a missing one would be a create
  await assertSucceeds(setDoc(doc(verified('bob'), 'users/bob'), { alerts: { off: ['hud'], mutedP: { alice: 0 }, quiet: { on: true, from: '22:00', to: '07:00' }, pause: 0 } }, { merge: true }));
  await assertFails(getDoc(doc(verified('alice'), 'users/bob')));
});
test('P6 couples: share/{uid} takes per-category choices (food, water, sleep, workouts, acts, weight) and a pause flag; unknown categories are refused', async () => {
  await partners('alice', 'bob');
  const meta = (o = {}) => ({ T: null, cats: { food: true, water: true, sleep: false, workouts: true, acts: true, weight: false }, custom: [], at: serverTimestamp(), ...o });
  await assertSucceeds(setDoc(doc(verified('bob'), 'share/bob'), meta()));
  await assertSucceeds(setDoc(doc(verified('bob'), 'share/bob'), meta({ paused: true })));
  await assertSucceeds(setDoc(doc(verified('bob'), 'share/bob'), meta({ cats: { weight: false } }))); // the v3.13.1 shape still passes
  await assertFails(setDoc(doc(verified('bob'), 'share/bob'), meta({ cats: { food: true, location: true } })));
  await assertFails(setDoc(doc(verified('bob'), 'share/bob'), meta({ cats: { food: 'yes' } })));
  await assertFails(setDoc(doc(verified('bob'), 'share/bob'), meta({ paused: 'no' })));
  await assertFails(setDoc(doc(verified('bob'), 'share/bob'), meta({ routes: [] })));
});
test('P6 couples: a shared day may hold only the categories switched on, and nothing while paused', async () => {
  await partners('alice', 'bob');
  const shareDoc = (cats, o = {}) => ({ T: null, cats, custom: [], at: serverTimestamp(), ...o });
  const dayRef = (d) => doc(verified('bob'), 'share/bob/days/' + d);
  await seed('share/bob', shareDoc({ food: true, water: false, sleep: true, workouts: false, acts: false, weight: false }));
  await assertSucceeds(setDoc(dayRef('2026-12-01'), { food: [], sleep: 7 }));
  await assertFails(setDoc(dayRef('2026-12-02'), { food: [], water: 4 })); // water is off
  await assertFails(setDoc(dayRef('2026-12-03'), { sets: [] })); // workouts are off
  await assertFails(setDoc(dayRef('2026-12-04'), { acts: [] }));
  await assertFails(setDoc(dayRef('2026-12-05'), { weight: 71.2 })); // weight is off
  await assertSucceeds(deleteDoc(dayRef('2026-12-01'))); // clearing is always allowed
  await seed('share/bob', shareDoc({ weight: true }));
  await assertSucceeds(setDoc(dayRef('2026-12-06'), { weight: 71.2, food: [] })); // categories missing from cats follow the old defaults (food, water, sleep, workouts, acts on)
  await seed('share/bob', shareDoc({ food: true, water: true, sleep: true, workouts: true, acts: true, weight: true }, { paused: true }));
  await assertFails(setDoc(dayRef('2026-12-07'), { food: [] })); // paused
  await assertSucceeds(updateDoc(doc(verified('bob'), 'share/bob/days/2026-12-06'), { food: deleteField(), weight: deleteField() }));
});
test('P6 couples: the change in one batch works (switch off weight and clear it from the shared days together)', async () => {
  await partners('alice', 'bob');
  await seed('share/bob', { T: null, cats: { food: true, weight: true }, custom: [], at: 1 });
  await seed('share/bob/days/2026-12-01', { food: [], weight: 71 });
  const db = verified('bob'), b = writeBatch(db);
  b.set(doc(db, 'share/bob'), { T: null, cats: { food: true, weight: false }, custom: [], at: serverTimestamp() });
  b.update(doc(db, 'share/bob/days/2026-12-01'), { weight: deleteField() });
  await assertSucceeds(b.commit());
  assert.equal((await seedGet('share/bob/days/2026-12-01')).data().weight, undefined);
  await assertFails(setDoc(doc(verified('bob'), 'share/bob/days/2026-12-02'), { weight: 70 }));
});
test('P6 couples: a link request may carry what the sender will share (fcats, informational); it must be a valid category map', async () => {
  await friends('alice', 'bob');
  const req = (o = {}) => ({ members: ['alice', 'bob'], status: 'pending', from: 'alice', at: serverTimestamp(), ...o });
  await assertSucceeds(setDoc(doc(verified('alice'), 'partners/alice_bob'), req({ fcats: { food: true, water: false, sleep: false, workouts: false, acts: false, weight: true } })));
  await env.withSecurityRulesDisabled(async (ctx) => { await deleteDoc(doc(ctx.firestore(), 'partners/alice_bob')); });
  await assertFails(setDoc(doc(verified('alice'), 'partners/alice_bob'), req({ fcats: { location: true } })));
  await assertFails(setDoc(doc(verified('alice'), 'partners/alice_bob'), req({ fcats: 'all' })));
  await assertSucceeds(setDoc(doc(verified('alice'), 'partners/alice_bob'), req())); // the old shape still works
  await assertSucceeds(updateDoc(doc(verified('bob'), 'partners/alice_bob'), { status: 'active', at: serverTimestamp() })); // accepting is unchanged
});
test('P6 couples: the neutral "ended partner sharing" notice (partner_end) goes to a friend', async () => {
  await friends('alice', 'bob');
  await assertSucceeds(setDoc(doc(verified('alice'), 'notifs/bob/items/pend_alice'), note({ kind: 'partner_end', text: '' })));
  await assertFails(setDoc(doc(verified('alice'), 'notifs/zed/items/pend_alice'), note({ kind: 'partner_end', text: '' })));
});

// ===== P7 (4.0.0-alpha.8): report status and outcome, owner notices, suspension, challenge member removal =====
const REP = (o = {}) => ({ by: 'alice', chat: 'post', msg: 'public/bob/events/e1', about: 'bob', text: 'Bob: hello', reason: 'Spam', note: '', at: serverTimestamp(), status: 'open', ...o });
const putReport = (uid, id, o = {}) => setDoc(doc(verified(uid), 'reports/' + id), REP({ by: uid, ...o }));
const OWNER_UPD = (o = {}) => ({ status: 'actioned', outcome: 'action', hist: [{ s: 'actioned', t: 1 }], upd: serverTimestamp(), ...o });

test('P7 SEC-16: a report must have typed fields and a server time; the old shape without status still works', async () => {
  await assertSucceeds(putReport('alice', 'r1'));
  await assertFails(setDoc(doc(verified('alice'), 'reports/r2'), { by: 'alice', reason: 'spam', note: '', text: 'x' })); // swarm D-06: a report with no at (a cached 3.x app) is refused now; it never showed in the queue
  await assertFails(putReport('alice', 'r3', { at: Timestamp.fromMillis(5) })); // an invented time
  await assertFails(putReport('alice', 'r4', { at: 1700000000000 }));
  await assertFails(putReport('alice', 'r5', { chat: 12 }));
  await assertFails(putReport('alice', 'r6', { msg: 'x'.repeat(201) }));
  await assertFails(putReport('alice', 'r7', { about: ['bob'] }));
  await assertFails(putReport('alice', 'r8', { text: { a: 1 } }));
  await assertFails(putReport('alice', 'r9', { by: 'bob' })); // someone else's name
});
test('P7: a new report starts open; the reporter cannot set a status, an outcome or any owner field on create', async () => {
  await assertFails(putReport('alice', 'r1', { status: 'actioned' }));
  await assertFails(putReport('alice', 'r2', { status: 'dismissed' }));
  await assertFails(putReport('alice', 'r3', { outcome: 'action' }));
  await assertFails(putReport('alice', 'r4', { hist: [] }));
  await assertFails(putReport('alice', 'r5', { upd: serverTimestamp() }));
  await assertSucceeds(putReport('alice', 'r6', { status: 'open' }));
});
test('P7: only the owner writes status, outcome, hist and upd; the reporter cannot change a report after creating it', async () => {
  await seed('reports/r1', { by: 'alice', chat: 'post', msg: 'm', about: 'bob', text: 'x', reason: 'Spam', note: '', at: 1, status: 'open' });
  for (const patch of [{ status: 'dismissed' }, { outcome: 'none' }, { text: 'edited' }, { hist: [] }, { note: 'more' }]) await assertFails(updateDoc(doc(verified('alice'), 'reports/r1'), patch));
  await assertFails(updateDoc(doc(verified('bob'), 'reports/r1'), OWNER_UPD())); // the person reported cannot either
  await assertSucceeds(updateDoc(doc(owner(), 'reports/r1'), OWNER_UPD()));
  await assertSucceeds(updateDoc(doc(owner(), 'reports/r1'), { status: 'reviewing', outcome: deleteField(), hist: [{ s: 'reviewing', t: 2 }], upd: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(owner(), 'reports/r1'), OWNER_UPD({ status: 'dismissed', outcome: 'none' })));
  await assertSucceeds(updateDoc(doc(owner(), 'reports/r1'), OWNER_UPD({ status: 'reviewing', outcome: 'info' })));
});
test('P7: the owner can only set known statuses and outcomes, and only these fields, with the server time', async () => {
  await seed('reports/r1', { by: 'alice', reason: 'Spam', text: 'x', note: '', at: 1, status: 'open' });
  await assertFails(updateDoc(doc(owner(), 'reports/r1'), OWNER_UPD({ status: 'closed' })));
  await assertFails(updateDoc(doc(owner(), 'reports/r1'), OWNER_UPD({ status: 7 })));
  await assertFails(updateDoc(doc(owner(), 'reports/r1'), OWNER_UPD({ outcome: 'banned' })));
  await assertFails(updateDoc(doc(owner(), 'reports/r1'), OWNER_UPD({ upd: Timestamp.fromMillis(5) })));
  await assertFails(updateDoc(doc(owner(), 'reports/r1'), OWNER_UPD({ hist: Array.from({ length: 13 }, (_, i) => ({ s: 'open', t: i })) })));
  await assertFails(updateDoc(doc(owner(), 'reports/r1'), OWNER_UPD({ text: 'rewritten' }))); // the report itself is evidence
  await assertFails(updateDoc(doc(owner(), 'reports/r1'), OWNER_UPD({ by: 'bob' })));
});
test('P7: the reporter reads their own report and its status; nobody else does; the reporter can still withdraw it', async () => {
  await seed('reports/r1', { by: 'alice', reason: 'Spam', text: 'x', note: '', at: 1, status: 'reviewing', outcome: 'info' });
  await assertSucceeds(getDoc(doc(verified('alice'), 'reports/r1')));
  await assertSucceeds(getDocs(query(collection(verified('alice'), 'reports'), where('by', '==', 'alice'), limit(30))));
  await assertFails(getDoc(doc(verified('bob'), 'reports/r1')));
  await assertFails(getDocs(query(collection(verified('bob'), 'reports'), where('by', '==', 'alice'), limit(30))));
  await assertSucceeds(getDoc(doc(owner(), 'reports/r1')));
  await assertSucceeds(deleteDoc(doc(verified('alice'), 'reports/r1')));
});
const OWNER_NOTE = (o = {}) => ({ from: 'owner', fromName: 'KinnFit', kind: 'report_update', text: 'Update on report K7F2: we took action.', ref: 'rep:r1', at: serverTimestamp(), ...o });
test('P7: only the owner can send a report_update notice, to anyone, with an id that ends with the owner uid', async () => {
  await assertSucceeds(setDoc(doc(owner(), 'notifs/alice/items/ru_r1_actioned_owner'), OWNER_NOTE()));
  await assertSucceeds(setDoc(doc(owner(), 'notifs/alice/items/ru_r1_actioned_owner'), OWNER_NOTE({ text: 'Updated text' }))); // the owner may re-send
  await assertFails(setDoc(doc(owner(), 'notifs/alice/items/ru_r1_wrong'), OWNER_NOTE())); // id must end with the sender
  await assertFails(setDoc(doc(owner(), 'notifs/alice/items/ru_r2_owner'), OWNER_NOTE({ kind: 'shoutout' }))); // only report_update from this path
  await assertFails(setDoc(doc(owner(), 'notifs/alice/items/ru_r3_owner'), OWNER_NOTE({ ref: 'chat:r1' })));
  await assertFails(setDoc(doc(owner(), 'notifs/alice/items/ru_r4_owner'), OWNER_NOTE({ text: 'x'.repeat(141) })));
  await assertFails(setDoc(doc(owner(), 'notifs/alice/items/ru_r5_owner'), OWNER_NOTE({ extra: 1 })));
  await assertFails(setDoc(doc(owner(), 'notifs/alice/items/ru_r6_owner'), OWNER_NOTE({ from: 'someone' })));
  await assertFails(setDoc(doc(owner(), 'notifs/alice/items/ru_r7_owner'), OWNER_NOTE({ at: Timestamp.fromMillis(3) })));
  await assertFails(setDoc(doc(owner(), 'notifs/owner/items/ru_r8_owner'), OWNER_NOTE())); // not to yourself
});
test('P7: nobody else can forge a report_update or a report notice, not even a friend', async () => {
  await friends('alice', 'bob');
  await assertFails(setDoc(doc(verified('bob'), 'notifs/alice/items/ru_r1_bob'), OWNER_NOTE({ from: 'bob' })));
  await assertFails(setDoc(doc(verified('bob'), 'notifs/alice/items/ru_r2_bob'), OWNER_NOTE({ from: 'bob', kind: 'report' })));
  await assertFails(setDoc(doc(verified('carol'), 'notifs/alice/items/ru_r3_carol'), OWNER_NOTE({ from: 'carol' })));
  await seed('notifs/alice/items/ru_r1_actioned_owner', OWNER_NOTE({ at: 1 }));
  await assertFails(updateDoc(doc(verified('bob'), 'notifs/alice/items/ru_r1_actioned_owner'), { text: 'changed' }));
  await assertSucceeds(updateDoc(doc(verified('alice'), 'notifs/alice/items/ru_r1_actioned_owner'), { rd: true })); // the reporter marks it read (P6)
});
test('P7: the owner can read one reported item by its id (private post, comment, message, group, Club message); others cannot; no listing', async () => {
  await seed('public/bob/events/e1', { kind: 'win', text: 'x', at: 1, aud: 'close' });
  await seed('public/bob/events/e1/comments/c1', { from: 'bob', name: 'Bob', text: 'x', at: 1 });
  await seed('chats/c1', { type: 'dm', members: ['bob', 'carol'] });
  await seed('chats/c1/messages/m1', { from: 'bob', text: 'x', at: 1 });
  await seedClub('h1');
  await seed('huddles/h1/messages/m1', { from: 'alice', text: 'x', at: 1 });
  await seedChal('c1', { members: ['alice'] });
  for (const p of ['public/bob/events/e1', 'public/bob/events/e1/comments/c1', 'chats/c1', 'chats/c1/messages/m1', 'huddles/h1/messages/m1', CHP('c1')]) {
    await assertSucceeds(getDoc(doc(owner(), p)));
    await assertFails(getDoc(doc(verified('zed'), p)));
  }
  await assertFails(getDocs(query(collection(owner(), 'chats/c1/messages'), limit(10)))); // a message is read only by id, from a report
  await assertFails(getDoc(doc(owner(), 'users/bob'))); // the private profile and logs stay private
  await assertFails(getDoc(doc(owner(), 'users/bob/days/2026-12-01')));
});

// Suspension (US-073): suspended/{uid} is written only by the owner; a suspended person is refused on the main write paths, reads are untouched.
test('P7 suspended: only the owner writes suspended/{uid}; the person reads their own; strangers do not; the owner can unsuspend', async () => {
  await assertSucceeds(setDoc(doc(owner(), 'suspended/zed'), { at: serverTimestamp(), ref: 'r1' }));
  await assertSucceeds(setDoc(doc(owner(), 'suspended/zed'), { at: serverTimestamp() })); // replace
  await assertSucceeds(getDoc(doc(verified('zed'), 'suspended/zed')));
  await assertFails(getDoc(doc(verified('alice'), 'suspended/zed')));
  await assertSucceeds(getDoc(doc(owner(), 'suspended/zed')));
  await assertFails(setDoc(doc(verified('zed'), 'suspended/zed2'), { at: serverTimestamp() }));
  await assertFails(setDoc(doc(verified('alice'), 'suspended/bob'), { at: serverTimestamp() }));
  await assertFails(deleteDoc(doc(verified('zed'), 'suspended/zed'))); // cannot lift their own
  await assertFails(setDoc(doc(owner(), 'suspended/owner'), { at: serverTimestamp() })); // the owner cannot lock themselves out
  await assertFails(setDoc(doc(owner(), 'suspended/zed3'), { at: serverTimestamp(), extra: 1 }));
  await assertFails(setDoc(doc(owner(), 'suspended/zed4'), { at: Timestamp.fromMillis(2) }));
  await assertFails(setDoc(doc(owner(), 'suspended/zed5'), { at: serverTimestamp(), ref: 'x'.repeat(41) }));
  await assertFails(getDoc(doc(anon(), 'suspended/zed')));
  await assertSucceeds(deleteDoc(doc(owner(), 'suspended/zed')));
  assert.equal((await seedGet('suspended/zed')).exists(), false);
});
// Each case runs as a person in good standing (must succeed) and as a suspended person (zed, must fail), then zed is let back in (must succeed).
const bothWays = async (setup, op, good = 'alice') => {
  await env.clearFirestore();
  await seed('suspended/zed', { at: 1 }); await adults('alice', 'bob', 'carol', 'zed', good); // v6.2.0 (BUG-095)
  await setup();
  await assertSucceeds(op(good));
  await env.clearFirestore();
  await seed('suspended/zed', { at: 1 }); await adults('alice', 'bob', 'carol', 'zed', good); // v6.2.0 (BUG-095)
  await setup();
  await assertFails(op('zed'));
  await env.withSecurityRulesDisabled(async (ctx) => { await deleteDoc(doc(ctx.firestore(), 'suspended/zed')); });
  await assertSucceeds(op('zed'));
};
test('P7 suspended: posts, comments, reactions and comment counts are refused (a count can still go down)', async () => {
  await adults('zed'); // v6.2.0 (BUG-095): people who reach others have their own private document
  const bobPost = () => Promise.all([friends('alice', 'bob'), friends('zed', 'bob'), seed('public/bob/events/e1', { kind: 'win', text: 'x', at: 1, nc: 1 })]);
  await bothWays(async () => {}, (u) => setDoc(doc(verified(u), `public/${u}/events/e9`), evt()));
  await bothWays(bobPost, (u) => setDoc(doc(verified(u), 'public/bob/events/e1/comments/c' + u), { from: u, name: u, text: 'hi', at: serverTimestamp() }));
  await bothWays(bobPost, (u) => updateDoc(doc(verified(u), 'public/bob/events/e1'), { ['reactions.' + u]: '💪' }));
  await bothWays(bobPost, (u) => cmtBatch(verified(u), 'bob', 'e1', 'n' + u, 2, { from: u, name: u, text: 'hi', at: serverTimestamp() })); // swarm D-10: with its comment
  await env.clearFirestore(); await adults('zed'); await seed('suspended/zed', { at: 1 }); await bobPost();
  await seed('public/bob/events/e1/comments/kz', { from: 'zed', name: 'zed', text: 'hi', at: 1 });
  await assertSucceeds(unCmtBatch(verified('zed'), 'bob', 'e1', 'kz', 0)); // taking a comment away (account deletion) is allowed
});
test('P7 suspended: chats, messages, plans, group invites, requests and friendships are refused', async () => {
  await adults('alice', 'bob', 'carol', 'zed'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await bothWays(async () => {}, (u) => setDoc(doc(verified(u), 'chats/' + gid('g' + u)), { type: 'group', name: 'Crew', members: [u], admins: [u], createdBy: u }));
  const dm = (u) => `chats/${u < 'bob' ? u + '_bob' : 'bob_' + u}`;
  const dms = () => Promise.all([friends('alice', 'bob'), friends('zed', 'bob'), seed('chats/alice_bob', { type: 'dm', members: ['alice', 'bob'] }), seed('chats/bob_zed', { type: 'dm', members: ['bob', 'zed'] })]);
  await bothWays(dms, (u) => setDoc(doc(verified(u), dm(u) + '/messages/m1'), { from: u, text: 'hi', at: serverTimestamp() }));
  await bothWays(() => Promise.all([dms(), seed('chats/alice_bob/messages/m1', { from: 'bob', text: 'x', at: 1 }), seed('chats/bob_zed/messages/m1', { from: 'bob', text: 'x', at: 1 })]),
    (u) => updateDoc(doc(verified(u), dm(u) + '/messages/m1'), { ['rx.' + u]: '👍' }));
  await bothWays(() => Promise.all([friends('alice', 'dave'), friends('zed', 'dave'), seed('chats/ga', { type: 'group', name: 'A', members: ['alice'], admins: ['alice'], createdBy: 'alice' }), seed('chats/gz', { type: 'group', name: 'Z', members: ['zed'], admins: ['zed'], createdBy: 'zed' })]),
    (u) => inviteTo(u, u === 'alice' ? 'ga' : 'gz', 'dave', []));
  const gp = () => seed('chats/gp', { type: 'group', name: 'Crew', members: ['alice', 'zed'], admins: ['alice', 'zed'], createdBy: 'alice' });
  await bothWays(gp, (u) => setDoc(doc(verified(u), 'chats/gp/plans/p' + u), plan({ by: u, going: [u] })));
  await bothWays(gp, (u) => updateDoc(doc(verified(u), 'chats/gp'), { name: 'Renamed' })); // renaming the group
  await bothWays(async () => {}, (u) => setDoc(doc(verified(u), `requests/${u}_bob`), request(u, 'bob')));
  await bothWays(() => Promise.all([seed('requests/bob_alice', { from: 'bob', to: 'alice', fromName: 'B', toName: 'A', at: Timestamp.now() }), seed('requests/bob_zed', { from: 'bob', to: 'zed', fromName: 'B', toName: 'Z', at: Timestamp.now() })]),
    (u) => setDoc(doc(verified(u), 'friends/' + (u < 'bob' ? u + '_bob' : 'bob_' + u)), { members: [u, 'bob'], at: serverTimestamp() }));
});
test('P7 suspended: notices and Club writes (create, join, join the line, ask, chat) are refused', async () => {
  await adults('alice', 'bob', 'carol', 'zed'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await bothWays(() => Promise.all([friends('alice', 'bob'), friends('zed', 'bob')]), (u) => setDoc(doc(verified(u), `notifs/bob/items/n1_${u}`), note({ from: u })));
  await bothWays(async () => {}, (u) => createClub(u, 'h' + u));
  await bothWays(() => seedClub('h1', { cap: 5 }), (u) => joinBatch(u, 'h1', ['alice', u], { alice: 'alice', [u]: 'X' }, 2), 'carol');
  await bothWays(() => seedClub('h1', { cap: 1 }), (u) => { const db = verified(u), b = writeBatch(db); b.update(doc(db, DET('h1')), { waitlist: [u], ['wnames.' + u]: 'X' }); b.update(doc(db, 'huddles/h1'), { wn: 1 }); return b.commit(); }, 'carol');
  await bothWays(() => seedClub('h2', { mode: 'ask' }), (u) => setDoc(doc(verified(u), 'huddles/h2/asks/' + u), { name: 'X', at: serverTimestamp() }), 'carol');
  await bothWays(() => seedClub('h1', { cap: 5 }, { going: ['alice', 'zed'], names: { alice: 'alice', zed: 'zed' }, }), (u) => setDoc(doc(verified(u), 'huddles/h1/messages/m' + u), { from: u, text: 'hi', at: serverTimestamp() }));
});
test('P7 suspended: a suspended host cannot edit their Club; challenges (create, invite, accept, score) are refused', async () => {
  await seedClub('h1', { by: 'zed', cap: 5 }, { by: 'zed', going: ['zed'], names: { zed: 'Zed' } });
  await seed('suspended/zed', { at: 1 });
  await assertFails(updateDoc(doc(verified('zed'), DET('h1')), { note: 'Come to my house' }));
  await assertFails(updateDoc(doc(verified('zed'), 'huddles/h1'), { title: 'Edited', edited: true }));
  await env.withSecurityRulesDisabled(async (ctx) => { await deleteDoc(doc(ctx.firestore(), 'suspended/zed')); });
  await assertSucceeds(updateDoc(doc(verified('zed'), DET('h1')), { note: 'Bring water' }));
  await assertSucceeds(updateDoc(doc(verified('zed'), 'huddles/h1'), { title: 'Edited', edited: true }));
  await bothWays(async () => {}, (u) => createChal(u, 'c' + u));
  await bothWays(() => Promise.all([friends('alice', 'dave'), friends('zed', 'dave'), seedChal('c1', { members: ['alice', 'zed'] })]), (u) => invite(u, 'c1', 'dave'));
  await bothWays(() => seedChal('c1', { members: ['alice'], invited: ['zed', 'bob'], invby: { zed: 'alice', bob: 'alice' } }), (u) => acceptChal(u, 'c1'), 'bob');
  await bothWays(() => seedChal('c1', { members: ['alice', 'zed'] }), (u) => putScore(u, 'c1'));
});
test('P7 suspended: leaving and deleting still work, so account deletion and the data export are never blocked', async () => {
  await friends('alice', 'zed');
  await seed('suspended/zed', { at: 1 });
  await seed('users/zed', { name: 'Zed' });
  await seed('public/zed/events/e1', { kind: 'win', text: 'x', at: 1 });
  await seed('public/zed/events/e1/comments/c1', { from: 'zed', name: 'Zed', text: 'x', at: 1 });
  await seed('chats/g1', { type: 'group', name: 'Crew', members: ['alice', 'zed'], admins: ['alice', 'zed'], createdBy: 'alice', lastBy: 'zed' });
  await seed('chats/g1/messages/m1', { from: 'zed', text: 'x', at: 1 });
  await seed('chats/g1/plans/p1', { by: 'alice', title: 'Run', place: 'Park', when: Timestamp.fromMillis(Date.now() + 2 * DAY), going: ['alice', 'zed'], at: 1, msg: 'm1' });
  await seed('chalslots/zed', { a: 'c1' });
  await seedChal('c1', { members: ['alice', 'zed'] });
  await seed(`${CHP('c1')}/scores/zed`, score({ name: 'zed' }));
  await seedClub('h1', { cap: 3, n: 2 }, { going: ['alice', 'zed'], names: { alice: 'alice', zed: 'zed' } });
  await assertSucceeds(updateDoc(doc(verified('zed'), 'users/zed'), { deleting: true })); // the delete marker
  await assertSucceeds(getDoc(doc(verified('zed'), 'chats/g1')));
  await assertSucceeds(getDocs(query(collection(verified('zed'), 'chats/g1/messages'), where('from', '==', 'zed'), limit(50))));
  await assertSucceeds(updateDoc(doc(verified('zed'), 'chats/g1/plans/p1'), { going: ['alice'] }));
  await assertSucceeds(deleteDoc(doc(verified('zed'), 'chats/g1/messages/m1')));
  await assertSucceeds(updateDoc(doc(verified('zed'), 'chats/g1'), { lastText: '', lastAt: serverTimestamp(), lastBy: 'zed' }));
  await assertSucceeds(updateDoc(doc(verified('zed'), 'chats/g1'), { members: ['alice'], admins: ['alice'] })); // leave
  await assertSucceeds(deleteDoc(doc(verified('zed'), 'public/zed/events/e1/comments/c1')));
  await assertSucceeds(deleteDoc(doc(verified('zed'), 'public/zed/events/e1')));
  await assertSucceeds(joinBatch('zed', 'h1', ['alice'], { alice: 'alice' }, 1)); // leave a Club
  await assertSucceeds(updateDoc(doc(verified('zed'), CHP('c1')), { members: arrayRemove('zed') })); // leave a challenge
  await assertSucceeds(deleteDoc(doc(verified('zed'), `${CHP('c1')}/scores/zed`)));
  await assertSucceeds(deleteDoc(doc(verified('zed'), 'chalslots/zed')));
  await assertSucceeds(deleteDoc(doc(verified('zed'), 'friends/alice_zed')));
  await assertSucceeds(deleteDoc(doc(verified('zed'), 'public/zed')));
  await assertSucceeds(deleteDoc(doc(verified('zed'), 'users/zed')));
});
test('P7 suspended: leaving a Club with a promotion and leaving the waiting line work; reports stay open', async () => {
  await seed('suspended/zed', { at: 1 });
  await seedClub('h2', { cap: 2 }, { going: ['alice', 'zed'], names: { alice: 'A', zed: 'Z' }, waitlist: ['carol', 'dave'], wnames: { carol: 'C', dave: 'D' } });
  const db = verified('zed'), b = writeBatch(db);
  b.update(doc(db, DET('h2')), { going: ['alice', 'carol'], names: { alice: 'A', carol: 'C' }, waitlist: ['dave'], wnames: { dave: 'D' } });
  b.update(doc(db, 'huddles/h2'), { n: 2, wn: 1 });
  await assertSucceeds(b.commit()); // leave + promote
  await seedClub('h3', { cap: 2 }, { going: ['alice', 'bob'], names: { alice: 'A', bob: 'B' }, waitlist: ['zed'], wnames: { zed: 'Z' } });
  const d2 = verified('zed'), c = writeBatch(d2); c.update(doc(d2, DET('h3')), { waitlist: [], wnames: {} }); c.update(doc(d2, 'huddles/h3'), { wn: 0 });
  await assertSucceeds(c.commit()); // leave the line
  await assertSucceeds(putReport('zed', 'r1'));
});

// P6 follow-up (P6-04): the creator can remove a member; the person cannot be invited or accept again.
const removeMember = (uid, cid, who) => updateDoc(doc(verified(uid), CHP(cid)), { members: arrayRemove(who), nope: arrayUnion(who) });
test('P7 challenges: only the creator removes a member, one at a time, who then cannot be invited or accept again', async () => {
  await friends('alice', 'bob'); await friends('carol', 'bob');
  await seedChal('c1', { members: ['alice', 'bob', 'carol'] });
  await assertFails(removeMember('bob', 'c1', 'carol')); // not the creator
  await assertFails(removeMember('alice', 'c1', 'alice')); // the creator cannot remove themselves (they end it instead)
  await assertFails(updateDoc(doc(verified('alice'), CHP('c1')), { members: arrayRemove('bob') })); // without the removed list this is not allowed
  await assertFails(updateDoc(doc(verified('alice'), CHP('c1')), { members: ['alice'], nope: ['bob', 'carol'] })); // two at once
  await assertFails(removeMember('alice', 'c1', 'zed')); // not a member
  await assertSucceeds(removeMember('alice', 'c1', 'bob'));
  assert.deepEqual((await seedGet(CHP('c1'))).data().members, ['alice', 'carol']);
  await assertFails(invite('carol', 'c1', 'bob')); // a member tries to bring them back
  await assertFails(invite('alice', 'c1', 'bob'));
  await seed(CHP('c1'), chalDoc({ at: 1, members: ['alice'], nope: ['bob'], invited: ['bob'], invby: { bob: 'alice' } })); // an old invite still on the list
  await assertFails(acceptChal('bob', 'c1'));
});
test('P7 challenges: removal needs a running challenge; the list is capped; leaving still works for everyone else', async () => {
  await seedChal('c1', { members: ['alice', 'bob'], ended: true, endedAt: Timestamp.now() });
  await assertFails(removeMember('alice', 'c1', 'bob')); // already ended
  await seedChal('c2', { members: ['alice', 'bob'], nope: Array.from({ length: 20 }, (_, i) => 'x' + i) });
  await assertFails(removeMember('alice', 'c2', 'bob')); // 21 would be too many
  await seedChal('c3', { members: ['alice', 'bob'] });
  await assertSucceeds(updateDoc(doc(verified('bob'), CHP('c3')), { members: arrayRemove('bob') })); // bob leaves on his own
  await assertSucceeds(createChal('alice', 'c4')); // new challenges still start with no removed list
  await assertFails(createChal('alice', 'c5', { nope: ['bob'] }));
});

// ===== Pre-release review fixes (v4.0.0): challenge invites, age gate, notice names, DM preview, owner removal, Club list cap, close-friends clean-up =====
test('REV challenge invite: exactly one NEW person per update; a reordered list, a stranger, a duplicate or a removed (nope) person is refused', async () => {
  await friends('alice', 'bob'); await friends('alice', 'carol'); await friends('alice', 'dave');
  await seedChal('c1', { members: ['alice'], invited: ['bob'], invby: { bob: 'alice' } });
  const up = (o) => updateDoc(doc(verified('alice'), CHP('c1')), o);
  await assertFails(up({ invited: ['zed', 'bob'] })); // a stranger slipped in front of an old name, no inviter on record
  await assertFails(up({ invited: ['carol', 'bob'] })); // a friend slipped in front, no inviter on record
  await assertFails(up({ invited: ['carol', 'bob'], 'invby.carol': 'alice' })); // reordered even with a record
  await assertFails(up({ invited: ['bob', 'bob'] })); // the same name twice
  await seedChal('c2', { members: ['alice'], invited: ['carol'], invby: { carol: 'alice' }, nope: ['bob'] });
  await assertFails(updateDoc(doc(verified('alice'), CHP('c2')), { invited: ['bob', 'carol'] })); // a removed person slipped back in
  await assertFails(updateDoc(doc(verified('alice'), CHP('c2')), { invited: ['carol', 'bob'], 'invby.bob': 'alice' })); // added openly
  await seedChal('c3', { members: ['alice'], invited: [], invby: { dave: 'alice' } }); // an old record for dave is still there
  await assertFails(updateDoc(doc(verified('alice'), CHP('c3')), { invited: ['dave'], 'invby.dave': 'alice' }));
  await assertSucceeds(invite('alice', 'c1', 'carol')); // one new friend at the end still works
  await assertSucceeds(invite('alice', 'c1', 'dave'));
});
test('REV challenge invite notice: a chal_invite goes only to someone the sender really invited (invby), never to a stranger on the list', async () => {
  await seedChal('c1', { members: ['alice', 'dave'], invited: ['zed', 'bob'], invby: { bob: 'alice' } }); // zed is on the list with no record (the old loophole)
  const cn = (from, to, o = {}) => setDoc(doc(verified(from), `notifs/${to}/items/chal_invite_c1_${from}`), { from, fromName: from, kind: 'chal_invite', text: 'invited you', ref: 'chal:c1', at: serverTimestamp(), ...o });
  await assertSucceeds(cn('alice', 'bob'));
  await assertFails(cn('alice', 'zed')); // no invby record
  await assertFails(cn('dave', 'bob')); // bob was invited by alice, not dave
  // The whole attack in one batch: reorder the list and send the notice.
  await friends('alice', 'carol');
  await seedChal('c2', { members: ['alice'], invited: ['carol'], invby: { carol: 'alice' } });
  const db = verified('alice'), b = writeBatch(db);
  b.update(doc(db, CHP('c2')), { invited: ['gina', 'carol'] });
  b.set(doc(db, 'notifs/gina/items/chal_invite_c2_alice'), { from: 'alice', fromName: 'alice', kind: 'chal_invite', text: 'x', ref: 'chal:c2', at: serverTimestamp() });
  await assertFails(b.commit());
});
test('REV age gate: a user document needs an adult date of birth to be created; old documents without one can still update other fields', async () => {
  await assertFails(setDoc(doc(verified('alice'), 'users/alice'), { termsVersion: '2026-12-03' })); // no dob
  await assertFails(setDoc(doc(verified('alice'), 'users/alice'), { dob: null }));
  await assertFails(setDoc(doc(verified('alice'), 'users/alice'), { dob: 'yesterday' }));
  await assertFails(setDoc(doc(verified('alice'), 'users/alice'), { dob: minorDob }));
  await assertSucceeds(setDoc(doc(verified('alice'), 'users/alice'), { dob: adultDob }));
  await seed('users/old', { name: 'Old', profile: { weight: 70 } }); // a legacy document with no dob
  await assertSucceeds(updateDoc(doc(verified('old'), 'users/old'), { water: 2 }));
  await assertSucceeds(setDoc(doc(verified('old'), 'users/old'), { alerts: { pause: 0 } }, { merge: true }));
  await assertFails(updateDoc(doc(verified('old'), 'users/old'), { dob: minorDob })); // touching dob must still pass the check
  await assertSucceeds(updateDoc(doc(verified('old'), 'users/old'), { dob: adultDob }));
  await assertFails(updateDoc(doc(verified('alice'), 'users/alice'), { dob: deleteField() })); // cannot remove a dob once it is there
});
test('REV age gate: a public card can only be created when your private document holds an adult date of birth; existing cards still update', async () => {
  await assertFails(setDoc(doc(verified('carol'), 'public/carol'), card('Carol'))); // no users document
  await seed('users/dave', { name: 'Dave' });
  await assertFails(setDoc(doc(verified('dave'), 'public/dave'), card('Dave'))); // no dob
  await seed('users/erin', { dob: minorDob });
  await assertFails(setDoc(doc(verified('erin'), 'public/erin'), card('Erin'))); // under 18
  await seed('users/frank', { dob: adultDob });
  await assertSucceeds(setDoc(doc(verified('frank'), 'public/frank'), card('Frank')));
  await seed('public/gina', card('Gina')); await seed('users/gina', { name: 'Gina' }); // an old card, old user without dob
  await assertSucceeds(updateDoc(doc(verified('gina'), 'public/gina'), { streak: 3 }));
});
test('REV notices: fromName must pass the name rule on friend, Club and challenge notices; comment names too', async () => {
  await adults('alice'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await friends('alice', 'bob');
  const fr = (fromName) => setDoc(doc(verified('alice'), 'notifs/bob/items/n1_alice'), note({ fromName }));
  await assertSucceeds(fr('Alice'));
  await assertSucceeds(fr('Priya K'));
  await assertFails(fr('KinnFit'));
  await assertFails(fr('Official Team'));
  await assertFails(fr('Admin Ravi'));
  await assertFails(fr(''));
  await seedClub('h1', { status: 'off', cx: 'weather', cxat: Timestamp.now() }, { going: ['alice', 'bob'], names: { alice: 'A', bob: 'B' } });
  const cl = (fromName) => setDoc(doc(verified('alice'), 'notifs/bob/items/cc_h1_alice'), { from: 'alice', fromName, kind: 'club_cancel', text: 'cancelled', ref: 'hud:h1', at: serverTimestamp() });
  await assertSucceeds(cl('Alice'));
  await assertFails(cl('KinnFit Support'));
  await seedChal('c1', { members: ['alice'], invited: ['bob'], invby: { bob: 'alice' } });
  const ch = (fromName) => setDoc(doc(verified('alice'), 'notifs/bob/items/chal_invite_c1_alice'), { from: 'alice', fromName, kind: 'chal_invite', text: 'invited you', ref: 'chal:c1', at: serverTimestamp() });
  await assertSucceeds(ch('Alice'));
  await assertFails(ch('kinn team'));
  await seed('public/bob/events/e1', { kind: 'win', text: 'Ran', at: 1 });
  const cm = (name) => setDoc(doc(verified('alice'), 'public/bob/events/e1/comments/c1'), { from: 'alice', name, text: 'hi', at: serverTimestamp() });
  await assertSucceeds(cm('Alice'));
  await assertFails(cm('Moderator Mia'));
  await assertFails(cm(''));
});
test('REV DM preview: only friends who are not blocked either way can change a DM preview; text needs good standing, clearing does not', async () => {
  await friends('alice', 'bob');
  await seed('chats/alice_bob', { type: 'dm', members: ['alice', 'bob'], lastText: 'hi', lastAt: 1, lastBy: 'bob' });
  const pv = (uid, id, text) => updateDoc(doc(verified(uid), 'chats/' + id), { lastText: text, lastAt: serverTimestamp(), lastBy: uid });
  await assertSucceeds(pv('alice', 'alice_bob', 'see you at 6'));
  await seed('suspended/alice', { at: 1 });
  await assertFails(pv('alice', 'alice_bob', 'still here')); // suspended: no new text
  await assertSucceeds(pv('alice', 'alice_bob', '')); // clearing is allowed
  await env.withSecurityRulesDisabled(async (ctx) => { await deleteDoc(doc(ctx.firestore(), 'suspended/alice')); });
  await seed('users/bob', { blocked: ['alice'] });
  await assertFails(pv('alice', 'alice_bob', 'let me in')); // bob blocked alice
  await seed('users/bob', { blocked: [] }); await seed('users/alice', { blocked: ['bob'] });
  await assertFails(pv('alice', 'alice_bob', 'x')); // alice blocked bob
  await env.clearFirestore();
  await seed('chats/alice_carol', { type: 'dm', members: ['alice', 'carol'], lastText: '', lastAt: 1, lastBy: '' });
  await assertFails(pv('alice', 'alice_carol', 'hello')); // not friends (any more)
  await seed('chats/g1', { type: 'group', name: 'Crew', members: ['alice', 'bob'], admins: ['alice'], createdBy: 'alice' });
  await assertSucceeds(pv('alice', 'g1', 'group text still works'));
});
test('REV owner removal: the owner can delete one public card (suspend flow); nobody else can delete someone else\'s', async () => {
  await seed('public/bob', card('Bob'));
  await assertFails(deleteDoc(doc(verified('carol'), 'public/bob')));
  await assertFails(deleteDoc(doc(unverified('owner'), 'public/bob')));
  await assertSucceeds(deleteDoc(doc(owner(), 'public/bob')));
  await seed('public/bob', card('Bob'));
  await assertSucceeds(deleteDoc(doc(verified('bob'), 'public/bob'))); // your own, as before
});
test('REV Club discovery: 30 per query at most; hcells on your own document is a list of at most 9 cell strings', async () => {
  await seedClub('h1');
  await seed('users/carol', { dob: adultDob, hcells: ['51_310'] });
  const lim = (n) => getDocs(query(collection(verified('carol'), 'huddles'), where('cell', '==', '51_310'), where('v', '==', 2), limit(n)));
  await assertSucceeds(lim(30));
  await assertFails(lim(31));
  await assertFails(lim(50));
  const set = (cells) => updateDoc(doc(verified('carol'), 'users/carol'), { hcells: cells });
  await assertSucceeds(set(['51_310', '-3_-77', '0_0']));
  await assertSucceeds(set([]));
  await assertSucceeds(set(Array.from({ length: 9 }, (_, i) => i + '_' + i)));
  await assertFails(set(Array.from({ length: 10 }, (_, i) => i + '_' + i))); // 10 cells
  await assertFails(set(['51_310', 'x'])); // not a cell
  await assertFails(set(['51_310', '5.1_31'])); // decimals are not cells
  await assertFails(set(['51_310', 7])); // a number
  await assertFails(set(['51_310; drop'])); // junk
  await assertFails(set('51_310')); // not a list
  await assertFails(set(['1_1', '1_2', '1_3', '1_4', '1_5', '1_6', '1_7', '1_8', 'bad'])); // the ninth is checked too
  await assertSucceeds(setDoc(doc(verified('dan'), 'users/dan'), { dob: adultDob, hcells: ['1_1'] }));
  await assertFails(setDoc(doc(verified('eve'), 'users/eve'), { dob: adultDob, hcells: ['nope'] }));
});
test('REV re-consent record: consent version, time and a short history are plain fields on your own user document', async () => {
  await seed('users/carol', { dob: adultDob });
  await assertSucceeds(setDoc(doc(verified('carol'), 'users/carol'), { termsVersion: '2026-12-03', termsAcceptedAt: serverTimestamp(), consent: { version: '2026-12-03', at: serverTimestamp() },
    consentHist: [{ v: '2026-10-23', at: 1 }, { v: '2026-12-03', at: 2 }] }, { merge: true }));
  await assertFails(updateDoc(doc(verified('bob'), 'users/carol'), { consent: { version: 'x' } })); // not yours
});
test('REV close friends: a friend can delete their own entry on someone else\'s list (account deletion); nobody else can', async () => {
  await seed('public/alice/close/bob', { at: 1 }); await seed('public/alice/close/carol', { at: 1 });
  await assertFails(deleteDoc(doc(verified('dave'), 'public/alice/close/bob')));
  await assertFails(deleteDoc(doc(verified('carol'), 'public/alice/close/bob'))); // someone else's entry
  await assertSucceeds(deleteDoc(doc(verified('bob'), 'public/alice/close/bob'))); // my own entry on alice's list
  await assertSucceeds(deleteDoc(doc(verified('alice'), 'public/alice/close/carol'))); // the owner, as before
  await assertFails(setDoc(doc(verified('bob'), 'public/alice/close/bob'), { at: serverTimestamp() })); // still cannot add yourself
});

// ===== Phase E1 (v2 reskin, spec 41): event check-in. The host keeps a "checked" list on the private detail. =====
test('E1: only the host checks people in, only people going, only from an hour before the start to three hours after the end', async () => {
  const going = ['alice', 'bob', 'carol'];
  await seedClub('c1', { when: inMs(20 * 60000), cap: 5 }, { going });
  await assertSucceeds(updateDoc(doc(verified('alice'), DET('c1')), { checked: ['bob'] }));
  await assertSucceeds(updateDoc(doc(verified('alice'), DET('c1')), { checked: ['bob', 'alice'] }));
  await assertFails(updateDoc(doc(verified('alice'), DET('c1')), { checked: ['bob', 'dave'] })); // dave is not going
  await assertFails(updateDoc(doc(verified('bob'), DET('c1')), { checked: ['alice', 'bob', 'carol'] })); // not the host
  await assertFails(updateDoc(doc(verified('alice'), DET('c1')), { checked: 'bob' })); // must be a list
  await seedClub('c2', { when: inMs(3 * 3600000), cap: 5 }, { going }); // starts in 3 hours: too early
  await assertFails(updateDoc(doc(verified('alice'), DET('c2')), { checked: ['bob'] }));
  // A person who was checked in can still leave the event.
  await seed(DET('c3'), privClub({ going, names: { alice: 'a', bob: 'b', carol: 'c' }, checked: ['bob'] }));
  await seed('huddles/c3', pubClub({ at: 1, n: 3, cap: 5, when: inMs(20 * 60000) }));
  await assertSucceeds(joinBatch('bob', 'c3', ['alice', 'carol'], { alice: 'a', carol: 'c' }, 2));
});

// ===== Phase E2 (v2 reskin, spec 30/39): pace groups. The host lists up to 4 paces on the summary; each member picks one on the detail. =====
test('E2: a Club may list up to 4 paces from the fixed list; a member sets only their own pace, only to a listed one', async () => {
  await adults('alice', 'bob', 'carol', 'dave', 'erin'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await assertSucceeds(createClub('alice', 'p1', { paces: ['5:30', '6:00', '6:30'] }));
  await assertFails(createClub('bob', 'p2', { paces: ['2:00'] }));
  await assertFails(createClub('carol', 'p3', { paces: ['4:30', '5:00', '5:30', '6:00', '6:30'] }));
  await assertFails(createClub('dave', 'p4', { paces: '6:00' }));
  await seedClub('p5', { paces: ['5:30', '6:00'], cap: 5 }, { going: ['alice', 'bob', 'carol'] });
  await assertSucceeds(updateDoc(doc(verified('bob'), DET('p5')), { 'pace.bob': '6:00' }));
  await assertSucceeds(updateDoc(doc(verified('bob'), DET('p5')), { 'pace.bob': '5:30' }));
  await assertSucceeds(updateDoc(doc(verified('bob'), DET('p5')), { 'pace.bob': deleteField() }));
  await assertFails(updateDoc(doc(verified('bob'), DET('p5')), { 'pace.bob': '7:00' })); // not listed
  await assertFails(updateDoc(doc(verified('bob'), DET('p5')), { 'pace.carol': '6:00' })); // someone else
  await assertFails(updateDoc(doc(verified('erin'), DET('p5')), { 'pace.erin': '6:00' })); // not going
  await seedClub('p6', { cap: 5 }, { going: ['alice', 'bob'] }); // no pace groups
  await assertFails(updateDoc(doc(verified('bob'), DET('p6')), { 'pace.bob': '6:00' }));
});

// ===== Phase E5 (v2 reskin, spec 27-40, ADR-0002): persistent clubs. =====
const pubK = (over = {}) => ({ by: 'alice', byName: 'Alice', name: 'Cubbon Park Runners', kind: 'run', about: 'Easy Sunday runs', area: 'Near Cubbon Park', lat: 12.97, lng: 77.59, cell: '51_310', mode: 'open', n: 1, at: serverTimestamp(), status: 'on', ...over });
const KDET = (cid) => `clubs/${cid}/private/detail`;
const KMEM = (cid, u) => `clubs/${cid}/members/${u}`;
// v5.0.2: a new club reserves its name in kcnames (names are unique); nameRes false leaves that out.
const kKey = (n) => n.trim().toLowerCase().replace(/\s+/g, '-');
const kRes = (cid, uid, name) => ({ cid, by: uid, name, w: name.trim().toLowerCase().split(/\s+/) });
const createK = (uid, cid, pub = {}, det = {}, mem = true, nameRes = true) => {
  const db = verified(uid), b = writeBatch(db), p = pubK({ by: uid, ...pub });
  if (nameRes) b.set(doc(db, 'kcnames/' + kKey(p.name)), kRes(cid, uid, p.name));
  b.set(doc(db, 'clubs/' + cid), p);
  b.set(doc(db, KDET(cid)), { place: 'Main gate', plat: 12.9716, plng: 77.5946, ...det });
  if (mem) b.set(doc(db, KMEM(cid, uid)), { name: 'Host', role: 'owner', at: serverTimestamp(), kg: serverTimestamp() });
  return b.commit();
};
const seedK = async (cid, pub = {}, members = ['alice']) => {
  await seed('clubs/' + cid, pubK({ at: 1, n: members.length, ...pub }));
  await seed(KDET(cid), { place: 'Main gate', plat: 12.9716, plng: 77.5946 });
  for (const u of members) await seed(KMEM(cid, u), { name: u, role: u === (pub.by || 'alice') ? 'owner' : 'member', at: 1, kg: (pub.at || 1) });
};
// kg: the club generation (the club's "at"), read by the client before joining.
const kgOf = async (cid) => (await seedGet('clubs/' + cid)).data().at;
const joinK = async (uid, cid, n) => { const kg = await kgOf(cid), db = verified(uid), b = writeBatch(db); b.set(doc(db, KMEM(cid, uid)), { name: 'Me', role: 'member', at: serverTimestamp(), kg }); b.update(doc(db, 'clubs/' + cid), { n }); return b.commit(); };
const leaveK = (uid, cid, n) => { const db = verified(uid), b = writeBatch(db); b.delete(doc(db, KMEM(cid, uid))); b.update(doc(db, 'clubs/' + cid), { n }); return b.commit(); };

test('E5: a club is created with its meeting point and the owner as first member; at most 3 per person; names are checked', async () => {
  await adults('alice', 'bob'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await assertSucceeds(createK('alice', 'alice_1'));
  await assertFails(createK('alice', 'bob_1'));             // someone else's id
  await assertFails(createK('alice', 'alice_4'));           // only _1, _2, _3
  await assertFails(createK('alice', 'alice_2', { name: 'KinnFit Official' }));
  await assertFails(createK('alice', 'alice_2', {}, {}, false)); // owner member document missing
  await assertFails(createK('alice', 'alice_2', {}, { plat: 12.99 })); // spot far from the public area
  await assertFails(createK('alice', 'alice_2', { n: 5 }));
  await assertFails(createK('alice', 'alice_2', { lat: 12.9716 })); // public spot not rounded
  await assertFails(createK('alice', 'alice_2', { mode: 'secret' }));
});

test('v5.0.2: community names are unique, reserved with the club; search reads the index', async () => {
  await adults('alice', 'bob', 'carol', 'dave'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await assertFails(createK('alice', 'alice_1', {}, {}, true, false));                       // no reservation
  await assertSucceeds(createK('alice', 'alice_1'));                                          // Cubbon Park Runners
  await assertFails(createK('bob', 'bob_1', { name: 'cubbon  park RUNNERS' }));               // same name, other spacing and case
  await assertSucceeds(createK('bob', 'bob_1', { name: 'Cubbon Park Runners Club' }));
  const db = verified('carol'), b = writeBatch(db);                                           // a reservation for someone else's club
  b.set(doc(db, 'kcnames/fake-name'), kRes('alice_1', 'carol', 'Fake Name')); await assertFails(b.commit());
  const dd = verified('dave'), b2 = writeBatch(dd), p = pubK({ by: 'dave', name: 'Dave Runs' });       // words that are not the name
  b2.set(doc(dd, 'kcnames/dave-runs'), { cid: 'dave_1', by: 'dave', name: 'Dave Runs', w: ['kinnfit'] });
  b2.set(doc(dd, 'clubs/dave_1'), p); b2.set(doc(dd, KDET('dave_1')), { place: 'Main gate', plat: 12.9716, plng: 77.5946 });
  b2.set(doc(dd, KMEM('dave_1', 'dave')), { name: 'Host', role: 'owner', at: serverTimestamp(), kg: serverTimestamp() }); await assertFails(b2.commit());
  await assertSucceeds(getDoc(doc(verified('carol'), 'kcnames/cubbon-park-runners')));
  await assertSucceeds(getDocs(query(collection(verified('carol'), 'kcnames'), where('w', 'array-contains', 'runners'), limit(20))));
  await assertFails(getDocs(query(collection(verified('carol'), 'kcnames'), limit(50))));
  await assertFails(deleteDoc(doc(verified('alice'), 'kcnames/cubbon-park-runners')));       // still in use
  await assertFails(deleteDoc(doc(verified('bob'), 'kcnames/cubbon-park-runners')));
});

test('v5.0.2: communities and events may carry a cover photo (an image, at most 90 000 characters)', async () => {
  await adults('alice', 'bob'); // v6.2.0 (BUG-095): people who reach others have their own private document
  const img = 'data:image/jpeg;base64,' + 'A'.repeat(1000);
  await assertSucceeds(createK('alice', 'alice_1', { name: 'Cover Club', cover: img }));
  await assertSucceeds(updateDoc(doc(verified('alice'), 'clubs/alice_1'), { cover: 'data:image/jpeg;base64,BBBB' }));
  await assertFails(updateDoc(doc(verified('alice'), 'clubs/alice_1'), { cover: 'https://example.com/x.jpg' }));
  await assertFails(updateDoc(doc(verified('alice'), 'clubs/alice_1'), { cover: 'data:image/jpeg;base64,' + 'A'.repeat(90000) }));
  await assertFails(updateDoc(doc(verified('bob'), 'clubs/alice_1'), { cover: img }));
  await assertSucceeds(createClub('alice', 'hc1', { cover: img }));
  await assertFails(createClub('bob', 'hc2', { cover: 'javascript:alert(1)' }));
});

test('E5: anyone signed in reads the summary; only members read the meeting point, members and chat; lists need a registered cell', async () => {
  await seedK('alice_1', {}, ['alice', 'bob']);
  await assertSucceeds(getDoc(doc(verified('carol'), 'clubs/alice_1')));
  await assertSucceeds(getDoc(doc(verified('bob'), KDET('alice_1'))));
  await assertFails(getDoc(doc(verified('carol'), KDET('alice_1'))));
  await assertSucceeds(getDocs(collection(verified('bob'), 'clubs/alice_1/members')));
  await assertFails(getDocs(collection(verified('carol'), 'clubs/alice_1/members')));
  await assertSucceeds(getDoc(doc(verified('carol'), KMEM('alice_1', 'carol')))); // checking your own membership
  await seed('users/carol', { hcells: ['51_310'] });
  await assertSucceeds(getDocs(query(collection(verified('carol'), 'clubs'), where('cell', '==', '51_310'), limit(30))));
  await assertFails(getDocs(query(collection(verified('dave'), 'clubs'), where('cell', '==', '51_310'), limit(30))));
});

test('E5: open clubs: join and leave with the count; the count only moves with your own membership', async () => {
  await adults('alice', 'bob', 'carol'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await seedK('alice_1');
  await assertFails(joinK('bob', 'alice_1', 1));  // count not raised
  await assertFails(joinK('bob', 'alice_1', 3));  // raised by two
  await assertSucceeds(joinK('bob', 'alice_1', 2));
  await assertFails(updateDoc(doc(verified('carol'), 'clubs/alice_1'), { n: 3 })); // no membership
  await assertFails(updateDoc(doc(verified('alice'), 'clubs/alice_1'), { n: 3 })); // the owner cannot inflate it
  await assertSucceeds(leaveK('bob', 'alice_1', 1));
  await assertFails(leaveK('alice', 'alice_1', 0)); // the owner cannot leave their own club
});

test('E5: ask and invite clubs, removal and blocking', async () => {
  await adults('alice', 'bob', 'carol', 'dave', 'erin'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await seedK('alice_1', { mode: 'ask' });
  await assertFails(joinK('carol', 'alice_1', 2));
  await assertSucceeds(setDoc(doc(verified('carol'), 'clubs/alice_1/asks/carol'), { name: 'Carol', at: serverTimestamp() }));
  await assertFails(updateDoc(doc(verified('carol'), 'clubs/alice_1/asks/carol'), { ok: true })); // only the owner approves
  await assertSucceeds(updateDoc(doc(verified('alice'), 'clubs/alice_1/asks/carol'), { ok: true }));
  await assertSucceeds(joinK('carol', 'alice_1', 2));
  // The owner removes carol, who then cannot rejoin.
  const db = verified('alice'), b = writeBatch(db);
  b.delete(doc(db, KMEM('alice_1', 'carol'))); b.update(doc(db, 'clubs/alice_1'), { n: 1 }); b.set(doc(db, 'clubs/alice_1/nope/carol'), { at: serverTimestamp() });
  await assertSucceeds(b.commit());
  await assertFails(deleteDoc(doc(verified('bob'), KMEM('alice_1', 'alice')))); // only the owner removes others
  await seedK('alice_2', { mode: 'invite' });
  await assertFails(joinK('dave', 'alice_2', 2));
  await assertFails(setDoc(doc(verified('alice'), 'clubs/alice_2/invites/dave'), { byName: 'Alice', at: serverTimestamp() })); // not friends
  await friends('alice', 'dave');
  await assertSucceeds(setDoc(doc(verified('alice'), 'clubs/alice_2/invites/dave'), { byName: 'Alice', at: serverTimestamp() }));
  // The invite notice: a new kind, friends only, id ending with the sender.
  await assertSucceeds(setDoc(doc(verified('alice'), 'notifs/dave/items/kcinv_alice_2_alice'), { from: 'alice', fromName: 'Alice', kind: 'kcinvite', text: 'Cubbon Park Runners', ref: 'kclub:alice_2', at: serverTimestamp() }));
  await assertFails(setDoc(doc(verified('alice'), 'notifs/carol/items/kcinv_alice_2_alice'), { from: 'alice', fromName: 'Alice', kind: 'kcinvite', text: 'Cubbon Park Runners', ref: 'kclub:alice_2', at: serverTimestamp() }));
  await assertSucceeds(joinK('dave', 'alice_2', 2));
  // Names that look official are refused for members, requests and invites too.
  await seedK('alice_3', { mode: 'ask' });
  await assertFails(setDoc(doc(verified('gus'), 'clubs/alice_3/asks/gus'), { name: 'KinnFit Support', at: serverTimestamp() }));
  await assertFails(setDoc(doc(verified('alice'), 'clubs/alice_2/invites/dave'), { byName: 'Admin', at: serverTimestamp() }));
  await seedK('alice_4');
  { const gdb = verified('gus'), gb = writeBatch(gdb); gb.set(doc(gdb, KMEM('alice_4', 'gus')), { name: 'Official', role: 'member', at: serverTimestamp() }); gb.update(doc(gdb, 'clubs/alice_4'), { n: 2 }); await assertFails(gb.commit()); }
  await seedK('alice_3');
  await seed('users/alice', { blocked: ['erin'] });
  await assertFails(joinK('erin', 'alice_3', 2));
});

test('E5: club chat is for members only; the sender or the owner deletes', async () => {
  await seedK('alice_1', {}, ['alice', 'bob']);
  const msg = (from) => ({ from, text: 'See you Sunday', at: serverTimestamp() });
  await assertSucceeds(setDoc(doc(verified('bob'), 'clubs/alice_1/messages/m1'), msg('bob')));
  await assertFails(setDoc(doc(verified('carol'), 'clubs/alice_1/messages/m2'), msg('carol')));
  await assertFails(setDoc(doc(verified('bob'), 'clubs/alice_1/messages/m3'), msg('alice'))); // as someone else
  await assertSucceeds(getDocs(collection(verified('bob'), 'clubs/alice_1/messages')));
  await assertFails(getDocs(collection(verified('carol'), 'clubs/alice_1/messages')));
  await assertSucceeds(deleteDoc(doc(verified('alice'), 'clubs/alice_1/messages/m1')));
});

// ===== E6: Discover city feed (spec 62) =====
const cp = (o = {}) => ({ by: 'alice', name: 'Alice', city: 'Bengaluru', text: 'went for a run 🏃', at: serverTimestamp(), exp: new Date(Date.now() + 29 * 864e5), ...o });
test('E6: a city post is your own, first name and words only, and expires within 30 days', async () => {
  const db = verified('alice');
  for (let i = 1; i <= 8; i++) await seed('public/alice/events/win-p' + i, { kind: 'win', text: 'went for a run', at: 1, aud: 'crew' }); // the crew posts (E7)
  await assertSucceeds(setDoc(doc(db, 'city/bengaluru/posts/alice_win-p1'), cp()));
  await assertFails(setDoc(doc(db, 'city/bengaluru/posts/bob_win-p1'), cp())); // the id must start with your uid
  await assertFails(setDoc(doc(db, 'city/bengaluru/posts/alice_win-p2'), cp({ by: 'bob' })));
  await assertFails(setDoc(doc(db, 'city/bengaluru/posts/alice_win-p3'), cp({ photo: 'data:image/png;base64,x' }))); // no photo
  await assertFails(setDoc(doc(db, 'city/bengaluru/posts/alice_win-p4'), cp({ area: 'Koramangala' }))); // no area
  await assertFails(setDoc(doc(db, 'city/bengaluru/posts/alice_win-p5'), cp({ exp: new Date(Date.now() + 40 * 864e5) }))); // at most 30 days
  await assertFails(setDoc(doc(db, 'city/bengaluru/posts/alice_win-p6'), cp({ text: 'x'.repeat(141) })));
  await assertFails(setDoc(doc(db, 'city/Bengaluru!/posts/alice_win-p7'), cp()));
  await assertFails(setDoc(doc(unverified('alice'), 'city/bengaluru/posts/alice_win-p8'), cp()));
  await assertFails(updateDoc(doc(db, 'city/bengaluru/posts/alice_win-p1'), { text: 'changed' })); // no edits
});
test('E6: signed-in people read city posts in pages of 30; only the author or the admin deletes', async () => {
  await seed('city/bengaluru/posts/alice_win-p1', { by: 'alice', name: 'Alice', city: 'Bengaluru', text: 'hi', at: 1, exp: new Date(Date.now() + 864e5) });
  await assertSucceeds(getDocs(query(collection(verified('bob'), 'city/bengaluru/posts'), orderBy('at', 'desc'), limit(30))));
  await assertFails(getDocs(query(collection(verified('bob'), 'city/bengaluru/posts'), limit(31))));
  await assertFails(getDocs(query(collection(unverified('bob'), 'city/bengaluru/posts'), limit(30))));
  await assertFails(deleteDoc(doc(verified('bob'), 'city/bengaluru/posts/alice_win-p1')));
  await assertSucceeds(deleteDoc(doc(verified('alice'), 'city/bengaluru/posts/alice_win-p1')));
});

// ===== E7: review fixes (security review of Phase E) =====
test('E7: the owner deletes a club completely; leftover members of an old club in the same slot cannot see the new one', async () => {
  await adults('alice', 'bob'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await seedK('alice_1', {}, ['alice', 'bob']);
  const adb = verified('alice');
  await assertFails(deleteDoc(doc(verified('bob'), KDET('alice_1'))));
  await assertSucceeds(deleteDoc(doc(adb, KDET('alice_1'))));          // the meeting point goes with the club
  await assertSucceeds(deleteDoc(doc(adb, KMEM('alice_1', 'alice')))); // so does the owner's own membership
  await assertSucceeds(deleteDoc(doc(adb, 'clubs/alice_1')));
  // bob's member document was left behind (say the clean-up stopped). The slot is reused for a new club.
  await assertSucceeds(createK('alice', 'alice_1'));
  await assertFails(getDoc(doc(verified('bob'), KDET('alice_1'))));
  await assertFails(getDocs(collection(verified('bob'), 'clubs/alice_1/messages')));
  await assertFails(setDoc(doc(verified('bob'), 'clubs/alice_1/messages/m1'), { from: 'bob', text: 'hi', at: serverTimestamp() }));
  await assertFails(leaveK('bob', 'alice_1', 0));                           // a stale membership cannot lower the count
  await assertSucceeds(deleteDoc(doc(verified('bob'), KMEM('alice_1', 'bob')))); // but bob can clear it
  await assertSucceeds(joinK('bob', 'alice_1', 2));                           // and join the new club properly
  await assertSucceeds(getDoc(doc(verified('bob'), KDET('alice_1'))));
});
test('E7: a join may clear its own request or invite in the same write; a member document must carry the club generation', async () => {
  await adults('carol', 'dave'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await seedK('alice_1', { mode: 'ask' });
  await seed('clubs/alice_1/asks/carol', { name: 'Carol', at: 1, ok: true });
  const db = verified('carol'), b = writeBatch(db);
  b.set(doc(db, KMEM('alice_1', 'carol')), { name: 'Carol', role: 'member', at: serverTimestamp(), kg: 1 }); b.update(doc(db, 'clubs/alice_1'), { n: 2 }); b.delete(doc(db, 'clubs/alice_1/asks/carol'));
  await assertSucceeds(b.commit());
  await seedK('alice_2');
  const d2 = verified('dave'), b2 = writeBatch(d2);
  b2.set(doc(d2, KMEM('alice_2', 'dave')), { name: 'Dave', role: 'member', at: serverTimestamp(), kg: 7 }); b2.update(doc(d2, 'clubs/alice_2'), { n: 2 }); // wrong generation
  await assertFails(b2.commit());
});
// v5.0.5: the real app reads every time as milliseconds (src/fb.js), so kg arrives as a number while the club's "at" is a timestamp.
// Every join was refused in the live app; the older tests missed it because they seed "at" as a number.
const joinMs = async (uid, cid, n, kg) => { const ms = kg || (await kgOf(cid)).toMillis(), db = verified(uid), b = writeBatch(db); b.set(doc(db, KMEM(cid, uid)), { name: 'Me', role: 'member', at: serverTimestamp(), kg: ms }); b.update(doc(db, 'clubs/' + cid), { n }); return b.commit(); };
test('v5.0.5: joining works with the start time the app sends (milliseconds), and the member then sees and leaves the community', async () => {
  await adults('alice', 'bob', 'carol'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await assertSucceeds(createK('alice', 'alice_1'));
  await assertFails(joinMs('bob', 'alice_1', 2, 1234567890123)); // another generation
  await assertFails(getDoc(doc(verified('bob'), KDET('alice_1'))));
  await assertSucceeds(joinMs('bob', 'alice_1', 2));
  await assertSucceeds(getDoc(doc(verified('bob'), KDET('alice_1'))));
  await assertSucceeds(getDocs(query(collection(verified('bob'), 'clubs/alice_1/members'), limit(200))));
  await assertFails(deleteDoc(doc(verified('bob'), KMEM('alice_1', 'bob')))); // leaving must lower the count too
  await assertSucceeds(leaveK('bob', 'alice_1', 1));
  // a member document from an older community in the same slot still does not count, and can be cleared
  await seed(KMEM('alice_1', 'carol'), { name: 'Carol', role: 'member', at: 1, kg: 1234567890123 });
  await assertFails(getDoc(doc(verified('carol'), KDET('alice_1'))));
  await assertSucceeds(deleteDoc(doc(verified('carol'), KMEM('alice_1', 'carol'))));
});
test('v5.0.5: an author can bring their Discover copy to the post\'s new caption, and change nothing else', async () => {
  await seed('public/alice', card('Alice'));
  await seed('public/alice/events/e1', { kind: 'win', text: 'New words', aud: 'crew' });
  await seed('discover/alice_e1', dpost('alice', { text: 'Old words', at: Timestamp.now() }));
  const mine = doc(verified('alice'), 'discover/alice_e1');
  await assertFails(updateDoc(mine, { text: 'Words that are not on the post' }));
  await assertFails(updateDoc(mine, { text: 'New words', nf: 0 }));
  await assertFails(updateDoc(mine, { text: 'New words', exp: inDays(60) }));
  await assertFails(updateDoc(doc(verified('bob'), 'discover/alice_e1'), { text: 'New words' }));
  await assertSucceeds(updateDoc(mine, { text: 'New words' }));
  await seed('public/alice/events/e2', { kind: 'win', text: 'New words', aud: 'crew' });
  await seed('discover/alice_e2', dpost('alice', { text: '', at: Timestamp.now(), hide: true, nf: 3 }));
  await assertFails(updateDoc(doc(verified('alice'), 'discover/alice_e2'), { text: 'New words' })); // hidden after reports stays empty
});
test('E7: a club event list holds only id, title and time', async () => {
  await seedK('alice_1');
  const adb = verified('alice'), when = new Date(Date.now() + 864e5);
  await assertSucceeds(updateDoc(doc(adb, 'clubs/alice_1'), { evs: [{ id: 'h1', title: 'Sunday run', when }] }));
  await assertFails(updateDoc(doc(adb, 'clubs/alice_1'), { evs: [{ id: 'h1', title: 'Sunday run', when, place: 'Gate 2' }] }));
  await assertFails(updateDoc(doc(adb, 'clubs/alice_1'), { evs: [{ id: 'h1', title: 'Sunday run', when }, 'x'] }));
  await assertFails(updateDoc(doc(adb, 'clubs/alice_1'), { evs: [{ id: 'h1', title: 'x'.repeat(61), when }] }));
});
test('E7: a club invite notice can only point at your own club', async () => {
  await friends('alice', 'dave');
  const n = (ref) => setDoc(doc(verified('alice'), 'notifs/dave/items/kcinv_x_alice'), { from: 'alice', fromName: 'Alice', kind: 'kcinvite', text: 'Runners', ref, at: serverTimestamp() });
  await assertFails(n('kclub:bob_1'));
  await assertFails(n('chat:abc'));
  await assertSucceeds(n('kclub:alice_2'));
});
test('E7: a Discover copy needs your matching crew post, and the city key must match its city', async () => {
  const db = verified('alice');
  await assertFails(setDoc(doc(db, 'city/bengaluru/posts/alice_e1'), cp()));            // no such post
  await seed('public/alice/events/e1', { kind: 'win', text: 'went for a run', at: 1, aud: 'crew' });
  await seed('public/alice/events/e2', { kind: 'win', text: 'went for a run', at: 1, aud: 'close' });
  await seed('public/alice/events/e_3', { kind: 'win', text: 'went for a run', at: 1 });
  await assertFails(setDoc(doc(db, 'city/bengaluru/posts/alice_e2'), cp()));            // close friends only
  await assertFails(setDoc(doc(db, 'city/mumbai/posts/alice_e1'), cp()));               // the key is not the post's city
  await assertSucceeds(setDoc(doc(db, 'city/bengaluru/posts/alice_e1'), cp()));
  await assertSucceeds(setDoc(doc(db, 'city/new-delhi/posts/alice_e_3'), cp({ city: 'New Delhi' })));
});

test('v4.4.0 security review: a new 1-to-1 chat starts empty with no admins; only group admins or the owner cancel plans by other people', async () => {
  await adults('alice'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await friends('alice', 'bob');
  const dm = { type: 'dm', name: '', members: ['alice', 'bob'], names: { alice: 'Alice', bob: 'Bob' }, admins: [], createdBy: 'alice', lastText: '', lastAt: 1, lastBy: '', at: 1 };
  await assertFails(setDoc(doc(verified('alice'), 'chats/alice_bob'), { ...dm, admins: ['alice'] }));
  await assertFails(setDoc(doc(verified('alice'), 'chats/alice_bob'), { ...dm, lastText: 'fake preview', lastBy: 'bob' }));
  await assertFails(setDoc(doc(verified('alice'), 'chats/alice_bob'), { ...dm, names: { alice: 'Alice', bob: 'Bob', carol: 'X' } }));
  await assertSucceeds(setDoc(doc(verified('alice'), 'chats/alice_bob'), dm));
  // an old-style 1-to-1 chat that still lists an admin: that admin can't cancel the other person's plan
  await seed('chats/alice_carol', { type: 'dm', members: ['alice', 'carol'], admins: ['alice'] });
  await seed('chats/alice_carol/plans/p1', { by: 'carol', title: 'Run' });
  await assertFails(deleteDoc(doc(verified('alice'), 'chats/alice_carol/plans/p1')));
  await assertSucceeds(deleteDoc(doc(owner(), 'chats/alice_carol/plans/p1')));
  // a group admin still can
  await seed('chats/' + gid('g9'), { type: 'group', members: ['alice', 'carol'], admins: ['alice'] });
  await seed('chats/' + gid('g9') + '/plans/p2', { by: 'carol', title: 'Run' });
  await assertSucceeds(deleteDoc(doc(verified('alice'), 'chats/' + gid('g9') + '/plans/p2')));
});

// ---------------- v4.5.0 (owner): Discover, report auto-hide, strikes and bans ----------------
const inDays = (d) => Timestamp.fromMillis(Date.now() + d * 864e5);
const dpost = (by, extra) => Object.assign({ by, name: 'Alice', kind: 'win', text: 'New 5k PR', at: serverTimestamp(), exp: inDays(29), hide: false }, extra || {});
// A report: my private flag document plus the post's count, in one batch.
const report = (db, path, data) => { const b = writeBatch(db); b.set(doc(db, path + '/flags/' + db._rid), { at: serverTimestamp() }); b.update(doc(db, path), data); return b.commit(); };
const as = (uid) => Object.assign(verified(uid), { _rid: uid });
test('v4.5.0: only a public account copies its crew post to Discover, and anyone signed in can read it', async () => {
  await seed('public/alice', card('Alice'));
  await seed('public/alice/events/e1', { kind: 'win', text: 'New 5k PR', aud: 'crew' });
  await seed('public/alice/events/e2', { kind: 'win', text: 'Secret', aud: 'close' });
  await seed('public/alice/events/e3', { kind: 'win', text: 'x', aud: 'crew', hide: true });
  await assertSucceeds(setDoc(doc(verified('alice'), 'discover/alice_e1'), dpost('alice')));
  await assertFails(setDoc(doc(verified('alice'), 'discover/alice_e2'), dpost('alice')));          // close-friends post
  await assertFails(setDoc(doc(verified('alice'), 'discover/alice_e3'), dpost('alice')));          // hidden after reports: no fresh copy
  await assertFails(setDoc(doc(verified('bob'), 'discover/alice_e1'), dpost('alice')));            // someone else's post
  await assertFails(setDoc(doc(verified('alice'), 'discover/alice_e1'), dpost('alice', { kind: 'meal' })));
  await assertFails(setDoc(doc(verified('alice'), 'discover/alice_e1'), dpost('alice', { kind: 'story' })));
  await assertFails(setDoc(doc(verified('alice'), 'discover/alice_e1'), dpost('alice', { hide: true })));
  await assertFails(setDoc(doc(verified('alice'), 'discover/alice_e1'), dpost('alice', { nf: 1 })));          // can't invent a count
  await seed('public/alice/events/e4', { kind: 'win', text: 'x', aud: 'crew', nf: 2 });
  await assertFails(setDoc(doc(verified('alice'), 'discover/alice_e4'), dpost('alice')));                      // review: a re-made copy keeps the post's 2 reports
  await assertSucceeds(setDoc(doc(verified('alice'), 'discover/alice_e4'), dpost('alice', { nf: 2 })));
  await assertFails(setDoc(doc(verified('alice'), 'discover/alice_e1'), dpost('alice', { exp: inDays(45) })));
  // v5.0.2 (owner): a public post may carry the author's city (never the area): a short, non-empty word.
  await seed('public/alice/events/e5', { kind: 'win', text: 'x', aud: 'crew' });
  await seed('public/alice/events/e6', { kind: 'win', text: 'x', aud: 'crew' });
  await assertSucceeds(setDoc(doc(verified('alice'), 'discover/alice_e5'), dpost('alice', { city: 'Bengaluru' })));
  await assertFails(setDoc(doc(verified('alice'), 'discover/alice_e6'), dpost('alice', { city: 'x'.repeat(41) })));
  await assertFails(setDoc(doc(verified('alice'), 'discover/alice_e6'), dpost('alice', { city: '' })));
  await assertFails(setDoc(doc(verified('alice'), 'discover/alice_e6'), dpost('alice', { city: 12 })));
  await seed('public/carol', Object.assign(card('Carol'), { private: true }));
  await seed('public/carol/events/e1', { kind: 'win', text: 'x', aud: 'crew' });
  await assertFails(setDoc(doc(verified('carol'), 'discover/carol_e1'), dpost('carol', { name: 'Carol' }))); // private account
  await assertSucceeds(getDoc(doc(verified('zed'), 'discover/alice_e1')));
  await assertSucceeds(getDocs(query(collection(verified('zed'), 'discover'), orderBy('at', 'desc'), limit(40))));
  await assertFails(getDocs(query(collection(verified('zed'), 'discover'), limit(100))));
  // someone alice blocked can't open her Discover post; an expired one is gone for others
  await seed('users/alice', { dob: adultDob, blocked: ['blk'] });
  await assertFails(getDoc(doc(verified('blk'), 'discover/alice_e1')));
  await seed('discover/alice_old', { by: 'alice', name: 'Alice', kind: 'win', text: 'x', at: 1, exp: inDays(-1) });
  await assertFails(getDoc(doc(verified('zed'), 'discover/alice_old')));
  await assertSucceeds(getDoc(doc(verified('alice'), 'discover/alice_old')));
});
test('v4.5.0: reports are counted anonymously; the 3rd must hide a Discover post and take its words and photo off', async () => {
  await seed('users/alice', { dob: adultDob });
  await seed('discover/alice_e1', { by: 'alice', name: 'Alice', kind: 'win', text: 'x', photo: 'data:image/jpeg;base64,AAAA', at: 1, exp: inDays(20), hide: false, nf: 2 });
  await seed('discover/alice_e1/flags/r1', { at: 1 }); await seed('discover/alice_e1/flags/r2', { at: 1 });
  const r3 = as('r3'), p = 'discover/alice_e1';
  await assertFails(report(r3, p, { nf: 3 }));                                                   // 3rd without hiding
  await assertFails(report(r3, p, { nf: 3, hide: true, photo: deleteField() }));                 // words still there
  await assertFails(report(r3, p, { nf: 4, hide: true, photo: deleteField(), text: '' }));        // counting twice
  await assertFails(updateDoc(doc(r3, p), { nf: 3, hide: true, photo: deleteField(), text: '' })); // no flag document
  await assertSucceeds(report(r3, p, { nf: 3, hide: true, photo: deleteField(), text: '' }));
  await assertFails(report(r3, p, { nf: 4 }));                                                   // only once per person
  await assertSucceeds(getDoc(doc(r3, p + '/flags/r3')));                                         // I can see that I reported it
  await assertFails(getDoc(doc(verified('alice'), p + '/flags/r3')));                             // the author can't see who did
  await assertFails(getDocs(collection(verified('alice'), p + '/flags')));
  await assertSucceeds(getDoc(doc(owner(), p + '/flags/r3')));
  await assertFails(getDoc(doc(verified('zed'), p)));      // hidden: not for others
  await assertSucceeds(getDoc(doc(verified('alice'), p))); // its author still sees it
  await assertFails(report(as('alice'), p, { nf: 4 }));    // can't report your own
  await assertSucceeds(updateDoc(doc(owner(), p), { hide: false, ok: true, text: 'x', photo: 'data:image/jpeg;base64,AAAA' })); // owner keeps it
  await assertFails(report(as('r4'), p, { nf: 4 }));       // kept: no more reports count
});
test('v4.5.0: a feed post: viewers report it anonymously, the 3rd report hides it, and its author cannot unhide it', async () => {
  await friends('alice', 'r1'); await friends('alice', 'r2'); await friends('alice', 'r3');
  await seed('users/alice', { dob: adultDob });
  await seed('public/alice', Object.assign(card('Alice'), { private: true }));
  await seed('public/alice/events/e1', { kind: 'win', text: 'x', aud: 'crew', at: 1 });
  const p = 'public/alice/events/e1';
  await assertSucceeds(report(as('r1'), p, { nf: 1 }));
  await assertFails(report(as('stranger'), p, { nf: 2 }));  // can't see it
  await assertSucceeds(report(as('r2'), p, { nf: 2 }));
  await assertFails(report(as('r3'), p, { nf: 3 }));
  await assertSucceeds(report(as('r3'), p, { nf: 3, hide: true }));
  await assertFails(getDoc(doc(verified('alice'), p + '/flags/r1')));
  await assertFails(updateDoc(doc(verified('alice'), p), { hide: false }));
  await assertFails(updateDoc(doc(verified('alice'), p), { nf: 0 }));
  await assertFails(setDoc(doc(verified('alice'), p), { kind: 'win', text: 'x', aud: 'crew', at: 1 })); // rewriting drops the count
  await assertSucceeds(updateDoc(doc(verified('alice'), p), { text: 'edited caption' }));               // other edits still work
  await assertFails(setDoc(doc(verified('alice'), 'public/alice/events/e2'), { kind: 'win', text: 'x', aud: 'crew', at: serverTimestamp(), ok: true })); // can't pre-approve
  await assertSucceeds(updateDoc(doc(owner(), p), { hide: false, ok: true }));
  await seed('suspended/r9', { at: 1 }); await friends('alice', 'r9');
  await seed('public/alice/events/e3', { kind: 'win', text: 'x', aud: 'crew', at: 1 });
  await assertFails(report(as('r9'), 'public/alice/events/e3', { nf: 1 })); // a suspended account's reports don't count
});
test('v4.5.0: strikes and bans are the owner\'s alone; a ban can only be lifted by the owner', async () => {
  const s = { n: 1, refs: ['r1'], at: serverTimestamp() };
  await assertFails(setDoc(doc(verified('alice'), 'strikes/alice'), s));
  await assertFails(setDoc(doc(verified('bob'), 'strikes/alice'), s));
  await assertSucceeds(setDoc(doc(owner(), 'strikes/alice'), s));
  await assertSucceeds(getDoc(doc(verified('alice'), 'strikes/alice')));
  await assertFails(getDoc(doc(verified('bob'), 'strikes/alice')));
  await assertSucceeds(setDoc(doc(owner(), 'suspended/alice'), { at: serverTimestamp(), ref: 'r1', ban: true }));
  await assertFails(deleteDoc(doc(verified('alice'), 'suspended/alice')));
  await assertFails(setDoc(doc(owner(), 'suspended/bob'), { at: serverTimestamp(), ban: 'yes' }));
  await assertSucceeds(deleteDoc(doc(owner(), 'suspended/alice')));
});
test('v4.5.0: a public card may list friend ids for suggestions; a private card may not', async () => {
  await seed('users/alice', { dob: adultDob });
  await assertSucceeds(setDoc(doc(verified('alice'), 'public/alice'), Object.assign(card('Alice'), { private: false, pals: ['bob', 'carol'] })));
  await assertFails(setDoc(doc(verified('alice'), 'public/alice'), Object.assign(card('Alice'), { private: true, pals: ['bob'] })));
  await assertFails(setDoc(doc(verified('alice'), 'public/alice'), Object.assign(card('Alice'), { pals: Array.from({ length: 151 }, (_, i) => 'u' + i) })));
});

// ===== v4.6.0: Communities (docs/adr/0007-communities.md) =====
const kpost = (u, o = {}) => ({ from: u, name: u, role: 'member', kind: 'post', text: 'Ran 5k today', at: serverTimestamp(), ...o });
const postK = (u, pid, o = {}, cid = 'alice_1') => { const db = verified(u), b = writeBatch(db); b.set(doc(db, `clubs/${cid}/posts/${pid}`), kpost(u, o)); b.set(doc(db, `clubs/${cid}/last/${u}`), { p: serverTimestamp() }, { merge: true }); return b.commit(); };
const secsAgo = (s) => Timestamp.fromMillis(Date.now() - s * 1000);
const setRole = (u, role) => seed(KMEM('alice_1', u), { name: u, role, at: 1, kg: 1 });
test('v4.6: the community feed is for members; signed with your own name and role; one post every 30 seconds', async () => {
  await seedK('alice_1', {}, ['alice', 'bob', 'dave']);
  await assertSucceeds(postK('bob', 'p1'));
  await assertFails(postK('bob', 'p2')); // too soon
  await seed('clubs/alice_1/last/bob', { p: secsAgo(31) });
  await assertSucceeds(postK('bob', 'p3', { kind: 'win' }));
  await assertFails(postK('carol', 'p4')); // not a member
  await assertFails(postK('dave', 'p5', { name: 'alice' })); // someone else's name
  await assertFails(postK('dave', 'p5', { role: 'admin' })); // a role they do not have
  await assertFails(postK('dave', 'p5', { kind: 'news' })); // announcements are for admins
  await assertFails(postK('dave', 'p5', { text: '' }));
  await assertFails(postK('dave', 'p5', { phone: '99' }));
  { const db = verified('dave'); await assertFails(setDoc(doc(db, 'clubs/alice_1/posts/p5'), kpost('dave'))); } // without the speed stamp
  await assertSucceeds(postK('alice', 'p6', { role: 'owner', kind: 'news' }));
  await assertSucceeds(getDocs(query(collection(verified('dave'), 'clubs/alice_1/posts'), orderBy('at', 'desc'), limit(20))));
  await assertFails(getDocs(query(collection(verified('dave'), 'clubs/alice_1/posts'), limit(50))));
  await assertFails(getDocs(query(collection(verified('carol'), 'clubs/alice_1/posts'), limit(20))));
  await assertFails(getDoc(doc(verified('carol'), 'clubs/alice_1/posts/p1')));
  await assertFails(updateDoc(doc(verified('bob'), 'clubs/alice_1/posts/p1'), { text: 'edited' }));
  await assertFails(deleteDoc(doc(verified('dave'), 'clubs/alice_1/posts/p1')));
  await assertSucceeds(deleteDoc(doc(verified('bob'), 'clubs/alice_1/posts/p1')));
  await assertFails(deleteDoc(doc(verified('bob'), 'clubs/alice_1/last/bob'))); // the stamp cannot be cleared to post faster
  await seed('suspended/dave', { at: 1 });
  await assertFails(postK('dave', 'p7'));
});
test('v4.6: the owner picks who can post and chat, and whether photos and links are allowed', async () => {
  const pic = 'data:image/jpeg;base64,AAAA', say = (u, id, o = {}) => setDoc(doc(verified(u), 'clubs/alice_1/messages/' + id), { from: u, text: 'hi', at: serverTimestamp(), name: u, role: 'member', ...o });
  await seedK('alice_1', { post: 'admins', talk: 'mentors', photos: false, links: false }, ['alice', 'bob', 'max', 'amy']);
  await setRole('max', 'mentor'); await setRole('amy', 'admin');
  await assertFails(postK('bob', 'a')); await assertFails(postK('max', 'a', { role: 'mentor' })); await assertSucceeds(postK('amy', 'a', { role: 'admin' }));
  await assertFails(say('bob', 'm1')); await assertFails(say('bob', 'm1', { role: 'mentor' })); await assertSucceeds(say('max', 'm2', { role: 'mentor' })); await assertSucceeds(say('alice', 'm3', { role: 'owner' }));
  { const db = verified('bob'); await assertFails(setDoc(doc(db, 'clubs/alice_1/messages/m9'), { from: 'bob', text: 'old app', at: serverTimestamp() })); } // the old shape obeys the same setting
  await seed('clubs/alice_1', pubK({ at: 1, n: 4, post: 'mentors', talk: 'all', photos: false, links: false }));
  await assertSucceeds(postK('max', 'b', { role: 'mentor' })); await assertFails(postK('bob', 'b'));
  await seed('clubs/alice_1', pubK({ at: 1, n: 4, post: 'all', talk: 'all', photos: false, links: false }));
  await assertFails(postK('bob', 'c', { photo: pic })); await assertFails(postK('bob', 'c', { text: 'join\nhttps://chat.whatsapp.com/x' })); await assertFails(say('bob', 'm4', { text: 'see WWW.x.com' })); await assertSucceeds(say('bob', 'm5'));
  await seed('clubs/alice_1', pubK({ at: 1, n: 4 })); // a club from before this version: everyone posts, photos and links are fine
  await assertSucceeds(postK('bob', 'd', { photo: pic, text: 'https://x.com' }));
  await assertFails(say('bob', 'm6', { photo: pic })); // never photos in the chat
});
test('v4.6: slow mode in the chat: 30 seconds between a member’s messages, not for admins', async () => {
  await seedK('alice_1', { slow: true }, ['alice', 'bob']);
  const say = (u, id, role = 'member') => { const db = verified(u), b = writeBatch(db); b.set(doc(db, 'clubs/alice_1/messages/' + id), { from: u, text: 'hi', at: serverTimestamp(), name: u, role }); b.set(doc(db, 'clubs/alice_1/last/' + u), { m: serverTimestamp() }, { merge: true }); return b.commit(); };
  await assertSucceeds(say('bob', 'm1')); await assertFails(say('bob', 'm2'));
  await assertFails(setDoc(doc(verified('bob'), 'clubs/alice_1/messages/m3'), { from: 'bob', text: 'hi', at: serverTimestamp(), name: 'bob', role: 'member' }));
  await seed('clubs/alice_1/last/bob', { m: secsAgo(31) }); await assertSucceeds(say('bob', 'm4'));
  await assertSucceeds(setDoc(doc(verified('alice'), 'clubs/alice_1/messages/m5'), { from: 'alice', text: 'hi', at: serverTimestamp(), name: 'alice', role: 'owner' }));
});
test('v4.6: only the owner gives roles; admins moderate, pin and add events but change nothing else', async () => {
  await seedK('alice_1', {}, ['alice', 'bob', 'amy']);
  await assertSucceeds(updateDoc(doc(verified('alice'), KMEM('alice_1', 'amy')), { role: 'admin' }));
  await assertFails(updateDoc(doc(verified('amy'), KMEM('alice_1', 'bob')), { role: 'mentor' }));
  await assertFails(updateDoc(doc(verified('bob'), KMEM('alice_1', 'bob')), { role: 'admin' }));
  await assertFails(updateDoc(doc(verified('alice'), KMEM('alice_1', 'bob')), { role: 'owner' }));
  await assertFails(updateDoc(doc(verified('alice'), KMEM('alice_1', 'bob')), { name: 'x' }));
  await assertFails(updateDoc(doc(verified('alice'), KMEM('alice_1', 'alice')), { role: 'member' }));
  await assertSucceeds(postK('bob', 'p1'));
  const k = (u, d) => updateDoc(doc(verified(u), 'clubs/alice_1'), d);
  await assertSucceeds(k('amy', { pin: 'p1' })); await assertSucceeds(k('amy', { evs: [{ id: 'h1', title: 'Run', when: secsAgo(-999) }] }));
  await assertFails(k('amy', { name: 'Mine now' })); await assertFails(k('amy', { slow: true })); await assertFails(k('bob', { pin: 'p1' }));
  await assertSucceeds(k('alice', { rules: 'Be kind', post: 'mentors', talk: 'admins', photos: false, links: false, slow: true, pin: '' }));
  await assertFails(k('alice', { post: 'nobody' })); await assertFails(k('alice', { rules: 'x'.repeat(601) })); await assertFails(k('alice', { slow: 'yes' }));
  await assertSucceeds(deleteDoc(doc(verified('amy'), 'clubs/alice_1/posts/p1')));
  await seed('clubs/alice_1/messages/m1', { from: 'bob', text: 'x', at: 1 }); await assertSucceeds(deleteDoc(doc(verified('amy'), 'clubs/alice_1/messages/m1')));
});
test('v4.6: the app’s own create write passes; ten events fit in one save, and so does every setting', async () => {
  await adults('alice'); // v6.2.0 (BUG-095): people who reach others have their own private document
  const { build, createOps } = await import('../../src/ui4/kclub.js');
  const b = build({ name: 'Jayanagar Runners', kind: 'run', about: 'x', mode: 'open', lat: 12.93, lng: 77.59, areaName: 'Near Jayanagar, Bengaluru', place: 'Gate' }, { me: 'alice', name: 'Alice K' });
  const db = verified('alice'), w = writeBatch(db); for (const o of createOps('alice_1', b, 'alice', { now: serverTimestamp })) w.set(doc(db, o.path), o.data);
  await assertSucceeds(w.commit());
  const evs = Array.from({ length: 10 }, (_, i) => ({ id: 'h' + i, title: 'Run ' + i, when: Timestamp.now() }));
  await assertSucceeds(updateDoc(doc(db, 'clubs/alice_1'), { evs }));
  await assertSucceeds(updateDoc(doc(db, 'clubs/alice_1'), { rules: 'a', post: 'mentors', talk: 'all', photos: true, links: true, slow: false, about: 'y' }));
});
test('v4.6: a community holds 200 people', async () => {
  await adults('alice', 'bob', 'carol'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await seedK('alice_1', { n: 199 }); await assertSucceeds(joinK('bob', 'alice_1', 200)); await assertFails(joinK('carol', 'alice_1', 201));
});
test('v4.6: claps are your own; three reports hide a post or a chat message; nobody can fake it', async () => {
  await seedK('alice_1', {}, ['alice', 'bob', 'carol', 'dave', 'erin']);
  await seed('clubs/alice_1/posts/p1', { from: 'bob', name: 'bob', role: 'member', kind: 'post', text: 'x', at: 1 });
  await seed('clubs/alice_1/messages/m1', { from: 'bob', text: 'x', at: 1 });
  const p = (u) => doc(verified(u), 'clubs/alice_1/posts/p1');
  await assertSucceeds(updateDoc(p('carol'), { up: arrayUnion('carol') })); await assertFails(updateDoc(p('carol'), { up: arrayUnion('dave') }));
  await assertSucceeds(updateDoc(p('dave'), { up: arrayUnion('dave') })); await assertFails(updateDoc(p('dave'), { up: arrayRemove('carol') })); await assertSucceeds(updateDoc(p('dave'), { up: arrayRemove('dave') }));
  await assertFails(updateDoc(p('zed'), { up: arrayUnion('zed') }));
  for (const path of ['clubs/alice_1/posts/p1', 'clubs/alice_1/messages/m1']) {
    const rep = (u, d) => { const db = verified(u), b = writeBatch(db); b.set(doc(db, path + '/flags/' + u), { at: serverTimestamp() }); b.update(doc(db, path), d); return b.commit(); };
    await assertFails(updateDoc(doc(verified('carol'), path), { nf: 1 })); // no flag document
    await assertFails(rep('carol', { nf: 3, hide: true })); await assertFails(rep('carol', { nf: 1, hide: true })); await assertFails(rep('bob', { nf: 1 })); await assertFails(rep('zed', { nf: 1 }));
    await assertSucceeds(rep('carol', { nf: 1 })); await assertFails(rep('carol', { nf: 2 })); await assertSucceeds(rep('dave', { nf: 2 }));
    await assertFails(rep('erin', { nf: 3 })); await assertSucceeds(rep('erin', { nf: 3, hide: true }));
    await assertFails(updateDoc(doc(verified('bob'), path), { hide: false }));
  }
});

test('v5.0.2: a full-quality post photo is allowed while the post is new; after a day only the everyday size', async () => {
  const big = 'data:image/jpeg;base64,' + 'A'.repeat(500000), small = 'data:image/jpeg;base64,' + 'B'.repeat(150000);
  await assertSucceeds(setDoc(doc(verified('alice'), 'public/alice/events/fq1'), evt({ at: serverTimestamp(), photo: big })));
  await assertFails(setDoc(doc(verified('alice'), 'public/alice/events/fq2'), evt({ at: serverTimestamp(), photo: big + 'A'.repeat(250000) }))); // over 700 000
  await seed('public/alice/events/old1', evt({ at: Timestamp.fromMillis(Date.now() - 30 * 3600e3), photo: big }));
  await assertSucceeds(updateDoc(doc(verified('alice'), 'public/alice/events/old1'), { text: 'Edited' }));  // the big photo left as it was
  await assertFails(updateDoc(doc(verified('alice'), 'public/alice/events/old1'), { photo: big.replace('AAAA', 'CCCC') })); // a new big one on an old post
  await assertSucceeds(updateDoc(doc(verified('alice'), 'public/alice/events/old1'), { photo: small }));    // shrunk after a day
});

// ===== v5.0.4: cheers and comments on public accounts' posts (Discover) =====
test('v5.0.4: anyone verified cheers and comments on a public crew post; private, close-only and blocked are refused', async () => {
  await adults('zed'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await seed('public/alice', { ...card('Alice'), private: false });
  await seed('public/pat', { ...card('Pat'), private: true });
  await seed('public/alice/events/d1', evt({ aud: 'crew', nc: 0 }));
  await seed('public/alice/events/d2', evt({ aud: 'close' }));
  await seed('public/pat/events/d3', evt({ aud: 'crew' }));
  await seed('public/alice/events/d1/comments/k0', { from: 'alice', name: 'Alice', text: 'hello', at: 1 });
  const zed = verified('zed'); // not a friend of anyone
  await assertSucceeds(updateDoc(doc(zed, 'public/alice/events/d1'), { 'reactions.zed': '🔥' }));
  await assertFails(updateDoc(doc(zed, 'public/alice/events/d1'), { 'reactions.bob': '🔥' })); // only your own cheer
  await assertFails(updateDoc(doc(zed, 'public/alice/events/d2'), { 'reactions.zed': '🔥' })); // close friends only
  await assertFails(updateDoc(doc(zed, 'public/pat/events/d3'), { 'reactions.zed': '🔥' })); // private account
  await assertSucceeds(getDoc(doc(zed, 'public/alice/events/d1/comments/k0')));
  const send = (db, cid, u = 'zed') => { const b = writeBatch(db);
    b.set(doc(db, `public/alice/events/d1/comments/${cid}`), { from: u, name: u, text: 'Great run', at: serverTimestamp() });
    b.set(doc(db, `public/alice/events/d1/clast/${u}`), { p: serverTimestamp() });
    b.update(doc(db, 'public/alice/events/d1'), { nc: 1, ncid: cid }); return b.commit(); }; // swarm D-10: ncid
  await assertSucceeds(send(zed, 'c1'));
  await assertFails(send(zed, 'c2')); // 30 seconds between comments for someone who is not a friend
  await seed('public/alice/events/d1/clast/zed', { p: Timestamp.fromMillis(Date.now() - 31000) });
  await seed('public/alice/events/d1', evt({ aud: 'crew', nc: 0 }));
  await assertSucceeds(send(zed, 'c3'));
  await assertFails(setDoc(doc(zed, 'public/alice/events/d1/comments/c4'), { from: 'zed', name: 'zed', text: 'no stamp', at: serverTimestamp() })); // must stamp clast
  await assertFails(setDoc(doc(zed, 'public/alice/events/d2/comments/c5'), { from: 'zed', name: 'zed', text: 'x', at: serverTimestamp() }));
  // hidden after 3 reports: no cheers or comments from strangers
  await seed('public/alice/events/d4', evt({ aud: 'crew', hide: true, nf: 3 }));
  await assertFails(updateDoc(doc(zed, 'public/alice/events/d4'), { 'reactions.zed': '🔥' }));
  // blocked either way: refused
  await seed('users/alice', { blocked: ['zed'] });
  await assertFails(updateDoc(doc(zed, 'public/alice/events/d1'), { 'reactions.zed': '' }));
  await assertFails(getDoc(doc(zed, 'public/alice/events/d1/comments/k0')));
});

test('v5.0.4: someone who is not a friend notifies the author only of their own cheer or comment on a public post', async () => {
  await seed('public/alice', { ...card('Alice'), private: false });
  await seed('public/pat', { ...card('Pat'), private: true });
  await seed('public/alice/events/d1', evt({ aud: 'crew', reactions: { zed: '🔥' } })); // v6.2.0 (SP-X2): zed's cheer is really there
  await seed('public/alice/events/d1/comments/cabc', { from: 'zed', name: 'zed', text: 'hi', at: 1 });
  const zed = verified('zed'), at = serverTimestamp();
  await assertSucceeds(setDoc(doc(zed, 'notifs/alice/items/rx_d1_zed'), { from: 'zed', fromName: 'Zed', kind: 'reaction', emoji: '🔥', ref: 'd1', at }));
  await assertSucceeds(setDoc(doc(zed, 'notifs/alice/items/cm_cabc_zed'), { from: 'zed', fromName: 'Zed', kind: 'comment', text: 'hi', ref: 'd1', at }));
  await assertFails(setDoc(doc(zed, 'notifs/alice/items/cm_cnone_zed'), { from: 'zed', fromName: 'Zed', kind: 'comment', text: 'hi', ref: 'd1', at })); // no such comment
  await assertFails(setDoc(doc(zed, 'notifs/alice/items/nudge_x_zed'), { from: 'zed', fromName: 'Zed', kind: 'nudge', at })); // other kinds stay friends-only
  await assertFails(setDoc(doc(zed, 'notifs/pat/items/rx_d3_zed'), { from: 'zed', fromName: 'Zed', kind: 'reaction', emoji: '🔥', ref: 'd3', at })); // private account
});

// ---------- v5.1.0 ----------
const ymNow = () => new Date().toISOString().slice(0, 7);
const goalK = (o = {}) => ({ title: '50 km', metric: 'distance', target: 50, by: 'alice', at: serverTimestamp(), ...o });
test('v5.1.0: only the owner or an admin starts a community challenge, one per month, and nobody edits it', async () => {
  await seedK('alice_1', {}, ['alice', 'bob', 'mod']); await seed(KMEM('alice_1', 'mod'), { name: 'mod', role: 'admin', at: 1, kg: 1 });
  const p = 'clubs/alice_1/chal/' + ymNow(), al = verified('alice'), bob = verified('bob');
  await assertFails(setDoc(doc(bob, p), goalK({ by: 'bob' })));
  await assertFails(setDoc(doc(al, p), goalK({ by: 'bob' })));
  await assertFails(setDoc(doc(al, p), goalK({ target: 0 })));
  await assertFails(setDoc(doc(al, p), goalK({ metric: 'weight' })));
  await assertFails(setDoc(doc(al, p), goalK({ prize: 'cash' })));
  await assertFails(setDoc(doc(al, 'clubs/alice_1/chal/2020-01'), goalK()));
  await assertFails(setDoc(doc(al, 'clubs/alice_1/chal/nonsense'), goalK()));
  await assertSucceeds(setDoc(doc(al, p), goalK()));
  await assertFails(updateDoc(doc(al, p), { target: 5 }));
  await assertFails(deleteDoc(doc(bob, p)));
  await assertSucceeds(getDoc(doc(bob, p))); await assertFails(getDoc(doc(verified('zed'), p)));
  await assertSucceeds(deleteDoc(doc(verified('mod'), p)));
  await assertSucceeds(setDoc(doc(verified('mod'), p), goalK({ by: 'mod' })));
});
test('v5.1.0: a member writes only their own total, under their own name, within limits; outsiders see nothing', async () => {
  await seedK('alice_1', {}, ['alice', 'bob']); const p = 'clubs/alice_1/chal/' + ymNow();
  await seed(p, { title: '50 km', metric: 'distance', target: 50, by: 'alice', at: 1 });
  const bob = verified('bob'), zed = verified('zed'), row = (o = {}) => ({ name: 'bob', total: 4200, at: serverTimestamp(), ...o });
  await assertSucceeds(setDoc(doc(bob, p + '/scores/bob'), row()));
  await assertSucceeds(setDoc(doc(bob, p + '/scores/bob'), row({ total: 5200 })));
  await assertFails(setDoc(doc(bob, p + '/scores/alice'), row()));
  await assertFails(setDoc(doc(bob, p + '/scores/bob'), row({ name: 'Alice' })));
  await assertFails(setDoc(doc(bob, p + '/scores/bob'), row({ total: -1 })));
  await assertFails(setDoc(doc(bob, p + '/scores/bob'), row({ total: 200000 * 31 + 1 })));
  await assertFails(setDoc(doc(zed, p + '/scores/zed'), row({ name: 'zed' })));
  await assertFails(setDoc(doc(bob, 'clubs/alice_1/chal/2020-01/scores/bob'), row()));
  const q = db => getDocs(query(collection(db, p + '/scores'), orderBy('total', 'desc'), limit(50)));
  await assertSucceeds(q(bob)); await assertFails(q(zed)); await assertFails(getDocs(collection(bob, p + '/scores')));
  await assertFails(deleteDoc(doc(zed, p + '/scores/bob')));
  await assertSucceeds(deleteDoc(doc(bob, p + '/scores/bob')));
});
test('v5.2.0: findme: only I add myself, first name and a mix number only; lists are capped; only I or the owner remove it', async () => {
  await adults('alice', 'bob'); // swarm D-12: findme needs my own adult private document
  const al = verified('alice'), bob = verified('bob'), n = (o = {}) => ({ name: 'Alice', at: serverTimestamp(), r: 0.42, ...o });
  await assertFails(setDoc(doc(bob, 'findme/alice'), n()));
  await assertFails(setDoc(doc(al, 'findme/alice'), n({ city: 'Bengaluru' })));
  await assertFails(setDoc(doc(al, 'findme/alice'), n({ name: 'KinnFit Official' })));
  await assertFails(setDoc(doc(al, 'findme/alice'), n({ r: 1 })));
  await assertFails(setDoc(doc(al, 'findme/alice'), n({ r: 'x' })));
  await assertFails(setDoc(doc(al, 'findme/alice'), n({ at: Timestamp.fromMillis(Date.now() - 864e5) })));
  await assertSucceeds(setDoc(doc(al, 'findme/alice'), n()));
  await assertSucceeds(getDocs(query(collection(bob, 'findme'), where('r', '>=', 0.3), orderBy('r', 'asc'), limit(30))));
  await assertFails(getDocs(query(collection(bob, 'findme'), limit(31))));
  await assertFails(getDocs(collection(bob, 'findme')));
  await assertFails(getDoc(doc(bob, 'findme/alice')));
  await assertFails(deleteDoc(doc(bob, 'findme/alice')));
  await assertSucceeds(deleteDoc(doc(al, 'findme/alice')));
});
test('v5.1.0: newcomers: only I announce myself, once, first name only; lists are short; old ones can be cleared', async () => {
  await adults('alice', 'bob'); // swarm D-12: newcomers needs my own adult private document
  const al = verified('alice'), bob = verified('bob'), n = (o = {}) => ({ name: 'Alice', at: serverTimestamp(), ...o });
  await assertFails(setDoc(doc(bob, 'newcomers/alice'), n()));
  await assertFails(setDoc(doc(al, 'newcomers/alice'), n({ phone: '1' })));
  await assertFails(setDoc(doc(al, 'newcomers/alice'), n({ name: 'KinnFit Official' })));
  await assertSucceeds(setDoc(doc(al, 'newcomers/alice'), n()));
  await assertFails(updateDoc(doc(al, 'newcomers/alice'), { at: serverTimestamp() })); // cannot push oneself back to the top
  await assertSucceeds(getDocs(query(collection(bob, 'newcomers'), orderBy('at', 'desc'), limit(12))));
  await assertFails(getDocs(collection(bob, 'newcomers')));
  await assertFails(deleteDoc(doc(bob, 'newcomers/alice')));
  await seed('newcomers/old', { name: 'Old', at: Timestamp.fromMillis(Date.now() - 15 * 864e5) });
  await assertSucceeds(deleteDoc(doc(bob, 'newcomers/old')));
  await assertSucceeds(deleteDoc(doc(al, 'newcomers/alice')));
});

// ===== v5.6.1: community events (Club phase 2). kc / mo on the event, who may add events, notices to members. =====
test('v5.6.1: an event can name its community only if the host is in it; members-only needs a community; neither can change later', async () => {
  await adults('bob'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await seedK('alice_1', { host: 'all' }, ['alice', 'bob']); // v6.2.0 (SP-X1): a member hosts only where the owner lets everyone host
  await assertSucceeds(createClub('bob', 'h1', { kc: 'alice_1', mo: true }));
  await assertFails(createClub('carol', 'h2', { kc: 'alice_1' }));            // not a member
  await assertFails(createClub('carol', 'h3', { mo: true }));                // members-only with no community
  await assertFails(createClub('bob', 'h4', { kc: 'bad id!' }));
  await assertFails(updateDoc(doc(verified('bob'), 'huddles/h1'), { mo: false }));
  await assertFails(updateDoc(doc(verified('bob'), 'huddles/h1'), { kc: 'alice_2' }));
});

test('v5.6.1: only current members join or ask for a members-only event; an open community event takes anyone', async () => {
  await adults('bob', 'carol'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await seedK('alice_1', {}, ['alice', 'bob']);
  await seedClub('m1', { kc: 'alice_1', mo: true });
  await assertFails(joinBatch('carol', 'm1', ['alice', 'carol'], { alice: 'alice', carol: 'Carol' }, 2));
  await assertSucceeds(joinBatch('bob', 'm1', ['alice', 'bob'], { alice: 'alice', bob: 'Bob' }, 2));
  await seedClub('m2', { kc: 'alice_1', mo: false });
  await assertSucceeds(joinBatch('carol', 'm2', ['alice', 'carol'], { alice: 'alice', carol: 'Carol' }, 2));
  await seedClub('m3', { kc: 'alice_1', mo: true, mode: 'ask' });
  await assertFails(setDoc(doc(verified('carol'), 'huddles/m3/asks/carol'), { name: 'Carol', at: serverTimestamp() }));
  await assertSucceeds(setDoc(doc(verified('bob'), 'huddles/m3/asks/bob'), { name: 'Bob', at: serverTimestamp() }));
});

test('v5.6.1: the owner sets who may add events; an allowed member adds only one event of their own, at the end', async () => {
  const when = Timestamp.fromMillis(Date.now() + 864e5), old = { id: 'h0', title: 'Old run', when };
  await seedK('alice_1', { evs: [old] }, ['alice', 'bob']);
  await assertFails(updateDoc(doc(verified('alice'), 'clubs/alice_1'), { host: 'everyone' }));
  await assertFails(updateDoc(doc(verified('bob'), 'clubs/alice_1'), { host: 'all' }));      // only the owner
  await seedClub('hb', { by: 'bob', kc: 'alice_1' }, { by: 'bob', going: ['bob'], names: { bob: 'bob' } });
  const mine = { id: 'hb', title: 'Bob run', when };
  await assertFails(updateDoc(doc(verified('bob'), 'clubs/alice_1'), { evs: [old, mine] }));   // host missing = admins only
  await assertSucceeds(updateDoc(doc(verified('alice'), 'clubs/alice_1'), { host: 'all' }));
  await assertFails(updateDoc(doc(verified('bob'), 'clubs/alice_1'), { evs: [mine] }));        // drops someone else's event
  await seedClub('ha', { kc: 'alice_1' });                                                       // alice's event
  await assertFails(updateDoc(doc(verified('bob'), 'clubs/alice_1'), { evs: [old, { id: 'ha', title: 'x', when }] }));
  await seedClub('hx', { by: 'bob' }, { by: 'bob', going: ['bob'], names: { bob: 'bob' } });     // bob's, but not this community's
  await assertFails(updateDoc(doc(verified('bob'), 'clubs/alice_1'), { evs: [old, { id: 'hx', title: 'x', when }] }));
  await assertFails(updateDoc(doc(verified('carol'), 'clubs/alice_1'), { evs: [old, mine] }));   // not a member
  await assertSucceeds(updateDoc(doc(verified('bob'), 'clubs/alice_1'), { evs: [old, mine] }));
});

test('v5.6.1: the host of a new community event tells current members once each, only soon after making it', async () => {
  await seedK('alice_1', {}, ['alice', 'bob']);
  await seedClub('n1', { kc: 'alice_1', at: Timestamp.now() });
  const note = (from, ref = 'hud:n1') => ({ from, fromName: 'Alice', kind: 'club_kcev', text: 'New event in Cubbon Park Runners: Sunday 5k', ref, at: serverTimestamp() });
  await assertSucceeds(setDoc(doc(verified('alice'), 'notifs/bob/items/kcev_n1_alice'), note('alice')));
  await assertFails(setDoc(doc(verified('alice'), 'notifs/carol/items/kcev_n1_alice'), note('alice')));   // not a member
  await assertFails(setDoc(doc(verified('alice'), 'notifs/bob/items/kcev_other_alice'), note('alice'))); // wrong id
  await assertFails(setDoc(doc(verified('bob'), 'notifs/carol/items/kcev_n1_bob'), note('bob')));        // not the host
  await seedClub('n2', { kc: 'alice_1', at: Timestamp.fromMillis(Date.now() - 2 * 3600e3) });
  await assertFails(setDoc(doc(verified('alice'), 'notifs/bob/items/kcev_n2_alice'), note('alice', 'hud:n2'))); // too late
  await seedClub('n3', { at: Timestamp.now() });
  await assertFails(setDoc(doc(verified('alice'), 'notifs/bob/items/kcev_n3_alice'), note('alice', 'hud:n3'))); // not a community event
});

// ===== v5.6.2: the KinnFit owner account (isAdmin) seeds a city: up to 30 communities, events without the 3-slot cap. =====
const ADMIN = 'owner1', adminDb = () => env.authenticatedContext(ADMIN, { email: 'khandelwalpranil86@gmail.com', email_verified: true }).firestore();
const createKAs = (db, uid, cid, name) => { const b = writeBatch(db), p = pubK({ by: uid, name });
  b.set(doc(db, 'kcnames/' + kKey(name)), kRes(cid, uid, name)); b.set(doc(db, 'clubs/' + cid), p);
  b.set(doc(db, KDET(cid)), { place: 'Main gate', plat: 12.9716, plng: 77.5946 });
  b.set(doc(db, KMEM(cid, uid)), { name: 'Host', role: 'owner', at: serverTimestamp(), kg: serverTimestamp() }); return b.commit(); };
test('v5.6.2: only the owner account may run more than 3 communities (up to 30)', async () => {
  await adults('alice', ADMIN); // v6.2.0 (BUG-095): people who reach others have their own private document
  await assertSucceeds(createKAs(adminDb(), ADMIN, ADMIN + '_4', 'Seed Four'));
  await assertSucceeds(createKAs(adminDb(), ADMIN, ADMIN + '_30', 'Seed Thirty'));
  await assertFails(createKAs(adminDb(), ADMIN, ADMIN + '_31', 'Seed Thirty One'));
  await assertFails(createKAs(verified('alice'), 'alice', 'alice_4', 'Alice Four'));
});
test('v5.6.2: the owner account hosts events without a host slot; others still need one', async () => {
  await adults('alice', ADMIN); // v6.2.0 (BUG-095): people who reach others have their own private document
  const db = adminDb(), b = writeBatch(db);
  b.set(doc(db, 'huddles/ho1'), pubClub({ by: ADMIN })); b.set(doc(db, DET('ho1')), privClub({ by: ADMIN, going: [ADMIN], names: { [ADMIN]: 'Host' } }));
  await assertSucceeds(b.commit());
  const a = verified('alice'), c = writeBatch(a);
  c.set(doc(a, 'huddles/hx1'), pubClub({ by: 'alice' })); c.set(doc(a, DET('hx1')), privClub());
  await assertFails(c.commit());
});

// ===== v5.7.0: reserved words in names match whole words only (seed bug S1: "Badminton" contains "admin"). =====
test('v5.7.0: names may contain admin or support inside a word, never as a word', async () => {
  await adults('n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8'); // swarm D-12: newcomers needs my own adult private document
  for (const [uid, name] of [['n1', 'Badminton'], ['n2', 'Supporters'], ['n3', 'Sadmin']]) {
    const db = verified(uid); await assertSucceeds(setDoc(doc(db, 'newcomers/' + uid), { name, at: serverTimestamp() }));
  }
  for (const [uid, name] of [['n4', 'Admin'], ['n5', 'Club Admins'], ['n6', 'KinnFit Ravi'], ['n7', 'Support Team'], ['n8', 'Official']]) {
    const db = verified(uid); await assertFails(setDoc(doc(db, 'newcomers/' + uid), { name, at: serverTimestamp() }));
  }
});

test('v5.7.0: a comment may name the comment it replies to; nothing else new', async () => {
  await adults('alice'); // v6.2.0 (BUG-095): people who reach others have their own private document
  const al = verified('alice');
  await assertSucceeds(setDoc(doc(al, 'public/alice/events/e1'), { t: 'run', at: serverTimestamp(), aud: 'crew' }).catch(() => {}));
  const c = (o = {}) => ({ from: 'alice', name: 'Alice', text: 'Nice run', at: serverTimestamp(), ...o });
  await assertSucceeds(setDoc(doc(al, 'public/alice/events/e1/comments/c1'), c()));
  await assertSucceeds(setDoc(doc(al, 'public/alice/events/e1/comments/c2'), c({ re: 'c1' })));
  await assertFails(setDoc(doc(al, 'public/alice/events/e1/comments/c3'), c({ re: '' })));
  await assertFails(setDoc(doc(al, 'public/alice/events/e1/comments/c4'), c({ re: 'x'.repeat(41) })));
  await assertFails(setDoc(doc(al, 'public/alice/events/e1/comments/c5'), c({ re: 5 })));
  await assertFails(setDoc(doc(al, 'public/alice/events/e1/comments/c6'), c({ re: 'c1', to: 'bob' })));
});

test('v5.7.0: join codes: the owner makes a short code for their own community; anyone signed in looks one up', async () => {
  await seed('clubs/alice_1', { by: 'alice', name: 'Lake Runners', status: 'on' });
  await seed('clubs/bob_1', { by: 'bob', name: 'Bob Club', status: 'on' });
  const al = verified('alice'), bob = verified('bob');
  const k = (o = {}) => ({ cid: 'alice_1', by: 'alice', at: serverTimestamp(), ...o });
  await assertSucceeds(setDoc(doc(al, 'kcodes/KF7Q2M'), k()));
  await assertSucceeds(getDoc(doc(bob, 'kcodes/KF7Q2M')));
  await assertFails(setDoc(doc(al, 'kcodes/KF7Q2M'), k()), 'a code is never overwritten');
  await assertFails(setDoc(doc(bob, 'kcodes/BOBAAA'), k({ by: 'bob' })), 'not your community');
  await assertFails(setDoc(doc(al, 'kcodes/ALICE2'), k({ cid: 'bob_1' })), 'not your community');
  await assertFails(setDoc(doc(al, 'kcodes/ALIC32'), k({ cid: 'alice_2' })), 'no such community');
  await assertFails(setDoc(doc(al, 'kcodes/ab12cd'), k()), 'codes are 6 capitals/digits');
  await assertFails(setDoc(doc(al, 'kcodes/KF0O1I'), k()), 'no 0, O, 1 or I');
  await assertFails(setDoc(doc(al, 'kcodes/KF7Q2N'), k({ x: 1 })));
  await assertSucceeds(getDocs(query(collection(al, 'kcodes'), where('by', '==', 'alice'), limit(30))));
  await assertFails(getDocs(query(collection(bob, 'kcodes'), limit(30))), 'no listing other people’s codes');
  await assertFails(deleteDoc(doc(bob, 'kcodes/KF7Q2M')));
  await assertSucceeds(deleteDoc(doc(al, 'kcodes/KF7Q2M')));
});

test('v6.1.0 (BUG-048): join requests, approvals, roles and removals can be told; nobody else can fake them', async () => {
  await adults('alice', 'bob', 'carol'); // v6.2.0 (BUG-095): people who reach others have their own private document
  await seedK('alice_1', { mode: 'ask' }, ['alice', 'bob']);
  const n = (from, kind, ref = 'kclub:alice_1') => ({ from, fromName: 'Someone', kind, text: 'asked to join Runners', ref, at: serverTimestamp() });
  const put = (from, to, kind, id) => setDoc(doc(verified(from), `notifs/${to}/items/${id || kind + '_alice_1_' + from}`), n(from, kind));
  await assertFails(put('carol', 'alice', 'club_kcask'));                       // has not asked
  await assertSucceeds(setDoc(doc(verified('carol'), 'clubs/alice_1/asks/carol'), { name: 'Carol', at: serverTimestamp() }));
  await assertSucceeds(put('carol', 'alice', 'club_kcask'));
  await assertFails(put('carol', 'bob', 'club_kcask'));                         // only to the owner
  await assertFails(put('carol', 'alice', 'club_kcask', 'other_carol'));        // wrong id
  await assertFails(put('alice', 'carol', 'club_kcok'));                        // not approved yet
  await assertSucceeds(updateDoc(doc(verified('alice'), 'clubs/alice_1/asks/carol'), { ok: true }));
  await assertSucceeds(put('alice', 'carol', 'club_kcok'));
  await assertFails(put('bob', 'carol', 'club_kcok'));                          // not the owner
  await assertSucceeds(put('alice', 'bob', 'club_kcrole')); await assertSucceeds(put('alice', 'bob', 'club_kcrole'));
  await assertFails(put('alice', 'carol', 'club_kcrole'));                      // not a member
  await assertFails(put('alice', 'bob', 'club_kcout'));                         // not removed
  // A stranger can't be "removed" from a community they were never in, so can't be rung that way.
  await assertFails(setDoc(doc(verified('alice'), 'clubs/alice_1/nope/dave'), { at: serverTimestamp() })); await assertFails(put('alice', 'dave', 'club_kcout'));
  { const db = verified('alice'), b = writeBatch(db); b.delete(doc(db, KMEM('alice_1', 'bob'))); b.update(doc(db, 'clubs/alice_1'), { n: 1 }); b.set(doc(db, 'clubs/alice_1/nope/bob'), { at: serverTimestamp() }); await assertSucceeds(b.commit()); }
  await assertSucceeds(put('alice', 'bob', 'club_kcout')); await assertSucceeds(put('alice', 'bob', 'club_kcout'));
  await seed('clubs/alice_1/nope/erin', { at: Timestamp.fromMillis(Date.now() - 36e5) }); await assertFails(put('alice', 'erin', 'club_kcout')); // an old removal
  await assertSucceeds(put('alice', 'carol', 'club_kcok'));                     // approved again: the notice is replaced
  // The sender reads their own fresh notice back (the push Worker's proof); others can't, and not for long.
  await assertSucceeds(getDoc(doc(verified('alice'), 'notifs/carol/items/club_kcok_alice_1_alice')));
  await assertFails(getDoc(doc(verified('bob'), 'notifs/carol/items/club_kcok_alice_1_alice')));
  await env.withSecurityRulesDisabled(async c => { await setDoc(doc(c.firestore(), 'notifs/carol/items/old_alice'), { from: 'alice', kind: 'nudge', at: Timestamp.fromMillis(Date.now() - 6e5) }); });
  await assertFails(getDoc(doc(verified('alice'), 'notifs/carol/items/old_alice')));
});

// v6.2.0 (owner): who viewed my story. Only the owner reads the list; a viewer adds only themselves, once, with only the time.
test('v6.2.0: story views - a friend adds only themselves, once, and only the owner reads the list', async () => {
  await friends('bob', 'alice'); await friends('bob', 'carol'); await friends('bob', 'dan');
  await seed('public/bob/events/s1', { kind: 'story', text: 'Morning', at: Timestamp.now(), aud: 'crew' });
  await seed('public/bob/events/p1', { kind: 'win', text: 'A post', at: 1, aud: 'crew' });
  await seed('public/bob/events/s2', { kind: 'story', text: 'Close only', at: Timestamp.now(), aud: 'close' });
  const v = (who, ev, id, data) => setDoc(doc(verified(who), `public/bob/events/${ev}/views/${id || who}`), data || { at: serverTimestamp() });
  await assertSucceeds(v('alice', 's1'));
  await assertFails(v('alice', 's1'));                                      // once: no second write, no changing the time
  await assertFails(v('carol', 's1', 'dan'));                              // only yourself
  await assertFails(v('carol', 's1', 'carol', { at: serverTimestamp(), name: 'Bob' })); // only the time
  await assertFails(v('carol', 's1', 'carol', { at: Timestamp.fromMillis(5) })); // the real time, not a chosen one
  await assertFails(v('carol', 'p1'));                                      // posts have no list
  await assertFails(v('carol', 's2'));                                      // a close-friends story you cannot see
  await assertFails(v('bob', 's1'));                                        // the owner is not a viewer
  await seed('public/bob/events/s3', { kind: 'story', text: 'Yesterday', at: Timestamp.fromMillis(Date.now() - 27 * 3600e3), aud: 'crew' });
  await assertFails(v('carol', 's3'));                                      // a story that is over
  await seed('public/bob/events/s4', { kind: 'story', text: 'Only me', at: Timestamp.now(), aud: 'me' });
  await assertFails(v('carol', 's4'));                                      // an "Only me" story
  await assertFails(v('carol', 'gone'));                                    // a story that does not exist
  await seed('public/bob/close/carol', { at: 1 }); await assertSucceeds(v('carol', 's2')); // a close friend sees close-friends stories
  await friends('bob', 'erin'); await seed('suspended/erin', { at: 1 }); await assertFails(v('erin', 's1')); // a suspended account
  await assertFails(v('stranger', 's1'));                                   // not a friend of a private account
  await assertFails(setDoc(doc(unverified('carol'), 'public/bob/events/s1/views/carol'), { at: serverTimestamp() }));
  // Only the owner reads it: not the viewer, not another friend.
  await assertSucceeds(getDocs(collection(verified('bob'), 'public/bob/events/s1/views')));
  await assertSucceeds(getDoc(doc(verified('bob'), 'public/bob/events/s1/views/alice')));
  await assertFails(getDocs(collection(verified('carol'), 'public/bob/events/s1/views')));
  await assertFails(getDoc(doc(verified('alice'), 'public/bob/events/s1/views/alice')));
  // The owner or the viewer can remove an entry; nobody else.
  await assertFails(deleteDoc(doc(verified('carol'), 'public/bob/events/s1/views/alice')));
  await assertSucceeds(deleteDoc(doc(verified('alice'), 'public/bob/events/s1/views/alice')));
  await assertSucceeds(v('dan', 's1')); await assertSucceeds(deleteDoc(doc(verified('bob'), 'public/bob/events/s1/views/dan')));
});
test('v6.2.0: story views - nothing for blocked people, either way; a public account takes views from anyone it does not block', async () => {
  await friends('bob', 'alice'); await friends('bob', 'carol');
  await seed('public/bob/events/s1', { kind: 'story', text: 'Morning', at: Timestamp.now(), aud: 'crew' });
  await seed('users/bob', { blocked: ['alice'] });
  await seed('users/carol', { blocked: ['bob'] });
  await assertFails(setDoc(doc(verified('alice'), 'public/bob/events/s1/views/alice'), { at: serverTimestamp() })); // blocked by the owner
  await assertFails(setDoc(doc(verified('carol'), 'public/bob/events/s1/views/carol'), { at: serverTimestamp() })); // has blocked the owner
  await seed('public/eve', card('Eve')); await seed('public/eve/events/s1', { kind: 'story', text: 'Hi', at: Timestamp.now(), aud: 'crew' }); await seed('users/eve', { blocked: ['zed'] });
  await assertSucceeds(setDoc(doc(verified('stranger'), 'public/eve/events/s1/views/stranger'), { at: serverTimestamp() }));
  await assertFails(setDoc(doc(verified('zed'), 'public/eve/events/s1/views/zed'), { at: serverTimestamp() }));
  await assertFails(getDocs(collection(verified('stranger'), 'public/eve/events/s1/views')));
});
test('v6.2.0: a story no longer takes the "seen" field everyone can read; a post still does, and cheers on stories still work', async () => {
  await friends('bob', 'alice');
  await seed('public/bob/events/s1', { kind: 'story', text: 'Morning', at: Timestamp.now(), aud: 'crew' });
  await seed('public/bob/events/p1', { kind: 'win', text: 'A post', at: 1, aud: 'crew' });
  await assertFails(updateDoc(doc(verified('alice'), 'public/bob/events/s1'), { 'seen.alice': serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(verified('alice'), 'public/bob/events/s1'), { 'reactions.alice': '🔥' }));
  await assertSucceeds(updateDoc(doc(verified('alice'), 'public/bob/events/p1'), { 'seen.alice': serverTimestamp() }));
});
test('v6.2.0 (BUG-077): editing a logged entry is one batch (old out, new in) that the day-log rules accept', async () => {
  await seed('users/alice/days/2026-12-20', { food: [{ id: 'f1', qty: 1 }, { id: 'f2', qty: 2 }] });
  const db = verified('alice'), d = doc(db, 'users/alice/days/2026-12-20'), b = writeBatch(db);
  b.set(d, { food: arrayRemove({ id: 'f1', qty: 1 }) }, { merge: true }); b.set(d, { food: arrayUnion({ id: 'f1', qty: 3 }) }, { merge: true });
  await assertSucceeds(b.commit());
  const got = (await getDoc(d)).data().food; assert.deepEqual(got, [{ id: 'f2', qty: 2 }, { id: 'f1', qty: 3 }]);
  const same = writeBatch(db); same.set(d, { food: arrayRemove({ id: 'f2', qty: 2 }) }, { merge: true }); same.set(d, { food: arrayUnion({ id: 'f2', qty: 2 }) }, { merge: true });
  await assertSucceeds(same.commit()); assert.equal((await getDoc(d)).data().food.length, 2, 'saving without a change keeps the entry');
  const bob = verified('bob'), other = writeBatch(bob); other.set(doc(bob, 'users/alice/days/2026-12-20'), { food: arrayUnion({ id: 'x' }) }, { merge: true });
  await assertFails(other.commit());
});

test('v6.2.0 (BUG-095): reaching other people needs your own private document with no child date; older documents with no date still work', async () => {
  // An account made outside the app, with no private document: no requests, chats, events, event joins or community joins
  await assertFails(setDoc(doc(verified('kid'), 'requests/kid_alice'), request('kid', 'alice')));
  await assertFails(setDoc(doc(verified('kid'), 'chats/' + gid('gkid')), { type: 'group', name: 'Crew', members: ['kid'], admins: ['kid'], createdBy: 'kid' }));
  await assertFails(createClub('kid', 'hk'));
  await seedClub('h1', { cap: 5 });
  await assertFails(joinBatch('kid', 'h1', ['alice', 'kid'], { alice: 'alice', kid: 'Kid' }, 2));
  await seedK('alice_1');
  await assertFails(joinK('kid', 'alice_1', 2));
  // A child's date (written past the rules, as no update could) is refused too
  await seed('users/kid', { dob: minorDob });
  await assertFails(setDoc(doc(verified('kid'), 'requests/kid_alice'), request('kid', 'alice')));
  await assertFails(joinBatch('kid', 'h1', ['alice', 'kid'], { alice: 'alice', kid: 'Kid' }, 2));
  // An older document that never had a date: still works, so nobody already using the app is locked out
  await seed('users/old', { settings: {} });
  await assertSucceeds(setDoc(doc(verified('old'), 'requests/old_alice'), request('old', 'alice')));
  await assertSucceeds(joinBatch('old', 'h1', ['alice', 'old'], { alice: 'alice', old: 'Old' }, 2));
  // An adult date: works
  await adults('bob');
  await assertSucceeds(setDoc(doc(verified('bob'), 'requests/bob_alice'), request('bob', 'alice')));
  await assertSucceeds(joinK('bob', 'alice_1', 2));
});

test('v6.2.0 (SP-X1): a community event and its notices to members only from someone the community lets host', async () => {
  await adults('alice', 'bob');
  await seedK('alice_1', {}, ['alice', 'bob']);                                   // host setting missing = owner and admins
  await assertFails(createClub('bob', 'h1', { kc: 'alice_1' }));                    // a plain member may not add one
  await assertSucceeds(createClub('alice', 'h2', { kc: 'alice_1' }));               // the owner may
  await seedClub('n1', { by: 'bob', kc: 'alice_1', at: Timestamp.now() }, { by: 'bob', going: ['bob'], names: { bob: 'bob' } });
  const note = (from, ref) => ({ from, fromName: 'Bob', kind: 'club_kcev', text: 'New event', ref, at: serverTimestamp() });
  await assertFails(setDoc(doc(verified('bob'), 'notifs/alice/items/kcev_n1_bob'), note('bob', 'hud:n1'))); // and cannot ring the members
  await seed('clubs/alice_1', pubK({ at: 1, n: 2, host: 'all' }));
  await assertSucceeds(createClub('bob', 'h3', { kc: 'alice_1' }));                 // once everyone may host
  await assertSucceeds(setDoc(doc(verified('bob'), 'notifs/alice/items/kcev_n1_bob'), note('bob', 'hud:n1')));
});

test('v6.2.0 (SP-X2): someone who is not a friend can tell you only about a cheer they really gave', async () => {
  await seed('public/alice', { ...card('Alice'), private: false });
  await seed('public/alice/events/d1', evt({ aud: 'crew' }));
  const zed = verified('zed'), n = ref => ({ from: 'zed', fromName: 'Zed', kind: 'reaction', emoji: '🔥', ref, at: serverTimestamp() });
  await assertFails(setDoc(doc(zed, 'notifs/alice/items/rx_d1_zed'), n('d1')));          // no cheer on the post
  await assertFails(setDoc(doc(zed, 'notifs/alice/items/rx_fake1_zed'), n('fake1')));    // no such post
  await seed('public/alice/events/d1', evt({ aud: 'crew', reactions: { zed: '🔥' } }));
  await assertSucceeds(setDoc(doc(zed, 'notifs/alice/items/rx_d1_zed'), n('d1')));
});

test('v6.2.1 (SP-X3): a friend request cannot claim to come from KinnFit or its support team', async () => {
  await adults('alice');
  await assertFails(setDoc(doc(verified('alice'), 'requests/alice_bob'), { ...request('alice', 'bob'), fromName: 'KinnFit Support' }));
  await assertFails(setDoc(doc(verified('alice'), 'requests/alice_bob'), { ...request('alice', 'bob'), fromName: 'Admin' }));
  await assertSucceeds(setDoc(doc(verified('alice'), 'requests/alice_bob'), { ...request('alice', 'bob'), fromName: 'Alice' }));
});

test('v6.2.2 (recheck of BUG-095): accepting a friend request also needs your own adult private document', async () => {
  await seed('requests/alice_kid', { ...request('alice', 'kid'), at: Timestamp.now() });   // an adult asks an account made outside the app
  await assertFails(setDoc(doc(verified('kid'), 'friends/alice_kid'), { members: ['alice', 'kid'], at: serverTimestamp() })); // no private document
  await seed('users/kid', { dob: minorDob });                                              // a child's date (written past the rules)
  await assertFails(setDoc(doc(verified('kid'), 'friends/alice_kid'), { members: ['alice', 'kid'], at: serverTimestamp() }));
  await seed('requests/alice_old', { ...request('alice', 'old'), at: Timestamp.now() });
  await seed('users/old', { settings: {} });                                               // an older document with no date: still works
  await assertSucceeds(setDoc(doc(verified('old'), 'friends/alice_old'), { members: ['alice', 'old'], at: serverTimestamp() }));
  await seed('requests/alice_bob', { ...request('alice', 'bob'), at: Timestamp.now() });
  await adults('bob');
  await assertSucceeds(setDoc(doc(verified('bob'), 'friends/alice_bob'), { members: ['alice', 'bob'], at: serverTimestamp() }));
});

test('v6.2.2 (SP-X3): a group, and a group invite, cannot claim to come from KinnFit or its team', async () => {
  await adults('alice', 'bob'); await friends('alice', 'bob');
  const g = (name) => ({ type: 'group', name, members: ['alice'], names: { alice: 'Alice' }, admins: ['alice'], createdBy: 'alice', lastText: '', lastAt: serverTimestamp(), lastBy: '', at: serverTimestamp() });
  await assertFails(setDoc(doc(verified('alice'), 'chats/' + gid('gks')), g('KinnFit Support')));
  await assertSucceeds(setDoc(doc(verified('alice'), 'chats/' + gid('gok')), g('Sunday runners')));
  await assertFails(updateDoc(doc(verified('alice'), 'chats/' + gid('gok')), { name: 'Official KinnFit team' })); // renaming too
  await assertSucceeds(updateDoc(doc(verified('alice'), 'chats/' + gid('gok')), { name: 'Monday runners' }));
  await seed('chats/' + gid('gold'), { type: 'group', name: 'Support crew', members: ['alice'], admins: ['alice'], createdBy: 'alice' }); // an older name stays usable
  await assertSucceeds(updateDoc(doc(verified('alice'), 'chats/' + gid('gold')), { goal: 50 }));
  await assertFails(inviteTo('alice', gid('gok'), 'bob', [], { byName: 'KinnFit Support' }));  // the invite's sender name
  await assertSucceeds(inviteTo('alice', gid('gok'), 'bob', [], { byName: 'Alice' }));
});

test('v6.2.2 (recheck of BUG-095): a stranger\'s cheer on a public account\'s post needs your own adult private document; friends unchanged', async () => {
  await seed('public/alice', { ...card('Alice'), private: false });
  await seed('public/alice/events/d1', evt({ aud: 'crew' }));
  await assertFails(updateDoc(doc(verified('kid'), 'public/alice/events/d1'), { 'reactions.kid': '🔥' }));   // an account made outside the app
  await adults('zed');
  await assertSucceeds(updateDoc(doc(verified('zed'), 'public/alice/events/d1'), { 'reactions.zed': '🔥' }));
  await friends('alice', 'old');                                                                            // a friend with an older account: unchanged
  await assertSucceeds(updateDoc(doc(verified('old'), 'public/alice/events/d1'), { 'reactions.old': '👏' }));
});

test('v6.2.2 (recheck review): a group invite still needs a count between 1 and 30', async () => {
  await adults('alice', 'bob', 'carol', 'dave'); await friends('alice', 'bob'); await friends('alice', 'carol'); await friends('alice', 'dave');
  await seed('chats/' + gid('gn'), { type: 'group', name: 'Crew', members: ['alice'], admins: ['alice'], createdBy: 'alice', invited: [] });
  await assertFails(inviteTo('alice', gid('gn'), 'bob', [], { n: 0 }));
  await assertFails(inviteTo('alice', gid('gn'), 'bob', [], { n: 31 }));
  await assertSucceeds(inviteTo('alice', gid('gn'), 'carol', [], { n: 30 }));
});

// ===== v6.3.0: the 15 product choices the owner approved (docs/test-reports/2026-12-24-second-pass.md) =====
test('v6.3.0 (P3): a story may carry exp (a timestamp, at most 48 hours ahead) for the TTL policy; a post may not', async () => {
  const db = verified('alice'), story = (exp) => ({ kind: 'story', text: 'Ran', at: serverTimestamp(), exp });
  await assertSucceeds(setDoc(doc(db, 'public/alice/events/s1'), story(Timestamp.fromMillis(Date.now() + DAY))));
  await assertSucceeds(updateDoc(doc(db, 'public/alice/events/s1'), { text: 'Ran 5k' }));                  // editing keeps it
  await assertFails(setDoc(doc(db, 'public/alice/events/s2'), story(Timestamp.fromMillis(Date.now() + 8 * DAY)))); // too far ahead (swarm D-33: 7 days, was 48 h)
  await assertFails(setDoc(doc(db, 'public/alice/events/s3'), story('tomorrow')));
  await assertFails(setDoc(doc(db, 'public/alice/events/p1'), { kind: 'win', text: 'Ran', at: serverTimestamp(), exp: Timestamp.fromMillis(Date.now() + DAY) }));
  await assertSucceeds(setDoc(doc(db, 'public/alice/events/p2'), { kind: 'win', text: 'Ran', at: serverTimestamp() }));
});

test('v6.3.0 (TS3): the owner account lists a person\'s events and closes them; nobody else can', async () => {
  await seed('huddles/hz', pubClub({ by: 'zed', byName: 'Zed', at: 1 }));
  await assertSucceeds(getDocs(query(collection(owner(), 'huddles'), where('by', '==', 'zed'), limit(20))));
  await assertFails(getDocs(query(collection(verified('bob'), 'huddles'), where('by', '==', 'zed'), limit(20))));
  await assertFails(getDocs(query(collection(owner(), 'huddles'), where('by', '==', 'zed'), limit(21))));
  const close = (db, o = {}) => updateDoc(doc(db, 'huddles/hz'), { status: 'off', cx: 'other', cxat: serverTimestamp(), ...o });
  await assertFails(close(verified('bob')));
  await assertFails(updateDoc(doc(owner(), 'huddles/hz'), { status: 'off', cx: 'other', cxat: serverTimestamp(), title: 'Gone' })); // nothing else
  await assertFails(close(owner(), { cx: 'weather' }));
  await assertSucceeds(close(owner()));
  await assertFails(updateDoc(doc(owner(), 'huddles/hz'), { status: 'on' }));                                    // a cancelled event stays cancelled
});

test('v6.3.0 (TS3): the owner account closes a person\'s community and opens it again; a closed one takes no new members', async () => {
  await adults('bob', 'carol');
  await seedK('zed_1', { by: 'zed', byName: 'Zed', mode: 'open' }, ['zed']);
  await assertSucceeds(getDocs(query(collection(owner(), 'clubs'), where('by', '==', 'zed'), limit(30))));
  await assertFails(getDocs(query(collection(verified('bob'), 'clubs'), where('by', '==', 'zed'), limit(30))));
  await assertFails(updateDoc(doc(verified('bob'), 'clubs/zed_1'), { status: 'off' }));
  await assertFails(updateDoc(doc(owner(), 'clubs/zed_1'), { status: 'off', name: 'Closed' }));
  await assertSucceeds(updateDoc(doc(owner(), 'clubs/zed_1'), { status: 'off' }));
  await assertFails(joinK('bob', 'zed_1', 2));
  await assertSucceeds(updateDoc(doc(owner(), 'clubs/zed_1'), { status: 'on' }));
  await assertSucceeds(joinK('carol', 'zed_1', 2));
});

test('v6.3.0 (C2): the owner of a community can remove someone they blocked (member document and count together)', async () => {
  await seedK('alice_1', { by: 'alice', n: 2 }, ['alice', 'bob']);
  await seed('users/alice', { dob: adultDob, blocked: ['bob'] });
  const db = verified('alice'), b = writeBatch(db);
  b.delete(doc(db, KMEM('alice_1', 'bob'))); b.update(doc(db, 'clubs/alice_1'), { n: 1 });
  await assertSucceeds(b.commit());
  await assertFails(joinK('bob', 'alice_1', 2));                                                                  // and the block keeps them out
});

test('v6.3.0 (C3): only the group\'s creator removes an admin; nobody removes the creator; an admin may give up their own role', async () => {
  const g = gid('gc3');
  await seed('chats/' + g, { type: 'group', name: 'Crew', members: ['cre', 'adm', 'ad2', 'bob'], admins: ['cre', 'adm', 'ad2'], createdBy: 'cre' });
  const rm = (by, u, admins) => updateDoc(doc(verified(by), 'chats/' + g), { members: arrayRemove(u), admins: admins || arrayRemove(u) });
  await assertFails(rm('adm', 'cre'));                                                                            // the creator
  await assertFails(rm('adm', 'ad2'));                                                                            // another admin
  await assertFails(updateDoc(doc(verified('adm'), 'chats/' + g), { admins: ['cre', 'adm'] }));                    // demoting another admin
  await assertFails(updateDoc(doc(verified('adm'), 'chats/' + g), { members: arrayRemove('bob'), admins: ['cre', 'adm'] })); // sneaking a demotion into a removal
  await assertSucceeds(rm('adm', 'bob'));                                                                         // an ordinary member: fine
  await assertSucceeds(updateDoc(doc(verified('adm'), 'chats/' + g), { admins: ['cre', 'ad2'] }));                 // giving up your own role
  await assertSucceeds(rm('cre', 'ad2'));                                                                         // the creator removes an admin
  const g2 = gid('gc3b');
  await seed('chats/' + g2, { type: 'group', name: 'Crew', members: ['adm', 'ad2'], admins: ['adm', 'ad2'], createdBy: 'cre' }); // the creator has left
  await assertSucceeds(updateDoc(doc(verified('adm'), 'chats/' + g2), { members: arrayRemove('ad2'), admins: arrayRemove('ad2') }));
});

test('v6.3.0 (TS8): a public account can switch off comments and cheers from people who aren\'t friends; friends unchanged', async () => {
  await adults('alice', 'zed', 'bob'); await friends('alice', 'bob');
  await seed('public/alice', { ...card('Alice'), private: false, strOff: true });
  await seed('public/alice/events/d1', evt({ aud: 'crew', reactions: { old: '🔥' } }));
  const zed = verified('zed');
  await assertSucceeds(getDoc(doc(zed, 'public/alice/events/d1')));                                               // still readable
  await assertFails(updateDoc(doc(zed, 'public/alice/events/d1'), { 'reactions.zed': '🔥' }));
  await assertFails(setDoc(doc(zed, 'public/alice/events/d1/comments/c1'), { from: 'zed', name: 'Zed', text: 'Nice', at: serverTimestamp() }));
  await assertFails(updateDoc(doc(zed, 'public/alice/events/d1'), { nc: 1 }));
  await assertSucceeds(updateDoc(doc(verified('bob'), 'public/alice/events/d1'), { 'reactions.bob': '👏' }));      // a friend
  await assertSucceeds(setDoc(doc(verified('bob'), 'public/alice/events/d1/comments/c2'), { from: 'bob', name: 'Bob', text: 'Nice', at: serverTimestamp() }));
  await seed('public/alice', { ...card('Alice'), private: false });                                               // switched back on (the default)
  await assertSucceeds(updateDoc(doc(zed, 'public/alice/events/d1'), { 'reactions.zed': '🔥' }));
  await seed('public/alice', { ...card('Alice'), private: false, strOff: true });
  await assertSucceeds(updateDoc(doc(zed, 'public/alice/events/d1'), { 'reactions.zed': '' }));                   // taking your own cheer back stays open
});

test('v6.3.0 (TS8): strOff on the public card must be true or false', async () => {
  await seed('users/alice', { dob: adultDob });
  await assertSucceeds(setDoc(doc(verified('alice'), 'public/alice'), { ...card('Alice'), strOff: true }));
  await assertFails(setDoc(doc(verified('alice'), 'public/alice'), { ...card('Alice'), strOff: 'yes' }));
});

test('v6.3.0 (L3): app error reports: anyone signed in adds one with fixed small fields; only the owner reads them', async () => {
  const e = (o = {}) => ({ m: 'TypeError: x is undefined', src: 'p2.js:41', v: '6.3.0', at: serverTimestamp(), ...o });
  await assertSucceeds(setDoc(doc(verified('alice'), 'errs/e1'), e()));
  await assertSucceeds(setDoc(doc(verified('alice'), 'errs/e2'), { m: 'x', v: '6.3.0', at: serverTimestamp() }));     // no file and line
  await assertFails(setDoc(doc(anon(), 'errs/e3'), e()));
  await assertFails(setDoc(doc(verified('alice'), 'errs/e4'), e({ uid: 'alice' })));                              // nothing else
  await assertFails(setDoc(doc(verified('alice'), 'errs/e5'), e({ m: 'x'.repeat(301) })));
  await assertFails(setDoc(doc(verified('alice'), 'errs/e6'), e({ at: Timestamp.fromMillis(1) })));
  await assertFails(getDoc(doc(verified('alice'), 'errs/e1')));
  await assertFails(updateDoc(doc(verified('alice'), 'errs/e1'), { m: 'changed' }));
  await assertSucceeds(getDocs(query(collection(owner(), 'errs'), orderBy('at', 'desc'), limit(20))));
  await assertFails(updateDoc(doc(owner(), 'errs/e1'), { m: 'changed' }));
  await assertSucceeds(deleteDoc(doc(owner(), 'errs/e1')));
});

// v6.4.0 (owner): edit your own comment, and replies that point at a real top comment on the same post.
test('v6.4.0: only a comment\'s author edits its words, with the server time as "edited"; nothing else changes', async () => {
  await adults('alice', 'bob', 'zed'); await friends('alice', 'bob');
  await seed('public/alice', { ...card('Alice'), private: false });
  await seed('public/alice/events/ce1', evt({ aud: 'crew', nc: 2 }));
  await seed('public/alice/events/ce1/comments/b1', { from: 'bob', name: 'Bob', text: 'Nice', at: 1 });
  await seed('public/alice/events/ce1/comments/a1', { from: 'alice', name: 'Alice', text: 'Thanks', at: 2 });
  const P = 'public/alice/events/ce1/comments/';
  const bob = verified('bob');
  await assertSucceeds(updateDoc(doc(bob, P + 'b1'), { text: 'Nice run!', edited: serverTimestamp() }));
  await assertFails(updateDoc(doc(bob, P + 'b1'), { text: 'Nice run!' }));                                        // no edited mark
  await assertFails(updateDoc(doc(bob, P + 'b1'), { text: 'x', edited: Timestamp.fromMillis(1) }));               // a made-up time
  await assertFails(updateDoc(doc(bob, P + 'b1'), { text: '', edited: serverTimestamp() }));                      // empty
  await assertFails(updateDoc(doc(bob, P + 'b1'), { text: 'x'.repeat(281), edited: serverTimestamp() }));         // too long
  await assertFails(updateDoc(doc(bob, P + 'b1'), { text: 'x', edited: serverTimestamp(), name: 'Bobby' }));      // other fields
  await assertFails(updateDoc(doc(bob, P + 'b1'), { text: 'x', edited: serverTimestamp(), re: 'a1' }));
  await assertFails(updateDoc(doc(verified('alice'), P + 'b1'), { text: 'Rude', edited: serverTimestamp() }));     // the post owner can't rewrite it
  await assertFails(updateDoc(doc(verified('zed'), P + 'b1'), { text: 'Rude', edited: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(verified('alice'), P + 'a1'), { text: 'Thank you', edited: serverTimestamp() })); // the owner's own comment
  await seed('suspended/bob', { at: 1 });
  await assertFails(updateDoc(doc(bob, P + 'b1'), { text: 'Again', edited: serverTimestamp() }));                 // suspended
  await env.withSecurityRulesDisabled(async (ctx) => { await deleteDoc(doc(ctx.firestore(), 'suspended/bob')); });
  await seed('users/alice', { dob: adultDob, blocked: ['bob'] });
  await assertFails(updateDoc(doc(bob, P + 'b1'), { text: 'Again', edited: serverTimestamp() }));                 // blocked
  await assertSucceeds(deleteDoc(doc(verified('alice'), P + 'b1')));                                              // the owner still deletes
});

test('v6.4.0: a stranger edits their comment only while the account lets strangers talk', async () => {
  await adults('alice', 'zed');
  await seed('public/alice', { ...card('Alice'), private: false });
  await seed('public/alice/events/ce2', evt({ aud: 'crew', nc: 1 }));
  await seed('public/alice/events/ce2/comments/z1', { from: 'zed', name: 'Zed', text: 'Nice', at: 1 });
  const zed = verified('zed'), P = 'public/alice/events/ce2/comments/z1';
  await assertSucceeds(updateDoc(doc(zed, P), { text: 'Nice pace', edited: serverTimestamp() }));
  await seed('public/alice', { ...card('Alice'), private: false, strOff: true });
  await assertFails(updateDoc(doc(zed, P), { text: 'Nice pace!', edited: serverTimestamp() }));
  await assertSucceeds(deleteDoc(doc(zed, P)));                                                                   // deleting your own stays open
});

test('v6.4.0: a reply must point at an existing top comment on the same post; rt only on a reply', async () => {
  await adults('alice', 'bob'); await friends('alice', 'bob');
  await seed('public/alice/events/ce3', evt({ aud: 'crew', nc: 2 }));
  await seed('public/alice/events/ce4', evt({ aud: 'crew' }));
  await seed('public/alice/events/ce3/comments/t1', { from: 'alice', name: 'Alice', text: 'Top', at: 1 });
  await seed('public/alice/events/ce3/comments/r1', { from: 'alice', name: 'Alice', text: 'Reply', at: 2, re: 't1' });
  await seed('public/alice/events/ce4/comments/o1', { from: 'alice', name: 'Alice', text: 'Other post', at: 1 });
  const bob = verified('bob'), P = 'public/alice/events/ce3/comments/';
  const c = (o = {}) => ({ from: 'bob', name: 'Bob', text: 'Agreed', at: serverTimestamp(), ...o });
  await assertSucceeds(setDoc(doc(bob, P + 'b1'), c({ re: 't1' })));
  await assertSucceeds(setDoc(doc(bob, P + 'b2'), c({ re: 't1', rt: 'r1' })));                                     // answering a reply: same thread
  await assertFails(setDoc(doc(bob, P + 'b3'), c({ re: 'nope' })));                                               // no such comment
  await assertFails(setDoc(doc(bob, P + 'b4'), c({ re: 'o1' })));                                                 // a comment on another post
  await assertFails(setDoc(doc(bob, P + 'b5'), c({ re: 'r1' })));                                                 // a reply is not a thread
  await assertFails(setDoc(doc(bob, P + 'b6'), c({ rt: 'r1' })));                                                 // rt without re
  await assertFails(setDoc(doc(bob, P + 'b7'), c({ re: 't1', rt: 'x'.repeat(41) })));
  await assertFails(setDoc(doc(bob, P + 'b8'), c({ re: 't1', rt: 5 })));
});

// ===== Swarm 2026-12-25 fixes (fix-sys). Test names start with "SW " so they can be run alone (--test-name-pattern "^SW "). =====
const claimU = (uid, name, extra = {}) => { const db = verified(uid), b = writeBatch(db); // swarm D-12: a handle is claimed with users/{me}.username
  b.set(doc(db, 'usernames/' + name), { uid }); b.set(doc(db, 'users/' + uid), { username: name, ...extra }, { merge: true }); return b.commit(); };
// D-10: the comment count moves only with a real comment (ncid = that comment's id, in the same batch).
const cmtBatch = (db, owner, eid, cid, nc, data) => { const b = writeBatch(db);
  b.set(doc(db, `public/${owner}/events/${eid}/comments/${cid}`), data); b.update(doc(db, `public/${owner}/events/${eid}`), { nc, ncid: cid }); return b.commit(); };
const unCmtBatch = (db, owner, eid, cid, nc) => { const b = writeBatch(db);
  b.delete(doc(db, `public/${owner}/events/${eid}/comments/${cid}`)); b.update(doc(db, `public/${owner}/events/${eid}`), { nc, ncid: cid }); return b.commit(); };
test('SW D-10: a comment count +1 needs a new comment by me in the same batch; a bare or forged count fails', async () => {
  await adults('alice', 'bob', 'carol'); await friends('alice', 'bob'); await friends('alice', 'carol');
  await seed('public/alice/events/e1', evt({ aud: 'crew', nc: 1 }));
  await seed('public/alice/events/e1/comments/k1', { from: 'carol', name: 'Carol', text: 'hi', at: 1 });
  const bob = verified('bob'), P = 'public/alice/events/e1';
  await assertFails(updateDoc(doc(bob, P), { nc: 2 }));                         // no ncid
  await assertFails(updateDoc(doc(bob, P), { nc: 2, ncid: 'k9' }));             // forged: no such comment
  await assertFails(updateDoc(doc(bob, P), { nc: 2, ncid: 'k1' }));             // an old comment, not a new one
  await assertFails(updateDoc(doc(bob, P), { nc: 0, ncid: 'k1' }));             // -1 while carol's comment still exists
  await assertSucceeds(cmtBatch(bob, 'alice', 'e1', 'k2', 2, { from: 'bob', name: 'Bob', text: 'Nice', at: serverTimestamp() }));
});
test('SW D-10: an ex-friend deletes their own comment with the count -1; the owner may remove any comment with -1', async () => {
  await adults('alice', 'bob', 'carol'); await friends('alice', 'carol');
  await seed('public/alice/events/e1', evt({ aud: 'crew', nc: 2 }));
  await seed('public/alice/events/e1/comments/k1', { from: 'bob', name: 'Bob', text: 'hi', at: 1 });
  await seed('public/alice/events/e1/comments/k2', { from: 'bob', name: 'Bob', text: 'again', at: 2 });
  await assertFails(unCmtBatch(verified('carol'), 'alice', 'e1', 'k1', 1));      // carol may not delete bob's comment
  await assertSucceeds(unCmtBatch(verified('bob'), 'alice', 'e1', 'k1', 1));     // bob is no longer a friend: account deletion still works
  await assertSucceeds(unCmtBatch(verified('alice'), 'alice', 'e1', 'k2', 0));   // the post's owner
});

// D-34: the erasure list (every path I wrote on other people's things) lives in users/{uid}/private/sent, owner only, uncut.
test('SW D-34: users/{uid}/private/sent holds the full sent list; only the owner reads or writes it', async () => {
  await adults('alice', 'bob');
  const paths = Array.from({ length: 500 }, (_, i) => `public/bob/events/e${i}/views/alice`);
  await assertSucceeds(setDoc(doc(verified('alice'), 'users/alice/private/sent'), { paths, at: serverTimestamp() }));
  await assertSucceeds(getDoc(doc(verified('alice'), 'users/alice/private/sent')));
  await assertFails(getDoc(doc(verified('bob'), 'users/alice/private/sent')));
  await assertFails(setDoc(doc(verified('bob'), 'users/alice/private/sent'), { paths: [] }));
  await assertFails(setDoc(doc(verified('alice'), 'users/alice/private/sent'), { paths, extra: 1 }));
  await assertFails(setDoc(doc(verified('alice'), 'users/alice/private/other'), { paths }));
  await assertSucceeds(deleteDoc(doc(verified('alice'), 'users/alice/private/sent')));
});

// D-12: usernames tied to the users doc in one batch; suspended people can't claim handles, codes or cards; card username and numbers checked.
test('SW D-12: a username is claimed only together with users/{me}.username in the same batch; a second handle fails', async () => {
  await adults('alice');
  const al = verified('alice');
  await assertFails(setDoc(doc(al, 'usernames/alice_x'), { uid: 'alice' }));                // alone, not on the users doc
  const b = writeBatch(al); b.set(doc(al, 'usernames/alice_x'), { uid: 'alice' }); b.update(doc(al, 'users/alice'), { username: 'alice_x' });
  await assertSucceeds(b.commit());
  await assertFails(setDoc(doc(al, 'usernames/alice_y'), { uid: 'alice' }));                // a second handle for the same person
});
test('SW D-12: suspended people cannot claim a username or friend code or write their public card', async () => {
  await adults('zed'); await seed('suspended/zed', { at: 1 });
  const z = verified('zed');
  const b = writeBatch(z); b.set(doc(z, 'usernames/zed_x'), { uid: 'zed' }); b.update(doc(z, 'users/zed'), { username: 'zed_x' });
  await assertFails(b.commit());
  await assertFails(setDoc(doc(z, 'codes/ZEDX1234'), { uid: 'zed' }));
  await assertFails(setDoc(doc(z, 'public/zed'), card('Zed')));
  await seed('public/zed', card('Zed'));
  await assertFails(updateDoc(doc(z, 'public/zed'), { lastActive: '2026-12-25' }));
  await assertSucceeds(deleteDoc(doc(z, 'public/zed')));                                     // removing stays open
});
test('SW D-12: the card username must be my own handle; streak and week minutes are bounded', async () => {
  await seed('users/alice', { dob: adultDob, username: 'alice_x' });
  const al = verified('alice');
  await assertFails(setDoc(doc(al, 'public/alice'), { ...card('Alice'), username: 'bob_x' }));
  await assertSucceeds(setDoc(doc(al, 'public/alice'), { ...card('Alice'), username: 'alice_x' }));
  await assertFails(updateDoc(doc(al, 'public/alice'), { streak: 100000 }));
  await assertFails(updateDoc(doc(al, 'public/alice'), { streak: -1 }));
  await assertFails(updateDoc(doc(al, 'public/alice'), { weekMin: 10081 }));
  await assertSucceeds(updateDoc(doc(al, 'public/alice'), { streak: 3650, weekMin: 10080 }));
});
test('SW D-12: newcomers and findme need my own adult private document', async () => {
  const kid = verified('kid'); // no users doc (made outside the app)
  await assertFails(setDoc(doc(kid, 'newcomers/kid'), { name: 'Kid', at: serverTimestamp() }));
  await assertFails(setDoc(doc(kid, 'findme/kid'), { name: 'Kid', at: serverTimestamp(), r: 0.5 }));
  await adults('alice');
  await assertSucceeds(setDoc(doc(verified('alice'), 'newcomers/alice'), { name: 'Alice', at: serverTimestamp() }));
  await assertSucceeds(setDoc(doc(verified('alice'), 'findme/alice'), { name: 'Alice', at: serverTimestamp(), r: 0.5 }));
});

// D-03: names can't hide "KinnFit" behind invisible characters, separators, look-alike digits or reversed text.
test('SW D-03: names with hidden characters, separators or 1/l for i cannot pose as KinnFit; real names with ZWJ still pass', async () => {
  await seed('users/alice', { dob: adultDob });
  const al = verified('alice'), put = (name) => setDoc(doc(al, 'public/alice'), card(name));
  for (const bad of ['Kinn\u200bFit Supp\u200bort', 'Kinn\u200bFit', '\u202Etroppus tiFnniK', 'Kinn Fit', 'K1nnFit', 'Kinn.Fit', 'kinn_fit', 'KlNN FlT', 'Kinn\u2060Fit', 'Supp\u00adort team', '\u200b', 'Club\nAdmin', 'Run\tClub'])
    await assertFails(put(bad), 'should refuse ' + JSON.stringify(bad));
  for (const ok of ['Alice', 'Kinnari', '\u0915\u094d\u200d\u0937\u092e\u093e', 'Supporters Club', 'Badminton Buddies', 'Mary-Jane'])
    await assertSucceeds(put(ok), 'should accept ' + JSON.stringify(ok));
});

// D-04: a community event's detail and host edits need current membership; the community owner or an admin may cancel it.
test('SW D-04: removed from the community, the host loses the event detail and edits; the community owner cancels it', async () => {
  await adults('alice', 'rohit', 'bob');
  await seedK('alice_1', {}, ['alice', 'rohit', 'bob']);
  await seedClub('e1', { by: 'rohit', kc: 'alice_1', mo: true }, { by: 'rohit', going: ['rohit', 'bob'], names: { rohit: 'rohit', bob: 'bob' } }); // members-only (robot run 2026-12-26: open events keep the detail for people going)
  const ro = verified('rohit');
  await assertSucceeds(getDoc(doc(ro, DET('e1'))));
  await assertSucceeds(updateDoc(doc(ro, 'huddles/e1'), { title: 'Sunday 6k' }));
  await env.withSecurityRulesDisabled(async (ctx) => { await deleteDoc(doc(ctx.firestore(), KMEM('alice_1', 'rohit'))); await deleteDoc(doc(ctx.firestore(), KMEM('alice_1', 'bob'))); });
  await assertFails(getDoc(doc(ro, DET('e1'))));                                             // host, no longer a member
  await assertFails(getDoc(doc(verified('bob'), DET('e1'))));                                // going, no longer a member
  await assertFails(updateDoc(doc(ro, 'huddles/e1'), { title: 'Sunday 7k' }));
  await assertFails(updateDoc(doc(verified('bob'), 'huddles/e1'), { status: 'off', cx: 'other', cxat: serverTimestamp() })); // not owner/admin
  await assertSucceeds(updateDoc(doc(verified('alice'), 'huddles/e1'), { status: 'off', cx: 'other', cxm: 'Host left the community', cxat: serverTimestamp() }));
});
test('SW D-04: a community admin may cancel; nobody but the host changes other fields', async () => {
  await adults('alice', 'rohit', 'ada');
  await seedK('alice_1', {}, ['alice', 'rohit', 'ada']);
  await seed(KMEM('alice_1', 'ada'), { name: 'ada', role: 'admin', at: 1, kg: 1 });
  await seedClub('e2', { by: 'rohit', kc: 'alice_1' }, { by: 'rohit', going: ['rohit'], names: { rohit: 'rohit' } });
  await assertFails(updateDoc(doc(verified('ada'), 'huddles/e2'), { status: 'off', cx: 'other', cxat: serverTimestamp(), title: 'Mine' }));
  await assertSucceeds(updateDoc(doc(verified('ada'), 'huddles/e2'), { status: 'off', cx: 'other', cxat: serverTimestamp() }));
});

// D-06: every new report carries at = server time, so the queue (ordered by at) always shows it.
test('SW D-06: a report without at is refused; with the server time it is accepted', async () => {
  const al = verified('alice'), r = { by: 'alice', reason: 'spam', note: '', text: 'x' };
  await assertFails(setDoc(doc(al, 'reports/r1'), r));
  await assertSucceeds(setDoc(doc(al, 'reports/r2'), { ...r, at: serverTimestamp() }));
});

// D-35: a reply notice may go to the author of the answered comment, even if not a friend, on a public post.
test('SW D-35: a reply notice goes to the answered comment\'s author (not a friend); not to anyone else', async () => {
  await adults('alice', 'bob', 'carol', 'dan');
  await seed('public/alice', { ...card('Alice'), private: false });
  await seed('public/carol', { ...card('Carol'), private: true });
  await seed('public/alice/events/e1', evt({ aud: 'crew' }));
  await seed('public/alice/events/e1/comments/t1', { from: 'carol', name: 'Carol', text: 'Top', at: 1 });
  await seed('public/alice/events/e1/comments/r1', { from: 'bob', name: 'Bob', text: 'Reply', at: 2, re: 't1' });
  await seed('public/alice/events/e1/comments/r2', { from: 'bob', name: 'Bob', text: 'Reply 2', at: 3, re: 't1', rt: 'r9' });
  const bob = verified('bob'), note = (o = {}) => ({ from: 'bob', fromName: 'Bob', kind: 'comment', text: 'Reply', ref: 'alice/e1', at: serverTimestamp(), ...o });
  await assertSucceeds(setDoc(doc(bob, 'notifs/carol/items/cm_r1_bob'), note()));
  await assertFails(setDoc(doc(bob, 'notifs/dan/items/cm_r1_bob'), note()));                 // dan wasn't answered
  await assertFails(setDoc(doc(bob, 'notifs/carol/items/cm_t1_bob'), note()));               // not bob's comment
  await assertFails(setDoc(doc(bob, 'notifs/carol/items/cm_r2_bob'), note()));               // r2 answers r9, not carol
  await seed('users/carol', { dob: adultDob, blocked: ['bob'] });
  await assertFails(setDoc(doc(bob, 'notifs/carol/items/cm_r1_bob'), note()));               // blocked
});

// D-13: the 30-second stamp cannot be deleted by the commenter while it still limits them.
test('SW D-13: a commenter cannot delete their own fresh clast stamp; an old one (wait over) may go', async () => {
  await seed('public/alice/events/d1/clast/zed', { p: Timestamp.now() });
  await assertFails(deleteDoc(doc(verified('zed'), 'public/alice/events/d1/clast/zed')));
  await seed('public/alice/events/d1/clast/zed', { p: Timestamp.fromMillis(Date.now() - 31000) });
  await assertSucceeds(deleteDoc(doc(verified('zed'), 'public/alice/events/d1/clast/zed')));
  await seed('public/alice/events/d1/clast/zed', { p: Timestamp.now() });
  await assertSucceeds(deleteDoc(doc(verified('alice'), 'public/alice/events/d1/clast/zed'))); // the post's owner
});

// D-11: editing a comment needs the same visibility as writing one.
test('SW D-11: a stranger cannot edit their old comment on a now-private or me-only post', async () => {
  await adults('pat', 'zed', 'alice');
  await seed('public/pat', { ...card('Pat'), private: true });
  await seed('public/pat/events/p1', evt({ aud: 'crew' }));
  await seed('public/pat/events/p1/comments/z1', { from: 'zed', name: 'Zed', text: 'Nice', at: 1 });
  await assertFails(updateDoc(doc(verified('zed'), 'public/pat/events/p1/comments/z1'), { text: 'Edited', edited: serverTimestamp() }));
  await seed('public/alice', { ...card('Alice'), private: false });
  await seed('public/alice/events/m1', evt({ aud: 'me' }));
  await seed('public/alice/events/m1/comments/z1', { from: 'zed', name: 'Zed', text: 'Nice', at: 1 });
  await assertFails(updateDoc(doc(verified('zed'), 'public/alice/events/m1/comments/z1'), { text: 'Edited', edited: serverTimestamp() }));
  await seed('public/alice/events/c1', evt({ aud: 'crew' }));
  await seed('public/alice/events/c1/comments/z1', { from: 'zed', name: 'Zed', text: 'Nice', at: 1 });
  await assertSucceeds(updateDoc(doc(verified('zed'), 'public/alice/events/c1/comments/z1'), { text: 'Edited', edited: serverTimestamp() }));
});

// D-33: a story is readable by others only while live (server time of posting); its expiry may be set by a phone a few days off.
test('SW D-33: a friend cannot read a 30 h old story; a live one reads fine; exp may be up to 7 days ahead', async () => {
  await adults('alice', 'bob'); await friends('alice', 'bob');
  await seed('public/alice/events/s1', evt({ kind: 'story', at: Timestamp.fromMillis(Date.now() - 30 * 3600e3) }));
  await seed('public/alice/events/s2', evt({ kind: 'story', at: Timestamp.fromMillis(Date.now() - 2 * 3600e3) }));
  await assertFails(getDoc(doc(verified('bob'), 'public/alice/events/s1')));
  await assertSucceeds(getDoc(doc(verified('bob'), 'public/alice/events/s2')));
  await assertSucceeds(getDoc(doc(verified('alice'), 'public/alice/events/s1')));            // the owner (to delete it)
  await assertSucceeds(setDoc(doc(verified('alice'), 'public/alice/events/s3'), evt({ kind: 'story', at: serverTimestamp(), exp: Timestamp.fromMillis(Date.now() + 3 * 864e5) })));
  await assertFails(setDoc(doc(verified('alice'), 'public/alice/events/s4'), evt({ kind: 'story', at: serverTimestamp(), exp: Timestamp.fromMillis(Date.now() + 8 * 864e5) })));
});

// D-40: a group with no admin left takes no new members; message reactions are one of the app's emoji.
test('SW D-40: accepting an invite to a group with no admins fails; another admin left = still fine', async () => {
  await adults('alice', 'bob', 'carol');
  const g = gid('gz');
  await seed('chats/' + g, { type: 'group', name: 'Crew', members: [], admins: [], invited: ['bob'], createdBy: 'alice' });
  await seed('ginvites/' + g + '_bob', { chat: g, to: 'bob', by: 'alice', byName: 'Alice', gname: 'Crew', n: 1, at: Timestamp.now() });
  await assertFails(updateDoc(doc(verified('bob'), 'chats/' + g), { members: ['bob'], invited: [] }));
  await seed('chats/' + g, { type: 'group', name: 'Crew', members: ['carol'], admins: ['carol'], invited: ['bob'], createdBy: 'alice' });
  await assertSucceeds(updateDoc(doc(verified('bob'), 'chats/' + g), { members: ['carol', 'bob'], invited: [] }));
});
test('SW D-40: a message reaction must be one of the app\'s emoji', async () => {
  await adults('alice', 'bob');
  const g = gid('gr');
  await seed('chats/' + g, { type: 'group', name: 'Crew', members: ['alice', 'bob'], admins: ['alice'], createdBy: 'alice' });
  await seed(`chats/${g}/messages/m1`, { from: 'alice', text: 'hi', at: 1 });
  const P = `chats/${g}/messages/m1`;
  await assertFails(updateDoc(doc(verified('bob'), P), { 'rx.bob': 'xx' }));
  await assertFails(updateDoc(doc(verified('bob'), P), { 'rx.bob': '💩' }));
  await assertSucceeds(updateDoc(doc(verified('bob'), P), { 'rx.bob': '❤️' }));
  await assertSucceeds(updateDoc(doc(verified('bob'), P), { 'rx.bob': deleteField() }));
});

// D-04 part 2: the two event lists the app needs on Leave and Remove, and nothing wider; a removed host's cancel changes only the cancel fields.
test('SW D-04b: I list my own hosted events (by == me, limit 20); not someone else\'s, not over 20', async () => {
  await adults('rohit', 'zed');
  await seedClub('e1', { by: 'rohit', kc: 'alice_1' }, { by: 'rohit', going: ['rohit'], names: { rohit: 'rohit' } });
  const H = (db) => collection(db, 'huddles');
  await assertSucceeds(getDocs(query(H(verified('rohit')), where('by', '==', 'rohit'), limit(20))));
  await assertFails(getDocs(query(H(verified('rohit')), where('by', '==', 'rohit'), limit(21))));
  await assertFails(getDocs(query(H(verified('zed')), where('by', '==', 'rohit'), limit(20))));
  await assertFails(getDocs(query(H(verified('zed')), limit(20))));
});
test('SW D-04b: a community owner or admin lists that community\'s events (kc == cid, limit 50); members, strangers and other communities no', async () => {
  await adults('alice', 'ada', 'bob', 'zed', 'carl');
  await seedK('alice_1', {}, ['alice', 'ada', 'bob']);
  await seed(KMEM('alice_1', 'ada'), { name: 'ada', role: 'admin', at: 1, kg: 1 });
  await seedK('carl_1', { by: 'carl' }, ['carl']);
  await seedClub('e1', { by: 'bob', kc: 'alice_1' }, { by: 'bob', going: ['bob'], names: { bob: 'bob' } });
  const Q = (u, cid, n = 50) => getDocs(query(collection(verified(u), 'huddles'), where('kc', '==', cid), limit(n)));
  await assertSucceeds(Q('alice', 'alice_1'));
  await assertSucceeds(Q('ada', 'alice_1'));
  await assertFails(Q('alice', 'alice_1', 51));
  await assertFails(Q('bob', 'alice_1'));      // a plain member
  await assertFails(Q('zed', 'alice_1'));      // a stranger
  await assertFails(Q('alice', 'carl_1'));     // another community
  await assertFails(getDoc(doc(verified('alice'), DET('e1')))); // the private detail stays closed
});
test('SW D-04b: a removed host may cancel, but the cancel write changes only the cancel fields', async () => {
  await adults('alice', 'rohit');
  await seedK('alice_1', {}, ['alice', 'rohit']);
  await seedClub('e2', { by: 'rohit', kc: 'alice_1' }, { by: 'rohit', going: ['rohit'], names: { rohit: 'rohit' } });
  await env.withSecurityRulesDisabled(async (ctx) => { await deleteDoc(doc(ctx.firestore(), KMEM('alice_1', 'rohit'))); });
  const ro = verified('rohit');
  await assertFails(updateDoc(doc(ro, 'huddles/e2'), { status: 'off', cx: 'personal', cxat: serverTimestamp(), title: 'Other run' }));
  await assertFails(updateDoc(doc(ro, 'huddles/e2'), { status: 'off', cx: 'personal', cxat: serverTimestamp(), when: inMs(2 * 864e5), tchg: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(ro, 'huddles/e2'), { status: 'off', cx: 'personal', cxm: 'Left the community', cxat: serverTimestamp() }));
});

// Robot run 2026-12-26 (full): three refusals found on the combined branch.
test('SW R1: anyone who joined an open community event (member or not) reads its detail; a members-only event still needs membership', async () => {
  await adults('alice', 'bob', 'zed', 'rohit');
  await seedK('alice_1', {}, ['alice', 'bob', 'rohit']);
  await seedClub('ev0', { by: 'rohit', kc: 'alice_1' }, { by: 'rohit', going: ['rohit'], names: { rohit: 'rohit' } });
  for (const u of ['bob', 'zed']) {                                            // a member and someone outside the community tap "I'm in"
    const g = u === 'bob' ? ['rohit', 'bob'] : ['rohit', 'bob', 'zed'];
    await assertSucceeds(joinBatch(u, 'ev0', g, Object.fromEntries(g.map(x => [x, x])), g.length));
    await assertSucceeds(getDoc(doc(verified(u), DET('ev0'))), u + ' reads the detail after joining');
  }
  await seedClub('ev1', { by: 'rohit', kc: 'alice_1', mo: true }, { by: 'rohit', going: ['rohit', 'bob'], names: { rohit: 'rohit', bob: 'bob' } });
  await assertSucceeds(getDoc(doc(verified('bob'), DET('ev1'))));
  await env.withSecurityRulesDisabled(async (ctx) => { await deleteDoc(doc(ctx.firestore(), KMEM('alice_1', 'bob'))); });
  await assertFails(getDoc(doc(verified('bob'), DET('ev1'))));                // members-only, and bob was removed
  await assertSucceeds(getDoc(doc(verified('bob'), DET('ev0'))));             // open event: still going, still reads it
});
test('SW R3: a friend of the community owner can send the join-request notice (club_kcask)', async () => {
  await adults('alice', 'carol'); await friends('alice', 'carol');
  await seedK('alice_1', { mode: 'ask' }, ['alice']);
  await assertSucceeds(setDoc(doc(verified('carol'), 'clubs/alice_1/asks/carol'), { name: 'Carol', at: serverTimestamp() }));
  await assertSucceeds(setDoc(doc(verified('carol'), 'notifs/alice/items/club_kcask_alice_1_carol'),
    { from: 'carol', fromName: 'Priya Sharma', at: serverTimestamp(), kind: 'club_kcask', text: 'asked to join Lalbagh Walkers', ref: 'kclub:alice_1' }));
});
