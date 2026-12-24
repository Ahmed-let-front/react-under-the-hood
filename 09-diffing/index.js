'use strict';

// The diffing law: type, position, key. Any of them changes, the instance is new.

const REACT_ELEMENT = Symbol.for('react.transitional.element');

function el(type, key, props) {
  return { $$typeof: REACT_ELEMENT, type: type, key: key, props: props || {} };
}

function reconcile(prev, next) {
  if (!prev) return 'mount';
  if (prev.type !== next.type) return 'new instance: type changed';
  if (prev.key !== next.key) return 'new instance: key changed';
  const changed = Object.keys(next.props).filter((k) => prev.props[k] !== next.props[k]);
  if (changed.length) return 'update only: ' + changed.join(',');
  return 'reuse';
}

// 1. Same type, same key, same props.
console.log('1 same element:', reconcile(el('h1', null, { title: 'a' }), el('h1', null, { title: 'a' })));

// 2. Same type and key, one prop changed.
console.log('2 className changed:', reconcile(el('h1', null, { className: 'a' }), el('h1', null, { className: 'b' })));

// 3. Different type, same key.
console.log('3 type changed:', reconcile(el('h1', 'x', {}), el('h2', 'x', {})));

// 4. Same type, different key.
console.log('4 key changed:', reconcile(el('li', 'a', {}), el('li', 'b', {})));

// 5. A reorder inside the same parent, keys kept: every key is found again.
const rows = [{ id: 'a', name: 'Ahmed' }, { id: 'b', name: 'Mona' }];
const prev = rows.map((row) => el('Row', row.id, { name: row.name }));
const next = [rows[1], rows[0]].map((row) => el('Row', row.id, { name: row.name }));
const matched = next.map((element) => {
  const found = prev.filter((p) => p.key === element.key)[0];
  return element.key + ' reused from index ' + prev.indexOf(found);
});
console.log('5 with keys:', matched.join(' | '));

// 6. Without keys the match is by index, so index 0 takes another item's props.
const prevPlain = rows.map((row) => el('Row', null, { name: row.name }));
const nextPlain = [rows[1], rows[0]].map((row) => el('Row', null, { name: row.name }));
console.log('6 without keys, index 0:', reconcile(prevPlain[0], nextPlain[0]));
console.log('6 index 0 now renders:', nextPlain[0].props.name, '| with the state of:', prevPlain[0].props.name);
