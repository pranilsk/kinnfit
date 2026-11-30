// Firestore security-rules tests for KinnFit (src/firestore.rules).
// Run with: npm run test:rules   (starts the Firestore emulator, offline "demo-" project, no login needed)
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, getDocs, query, collection, limit, Timestamp, serverTimestamp, deleteField } from 'firebase/firestore';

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
  await assertSucceeds(setDoc(doc(verified('alice'), 'public/alice'), card('Alice')));
});
test('public card cannot pose as KinnFit staff', async () => {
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
  await assertSucceeds(setDoc(doc(verified('alice'), 'reports/r1'), { by: 'alice', reason: 'spam', note: '', text: 'x' }));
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
const seed = async (path, data) => env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), path), data); });
const friends = async (a, b) => seed(`friends/${a < b ? a + '_' + b : b + '_' + a}`, { members: [a, b], at: 1 });
const request = (from, to) => ({ from, to, fromName: 'X', toName: 'Y', at: serverTimestamp() });

test('TS-06: a blocked person cannot send a friend request to the person who blocked them', async () => {
  await seed('users/bob', { blocked: ['alice'] });
  await assertFails(setDoc(doc(verified('alice'), 'requests/alice_bob'), request('alice', 'bob')));
  await assertSucceeds(setDoc(doc(verified('carol'), 'requests/carol_bob'), request('carol', 'bob')));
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
  await assertFails(updateDoc(doc(verified('alice'), 'chats/g1'), { members: ['alice', 'bob'] }));
  await assertSucceeds(updateDoc(doc(verified('alice'), 'chats/g1'), { members: ['alice', 'carol'] }));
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
  await assertSucceeds(setDoc(doc(verified('alice'), 'usernames/alice_runs'), { uid: 'alice' }));
});
test('STORE-02: new Clubs cannot be women-only or charge a fee', async () => {
  await assertFails(setDoc(doc(verified('alice'), 'huddles/h1'), club({ women: true })));
  await assertFails(setDoc(doc(verified('alice'), 'huddles/h2'), club({ fee: 200, pay: 'cash' })));
  await assertSucceeds(setDoc(doc(verified('alice'), 'huddles/h3'), club()));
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
  await assertSucceeds(setDoc(doc(verified('alice'), 'public/alice'), { ...card('Alice'), away: true }));
  await assertSucceeds(setDoc(doc(verified('alice'), 'public/alice'), { ...card('Alice'), away: false }));
  await assertFails(setDoc(doc(verified('alice'), 'public/alice'), { ...card('Alice'), away: 'yes' }));
});
test('P1: a first username can be set with no cooldown stamp', async () => {
  await seed('users/alice', { dob: adultDob });
  await assertSucceeds(setDoc(doc(verified('alice'), 'usernames/alice_runs'), { uid: 'alice' }));
  await assertSucceeds(updateDoc(doc(verified('alice'), 'users/alice'), { username: 'alice_runs' }));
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
  await assertFails(setDoc(doc(verified('alice'), 'usernames/alice_new'), { uid: 'alice' }));
  await seed('users/bob', { dob: adultDob, username: 'bob_runs', usernameChangedAt: Timestamp.fromMillis(Date.now() - 31 * 864e5) });
  await assertSucceeds(setDoc(doc(verified('bob'), 'usernames/bob_new'), { uid: 'bob' }));
});
test('P1: the old username can always be released (delete) so it is free for others', async () => {
  await seed('usernames/alice_runs', { uid: 'alice' });
  await assertSucceeds(deleteDoc(doc(verified('alice'), 'usernames/alice_runs')));
});
test('P1: old apps still work: profile edits and the first username claim need no new fields', async () => {
  await seed('users/carol', { dob: adultDob });
  await assertSucceeds(setDoc(doc(verified('carol'), 'users/carol'), { profile: { name: 'Carol', weight: 60 }, termsVersion: '2026-10-23' }, { merge: true }));
  await assertSucceeds(setDoc(doc(verified('carol'), 'usernames/carol1'), { uid: 'carol' }));
  await assertSucceeds(setDoc(doc(verified('carol'), 'users/carol'), { username: 'carol1' }, { merge: true }));
});
