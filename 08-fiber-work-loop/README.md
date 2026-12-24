# 08 - Why can the fiber work be paused?

**Q:** A recursive walk over a tree cannot stop in the middle. What does a fiber tree have that a recursive walk does not?

**A:** Pointers. Every fiber knows its child, its next sibling, and its parent, so the walk can always compute the next unit of work from the current node. React processes units until its time slice runs out, hands control back to the browser, and resumes from the node it was holding.

**What the demo proves**
- `child`, `sibling` and `return` are enough to walk the whole tree.
- The walk stops on a budget, slice after slice, and finishes the same tree.
- Between slices the call stack is empty, which is what lets a keystroke or a click run.

**Run:** `node 08-fiber-work-loop/index.js`

**Sources (same as §10):** [react.dev - Render and Commit](https://react.dev/learn/render-and-commit), [React source - ReactFiber.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiber.js), [React source - ReactFiberWorkLoop.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberWorkLoop.js), [React source - Scheduler.js](https://github.com/facebook/react/blob/main/packages/scheduler/src/forks/Scheduler.js), [React source - ReactSymbols.js](https://github.com/facebook/react/blob/main/packages/shared/ReactSymbols.js), [Legacy docs - Reconciliation](https://legacy.reactjs.org/docs/reconciliation.html)
