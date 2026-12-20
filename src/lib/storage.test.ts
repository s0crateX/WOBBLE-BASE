import test from 'node:test';
import assert from 'node:assert/strict';
import { completeSession, completedCount, firstActivity, loadInitialState, persistState } from './storage';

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
    const checkpoint = { ...firstActivity, step: 2 as const, unlocked: 2, question: 1, missed: [0] };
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

test('legacy 5-step checkpoints clamp cleanly to the 3-step Explore-Activity-Check flow', () => {
  items.set('wobbleBase:nick', 'Legacy');
  items.set(
    'wobbleBase:profile:legacy',
    JSON.stringify({
      highestCompleted: 2,
      checkpoint: { step: 4, unlocked: 4, question: 1, missed: [0], open: true },
    }),
  );
  const restored = loadInitialState();
  assert.deepEqual(restored.checkpoint, {
    step: 2,
    unlocked: 2,
    question: 1,
    missed: [0],
    open: true,
  });
});

test('partial activity survives leaving the lesson and reopening the profile', () => {
  const learner = loadInitialState(false, 'A');
  const work = { found: ['base', 'sugar'], matched: { 1: true } };
  const checkpoint = { ...firstActivity, open: false, work };
  assert.ok(persistState({ ...learner, checkpoint }));
  assert.deepEqual(loadInitialState().checkpoint?.work, work);
});

test('teacher progress counts only distinct finished sessions and closes gaps on replay', () => {
  const demo = completeSession(loadInitialState(true), 3);
  assert.equal(completedCount(completeSession(demo, 3)), 1);
  assert.equal(demo.highestCompleted, 0);
  assert.ok(persistState(demo, true));
  const restored = loadInitialState(true);
  assert.deepEqual(restored.extraCompleted, [3]);
  const sequential = completeSession(completeSession(restored, 1), 2);
  assert.equal(sequential.highestCompleted, 3);
  assert.equal(completedCount(sequential), 3);
  assert.equal(completedCount(loadInitialState(false, 'Student')), 0);
});
