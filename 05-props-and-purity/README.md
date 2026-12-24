# 05 - Why can't a component change its props?

**Q:** Props are just an object. What breaks if a component writes to them?

**A:** Three things. The parent's object changes without the parent knowing, other components that read the same object change with no render, and React cannot tell which component caused it. Props are read-only so the data has one owner and one place where it changes.

**What the demo proves**
- The object a child receives is the same object the parent holds, not a copy.
- Writing to a frozen props object throws in strict mode.
- A write from somewhere else changes every reader at once, and no component is notified.
- Reassigning a parameter does not touch the caller's object; mutating the object does. JavaScript passes the value of the reference.

**Run:** `node 05-props-and-purity/index.js`

**Sources (same as §5):** [react.dev - State: A Component's Memory](https://react.dev/learn/state-a-components-memory), [react.dev - Passing Props to a Component](https://react.dev/learn/passing-props-to-a-component)
