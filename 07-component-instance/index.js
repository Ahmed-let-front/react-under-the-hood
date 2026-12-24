'use strict';

// Where do hooks land? On the fiber of the component being rendered.

let currentFiber = null;
let hookIndex = 0;

function useState(initial) {
  const fiber = currentFiber;
  if (!fiber) throw new Error('useState outside a render');
  const i = hookIndex++;
  if (fiber.hooks[i] === undefined) fiber.hooks[i] = initial;
  return [fiber.hooks[i], (value) => { fiber.hooks[i] = value; }];
}

function render(fiber) {
  const parentFiber = currentFiber;
  const parentIndex = hookIndex;
  currentFiber = fiber;
  hookIndex = 0;
  fiber.type(fiber.props);
  fiber.hookCount = hookIndex;
  currentFiber = parentFiber;
  hookIndex = parentIndex;
}

// 1. A component that calls another component as a function.
function Child() {
  const [open] = useState(false);
  return 'child ' + open;
}
function ParentCallingChild() {
  const [name] = useState('ahmed');
  Child();
  const [seen] = useState(true);
  return name + '/' + seen;
}
const p1 = { type: ParentCallingChild, props: {}, hooks: [] };
render(p1);
console.log('1 parent hook count:', p1.hookCount, '| values:', JSON.stringify(p1.hooks));

// 2. The same child rendered as an element gets its own fiber.
const childFiber = { type: Child, props: {}, hooks: [] };
function ParentUsingTags() {
  const [name] = useState('ahmed');
  render(childFiber);
  const [seen] = useState(true);
  return name + '/' + seen;
}
const p2 = { type: ParentUsingTags, props: {}, hooks: [] };
render(p2);
console.log('2 parent hook count:', p2.hookCount, '| values:', JSON.stringify(p2.hooks));
console.log('2 child hook count:', childFiber.hookCount, '| values:', JSON.stringify(childFiber.hooks));

// 3. The parent's hook count changed because a child was called inline.
console.log('3 same parent, different hook counts:', p1.hookCount, 'and', p2.hookCount);
