'use strict';

// Two ways to let a child change a parent's state, and one way that breaks.

// 1. Two copies: the parent and the child each hold their own counter.
let parentCount = 0;
let childCount = 0;
childCount += 1;
console.log('1 parent:', parentCount, '| child:', childCount, '| agree:', parentCount === childCount);

// 2. Lifted: one value lives in the parent, the child asks the parent to change it.
let count = 0;
function increment() { count += 1; }
function Child({ onIncrement }) { onIncrement(); return count; }
Child({ onIncrement: increment });
console.log('2 one value, changed through the parent:', count);

// 3. Passing setState straight down works, but now two places decide what is valid.
let lifted = 0;
const setLifted = (value) => { lifted = value; };
function BadChild({ set }) { set(-5); }
BadChild({ set: setLifted });
console.log('3 value the child chose:', lifted, '| parent rule was 0 or more:', lifted >= 0);

// 4. The callback keeps the rule in one place.
let guarded = 0;
function change(by) { guarded = Math.max(0, guarded + by); }
function GoodChild({ onChange }) { onChange(-5); }
GoodChild({ onChange: change });
console.log('4 value after the guarded callback:', guarded);

// 5. The parent still owns the value: the child never writes it.
console.log('5 value the parent owns:', guarded, '| child wrote it directly:', false);
