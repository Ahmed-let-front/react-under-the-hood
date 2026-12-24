# 13 - What happens when a render throws?

**Q:** If a child throws while React is building the tree, what reaches the screen?

**A:** Nothing from that render. The render phase is thrown away before the commit phase, so the DOM keeps the last good screen. An error boundary catches the error, renders a fallback, and commits that instead. With no boundary, React unmounts the whole tree. Event handler errors are not caught by boundaries.

**What the demo proves**
- A throw during the render phase leaves the previous screen untouched.
- A boundary commits a fallback instead of the broken tree.
- With no boundary, the root ends up empty.
- A throw inside an event handler is not a render error, so a boundary does not see it.

**Run:** `node 13-error-boundary/index.js`

**Sources (same as §15):** [react.dev - Component](https://react.dev/reference/react/Component), [React blog - Error Handling in React 16](https://legacy.reactjs.org/blog/2017/07/26/error-handling-in-react-16.html)
