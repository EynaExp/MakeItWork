import test from 'node:test';
import assert from 'node:assert/strict';
import { demoNetwork } from '../src/demo';
import { autoLayout, emptyNetwork, filterNetwork, findPeople, parseNetwork, removePerson } from '../src/model';

test('a complete network survives a JSON backup round trip', () => {
  const network = demoNetwork();
  assert.deepEqual(parseNetwork(JSON.parse(JSON.stringify(network))), network);
  assert.deepEqual(parseNetwork(emptyNetwork()), emptyNetwork());
});

test('search combines terms across details, notes, and tags with circle and favorite filters', () => {
  const network = demoNetwork();
  assert.deepEqual(findPeople(network, 'branding francisco', 'All').map(p => p.id), ['maya']);
  assert.deepEqual(findPeople(network, 'plumber', 'All'), []);
  assert.equal(findPeople(network, '  ', 'Work').length, 4);
  assert.deepEqual(findPeople(network, 'design', 'Work', true).map(p => p.id), ['alex', 'maya']);
  assert.deepEqual(findPeople(network, 'design', 'Family'), []);
});

test('removing a person removes their relationships and preserves everyone else', () => {
  const before = demoNetwork();
  const after = removePerson(before, 'maya');
  assert.equal(before.people.length, 7);
  assert.equal(after.people.length, 6);
  assert.equal(after.relationships.length, 7);
  assert.ok(after.relationships.every(r => r.source !== 'maya' && r.target !== 'maya'));
  assert.equal(after.people.find(p => p.id === 'oliver')?.name, 'Oliver Park');
});

test('group filtering keeps only internal connections and leaves the stored network intact', () => {
  const network = demoNetwork();
  const work = filterNetwork(network, 'Work');
  assert.equal(work.people.length, 4);
  assert.equal(work.relationships.length, 5);
  assert.ok(work.relationships.every(r => work.people.some(p => p.id === r.source) && work.people.some(p => p.id === r.target)));
  assert.equal(network.people.length, 7);
  assert.equal(network.relationships.length, 10);
  assert.equal(filterNetwork(network, 'Other').people.length, 0);
  assert.equal(filterNetwork(network, 'All', true).people.length, 3);
  assert.equal(filterNetwork(network, 'All'), network);
});

test('imports reject duplicate IDs, dangling links, self-links, and duplicate pairs', () => {
  const duplicate = demoNetwork(); duplicate.people.push(duplicate.people[0]);
  assert.throws(() => parseNetwork(duplicate), /duplicate person IDs/);
  const dangling = demoNetwork(); dangling.relationships[0].target = 'missing';
  assert.throws(() => parseNetwork(dangling), /invalid or duplicate connection/);
  const self = demoNetwork(); self.relationships[0].target = self.relationships[0].source;
  assert.throws(() => parseNetwork(self), /invalid or duplicate connection/);
  const pair = demoNetwork(); pair.relationships.push({ ...pair.relationships[0], id: 'extra', source: pair.relationships[0].target, target: pair.relationships[0].source });
  assert.throws(() => parseNetwork(pair), /invalid or duplicate connection/);
});

test('imports reject unsupported versions, invalid positions, names, and oversized fields', () => {
  assert.throws(() => parseNetwork({ ...emptyNetwork(), version: 2 }), /Unsupported/);
  assert.throws(() => parseNetwork(null), /not a HumanChart backup/);
  const position = demoNetwork(); position.people[0].position.x = Infinity;
  assert.throws(() => parseNetwork(position), /Invalid graph position/);
  const name = demoNetwork(); name.people[0].name = '  ';
  assert.throws(() => parseNetwork(name), /needs a name/);
  const notes = demoNetwork(); notes.people[0].notes = 'a'.repeat(20001);
  assert.throws(() => parseNetwork(notes), /Invalid notes/);
});

test('layout preserves people and produces deterministic finite positions without overlap', () => {
  const network = demoNetwork();
  const arranged = autoLayout(network.people, network.relationships);
  assert.equal(arranged.length, 7);
  assert.deepEqual(arranged, autoLayout(network.people, network.relationships));
  assert.equal(new Set(arranged.map(p => JSON.stringify(p.position))).size, 7);
  assert.deepEqual(arranged.find(p => p.id === 'alex')!.position, { x: 0, y: 0 });
  assert.deepEqual(autoLayout([], []), []);
  assert.ok(arranged.every(p => Number.isFinite(p.position.x) && Number.isFinite(p.position.y)));
});
