import test from 'node:test';
import assert from 'node:assert/strict';
import { firstActivity, loadInitialState, persistState } from './storage';

const items = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
    removeItem: (key: string) => items.delete(key),
  },
});

test.beforeEach(() => items.clear());

test('a legacy learner can resume every day and keep teacher progress separate', () => {
  items.set('wobbleBase:nick', 'A');
  items.set('wobbleBase:profile:a', JSON.stringify({ highestCompleted: 1 }));
  const learner = loadInitialState();
  assert.equal(learner.highestCompleted, 1);
  for (let day = 2; day <= 8; day++) {
    const checkpoint = { ...firstActivity, step: 4 as const, unlocked: 4, question: 1, missed: [0] };
    assert.ok(persistState({ ...learner, checkpoint }));
    assert.deepEqual(loadInitialState().checkpoint, checkpoint);
    learner.highestCompleted = day;
    assert.ok(persistState(learner));
    assert.equal(loadInitialState().highestCompleted, day);
    assert.equal(loadInitialState().checkpoint, undefined);
  }
  assert.ok(persistState({ ...loadInitialState(true), highestCompleted: 3 }, true));
  assert.equal(loadInitialState().highestCompleted, 8);
  assert.equal(loadInitialState(true).highestCompleted, 3);
});

test('a stale tab or unreadable profile cannot overwrite saved work', () => {
  const learner = loadInitialState(false, 'A');
  const key = 'wobbleBase:profile:a';
  items.set(key, JSON.stringify({ highestCompleted: 6 }));
  assert.equal(persistState(learner), false);
  assert.equal(loadInitialState(false, 'A').highestCompleted, 6);
  items.set(key, '{incomplete');
  assert.equal(persistState(loadInitialState(false, 'A')), false);
  assert.equal(items.get(key), '{incomplete');
});

test('reopening the link automatically restores the learner, notes, badges and active lesson', () => {
  const learner = loadInitialState(false, 'A');
  learner.highestCompleted = 4;
  learner.checkpoint = { ...firstActivity, step: 2, unlocked: 2 };
  learner.geneBadges.HBB = true;
  learner.labNotebook.push({ id: '1', title: 'Lab', sessionTitle: 'DNA', sessionId: 1, timestamp: 1 });
  assert.ok(persistState(learner));
  assert.deepEqual(loadInitialState(), learner);
});
