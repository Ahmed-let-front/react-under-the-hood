# 03 - `React.createElement` or a JSX call: what is the difference?

**Q:** Both produce an element. Why does React compile JSX into a function with two arguments instead of the old call with a variable number of them?

**A:** `createElement(type, props, ...children)` takes children as extra arguments and has to fold them into `props.children` at runtime. The automatic runtime calls `jsx(type, config)` with two arguments and `children` already inside the config, so there is no normalisation step and no `import React` line. Both produce the same `props` object, and both lift `key` out of props.

**What the demo proves**
- Three children cost five arguments with `createElement` and two with `jsx`.
- The two builders produce an identical `props` shape for the same tree.
- One child stays a single value, several children become an array, in both builders.
- `key` is removed from props before the component ever sees it.

**Run:** `node 03-create-element-vs-jsx-call/index.js`

**Sources (same as §8):** [react.dev - createElement](https://react.dev/reference/react/createElement), [React blog - Introducing the New JSX Transform](https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html), [Babel - transform-react-jsx (the pragma option)](https://babeljs.io/docs/babel-plugin-transform-react-jsx), [hyperscript - h(type, props, ...children)](https://github.com/hyperhype/hyperscript), [react.dev - React 19](https://react.dev/blog/2024/12/05/react-19), [Legacy docs - Virtual DOM and Internals](https://legacy.reactjs.org/docs/faq-internals.html), [React source - ReactJSXElement.js](https://github.com/facebook/react/blob/main/packages/react/src/jsx/ReactJSXElement.js)
