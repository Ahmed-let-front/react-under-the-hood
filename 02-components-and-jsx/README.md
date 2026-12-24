# 02 - What does a component return?

**Q:** A component is a function, so what comes out of it, and what does that thing look like?

**A:** A component is a regular function that returns an element. An element is a plain object with a `type`, an optional `key`, an optional `ref`, a `props` object, and a `$$typeof` symbol. When the type is a function, the function itself is stored in `type`, and the element holds its props, not its output. The output only exists when React calls the function.

**What the demo proves**
- `typeof` a component is `function`, and its declared parameter count is one, because props arrive as a single object.
- An element's `type` is the component function itself, compared by reference.
- An element holds `$$typeof`, `type`, `key`, `ref` and `props`, and nothing else.
- Writing to a frozen props object throws in strict mode.
- A component element prints as `<Badge count={2} />`: props, no children, because its output is not in the tree yet.

**Run:** `node 02-components-and-jsx/index.js`

**Sources (same as §4):** [react.dev - Your First Component](https://react.dev/learn/your-first-component), [react.dev - Importing and Exporting Components](https://react.dev/learn/importing-and-exporting-components)
