# 10 - Why is the hook list a linked list?

**Q:** React has to give each `useState` its own value on every render. How does it know which value belongs to which call?

**A:** By order. The first hook lives at `fiber.memoizedState`, the second at `memoizedState.next`, the third at `memoizedState.next.next`. The position in the code is the address. There is no name and no key, so the number and order of hooks has to be the same on every render.

**What the demo proves**
- Three hooks form a chain, and the fourth slot is `null`.
- A render walks the chain from the head and takes one slot per call.
- With three hooks on the first render and two on the second, the third value is read by the second slot: `seen` comes back as `18`.
- React then reports that fewer hooks were rendered than expected.

**Run:** `node 10-hooks-linked-list/index.js`

**Sources (same as §11):** [react.dev - Your First Component](https://react.dev/learn/your-first-component), [react.dev - State: A Component's Memory](https://react.dev/learn/state-a-components-memory), [react.dev - Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks), [React source - ReactFiber.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiber.js)
