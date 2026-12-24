'use strict';

// The same page built two ways. The point is where the work happens.

const data = { title: 'Inbox', unread: 2 };

// 1. Server-side rendering: the server runs the template and sends HTML.
function renderOnServer(state) {
  return '<h1>' + state.title + '</h1><p>' + state.unread + ' unread</p>';
}
const html = renderOnServer(data);
console.log('1 html from the server:', html);

// 2. The browser parses that HTML into DOM nodes. Hydration then attaches
//    handlers to nodes that already exist. The screen does not change.
const dom = { html: html, handlers: [] };
function hydrate(node) {
  node.handlers.push('click -> mark all read');
  return node;
}
hydrate(dom);
console.log('2 after hydration:', dom.html, '| handlers:', dom.handlers.length);

// 3. An SPA skips the round trip. JS builds the screen from state.
const screen = { unread: 2 };
function renderSpa(state) {
  screen.unread = state.unread;
}
renderSpa(data);
console.log('3 first client render:', screen.unread);

// 4. State changes. The screen changes only if a line of code changes it.
data.unread = 0;
console.log('4 state:', data.unread, '| screen:', screen.unread);

// 5. The manual fix, written by hand, for one node.
screen.unread = data.unread;
console.log('5 after patching one node:', screen.unread);

// 6. A real page has more than one node reading the same value.
const nodes = ['header badge', 'tab title', 'document title'];
const patched = ['header badge'];
console.log('6 nodes reading unread:', nodes.length, '| patched by hand:', patched.length);
console.log('6 still stale:', nodes.filter((n) => !patched.includes(n)).join(', '));
