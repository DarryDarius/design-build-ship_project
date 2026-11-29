import test from 'node:test';
import assert from 'node:assert/strict';
import { readingProjection } from '../src/outlook.js';

test('a reading forecast scales with the scheduled block and weekly target', () => {
  assert.deepEqual(readingProjection(60, 200, 20, 3), { pages: 20, sessions: 10, week: 4 });
  assert.deepEqual(readingProjection(30, 200, 20, 3), { pages: 10, sessions: 20, week: 7 });
  assert.deepEqual(readingProjection(60, 200, 20, 5), { pages: 20, sessions: 10, week: 2 });
});

test('the projection stops at the last page and rounds partial sessions up', () => {
  assert.deepEqual(readingProjection(60, 5, 20, 3), { pages: 5, sessions: 1, week: 1 });
  assert.deepEqual(readingProjection(45, 101, 20, 3), { pages: 15, sessions: 7, week: 3 });
  assert.deepEqual(readingProjection(15, 1, 1, 3), { pages: 0, sessions: 4, week: 2 });
});

test('a projection requires a real duration, pace, page count, and weekly target', () => {
  assert.equal(readingProjection(0, 200, 20, 3), null);
  assert.equal(readingProjection(60, NaN, 20, 3), null);
  assert.equal(readingProjection(60, 200, 0, 3), null);
  assert.equal(readingProjection(60, 200, 20, 2.5), null);
  assert.equal(readingProjection(60, 200, 20, 8), null);
});
