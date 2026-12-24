# 09 - When does React reuse a component and when does it build a new one?

**Q:** What makes React throw a component away and create a fresh instance instead of updating the old one?

**A:** Three things are compared: the type, the position, and the key. If the type is different, the old instance is replaced. If the key is different at that position, it is replaced. If both match, the instance is reused and only the changed props are written. With keys in a list, React matches by key across positions, so an item that moved is reused.

**What the demo proves**
- Same type, same key, same props: reuse.
- One prop changed: update that prop, no new instance.
- Type changed or key changed: new instance.
- With keys, a reordered item is found at its new index and reused.
- Without keys, index 0 is patched with another item's props and keeps the old state.

**Run:** `node 09-diffing/index.js`

**Sources (same as §10):** [react.dev - Render and Commit](https://react.dev/learn/render-and-commit), [React source - ReactFiber.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiber.js), [React source - ReactFiberWorkLoop.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberWorkLoop.js), [React source - Scheduler.js](https://github.com/facebook/react/blob/main/packages/scheduler/src/forks/Scheduler.js), [React source - ReactSymbols.js](https://github.com/facebook/react/blob/main/packages/shared/ReactSymbols.js), [Legacy docs - Reconciliation](https://legacy.reactjs.org/docs/reconciliation.html)
