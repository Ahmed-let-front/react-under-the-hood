'use strict';

// One listener at the root, not one per element.
// The event bubbles up, React finds the fiber for the target, then walks the
// path and calls the handlers that are registered for that event type.

const root = { type: 'root', handlers: {}, children: [], listeners: 0 };
const div = { type: 'div', parent: root, handlers: { click: () => 'div' }, children: [] };
const button = { type: 'button', parent: div, handlers: { click: () => 'button' }, children: [] };
const span = { type: 'span', parent: button, handlers: {}, children: [] };
div.children.push(button);
button.children.push(span);

root.handlers.click = () => 'root';

// React attaches one listener for the event type, on the root container.
function attachRootListener(type) {
  root.handlers[type] = root.handlers[type] || null;
  root.listeners += 1;
}
attachRootListener('click');
attachRootListener('keydown');

function dispatch(target, type) {
  const path = [];
  for (let node = target; node; node = node.parent) path.push(node);
  return path.filter(node => node.handlers[type]).map(node => node.handlers[type]());
}

const elements = 4;
console.log('1 elements in the tree:', elements);
console.log('2 native listeners on the root:', root.listeners, '(one per event type, not per element)');
console.log('3 a click on the span dispatches:', dispatch(span, 'click').join(' -> '));
console.log('4 handlers that ran:', dispatch(span, 'click').length, 'of 3 on the path');
