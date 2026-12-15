import test from 'node:test';
import assert from 'node:assert/strict';
import { sites } from './ReplicationDiagram';
import { complementDna } from '../lib/genetics';

test('both new strands copy every template base in the correct direction', () => {
  const leading = sites.slice(0, 6);
  const lagging = sites.slice(6);
  assert.deepEqual(leading.map((s) => s.column), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(lagging.map((s) => s.column), [2, 1, 0, 5, 4, 3]);
  for (const { template, match } of sites) assert.equal(match, complementDna(template));
  for (const site of lagging) {
    assert.equal(site.template, leading[site.column].match);
    assert.equal(site.match, leading[site.column].template);
  }
});
