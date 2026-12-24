'use strict';

// A ref is a box React keeps on the fiber, not a value.
// The box survives renders. Writing inside it queues nothing, so nothing re-renders.

const hooks = [];
let renders = 0;

function useRef(slot, initial) {
  if (hooks[slot] === undefined) hooks[slot] = { current: initial };
  return hooks[slot];
}

function render() {
  renders += 1;
  return useRef(0, null);
}

// 1-4: the same box every render, the value inside it survives
const first = render();
console.log('1 during render 1, ref.current      :', first.current);
first.current = 42;
const second = render();
console.log('2 render 2 returned the same box    :', first === second);
console.log('3 during render 2, ref.current      :', second.current);
console.log('4 renders so far                    :', renders);

// 5-6: writing .current queues nothing
const queue = [];
function setState(v) { queue.push(v); }
function flush() {
  if (queue.length === 0) return;
  queue.length = 0;
  renders += 1;
}

second.current = 99;
flush();
console.log('5 wrote .current, renders           :', renders);
console.log('6 nothing was queued                :', queue.length === 0);

// 7-8: state does queue, and that is the whole difference
setState(1); flush();
setState(2); flush();
console.log('7 two setState calls, renders       :', renders);
second.current = 100;
console.log('8 a ref write after them, renders   :', renders);

// 9-11: each instance owns its box; a module variable is one box for everyone
const fiberA = { hooks: [] };
const fiberB = { hooks: [] };
const boxOf = (fiber) => (fiber.hooks[0] ??= { current: null });
console.log('9 two instances share one box       :', boxOf(fiberA) === boxOf(fiberB));

let moduleTimer = null;
moduleTimer = 'A timer';
console.log('10 B reads the module variable      :', moduleTimer);
moduleTimer = 'B timer';
console.log('11 after B set it, A reads          :', moduleTimer);

// 12-13: the DOM case. null during render, filled during commit
const el = useRef(1, null);
console.log('12 during render, ref.current       :', el.current);
el.current = '<button>';
console.log('13 after commit, ref.current        :', el.current);
