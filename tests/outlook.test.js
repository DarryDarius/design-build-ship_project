import test from 'node:test';
import assert from 'node:assert/strict';
import { readingBlockFor, readingProjection, reviseReadingEntry } from '../src/reading-goal.js';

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

test('page updates replace a session’s prior entry and preserve other sessions', () => {
  const initial = { pagesLeft: 200, revision: 0, entries: [] };
  const first = reviseReadingEntry(initial, 'first', 20);
  assert.equal(first.pagesLeft, 180);
  assert.equal(reviseReadingEntry(first, 'first', 20).pagesLeft, 180);
  const second = reviseReadingEntry(first, 'second', 10);
  assert.equal(second.pagesLeft, 170);
  assert.equal(reviseReadingEntry(second, 'first', 25).pagesLeft, 165);
  assert.equal(reviseReadingEntry(second, 'first', 0).pagesLeft, 190);
  assert.equal(initial.pagesLeft, 200);
});

test('reading progress can reach zero and reject impossible entries', () => {
  const goal = { pagesLeft: 5, revision: 0, entries: [] };
  assert.equal(reviseReadingEntry(goal, 'today', 5).pagesLeft, 0);
  assert.throws(() => reviseReadingEntry(goal, 'today', 6), /1 to 5/);
  assert.throws(() => reviseReadingEntry(goal, 'today', 0), /1 to 5/);
  assert.throws(() => reviseReadingEntry(goal, 'today', 2.5), /whole number/);
});

test('a new goal cannot log against an older plan with the same task title', () => {
  const block = { id: 'task-1', kind: 'task', title: 'Reading' };
  const goal = { id: 'new-goal', title: 'Reading', taskId: 'task-2', requiresPlanLink: true };
  const archived = { input: { tasks: [block] }, plan: { blocks: [block] } };
  assert.equal(readingBlockFor(goal, archived), null);
  assert.equal(readingBlockFor(goal, { ...archived, readingGoalId: 'old-goal' }), null);
  assert.equal(readingBlockFor(goal, { ...archived, readingGoalId: null }), null);
  assert.equal(readingBlockFor(goal, { ...archived, readingGoalId: goal.id }), block);
  assert.equal(readingBlockFor({ ...goal, requiresPlanLink: undefined }, archived), block);
});

test('a deferred reading goal cannot take credit from a duplicate task title', () => {
  const other = { id: 'task-1', kind: 'task', title: 'Reading' };
  const linked = { id: 'task-2', kind: 'task', title: 'Reading' };
  const goal = { id: 'goal', title: 'Reading', taskId: linked.id, requiresPlanLink: true };
  const confirmed = { readingGoalId: goal.id, input: { tasks: [other, linked] }, plan: { blocks: [other] } };
  assert.equal(readingBlockFor(goal, confirmed), null);
  assert.equal(readingBlockFor({ ...goal, taskId: 'previous-day' }, confirmed), null);
  assert.equal(readingBlockFor(goal, { ...confirmed, plan: { blocks: [linked] } }), linked);
});
