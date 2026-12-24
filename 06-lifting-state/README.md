# 06 - How does a child change the parent's state?

**Q:** State lives in the component that owns it. How does a child ask for a change?

**A:** The parent passes a function down. The child calls it with the value it wants, and the parent decides what the new state is. Passing `setState` itself down also works, but then two places decide what a valid value is, and the parent's rule can be bypassed.

**What the demo proves**
- Two copies of one value drift apart immediately.
- One lifted value changes through the parent and stays correct.
- A child with `setState` can write a value the parent's rule would reject.
- A callback keeps the rule in one place and still lets the child ask.

**Run:** `node 06-lifting-state/index.js`

**Sources (same as §6):** [react.dev - Passing Props to a Component](https://react.dev/learn/passing-props-to-a-component), [react.dev - Keeping Components Pure](https://react.dev/learn/keeping-components-pure), [react.dev - Sharing State Between Components](https://react.dev/learn/sharing-state-between-components), [MDN - JavaScript data structures](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Data_structures)
