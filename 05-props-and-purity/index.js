'use strict';

// Props are read-only. Three things break when they are not.

// 1. An object passed down is the same object, not a copy.
const user = { name: 'ahmed', role: 'student' };
function Avatar(props) { return props.user.name; }
const props = { user };
console.log('1 child sees the same object:', props.user === user);
props.user.name = 'someone else';
console.log('1 parent object after a child wrote to it:', user.name);

// 2. React freezes props in development, so the write throws in strict mode.
Object.freeze(props);
try {
  props.user = null;
} catch (err) {
  console.log('2 assigning to frozen props:', err.name);
}

// 3. Two components read one object. A third changes it with no state update.
const shared = { total: 2 };
function Total(props) { return props.cart.total; }
function Header(props) { return 'header ' + props.cart.total; }
const before = { total: Total({ cart: shared }), header: Header({ cart: shared }) };
shared.total = 3;
const after = { total: Total({ cart: shared }), header: Header({ cart: shared }) };
console.log('3 before:', JSON.stringify(before), '| after:', JSON.stringify(after));
console.log('3 any component notified:', false);

// 4. A pure component only reads, so the same props give the same output.
function pureTotal(props) { return props.cart.total; }
const cart = { total: 2 };
console.log('4 first call:', pureTotal({ cart: cart }), '| second call:', pureTotal({ cart: cart }));

// 5. JavaScript passes the value of the reference, not the reference itself.
function reassign(cartArg) { cartArg = { total: 99 }; }
reassign(cart);
console.log('5 after reassigning the parameter:', cart.total);
function mutate(cartArg) { cartArg.total = 99; }
mutate(cart);
console.log('5 after mutating the object:', cart.total);
