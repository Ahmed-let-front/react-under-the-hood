'use strict';

// StrictMode renders a component twice in development. Pure code cannot tell.

const log = [];

function Impure({ id }) {
  log.push(id); // a side effect during render
  return 'item ' + id;
}

function Pure({ id }) {
  return 'item ' + id;
}

function renderTwice(Component, props) {
  return [Component(props), Component(props)];
}

// 1. Pure: same input, same output, twice.
const pureOut = renderTwice(Pure, { id: 'a' });
console.log('1 pure output:', pureOut[0], '|', pureOut[1]);
console.log('1 identical:', pureOut[0] === pureOut[1]);

// 2. Impure: the log grows on every call, so the second render sees a different world.
renderTwice(Impure, { id: 'b' });
console.log('2 log after one development render:', log.join(','));

// 3. Production calls it once, so the bug waits for production.
console.log('3 calls in development:', log.length, '| calls in production:', log.length / 2);

// 4. Effects run twice too: mount, unmount, mount.
let subscribes = 0;
let cleanups = 0;
function runEffect() {
  subscribes += 1;
  return () => { cleanups += 1; };
}
let stop = runEffect();
stop();
stop = runEffect();
console.log('4 subscribe calls:', subscribes, '| cleanup calls:', cleanups);
console.log('4 still subscribed:', typeof stop === 'function');
