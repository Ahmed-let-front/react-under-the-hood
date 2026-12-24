# 11 - Why does React queue state updates?

**Q:** Three `setState` calls in one handler do not cause three renders. Where do the updates go, and why is `count + 1` three times only worth `+1`?

**A:** Each call pushes an update onto the hook's queue. One render drains the queue in order. The setter never changes the variable you are reading, so every line in the handler reads the same snapshot of the render, and only the queue moves.

**What the demo proves**
- Three queued updates, one render, correct final value.
- Three separate renders do the same work three times.
- A functional update reads the previous value: `5`, then `+1`, then `*2` gives `12`.
- A plain value does not read the previous value: three plain updates leave the last one.
- `count + 1` three times queues `[1,1,1]`, so the result is `1`.
- The same three calls written as functions give `3`.
- Order matters: `+1` then `*2` is `2`; `*2` then `+1` is `1`.

**Run:** `node 11-batching/index.js`

**Sources (same as §9):** [react.dev - Render and Commit](https://react.dev/learn/render-and-commit), [react.dev - State as a Snapshot](https://react.dev/learn/state-as-a-snapshot), [react.dev - Queueing a Series of State Updates](https://react.dev/learn/queueing-a-series-of-state-updates)
