'use strict';

// A fiber tree is a linked list. That is what makes the work pausable.

function node(type) {
  return { type: type, child: null, sibling: null, return: null, kids: [] };
}

function link(parent) {
  let previous = null;
  for (const child of parent.kids) {
    child.return = parent;
    if (previous) previous.sibling = child;
    else parent.child = child;
    previous = child;
    link(child);
  }
  return parent;
}

function climb(start) {
  let current = start;
  while (current && !current.sibling) current = current.return;
  return current ? current.sibling : null;
}

const root = node('App');
const header = node('Header');
const main = node('Main');
header.kids.push(node('h1'), node('nav'));
main.kids.push(node('p'), node('p'));
root.kids.push(header, main);
link(root);

// 1. The pointers each fiber carries.
console.log('1 App child:', root.child.type);
console.log('1 Header sibling:', root.child.sibling.type);
console.log('1 h1 return:', root.child.child.return.type);

// 2. A depth first walk with a budget. Every slice stops on purpose.
const BUDGET = 2;
const visited = [];
let next = root;
let slice = 0;
while (next) {
  let units = 0;
  const startedAt = visited.length;
  while (next && units < BUDGET) {
    const current = next;
    visited.push(current.type);
    next = current.child || current.sibling || climb(current);
    units += 1;
  }
  slice += 1;
  console.log('2 slice ' + slice + ':', visited.slice(startedAt).join(' > '));
}

// 3. Between slices the stack is empty, so a keystroke can be handled.
console.log('3 units visited:', visited.length, '| slices:', slice);
console.log('3 call stack between slices:', 0);
