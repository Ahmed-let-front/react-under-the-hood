'use strict';

// Two builders for the same element. The difference is the argument list.

const REACT_ELEMENT = Symbol.for('react.transitional.element');

// The old transform: variadic children, normalised into props.children.
function createElement(type, props, ...children) {
  const { key = null, ref = null, ...rest } = props || {};
  const next = { ...rest };
  if (children.length === 1) next.children = children[0];
  else if (children.length > 1) next.children = children;
  return { $$typeof: REACT_ELEMENT, type, key, ref, props: next };
}

// The automatic runtime: two arguments, children already inside props.
function jsx(type, config) {
  const { key = null, ref = null, children, ...rest } = config || {};
  return { $$typeof: REACT_ELEMENT, type, key, ref, props: { ...rest, children } };
}

// 1. How many arguments reach the builder for three children.
let seen = 0;
function spy(...args) {
  seen = args.length;
  return args;
}
spy('ul', null, 'one', 'two', 'three');
console.log('1 createElement gets', seen, 'arguments for 3 children');
spy('ul', { children: ['one', 'two', 'three'] });
console.log('2 jsx gets', seen, 'arguments for the same 3 children');

// 3. Same element either way.
const oldWay = createElement('ul', null, 'one', 'two');
const newWay = jsx('ul', { children: ['one', 'two'] });
console.log('3 old props:', JSON.stringify(oldWay.props));
console.log('3 new props:', JSON.stringify(newWay.props));
console.log('3 identical shape:', JSON.stringify(oldWay.props) === JSON.stringify(newWay.props));

// 4. One child is passed through, not wrapped in an array.
console.log('4 createElement single child:', JSON.stringify(createElement('li', null, 'one').props.children));
console.log('4 jsx single child:', JSON.stringify(jsx('li', { children: 'one' }).props.children));

// 5. key is lifted out of props in both, so a component never sees it.
const keyedOld = createElement('li', { key: 'a', id: 1 }, 'one');
const keyedNew = jsx('li', { key: 'a', id: 1, children: 'one' });
console.log('5 old key:', keyedOld.key, '| props:', JSON.stringify(keyedOld.props));
console.log('5 new key:', keyedNew.key, '| props:', JSON.stringify(keyedNew.props));

// 6. What each transform emits. These are the compiler outputs, not guesses.
const oldEmit = "React.createElement('h1', null, 'Hello')";
const newEmit = "import { jsx as _jsx } from 'react/jsx-runtime'; _jsx('h1', { children: 'Hello' })";
console.log('6 old transform emits:', oldEmit);
console.log('6 new transform emits:', newEmit);
