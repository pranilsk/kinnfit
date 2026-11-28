// Firestore security-rules tests for KinnFit (src/firestore.rules).
// Run with: npm run test:rules   (starts the Firestore emulator, offline "demo-" project, no login needed)
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, deleteDoc, getDocs, query, collection, limit } from 'firebase/firestore';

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
