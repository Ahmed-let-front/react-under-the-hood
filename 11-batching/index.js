'use strict';

// Every setState pushes an update. One render drains the queue.

let state = 0;
let renders = 0;
const queue = [];

function setState(update) {
  queue.push(update);
}

function render() {
  renders += 1;
  for (const update of queue.splice(0)) {
    state = typeof update === 'function' ? update(state) : update;
  }
}

// 1. Batched: three updates, one render.
setState((s) => s + 1);
setState((s) => s + 1);
setState((s) => s + 1);
console.log('1 queued:', queue.length);
render();
console.log('1 after one render:', state, '| renders:', renders);

// 2. Unbatched: one render per update.
state = 0;
renders = 0;
for (let i = 0; i < 3; i += 1) {
  setState((s) => s + 1);
  render();
}
console.log('2 after three renders:', state, '| renders:', renders);

// 3. A functional update reads the value the previous update left.
state = 0;
renders = 0;
setState(5);
setState((s) => s + 1);
setState((s) => s * 2);
render();
console.log('3 queue result:', state, '| renders:', renders);

// 4. A plain value does not read the previous update: the last one wins.
state = 0;
renders = 0;
setState(5);
setState(6);
setState(7);
render();
console.log('4 last value wins:', state, '| renders:', renders);

// 5. count + 1 three times: every line reads the same snapshot, so the queue holds 1, 1, 1
state = 0;
renders = 0;
const snapshot = state;          // what the render body read
setState(snapshot + 1);
setState(snapshot + 1);
setState(snapshot + 1);
console.log('5 queued values:', JSON.stringify(queue), '| renders before the drain:', renders);
render();
console.log('5 result:', state, '| renders:', renders);

// 6. the same three calls written as functions: each one reads what the last left
state = 0;
renders = 0;
setState((s) => s + 1);
setState((s) => s + 1);
setState((s) => s + 1);
render();
console.log('6 result:', state, '| renders:', renders);

// 7. order matters, because the queue is drained in order
state = 0;
setState((s) => s + 1);
setState((s) => s * 2);
render();
console.log('7 +1 then *2:', state);
state = 0;
setState((s) => s * 2);
setState((s) => s + 1);
render();
console.log('8 *2 then +1:', state);
