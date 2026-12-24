# 14 - When does an effect run again?

**Q:** What does the dependency array actually compare, and why does an effect sometimes run on every render?

**A:** React compares each entry with `Object.is`, in order, and runs the effect again if any of them differs. It is a comparison of values, not a statement about what the effect uses.

**What the demo proves**
- No array: the effect runs after every render.
- An empty array: it runs after the first render and never again.
- The same values in the same order: skipped.
- A different value: it runs.
- A new object with the same shape: it runs, because a new object is a new value.
- `NaN` compared with `NaN`: skipped, because `Object.is` treats them as the same value.
- `0` compared with `-0`: runs, because `Object.is` treats them as different values.

**Run:** `node 14-effect-deps/index.js`

**Sources (same as §17):** [react.dev - useEffect](https://react.dev/reference/react/useEffect), [react.dev - Synchronizing with Effects](https://react.dev/learn/synchronizing-with-effects), [react.dev - Removing Effect Dependencies](https://react.dev/learn/removing-effect-dependencies)
