'use strict';

// How the dependency array decides whether an effect runs again.
// React compares each entry with Object.is.

function sameDeps(prev, next) {
  if (prev.length !== next.length) return false;
  return prev.every((v, i) => Object.is(v, next[i]));
}

const verdict = (prev, next) => (sameDeps(prev, next) ? 'effect skipped' : 'effect runs');

console.log('1 no array          :', 'effect runs after every render');
console.log('2 empty array       :', 'effect runs after the first render, then never');
console.log('3 [] then []        :', verdict([], []));
console.log('4 [1] then [1]      :', verdict([1], [1]));
console.log('5 [1] then [2]      :', verdict([1], [2]));
console.log('6 same shape, new object:', verdict([{ id: 1 }], [{ id: 1 }]));
console.log('7 NaN then NaN      :', verdict([NaN], [NaN]));
console.log('8 0 then -0         :', verdict([0], [-0]));
