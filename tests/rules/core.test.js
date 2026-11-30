// Firestore security-rules tests for KinnFit (src/firestore.rules).
// Run with: npm run test:rules   (starts the Firestore emulator, offline "demo-" project, no login needed)
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, getDocs, query, collection, limit, Timestamp, serverTimestamp, deleteField, where, writeBatch } from 'firebase/firestore';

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
// P4: invite one person into a group: the chat's invited list plus the ginvites card, in one batch. `cur` is the invited list before.
const inviteTo = (uid, chat, to, cur, extra = {}) => {
  const db = verified(uid), b = writeBatch(db);
  b.update(doc(db, 'chats/' + chat), { invited: [...cur, to] });
  b.set(doc(db, 'ginvites/' + chat + '_' + to), { chat, to, by: uid, byName: 'A', gname: 'Crew', n: 1, at: serverTimestamp(), ...extra });
  return b.commit();
};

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
  await friends('alice', 'bob'); await friends('alice', 'carol');
  await seed('public/alice/events/c2', evt({ aud: 'close', nc: 1 }));
  await seed('public/alice/events/c2/comments/k1', { from: 'bob', name: 'Bob', text: 'hi', at: 1 });
  await closeDoc('alice', 'bob');
  await assertSucceeds(updateDoc(doc(verified('bob'), 'public/alice/events/c2'), { nc: 2 }));
  await assertFails(updateDoc(doc(verified('carol'), 'public/alice/events/c2'), { nc: 2 }));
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
  await assertFails(deleteDoc(doc(verified('bob'), 'public/alice/close/bob')));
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
  await seed('invites/' + TOK, inviteDoc());
  await assertSucceeds(useLink('bob', 'alice'));
  await assertFails(setDoc(doc(verified('bob'), 'friends/alice_bob'), friendDoc)); // the sender can't self-accept
  await assertSucceeds(setDoc(doc(verified('alice'), 'friends/alice_bob'), friendDoc));
});

test('P4 requests: a request older than 30 days can no longer be accepted; a fresh one can', async () => {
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
const gcard = (to, o = {}) => ({ chat: 'g1', to, by: 'alice', byName: 'Alice', gname: 'Crew', n: 1, at: ago(1), ...o });
test('P4 groups: a new group can only start with its creator and no invited list', async () => {
  const g = { type: 'group', name: 'Crew', members: ['alice'], names: { alice: 'Alice' }, admins: ['alice'], createdBy: 'alice', lastText: '', lastAt: 1, lastBy: '', at: 1 };
  await assertSucceeds(setDoc(doc(verified('alice'), 'chats/g1'), g));
  await assertFails(setDoc(doc(verified('alice'), 'chats/g2'), { ...g, invited: ['bob'] }));
  await assertFails(setDoc(doc(verified('alice'), 'chats/g3'), { ...g, members: ['alice', 'bob'] }));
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
