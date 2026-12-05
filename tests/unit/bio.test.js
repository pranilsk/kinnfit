// Profile bio and link (v4.2 UI polish): the client check matches the rules, and the markup is safe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cleanLink, cleanBio, linkLabel, bioLinkHTML } from '../../src/ui4/core/format.js';

test('cleanLink: adds https://, keeps https links, refuses everything else', () => {
  assert.equal(cleanLink(''), '');
  assert.equal(cleanLink('  '), '');
  assert.equal(cleanLink('yoursite.com'), 'https://yoursite.com');
  assert.equal(cleanLink(' https://strava.app/athletes/12?x=1 '), 'https://strava.app/athletes/12?x=1');
  assert.equal(cleanLink('http://example.com'), null);
  assert.equal(cleanLink('javascript:alert(1)'), null);
  assert.equal(cleanLink('data:text/html,hi'), null);
  assert.equal(cleanLink('exa mple.com'), null);
  assert.equal(cleanLink('example.com/"><b>'), null);
  assert.equal(cleanLink('localhost'), null);
  assert.equal(cleanLink('example.com/' + 'a'.repeat(100)), null);
});
test('cleanBio: one line, 150 characters at most', () => {
  assert.equal(cleanBio('  Morning runner.\n\nLearning to lift  '), 'Morning runner. Learning to lift');
  assert.equal(cleanBio('x'.repeat(200)).length, 150);
  assert.equal(cleanBio(null), '');
});
test('bioLinkHTML: escapes the bio, shows a short label, opens safely, drops bad links', () => {
  assert.equal(bioLinkHTML('', ''), '');
  const h = bioLinkHTML('<b>hi</b>', 'https://www.example.com/');
  assert.ok(h.includes('&lt;b&gt;hi&lt;/b&gt;') && !h.includes('<b>'));
  assert.match(h, /<a class="k-bio-link" href="https:\/\/www\.example\.com\/" target="_blank" rel="noopener noreferrer nofollow ugc">example\.com<span class="k-sr"> \(opens another site\)<\/span><\/a>/);
  assert.ok(!bioLinkHTML('', 'javascript:alert(1)').includes('href'));
  assert.equal(linkLabel('https://strava.app/me'), 'strava.app/me');
});
test('the client link check matches the rules pattern', () => {
  const rules = readFileSync(new URL('../../src/firestore.rules', import.meta.url), 'utf8');
  assert.ok(rules.includes("newData().link.matches('https://[A-Za-z0-9.-]+[.][A-Za-z]{2,}(/[!#-;=?-~]*)?')"));
  assert.ok(rules.includes("str(newData().bio, 150)"));
});
test('Edit profile has the bio and link fields; profiles show them', () => {
  const app = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8');
  assert.ok(app.includes('id="pbio" maxlength="150"') && app.includes('id="plink" type="text" inputmode="url"'));
  assert.ok(app.includes('${bioLinkHTML(S.bio,S.link)}'));
  assert.ok(app.includes('if(S.bio) body.bio=S.bio; if(S.link) body.link=S.link;'));
  const p4 = readFileSync(new URL('../../src/ui4/p4.js', import.meta.url), 'utf8');
  assert.ok(p4.includes('bioLinkHTML(p.bio, p.link)') && p4.includes('pub && !lim ? bioLinkHTML(pub.bio, pub.link)'));
});
