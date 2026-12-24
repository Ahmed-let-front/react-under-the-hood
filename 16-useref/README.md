# 16 - What does `useRef` actually hold?

**Q:** Why does a ref keep its value between renders, and why does changing it not update the screen?

**A:** `useRef` hands back the same object on every render, so whatever you put in `.current` is still there next time. React never reads `.current` while rendering, so writing to it queues no update.

**What the demo proves**
- The first render sees `null` in the box.
- The second render gets back the same object, so the value written in between is still there.
- Writing `.current` and flushing queues nothing, and the render count does not move.
- Two `setState` calls move the render count twice; a ref write after them moves it zero.
- Two instances of the same component get two different boxes.
- A module-level variable is one box for the whole app, so the second writer overwrites the first.
- The DOM case: `null` during render, the node after commit.

**Run:** `node 16-useref/index.js`

**Sources (same as §20):** [react.dev - useRef](https://react.dev/reference/react/useRef), [react.dev - Referencing Values with Refs](https://react.dev/learn/referencing-values-with-refs), [react.dev - Manipulating the DOM with Refs](https://react.dev/learn/manipulating-the-dom-with-refs), [react.dev - forwardRef](https://react.dev/reference/react/forwardRef), [react.dev - useImperativeHandle](https://react.dev/reference/react/useImperativeHandle), [react.dev - React 19](https://react.dev/blog/2024/12/05/react-19)
