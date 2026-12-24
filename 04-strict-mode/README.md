# 04 - What does StrictMode actually do?

**Q:** Why does wrapping the app in `StrictMode` make a component run twice?

**A:** It is a development-only check. React calls a component twice to see whether the second call produces the same result, because a component is supposed to be pure. It also mounts, unmounts and remounts effects in development, so an effect that does not clean up after itself shows the bug while you are still writing it. Production calls the component once.

**What the demo proves**
- A pure component gives the same output on both calls.
- An impure component writes twice, so the second render sees a different world.
- The bug count doubles in development and returns to normal in production, which is why the check is worth having.
- An effect that subscribes and never cleans up is visible as two subscriptions.

**Run:** `node 04-strict-mode/index.js`

**Sources (same as §3):** [react.dev - StrictMode](https://react.dev/reference/react/StrictMode)
