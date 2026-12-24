'use strict';

// The hook list is a linked list on the fiber. Order is the address.

function hook(state) {
  return { state: state, next: null };
}

function buildList(values) {
  let head = null;
  let tail = null;
  for (const value of values) {
    const item = hook(value);
    if (!head) {
      head = item;
      tail = item;
    } else {
      tail = tail.next = item;
    }
  }
  return head;
}

const fiber = { memoizedState: buildList(['ahmed', 18, false]) };
console.log('1 first hook:', fiber.memoizedState.state);
console.log('2 second hook:', fiber.memoizedState.next.state);
console.log('3 third hook:', fiber.memoizedState.next.next.state);
console.log('4 fourth hook:', fiber.memoizedState.next.next.next);

// 5. A render walks the same list in the same order.
function renderWithHooks(fiber, body) {
  let current = fiber.memoizedState;
  const values = [];
  function useHook(initial) {
    if (!current) throw new Error('Rendered more hooks than during the previous render');
    const slot = current;
    current = current.next;
    values.push(slot.state);
    return [slot.state, (value) => { slot.state = value; }];
  }
  try {
    const output = body(useHook);
    if (current) throw new Error('Rendered fewer hooks than expected');
    return { values: values, output: output, error: null };
  } catch (err) {
    return { values: values, output: null, error: err.message };
  }
}

// 6. Three hooks, then two: the third value is read by the second slot.
function Form(useHook, showAge) {
  const [name] = useHook('ahmed');
  if (showAge) {
    const [age] = useHook(18);
    void age;
  }
  const [seen] = useHook(false);
  return { name: name, seen: seen };
}

const first = renderWithHooks(fiber, (useHook) => Form(useHook, true));
console.log('5 first render:', JSON.stringify(first.values));

const second = renderWithHooks(fiber, (useHook) => Form(useHook, false));
console.log('6 slots read on the second render:', JSON.stringify(second.values));
console.log('6 seen should be false, got:', second.values[1]);
console.log('6 error:', second.error);
