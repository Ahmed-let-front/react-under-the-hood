'use strict';

// A React element is a plain object. JSX is the syntax that produces it.

const REACT_ELEMENT = Symbol.for('react.transitional.element');

function createElement(type, props, ...children) {
  const { key = null, ref = null, ...rest } = props || {};
  const next = { ...rest };
  if (children.length === 1) next.children = children[0];
  else if (children.length > 1) next.children = children;
  return { $$typeof: REACT_ELEMENT, type, key, ref, props: next };
}

// 1. A component is a regular function. It returns an element.
function Badge({ count }) {
  return createElement('span', { className: 'badge' }, count);
}
console.log('1 typeof Badge:', typeof Badge);
console.log('1 Badge.length, declared parameters:', Badge.length);

// 2. Used as a child, the function itself is the type.
const header = createElement(
  'header',
  null,
  createElement('h1', null, 'Inbox'),
  createElement(Badge, { count: 2 })
);
console.log('2 root type:', header.type);
console.log('2 child type is the function:', header.props.children[1].type === Badge);
console.log('2 child type name:', header.props.children[1].type.name);

// 3. What an element holds.
console.log('3 keys:', Object.keys(header).join(', '));
console.log('3 typeof $$typeof:', typeof header.$$typeof);
console.log('3 $$typeof matches:', header.$$typeof === REACT_ELEMENT);

// 4. An element is immutable. React freezes props in development.
const note = createElement('p', { className: 'note' }, 'hi');
Object.freeze(note.props);
try {
  note.props.className = 'other';
} catch (err) {
  console.log('4 writing to frozen props:', err.name);
}

// 5. The tree is data, which is the point.
function print(node, depth) {
  const pad = '  '.repeat(depth);
  if (typeof node === 'string' || typeof node === 'number') return pad + node;
  const name = typeof node.type === 'function' ? node.type.name : node.type;
  if (typeof node.type === 'function') {
    const attrs = Object.keys(node.props)
      .map((k) => k + '={' + JSON.stringify(node.props[k]) + '}')
      .join(' ');
    return pad + '<' + name + (attrs ? ' ' + attrs : '') + ' />';
  }
  const kids = [].concat(node.props.children).filter((c) => c != null);
  const lines = kids.map((c) => print(c, depth + 1));
  return pad + '<' + name + '>' + (lines.length ? '\n' + lines.join('\n') : '');
}
console.log('5 element tree:');
console.log(print(header, 0));
