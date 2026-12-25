// D-46 (drawing): the feed error text is escaped; at the 60-post cap the end note does not say "all caught up".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { feedErrorHTML, caughtUpHTML, FEED_CAP } from '../../src/ui4/feed.js';

test('feedErrorHTML escapes its text', () => {
  const h = feedErrorHTML('<img src=x onerror=1>'); assert.doesNotMatch(h, /<img/); assert.match(h, /&lt;img/);
  assert.match(feedErrorHTML(), /Couldn’t load your feed\./);
});
test('caughtUpHTML: all caught up below the cap, "latest 60" at the cap', () => {
  assert.match(caughtUpHTML(12), /all caught up/); assert.equal(FEED_CAP, 60);
  const c = caughtUpHTML(60); assert.match(c, /latest 60 posts/); assert.doesNotMatch(c, /all caught up/);
});
