# 07 - Why does a component get an instance when it is used as a tag?

**Q:** `<Child />` and `Child()` both run the same function. Why is only one of them a component instance?

**A:** A tag compiles to an element whose `type` is the function. React sees the element, creates a fiber for it, and calls the function inside that fiber, so the hooks and the state belong to the child. A direct call runs the function inside the parent's render, so the child's hooks are recorded on the parent's fiber.

**What the demo proves**
- Called as a function, the child's hook lands in the parent's hook list: the parent ends up with three hooks instead of two.
- Rendered as an element, the child gets its own fiber with one hook, and the parent keeps two.
- The same parent has a different hook count depending on how the child is used, which is exactly what the Rules of Hooks forbid.

**Run:** `node 07-component-instance/index.js`

**Sources (same as §7):** [react.dev - Your First Component](https://react.dev/learn/your-first-component), [react.dev - State: A Component's Memory](https://react.dev/learn/state-a-components-memory), [react.dev - Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks), [React source - ReactFiber.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiber.js)
