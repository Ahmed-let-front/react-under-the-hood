# React Under The Hood

> React is a declarative, component-based, state-driven library for building user interfaces, and it reacts to state changes by re-rendering the UI.

That sentence is usually memorised and never explained. This repo takes it apart, term by term, and follows one render from JSX to pixels: the element, the fiber, the hook list, the diff, the commit, and the error that stops it.

The demos are models, not React. Each folder implements one mechanism in plain Node so you can run it and read the output. React itself needs a renderer and a browser, so the places where a real render is required are marked as illustrative and kept short.

**Contents**

1. [Why React exists](#1-why-react-exists)
2. [What React is](#2-what-react-is)
3. [StrictMode](#3-strictmode)
4. [Why components exist](#4-why-components-exist)
5. [Props and state](#5-props-and-state)
6. [One-way data flow, and why props are read-only](#6-one-way-data-flow-and-why-props-are-read-only)
7. [Component and component instance](#7-component-and-component-instance)
8. [From JSX to the screen](#8-from-jsx-to-the-screen)
9. [What triggers a re-render](#9-what-triggers-a-re-render)
10. [Reconciliation and the fiber tree](#10-reconciliation-and-the-fiber-tree)
11. [Hooks](#11-hooks)
12. [Component composition and children](#12-component-composition-and-children)
13. [Render phase and commit phase](#13-render-phase-and-commit-phase)
14. [State management](#14-state-management)
15. [Errors and Error Boundary](#15-errors-and-error-boundary)
16. [Why keys are needed in list rendering](#16-why-keys-are-needed-in-list-rendering)
17. [`useEffect` and the dependency array](#17-useeffect-and-the-dependency-array)
18. [Synthetic events](#18-synthetic-events)
19. [Server Components, and how they differ from SSR](#19-server-components-and-how-they-differ-from-ssr)
20. [`useRef`: a value that survives renders without scheduling one](#20-useref-a-value-that-survives-renders-without-scheduling-one)

Then two sections that put it back together:

- [One answer, four consequences](#one-answer-four-consequences)
- [One render, start to finish](#one-render-start-to-finish)
- [Resources](#resources)

---

## 1. Why React exists

### SSR: the page comes from the server

Before JavaScript ran the page, a site was a document. Every navigation was a request to the server, and a click was a navigation, so a click was a request too. The server ran a template, and the server sent back HTML. The browser parsed that HTML into DOM nodes, **hydration** attached the event handlers to nodes that already existed, and the browser painted.

Every screen was a round trip, and the first one had to finish before anything was visible or clickable. That is **server-side rendering**, and it is still here: it gives a first paint before the JavaScript runs, it gives search engines something to read, and it gives a page that works while the bundle downloads.

Server rendering does not make the bundle smaller. The same components still ship to the browser to hydrate, which is the whole point of hydration. What removes code from the bundle is **server components**, where a component renders on the server and never sends its imports to the client.

```js
function renderOnServer(state) {
  return '<h1>' + state.title + '</h1><p>' + state.unread + ' unread</p>';
}
console.log(renderOnServer({ title: 'Inbox', unread: 2 }));
// <h1>Inbox</h1><p>2 unread</p>
```

Hydration does not rebuild the screen. It walks the existing DOM, finds the nodes the server produced, and attaches behaviour to them. A mismatch between the server's HTML and the client's first render is a hydration error, which is why the first client render has to produce the same tree.

### SPA: JavaScript drives the HTML

Once JavaScript could talk to a server without reloading, a site could be one document that changes itself. The server sends a small HTML shell, JavaScript runs, and every screen after that is built in the browser. No round trip per interaction. That is a **single-page application**, and the HTML stops being the source of the page. JavaScript is.

### The problem: state and the UI have to stay in sync

An SPA has two jobs at once: hold the data, and show the data. The screen is correct only when the two agree, all the time, in every corner of the app.

The only tool for making them agree is **imperative DOM manipulation**. Find the node, set its text, add a class, remove a row. Written by hand, in every handler, for every value that appears on screen more than once.

```js
data.unread = 0;
console.log('4 state:', data.unread, '| screen:', screen.unread);
// 4 state: 0 | screen: 2
```

That output is the whole problem in one line. State moved, the screen did not. The fix is a line of code, and the failure is a line of code you forgot:

```
6 nodes reading unread: 3 | patched by hand: 1
6 still stale: tab title, document title
```

At ten components you can hold that in your head. At a thousand you cannot, and the code that patches the DOM is spread across every handler that touches the data. That is what people mean by **spaghetti code**: not ugly formatting, but logic with no single owner, where a change in one place has to be repeated in five others and nothing tells you when you missed one.

So frameworks made a promise: keep the data and the screen in sync for me. React's version of that promise is the rest of this repo. You change state, React calls your components again, compares the result with what is on screen, and writes only the difference. You stop writing the patch lines, so you stop forgetting them.

**Sources:** [react.dev - renderToString](https://react.dev/reference/react-dom/server/renderToString), [react.dev - hydrateRoot](https://react.dev/reference/react-dom/client/hydrateRoot), [react.dev - Server Components](https://react.dev/reference/rsc/server-components), [MDN - SSR](https://developer.mozilla.org/en-US/docs/Glossary/SSR), [MDN - SPA](https://developer.mozilla.org/en-US/docs/Glossary/SPA)

---

## 2. What React is

The definition people recite is: React is declarative, component-based, state-driven, and it is a library for building user interfaces. It was created at Facebook, now Meta. Every word in that sentence is a design decision, so take them one at a time.

### Component-based

HTML is one file. A page is one document, and every part of it lives in the same place, whether it is a header, a cart, or a comment box.

React splits that file into **components**. A component is a small function that returns a description of one piece of UI. The page becomes a tree of those functions, each responsible for one thing, each able to be read on its own.

```js
function Badge({ count }) {
  return createElement('span', { className: 'badge' }, count);
}
```

That is the whole idea. The unit of code is the unit of UI. Nothing else in the file has to know how the badge works.

### JSX

The component returns **JSX**. JSX stands for JavaScript XML, and it is a syntax that lets you write something that looks like HTML inside JavaScript.

```jsx
function Badge({ count }) {
  return <span className="badge">{count}</span>;
}
```

Why put HTML inside JavaScript at all? Because the data and the screen are already tied together. The badge shows `count`, and `count` comes from code. Split the markup into a template file and the logic into a script file, and every change means editing two files that have to stay in step, with nothing checking that they do. Put them in one function and the thing that renders and the thing that decides are in the same place, which is where debugging happens.

JSX is not part of JavaScript, and it is not part of React either. It is a syntax extension that a compiler turns into function calls. That distinction matters later, in [section 8](#8-from-jsx-to-the-screen).

### Declarative

**Imperative** code says how: find this node, set that property, append this child. **Declarative** code says what: this is the UI for this state.

```jsx
// imperative: you own every step, and every step you forget is a bug
document.querySelector('.badge').textContent = String(count);

// declarative: you describe the result, React works out the steps
return <span className="badge">{count}</span>;
```

React is declarative because you hand it a description of the UI and it does the DOM work. You never call `textContent` on anything. You describe the badge for the current count, and React makes the DOM match.

### State-driven, and the name

**State-driven** means the UI follows the state. Change the state and the UI changes. You do not call the UI and ask it to update; the update is a consequence of the state being different.

That is where the name comes from. React **reacts to state changes by re-rendering the UI**. Not by patching a node you named, but by running the component again and comparing the result with the last one.

### A library for the view layer

React is a **library**, not a framework, and the difference is scope.

React is a view layer. It is responsible for how the UI is described and how it gets onto the screen in the fastest way it can manage. It has no opinion about styling: you can use plain CSS, CSS modules, Tailwind, or CSS-in-JS, and React does not know or care. It has no HTTP client, no router, no form library, no data fetching layer. You pick those, or you pick a framework built on top of React that picked them for you.

Angular is the other shape. A framework comes with the view layer, the router, the HTTP client, the forms module, and the styling story, all designed together and updated together. That is a real advantage, and it is a different trade: you get fewer decisions, and fewer choices.

React gives you the view layer and an ecosystem. That is why the sentence says library.

**Sources:** [react.dev - Learn React](https://react.dev/learn), [react.dev - Your First Component](https://react.dev/learn/your-first-component), [react.dev - Writing Markup with JSX](https://react.dev/learn/writing-markup-with-jsx), [Angular](https://angular.dev/)

---

## 3. StrictMode

### What it does

`StrictMode` is a component you wrap the application in. It renders nothing. It exists to make development behave a little more strictly than production, so bugs show up while you are writing the code instead of after you ship it.

```jsx
root.render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

### The four things it does in development

In development it does four things:

- it calls each component twice, to check that the second call produces the same result
- it runs effects an extra time: mount, unmount, mount
- it re-runs ref callbacks the same way
- it warns about deprecated APIs

The double call is the one that surprises people. A component is supposed to be a pure function of its props and state: same input, same output, no writes outside itself. If a component is pure, calling it twice changes nothing you can observe. If it is not pure, the second call exposes it.

```js
const pureOut = renderTwice(Pure, { id: 'a' });
// 1 pure output: item a | item a
// 1 identical: true

renderTwice(Impure, { id: 'b' });
// 2 log after one development render: b,b
```

The impure component pushed to a shared array on every call, so one development render left two entries. In production it is called once and the bug hides until the array has a duplicate in it for a reason nobody can explain.

The effect re-run is the same idea from the other side. An effect that subscribes and does not clean up leaves two subscriptions in development, which is exactly what it will do in production when a dependency changes at the wrong moment.

**Sources:** [react.dev - StrictMode](https://react.dev/reference/react/StrictMode)

---

## 4. Why components exist

Before components, the unit was the page. One page, one file, one script. That works while a page is a document.

Then the imperative SPA arrived and the logic moved into JavaScript. Now the logic and the UI are two halves of the same thing, living in two files that have to be kept in step by hand. The handler that updates the cart and the markup that shows the cart are in different places, connected by a class name or an id that nothing verifies.

The result is the same problem as before, one level up: code that has no single owner, and files that exist only to hold the other half of something.

A **component** fixes that. It is a function that owns one piece of UI and the logic for that piece, in one place.

```jsx
function CartTotal({ items }) {
  const total = items.reduce((sum, item) => sum + item.price, 0);
  return <p className="total">Total: {total}</p>;
}
```

The calculation and the markup are three lines apart. Delete the component and nothing is left behind. Move it and nothing else has to move.

JSX also means the markup is written the way HTML is written, with `className` instead of `class`, so utility classes go in the same string:

```jsx
<div className="flex items-center gap-2 rounded-lg p-4">
```

HTML, CSS classes, and JavaScript in one function. That is the point of the component: one place to read, one place to change.

### Where to draw the boundary

Knowing that components are good does not tell you where one ends and the next begins. Three tests decide it:

- **One responsibility.** A component that fetches, formats, and renders is three components. Split along the layout, so each piece owns one job and one reason to change.
- **Reuse.** If the same block of markup appears twice, it is a component. The second copy is the signal, not the first.
- **How you read the code.** If a file has grown past what you can hold in your head, the pieces inside it are already separate components that have not been named yet.

State ownership is the other consideration, and it decides the direction: state goes in the closest component that every reader can see, which is [section 6](#6-one-way-data-flow-and-why-props-are-read-only).

The output of the component is an element, and the element becomes a DOM node when React commits. That chain is [section 8](#8-from-jsx-to-the-screen).

**Sources:** [react.dev - Your First Component](https://react.dev/learn/your-first-component), [react.dev - Importing and Exporting Components](https://react.dev/learn/importing-and-exporting-components)

---

## 5. Props and state

### The two places a component gets data

A component is a regular function, and it has exactly two places to get data.

**Props** are data that come from outside, passed by the parent component. They are the arguments of the function, received as one object.

**State** is data that lives inside the component. Changing it schedules a render of that component.

```jsx
function Counter({ step }) {          // step is a prop
  const [count, setCount] = useState(0); // count is state
  return <button onClick={() => setCount(count + step)}>{count}</button>;
}
```

The two are not interchangeable. Props are given, state is owned. If the parent needs to control the value, it is a prop. If the component needs to remember something between renders, it is state.

One precision about state: the useful definition is that state is data inside the component, and a change to it schedules a re-render. It does not have to be visible. A flag that decides whether an effect runs, a counter nobody renders, an id used for a request: all state, none of them on screen. "Changing state changes the UI" is the common phrasing, and it is close enough for a first pass, but the render is the guaranteed part, not the pixel.

A component with no state at all is still a component. Most components in a real app have none.

**Sources:** [react.dev - State: A Component's Memory](https://react.dev/learn/state-a-components-memory), [react.dev - Passing Props to a Component](https://react.dev/learn/passing-props-to-a-component)

---

## 6. One-way data flow, and why props are read-only

### One-way data flow

Data flows down. A parent passes data to a child through props, and the child reads it. The child does not write to the parent.

```jsx
function Parent() {
  const [name] = useState('Ahmed');
  return <Child name={name} />;
}

function Child({ name }) {
  return <p>{name}</p>;
}
```

If a child needs to change something in the parent, it does not reach up. The parent passes a function down and the child calls it. The change still happens in the parent, in code the parent wrote. That is why the flow is called one-way: data down, events up.

### Single source of truth

A **single source of truth** is one place that holds a value, one place that changes it, and everything else reading from there.

Why bother? Because two copies of a value have to be kept equal by hand. Every write has to hit both, in the right order, and nothing tells you when one of them drifts. Debugging starts with "which copy is the real one", and the answer is usually "whichever one the bug is in". One source means one place to look, one place to change, and a sync problem that cannot exist.

Props are read-only because a writable prop would create a second source. If a child could write to a prop, the value would have two writers, the parent that owns it and the child that does not, and they would disagree the first time one of them changed.

### Shared objects, and the "pass by reference" mistake

There is a second, more mechanical reason. When a parent passes an object as a prop, the child receives the same object, not a copy.

```js
const props = { user };
console.log('1 child sees the same object:', props.user === user);
props.user.name = 'someone else';
console.log('1 parent object after a child wrote to it:', user.name);
// 1 child sees the same object: true
// 1 parent object after a child wrote to it: someone else
```

So a write to a prop is a write to the parent's data, from inside a component that does not own it. If two components read that object and a third one writes to it, both of them change with no state update and no render:

```
3 before: {"total":2,"header":"header 2"} | after: {"total":3,"header":"header 3"}
3 any component notified: false
```

React has no way to know which component to re-render, because nothing in React was told that the value changed. That is the argument, and it is stronger than the naming one.

The phrase people use here is "pass by reference". JavaScript does not pass by reference. It passes by value, and for an object the value is the reference. The difference is visible in two lines:

```js
function reassign(cartArg) { cartArg = { total: 99 }; }  // rebinds the local name
function mutate(cartArg) { cartArg.total = 99; }         // writes through the reference
// 5 after reassigning the parameter: 2
// 5 after mutating the object: 99
```

Reassigning the parameter changes nothing for the caller. Mutating the object changes the caller's object. Props are read-only because the second one is always available and always silent.

React freezes props in development, so the write throws instead of passing quietly:

```
2 assigning to frozen props: TypeError
```

### Purity

The last reason is that a write during render is a **side effect**. A component must be **pure**: given the same props and state, it returns the same output and changes nothing outside itself.

React renders when it decides to, and it may render more than once for one change. If a render writes to something outside the component, React cannot say which component caused the change, and the screen can end up showing a state that never existed. Purity is what makes the render a description instead of an action, and read-only props are the cheapest way to enforce it.

So: props are read-only. You can read them. You cannot write them.

### Lifting state

A child that needs to change a value it does not own asks the parent to change it. The parent passes a function, the child calls it with what it wants, and the parent decides what the new value is.

```jsx
function Parent() {
  const [count, setCount] = useState(0);
  const increment = () => setCount((value) => value + 1);
  return <Child count={count} onIncrement={increment} />;
}
```

That is **lifting state up**: the value moves to the closest component that both sides can see, and the child becomes a reader with a way to ask.

```js
// 1 parent: 0 | child: 1 | agree: false
// 2 one value, changed through the parent: 1
```

The first line is two copies of one counter, and they disagree after a single click. The second is one value with one owner.

Passing `setCount` itself down is not wrong, and plenty of code does it. It does cost something: now two places decide what a valid value is. The child can write `-5` to a counter the parent documented as never negative.

```
3 value the child chose: -5 | parent rule was 0 or more: false
4 value after the guarded callback: 0
```

The callback keeps the rule where the state lives. The child asks for a change, and the parent is still the only one that writes.

**Sources:** [react.dev - Passing Props to a Component](https://react.dev/learn/passing-props-to-a-component), [react.dev - Keeping Components Pure](https://react.dev/learn/keeping-components-pure), [react.dev - Sharing State Between Components](https://react.dev/learn/sharing-state-between-components), [MDN - JavaScript data structures](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Data_structures)

---

## 7. Component and component instance

A component is a regular function. On its own it describes nothing: the function only produces UI when it is called.

```js
function Badge({ count }) {
  return createElement('span', null, count);
}
```

Call it and you get an element back. Use it as a tag and React does something else: it creates a **component instance** for that position, and the instance gets its own life.

```jsx
<Badge count={2} />
```

What the instance owns: its props, its state, its hooks, and its position in the tree. React keeps all of it in a **fiber node** for that component, separate from the fiber of the parent. That is why the same component rendered three times has three sets of state and three hook lists, and why unmounting one of them destroys only that one.

```js
// 1 parent hook count: 3 | values: ["ahmed",false,true]
// 2 parent hook count: 2 | values: ["ahmed",true]
// 2 child hook count: 1 | values: [false]
```

The first line is a component called as a function inside another component. The child's hook was recorded in the parent's list, so the parent ended up with three hooks instead of two. The second block is the same child used as a tag: it gets its own fiber with one hook, and the parent keeps its own two.

### Why tags, not calls

If you write `{Badge({ count: 2 })}` instead of `<Badge count={2} />`, React never sees a component. It sees a call that happened during the parent's render, returning an element. The element is placed in the tree, the child's hooks run inside the parent's render, and the parent's hook list changes shape depending on whether that call ran.

That is the technical reason, and it is the one to give when someone asks. The friendlier reason is that tags look like HTML, so a component reads like the markup it produces. Both are true. The technical one is the one that explains the bugs.

One precision on the word. **Component instance** is class-component vocabulary: a class component had a `this`, and that object was the instance. A function component has no `this`. What it has is a fiber that holds its hook state. The word is still useful for the idea that each position in the tree has its own state and its own life, as long as you know where the state actually lives.

**Sources:** [react.dev - Your First Component](https://react.dev/learn/your-first-component), [react.dev - State: A Component's Memory](https://react.dev/learn/state-a-components-memory), [react.dev - Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks), [React source - ReactFiber.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiber.js)

---

## 8. From JSX to the screen

The whole path, in one line:

```
JSX -> jsx calls (or createElement) -> React element -> element tree -> reconciliation -> DOM -> paint
```

A tag becomes an element. An element tree becomes a fiber tree. The fiber tree produces the DOM writes. The browser paints. Each arrow is a section of this repo.

### JSX calls and React.createElement

Both are functions that build an element. The difference is the shape of the call.

```js
// old transform
React.createElement('h1', null, 'Hello')

// automatic runtime, React 17 and later
import { jsx as _jsx } from 'react/jsx-runtime';
_jsx('h1', { children: 'Hello' })
```

The old call takes the type, the props, and then every child as another argument. With three children it is a five-argument call, and `createElement` has to fold the children into `props.children` before the element exists.

```js
// 1 createElement gets 5 arguments for 3 children
// 2 jsx gets 2 arguments for the same 3 children
```

The new call takes exactly two: the type, and a config object that already contains `children`. No folding, no runtime normalisation, and no `import React` line, because the compiler imports `jsx` from `react/jsx-runtime` itself.

Both produce the same element:

```
3 old props: {"children":["one","two"]}
3 new props: {"children":["one","two"]}
3 identical shape: true
```

And both lift `key` out of props, so a component never receives it:

```
5 old key: a | props: {"id":1,"children":"one"}
5 new key: a | props: {"id":1,"children":"one"}
```

### Why the old call looks like that

The variadic children were never a React rule. They are the **hyperscript** convention: `h(type, props, ...children)` was already the shape used by hyperscript libraries, and JSX was designed to compile down to that shape so it could sit on top of any of them.

Which is why the compiler's target was configurable from the start. A comment at the top of the file, the **pragma**, told the compiler which function to emit:

```js
/** @jsx h */
```

Babel still documents it: the `pragma` option defaults to `React.createElement` and can be replaced with any qualified name or identifier, `Preact.h` and `h` being the common ones. Babel's own notes record that the older `@jsx React.DOM` pragma was deprecated as of React v0.12, which is a way of saying the pragma has been there since the early releases. JSX was never locked to React, and React was never the only thing a `.jsx` file could be compiled for.

So the call shape is a convention that came from the ecosystem, not a design decision React made about its own API. And that is what made the automatic runtime possible in React 17: once the compiler emits its own import (`react/jsx-runtime`) instead of a call to a function you choose, the new functions are free to take a different shape, and they do, two arguments instead of a variadic list.

### What changed, and when

The new transform shipped in **React 17**, in September 2020. React 17 was a release with almost no new features, built to make upgrades easier, and the JSX transform was the one thing it added.

React 19 is a different set of changes. It made `ref` a regular prop, so `forwardRef` is no longer needed, removed string refs, removed `propTypes` and `defaultProps` from function components, and removed the old `ReactDOM.render`. It did not change how JSX compiles.

The other thing worth getting right: `createElement` did not grow arguments over time. It always took the children as extra arguments. What changed was what the compiler emits, not what the old function accepts.

### Props arrive as one object

A component takes exactly one parameter, and it is the props object.

```js
function Badge({ count }) { ... }
console.log(Badge.length); // 1
```

Why one object instead of one parameter per prop? Because the signature stays small. More parameters mean more types to write, more order to remember, and more to change when a prop is added. A single object means adding a prop never changes the signature.

There is a mechanical reason too. The compiler produces an element whose `props` is one object, and React calls the component with that object. If the component expected three arguments and React passed one, every component would break. One object on both sides is the only shape that always works.

### The React element tree, not the "Virtual DOM"

The result of that render is a tree of elements. People call it the **Virtual DOM**, and React's own docs mostly do not.

The reason to avoid the name is that it describes React as a web library. React runs on many hosts: the browser through `react-dom`, native mobile through React Native, and others. The thing React produces is not a virtual copy of the DOM. It is a tree of plain objects that says what the UI should be, in a form any host can read.

The other reason is that "virtual DOM" suggests one tree. There are two, and they do different jobs. The **element tree** is created fresh on every render and thrown away after the diff. The **fiber tree** persists across renders and holds the state. The diff compares them, which is [section 10](#10-reconciliation-and-the-fiber-tree).

### What an element holds

```js
console.log(Object.keys(header).join(', '));
// $$typeof, type, key, ref, props
```

- `type`: a string like `'h1'`, or the component function itself, stored by reference
- `key`: the identity used by the diff, or `null`
- `ref`: a handle to the host node, or `null`
- `props`: one object, with `children` inside it
- `$$typeof`: a symbol that marks the object as a real React element

An element is immutable. Once created, its contents never change. A render does not edit the old tree; it builds a new one and compares.

An element is also small: a type, a key, a ref, and a props object. Building one is cheap, comparing two is cheap, and throwing one away costs nothing. That is what makes a new tree per render affordable.

It is also why React does not diff the DOM. Reading and comparing DOM nodes is far slower than reading plain objects, and a DOM node has no idea what a component is. Two components can produce the same `<div>` with the same classes and different logic, and the DOM cannot tell them apart. The element's `type` holds the component reference, so a change of component is visible in the tree even when the HTML would be identical.

```js
Object.freeze(note.props);
note.props.className = 'other';
// TypeError
```

**Sources:** [react.dev - createElement](https://react.dev/reference/react/createElement), [React blog - Introducing the New JSX Transform](https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html), [Babel - transform-react-jsx (the pragma option)](https://babeljs.io/docs/babel-plugin-transform-react-jsx), [hyperscript - h(type, props, ...children)](https://github.com/hyperhype/hyperscript), [react.dev - React 19](https://react.dev/blog/2024/12/05/react-19), [Legacy docs - Virtual DOM and Internals](https://legacy.reactjs.org/docs/faq-internals.html), [React source - ReactJSXElement.js](https://github.com/facebook/react/blob/main/packages/react/src/jsx/ReactJSXElement.js)

---

## 9. What triggers a re-render

### The two triggers

There are two ways a render starts.

**The initial render.** The app mounts: `createRoot(container).render(<App />)`. React renders the whole tree once and commits it.

**An update.** Something schedules a render on a fiber. In practice that is a state update, a context change, or a parent that rendered again.

```jsx
setCount(count + 1);          // schedules a render of this component
```

A parent rendering means React asks the child to render too, because the child's output may depend on something the parent passed. The props may be identical and the render still happens. `memo` is the escape hatch that lets React skip that work when the props are the same.

### What a render is not

What a render is not: a DOM write. Rendering produces the element tree and the diff. Writing to the DOM happens in the commit phase, and only for what changed. That separation is why a render can happen and produce zero DOM work, and why React can render a component twice in development with no visible effect.

**Sources:** [react.dev - Render and Commit](https://react.dev/learn/render-and-commit), [react.dev - State as a Snapshot](https://react.dev/learn/state-as-a-snapshot), [react.dev - Queueing a Series of State Updates](https://react.dev/learn/queueing-a-series-of-state-updates)

---

## 10. Reconciliation and the fiber tree

A new element tree arrives. React has the old fiber tree from the last render, the **current fiber tree**. **Reconciliation** is the comparison between them, and **diffing** is the name of the comparison itself.

The output is a second fiber tree, the **work in progress** tree. It is built from the current tree, node by node, with two additions:

- **flags** on each fiber that needs a DOM change: placement, update, deletion
- a **deletion list** of the fibers that are going away

When the work in progress tree is complete, React commits it: the flagged changes are applied to the DOM, and the work in progress tree becomes the current tree. The old tree is kept as the `alternate`, which is what makes the next diff cheap.

Reconciliation exists for one reason: to make the DOM writes match what actually changed. Without it, every render would rebuild the page.

### The Stack Reconciler, and why fiber exists

The first reconciler is called the **Stack Reconciler**, because it used the call stack. It walked the element tree by calling itself on each child, all the way down, in one pass.

That works, and it has one fatal property: it cannot stop. Once the walk starts, the call stack is full of frames that have to return before anything else runs. The browser cannot paint, and a keystroke waits until the whole tree is done. On a small page nobody notices. On a large one the typing lags, and the lag gets worse as the tree grows.

The fix was to make the walk resumable. A **linked list** can do that: each node knows its child, its sibling, and its parent, so the next unit of work can always be computed from the current node, and the loop can stop between any two nodes.

```js
next = current.child || current.sibling || climb(current);
```

React keeps a pointer to the next unit of work, processes units until its time slice runs out (the scheduler's default slice is 5 ms), and returns to the browser. The next slice resumes from the pointer.

```
2 slice 1: App > Header
2 slice 2: h1 > nav
2 slice 3: Main > p
2 slice 4: p
3 call stack between slices: 0
```

Four slices, one tree, and an empty stack between them. That is the whole point of fiber.

### The fiber node

A fiber is one node in that linked list, and it is where a component's life is stored.

```js
{
  type,          // the component or host tag
  key,
  stateNode,     // the host DOM node, or the class instance
  return,        // the parent fiber
  child,         // the first child fiber
  sibling,       // the next sibling fiber
  memoizedState, // for a function component: the first hook
  updateQueue,   // queued state updates
  flags,         // what the commit phase has to do
  deletions,     // children to remove
  alternate,     // the other tree: current or work in progress
}
```

The component function is called inside the fiber, not inside the element. The element only holds the type and the props. That is the difference that makes pausing possible: the call happens where React controls the loop, not where a recursive walk would have gone three levels deep.

The fiber tree is also the component's memory. It survives between renders, so a component that renders again finds its state where it left it. The name is a metaphor: one strand of work, small enough to be interleaved with other strands.

### The Symbol behind `$$typeof`

Every element carries `$$typeof`, and its value is a symbol:

```js
Symbol.for('react.transitional.element')
```

It is a security check, and the attack it stops is real. If you render an element that came from a server as JSON, that JSON could claim to be a React element with `props.children` full of dangerous HTML. React would render it as trusted markup.

A symbol cannot survive JSON. `JSON.stringify` drops it, and `JSON.parse` has no syntax for it, so a forged object can never carry the real value. React checks `typeof element.$$typeof === 'symbol'` and rejects anything that fails.

```
3 typeof $$typeof: symbol
```

**Sources:** [react.dev - Render and Commit](https://react.dev/learn/render-and-commit), [React source - ReactFiber.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiber.js), [React source - ReactFiberWorkLoop.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberWorkLoop.js), [React source - Scheduler.js](https://github.com/facebook/react/blob/main/packages/scheduler/src/forks/Scheduler.js), [React source - ReactSymbols.js](https://github.com/facebook/react/blob/main/packages/shared/ReactSymbols.js), [Legacy docs - Reconciliation](https://legacy.reactjs.org/docs/reconciliation.html)

---

## 11. Hooks

### What a hook is

A hook is a function that reaches into React's internals and reserves a slot in the current fiber.

The analogy that makes it click: to get something from the bottom of the sea you can send a diver, suit him up, and bring him back. Or you can lower a hook on a line and pull up what you need. The hook is the second one. You do not build the machinery, you call a function and get a value that React keeps for you.

```jsx
const [count, setCount] = useState(0);
```

Before hooks, the same thing needed a class: `extends React.Component`, a constructor, and `this.state`. Hooks give a function component a way to reserve state without any of that.

Every fiber has its own hook list. That is why two instances of the same component do not share state.

### The hook list is a linked list

The first hook is stored at `fiber.memoizedState`. The second is at `memoizedState.next`. The third is at `memoizedState.next.next`.

```
1 first hook: ahmed
2 second hook: 18
3 third hook: false
4 fourth hook: null
```

The position in the code is the address. There is no name and no key. On each render React walks the chain from the head and hands out one slot per hook call, in the order the calls happen. If the order changes, the values go to the wrong calls.

### Why not a key, why not an array

A key would mean giving every hook a name, and then every hook needs one. Custom hooks make that unworkable: the same custom hook used in two places would produce the same keys, and the two would collide. Give each call site a different key and the keys become a naming problem with no right answer, and a new source of bugs.

Checking the call site automatically is not a way out either. A stack trace only exists once something has thrown, so there is nothing to read during a normal render. Building a map of call sites would mean parsing source maps on every render, which is a lot of work for a lookup that a pointer already does.

An array would work, and it is the obvious choice. It is still worse here. Hooks do not need random access: nobody asks for the seventh hook by index. An array also resizes and reallocates as it grows, and the growth is the normal case, not the exception. A linked list allocates one small node per hook and never moves anything.

React is built on linked lists anyway, so a hook list is the same shape as the tree it lives in, and linking it to the current fiber costs nothing.

### The call site, and what a stack trace actually is

A **call site** is the exact place where a function was called: file, line, and column. Not where the function is defined, where the call is. For a hook, it is the line in your component that called it.

A **stack trace** is a snapshot of the frames that were on the call stack at the moment it was captured, ordered from the frame that was actually running at the top, down to the frame that started the chain.

A frame is one activation record: the function, its arguments and locals, and the return address it goes back to. The stack is the chain of those records, and a trace is a photograph of the chain at one instant.

Two things follow, and both matter for the argument above.

**It is captured, not observed.** A trace exists because something constructed an `Error` or threw one. V8 builds it lazily: the frames are recorded when the `Error` is created, and the string is formatted when you read `.stack`. `Error.stackTraceLimit` decides how many frames are kept, and the default is small. During a normal render nothing has thrown, so there is no stack to read. That is the whole reason React cannot ask the runtime where a hook was called from, and why the call site has to be a position in a list instead.

**It separates where from why.** The top frame is where it broke. The last frame is where the chain started. The root cause is usually the frame just above the throw, the one that handed in the value that could not work. Reading the top frame and stopping there is how people end up fixing the symptom.

With **source maps** the trace points back at the code you wrote. A bundled or minified file carries a `//# sourceMappingURL` comment, browser devtools apply it automatically, and Node applies it when you pass `--enable-source-maps`. Without the map you get a position in the build output, which is why the same error looks meaningless in production and obvious in development.

React's own warnings are a second and different trace. A **component stack** is not a JavaScript stack: React records the owner fiber chain while it renders and prints that, so the frames are components instead of functions. When a warning shows a component name and a position, that is the fiber chain, and it is the reason a warning can name your component even when the throw happened inside React's own code.

### Rules of Hooks and the `if` bug

Because the address is the position, the number and order of hooks has to be identical on every render. That is the whole of the Rules of Hooks:

- call hooks at the top level of a component or a custom hook
- never inside a condition, a loop, or a nested function
- only from React functions

Break it and the slots shift:

```jsx
function Form({ showAge }) {
  const [name] = useState('ahmed');
  if (showAge) {
    const [age] = useState(18);
  }
  const [seen] = useState(false);
}
```

First render, `showAge` is true: three hooks, three slots. Second render, `showAge` is false: two hooks, so `seen` reads slot two, which still holds `18`.

```
6 slots read on the second render: ["ahmed",18]
6 seen should be false, got: 18
6 error: Rendered fewer hooks than expected
```

A boolean that should be `false` is `18`, and React reports the mismatch after the fact. This is why the rule is not a style preference. The list has no names, so the only thing keeping the values straight is that the calls happen in the same order every time.

**Sources:** [react.dev - Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks), [react.dev - useState](https://react.dev/reference/react/useState), [React source - ReactFiberHooks.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberHooks.js), [Legacy docs - Rules of Hooks](https://legacy.reactjs.org/docs/hooks-rules.html), [MDN - Error.prototype.stack](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/stack), [MDN - Call stack](https://developer.mozilla.org/en-US/docs/Glossary/Call_stack), [V8 - Stack trace API](https://v8.dev/docs/stack-trace-api), [Node - --enable-source-maps](https://nodejs.org/api/cli.html#--enable-source-maps), [TC39 - Source map format](https://tc39.es/ecma426/)

---

## 12. Component composition and children

### Two options for a component that shows someone else's markup

A component that needs to show something it did not create has two options. It can accept the data and build the markup itself, or it can accept the markup.

The first one leads to **prop drilling**: a value is passed down through three components that do not use it, only so the fourth one can. Every layer has to know about a prop it has no interest in.

The second one is **composition**. React gives every component a `children` prop, and whatever you put between the tags arrives in it.

```jsx
function Card({ title, children }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

<Card title="Profile">
  <Avatar user={user} />
  <p>{user.bio}</p>
</Card>
```

`Card` does not know what an avatar is, and it does not need to. It owns the frame, the caller owns the contents, and nothing is passed through layers that do not use it.

`children` is not a special mechanism. It is a prop, and it arrives in the props object like any other. In the element it is `props.children`, and it can be a single element, an array, a string, or nothing.

Composition is also how `StrictMode` works, and how context providers wrap an app. The wrapper renders `children` and adds behaviour around it.

**Sources:** [react.dev - Passing Props to a Component](https://react.dev/learn/passing-props-to-a-component), [react.dev - Children](https://react.dev/reference/react/Children), [react.dev - Passing Data Deeply with Context](https://react.dev/learn/passing-data-deeply-with-context)

---

## 13. Render phase and commit phase

### The two phases

A render is two phases, and the split explains most of React's behaviour.

**The render phase** builds the work in progress tree. It calls components, collects their elements, compares them with the current tree, and marks what changed. It writes nothing to the DOM. It can be paused, resumed, thrown away, or run twice.

**The commit phase** applies the result. It walks the flagged fibers, inserts, updates and deletes DOM nodes, attaches refs, and runs layout effects. It is synchronous and it is not interrupted, because a half-applied commit is a broken screen.

### Why the split exists

React's core does not touch the DOM at all. It produces the work in progress tree and hands it to a **renderer**: `react-dom` for the browser, `react-native` for native views, another renderer for another host. That is why the same component code runs on the web and on mobile. The render phase is shared; the commit phase belongs to the renderer.

When the docs say "render", they mean the render phase. When programmers say "render", they usually mean both phases plus the paint. The difference matters when you are reasoning about why a component ran twice and the DOM did not change.

### The diffing law

Comparing two trees naively is expensive. The general problem is on the order of n cubed, because every node in one tree could match any node in the other. React does not solve that problem. It uses heuristics that make it linear, and the heuristics are the law:

- **type**: a different type means a different component, so the old subtree is discarded and a new one is built
- **position**: children are matched by index when there is no key, so a different position means a different instance
- **key**: a different key at the same position means a different instance

The first rule has a consequence worth stating on its own: change the parent and the whole subtree below it is rebuilt. Elements are nested, a component that returns other components owns everything under it, and a type change at the top throws all of it away.

If the type and the key match, the instance is reused, and only the props that changed are written.

```js
// 1 same element: reuse
// 2 className changed: update only: className
// 3 type changed: new instance: type changed
// 4 key changed: new instance: key changed
```

That is the whole optimisation: three comparisons per node instead of a search. It is why React can go from a cubic diff to a linear one, and it is why the rules feel arbitrary until you see what they are buying. Said the way it actually lands: this is what takes a render from a billion operations down to a thousand.

**Sources:** [react.dev - Render and Commit](https://react.dev/learn/render-and-commit), [Legacy docs - Reconciliation](https://legacy.reactjs.org/docs/reconciliation.html), [React source - ReactFiberBeginWork.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberBeginWork.js), [React source - ReactFiberCommitWork.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberCommitWork.js)

---

## 14. State management

### The decision tree

Three questions, in order.

**Does the value change over time?** If not, it is a `const`. A value computed from props, a constant, a formatter: none of these need state.

**Does changing it affect the UI?** If not, `useRef`. A timer id, a DOM node, a counter used in a callback: they need to survive renders, and nothing on screen depends on them. If yes, `useState`. That is the normal case, and it is the only one that schedules a render.

**Where does it live?** In the component that uses it, if only that component needs it. Lifted to the parent, if a sibling or a child needs it. In context, if it is needed across the app and passing it down would mean drilling through layers that do not care.

```jsx
const total = items.length;                  // never changes by itself: const
const timer = useRef(null);                  // changes, not on screen: ref
const [open, setOpen] = useState(false);     // changes, on screen: state
```

Context is not a state manager. It is a way to pass a value down without props. The state still lives in a component, and that component still owns the updates.

### updateQueue and batching

Every `setState` call pushes an update onto the hook's queue. The queue is drained by one render, in order.

```js
// 1 queued: 3
// 1 after one render: 3 | renders: 1
// 2 after three renders: 3 | renders: 3
```

Three updates, one render. Without the queue, each call would render the tree again, and three calls in a row would be three full renders for one visible change.

The order matters, and it explains the classic bug:

```js
// 3 queue result: 12 | renders: 1
// 4 last value wins: 7 | renders: 1
```

A functional update reads the value the previous update left, so `5`, then `+1`, then `*2` gives `12`. A plain value does not read anything, so three plain updates leave the last one, `7`. That is why a value derived from the previous one has to be written as a function.

### Why the queue exists at all

`setCount(1)` does not make `count` equal to `1`. `count` is a `const` from this render, and it keeps its value for the whole function, however many times you call the setter.

That is deliberate, and it is the reason the queue exists. If the setter changed the variable in the middle of the function, every line after it would read a different value than the JSX the function had already built, and one render would come out half one state and half another. Nothing could say which value the output belongs to.

So React does not change the value. It records the update in the hook's queue and returns. The function finishes on one snapshot, the queue is drained, and the component runs again with the new value.

The shape of it: **the value you read in a render is fixed for that render, and every update is a request for the next one.**

### Why `count + 1` three times only adds one

Which explains the bug everyone hits once:

```js
setCount(count + 1);   // 0 + 1 = 1
setCount(count + 1);   // 0 + 1 = 1, count is still 0
setCount(count + 1);   // 0 + 1 = 1
// result: 1, not 3
```

Three queue entries, each holding the number `1`. The queue is drained in order and the last plain value wins, so the answer is `1`.

The functional form puts a function in the queue instead of a number, and a function is applied to whatever the previous entry left:

```js
setCount((c) => c + 1);   // 0 -> 1
setCount((c) => c + 1);   // 1 -> 2
setCount((c) => c + 1);   // 2 -> 3
// result: 3
```

The rule in one line: **if the next value depends on the previous one, pass a function. If it does not, a value is fine.**

And the order is the order of the queue, so `+1` then `*2` is `2`, while `*2` then `+1` is `1`.

### Props as a public API

Treat a component's props as its public API, because that is what they are. A component is reusable, so a different set of props is a different output. The props are the contract, and everything else is private.

That leads to a useful split:

- **stateful components** hold state and logic. They are the ones that decide.
- **presentational components** take props and return JSX. They render what they are given.
- **structural components** are the layout: `App`, a page shell, a layout wrapper. They hold the shape of the app and are not reused inside it.

Fewer stateful components and more presentational ones is the healthier direction. Logic in one place is easier to debug, easier to test, and easier to change than logic spread across twenty components that each know a little. A presentational component that only reads props cannot develop a state bug, because it has no state.

**Sources:** [react.dev - Managing State](https://react.dev/learn/managing-state), [react.dev - useState](https://react.dev/reference/react/useState), [react.dev - useRef](https://react.dev/reference/react/useRef), [react.dev - useContext](https://react.dev/reference/react/useContext), [react.dev - Sharing State Between Components](https://react.dev/learn/sharing-state-between-components)

---

## 15. Errors and Error Boundary

### What happens when a component throws

A component throws during render. What happens next is deliberate.

React throws away the work in progress tree. The commit phase never runs, so nothing is written to the DOM, and the screen keeps the last state that rendered successfully. That is the best behaviour available: a commit is not atomic across a tree, so a partial commit would leave half the screen updated and half of it old.

```js
// 1 error: Broken failed
// 1 screen after the failed render: last good screen
```

### What an Error Boundary catches

If nothing catches the error, React unmounts the whole tree. Since React 16 an uncaught error during rendering does not leave a broken tree mounted; it removes it.

```
3 screen with no boundary: ""
```

An **Error Boundary** is the thing that catches it. It is a component that implements `static getDerivedStateFromError` (to render a fallback) and usually `componentDidCatch` (to log). It catches errors thrown while rendering its children, in lifecycle methods, and in constructors.

```jsx
class Boundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error, info) { report(error, info); }
  render() { return this.state.failed ? <p>Something broke.</p> : this.props.children; }
}
```

It does not catch everything, and the list matters:

- errors in event handlers
- errors in asynchronous code, like a `setTimeout` or a promise
- errors during server rendering
- errors thrown in the boundary itself

The reason is that those are not render errors. An event handler runs after the commit, in its own call stack, and React has nothing to roll back. A promise rejection has no render to abort. The boundary only works where React controls the render.

```
4 event handler error: click failed
4 boundary caught it: false
```

**Sources:** [react.dev - Component](https://react.dev/reference/react/Component), [React blog - Error Handling in React 16](https://legacy.reactjs.org/blog/2017/07/26/error-handling-in-react-16.html)

---

## 16. Why keys are needed in list rendering

### The bug, with no keys

Five identical components in a row have the same type and the same position. Without keys, React matches them by index, and that is correct as long as the list never changes.

An array changes. It is data, it lives in state, and it gets items added, removed and reordered. When it does, index matching reuses the component at a position with another item's props, and the state that belonged to the old item stays where it was.

```js
// 1 without keys: Mona: false | Ahmed: true
// 2 with keys: Mona: true | Ahmed: false
```

The first line is the bug. Mona is checked in the data, but the checkbox state stayed at position 0, so Mona shows `false` and Ahmed shows `true`. The second line is the same reorder with a key per item: the state followed the item, which is what a user expects.

Static JSX does not have this problem. Positions in JSX are fixed by the code you wrote, so a component cannot move to a different index between renders. That is why `<Header /><Main />` needs no keys and a `.map()` over an array does.

A key only works inside one parent. Move an element to a different parent and its position changes, so React builds a new instance even when the key is the same, and the state that was in it is gone.

```js
// 3 before: 0:a, 1:b, 2:c
// 3 after an insert: 0:x, 1:a, 2:b, 3:c
// 4 items whose index changed: a, b, c
```

One insert at the front moved every item. A key is how React is told that the thing at index 1 is still `a`, even though its index changed.

Use a stable id from the data. Using the array index as the key is the same as having no key, because the index is exactly the thing that changes.

**Sources:** [react.dev - Rendering Lists](https://react.dev/learn/rendering-lists), [react.dev - Preserving and Resetting State](https://react.dev/learn/preserving-and-resetting-state)

---

## 17. `useEffect` and the dependency array

An effect is not a lifecycle hook. It is a way to **synchronize a component with something outside React**: a subscription, a timer, the DOM, a socket, a request. That is the whole purpose, and the dependency array is how the synchronization stays correct.

### Why it runs after the commit, never during render

Two reasons, and both are hard rules.

Render must be pure. An effect is a side effect by definition, so it cannot happen there.

And at render time the DOM does not exist yet. There is nothing to synchronize with until the commit has written the nodes.

So React collects the effects during the render phase and runs them after the commit, when the tree on screen matches the tree in memory.

### The array decides when it runs again

No array means no condition: the effect runs after every render. An empty array means no dependencies: it runs after the first render and never again. An array with values means the effect runs after the first render, and after any later render where one of those values changed.

The comparison is `Object.is`, entry by entry, in order.

```js
function sameDeps(prev, next) {
  if (prev.length !== next.length) return false;
  return prev.every((v, i) => Object.is(v, next[i]));
}
```

Three consequences fall straight out of that, and between them they explain most effect bugs:

- a new object or array literal in the array is a new value on every render, so the effect runs on every render
- `0` and `-0` are different values, so they trigger a run
- `NaN` and `NaN` are the same value, so they do not

### Cleanup

An effect can return a function. React calls it before the next run of the same effect, and once more on unmount. That is where a subscription is removed, a timer is cleared, and a request is cancelled. Without it, every run leaves the previous one alive.

The rule that follows: whatever the effect started, the cleanup ends.

### The mistake the array invites

The array is not a list of things the effect uses. It is the list of things the effect **depends on**, which is the values it reads from the component. Leaving one out does not make the effect run less, it makes it read a stale value from the render it last ran in. That is the same stale closure from §13, in a different place.

**Sources:** [react.dev - useEffect](https://react.dev/reference/react/useEffect), [react.dev - Synchronizing with Effects](https://react.dev/learn/synchronizing-with-effects), [react.dev - Removing Effect Dependencies](https://react.dev/learn/removing-effect-dependencies)

---

## 18. Synthetic events

React does not put a listener on every element. It puts **one listener per event type on the root container**, and works out which component the event belongs to when it fires.

### Why not one listener per element

Three reasons, and the first one is enough on its own.

A page with thousands of nodes would mean thousands of listeners. Every re-render that replaces a node would mean removing a listener and adding another. And the browser differences would have to be handled at every call site instead of once.

### Why capture and bubbling exist

It started as a disagreement between two browsers.

Netscape Navigator said the event should travel **down**: from the document to the element that was clicked. Internet Explorer said it should travel **up**: from the element that was clicked back to the document. Each shipped only its own model, so the same page behaved differently in each browser.

The standard kept both and fixed an order:

1. **capture**: from the root down to the target
2. **target**: the node itself
3. **bubble**: from the target back up to the root

The bubble is the default, because the element that was actually clicked should hear about it before its ancestors do. `addEventListener(type, fn, true)` opts a listener into the capture phase instead.

React runs both. It captures down to the target, and at the target it steps from the DOM node into the fiber, then walks back up the fiber tree collecting the handlers registered for that event type. The event the handler receives is wrapped, so the browser differences are normalized in one place instead of at every call site.

### What happens when you click

1. The browser fires the native event on the target.
2. It bubbles to the root container, where React's single listener sits.
3. React reads the target and finds the nearest fiber.
4. It walks the fiber path and collects the handlers registered for that event type.
5. It calls them in order, target first, then up.
6. Each handler receives a **SyntheticEvent**: a wrapper with the same shape on every browser.

```js
function dispatch(target, type) {
  const path = [];
  for (let node = target; node; node = node.parent) path.push(node);
  return path.filter(node => node.handlers[type]).map(node => node.handlers[type]());
}
```

Four elements, two listeners on the root, and a click on the deepest node still runs three handlers in the right order. That is the whole trick: the listeners stay where they are, and the path is worked out per event.

### Where the listener sits changed in React 17

Before React 17 the listeners were attached to `document`. Since React 17 they are attached to the root container you hand to `createRoot`. Two React apps on one page no longer share a listener, and stopping propagation in one no longer reaches the other.

**Sources:** [Legacy docs - SyntheticEvent](https://legacy.reactjs.org/docs/events.html), [React 17 release candidate - changes to event delegation](https://legacy.reactjs.org/blog/2020/08/10/react-v17-rc.html)

---

## 19. Server Components, and how they differ from SSR

SSR and Server Components are not two names for one thing, and the difference is one sentence: **with SSR the same component runs twice, on the server and then in the browser; with Server Components it runs once, on the server, and never ships.**

### SSR: the same component, twice

Server-side rendering turns your components into HTML on the server. The browser gets that HTML and paints it before any JavaScript arrives. Then the **same** components are downloaded and run again in the browser to attach the handlers. That second run is hydration.

The client still receives every component in the tree, plus their imports. The bundle is the same size it would have been without SSR. What SSR buys is a first paint and something for a crawler to read, not a smaller download.

### Server Components: the component never leaves the server

A Server Component runs on the server and only there. Its code is not in the client bundle at all, and neither is anything it imports. What travels to the browser is not the component and not HTML: it is a serialized description of the output, the **RSC payload**, which the client uses to build the same tree.

That is the whole point, and it is measurable: a heavy dependency imported by a Server Component costs the client nothing, because the client never sees the import.

### Data, and the security reason behind it

A Server Component can read the database, the file system, or an internal service directly. No endpoint, no fetch, no key in the browser. The code runs where the data already is.

A client-side `fetch` is a public request to a public endpoint. Whatever that endpoint returns is visible to anyone who opens the network tab, and any key used to call it is shipped to the browser. That is not a bug in fetch, it is what "running in the user's browser" means. Server-only code keeps the credential on the side that the user does not control.

### The boundary

```jsx
// app/page.jsx        a Server Component by default
import { db } from './db';
import LikeButton from './LikeButton';   // a Client Component

export default async function Page() {
  const posts = await db.post.findMany();  // runs on the server only
  return posts.map(p => <article key={p.id}>{p.title}<LikeButton id={p.id} /></article>);
}
```

```jsx
// app/LikeButton.jsx
'use client';                              // this one ships to the browser
import { useState } from 'react';

export default function LikeButton({ id }) {
  const [liked, setLiked] = useState(false);
  return <button onClick={() => setLiked(!liked)}>{liked ? 'liked' : 'like'}</button>;
}
```

The rules at the boundary:

- a Server Component cannot use state, effects, or any hook, because there is no re-render and no browser
- a Client Component is marked with `'use client'`, and it is the only kind that ships
- props crossing from server to client must be serializable: no functions, no class instances, no DOM nodes
- a Client Component cannot import a Server Component, but it can receive one as `children`

### Which one to reach for

A Server Component is the default for anything that reads data and renders it. A Client Component is for anything that needs state, an event handler, an effect, or a browser API. In practice a page is mostly Server Components with small Client Components at the leaves, and the JS that ships is the size of the leaves.

SSR is still there and still useful: it gives the first HTML for the initial paint. The two are not alternatives. A Server Component renders on the server, its output goes into the HTML that SSR sends, and the client components in it hydrate as usual.

### Why it exists, in three reasons

**1. Less JavaScript to ship.** The component and everything it imports stay on the server. The browser receives the RSC payload, not the module, so a heavy dependency behind a Server Component costs the client nothing. This is the reason you can measure: the bundle gets smaller.

**2. A shorter path to the data.** The component runs where the data already is. No endpoint to call, no client round trip before the first meaningful render, no key in the browser. A client-side page has to arrive, run, fetch, wait, and render again. A Server Component has the data before it produces anything.

**3. Less to trust the browser with.** The credential, the internal service URL, and the query itself never leave the server. Not "hidden in the bundle", simply not in it.

One precision, because it gets blurred in a lot of writing: **the first paint is SSR's job, not the Server Component's.** A Server Component renders on the server, and SSR is what turns that tree into HTML the browser can paint before any JavaScript arrives. What the Server Component adds on top is that its own JS is never in the bundle at all, so there is less to download, parse, and hydrate before the page becomes interactive. A smaller bundle and faster interaction are the same fact from two sides. A faster first paint is SSR.

**Sources:** [react.dev - Server Components](https://react.dev/reference/rsc/server-components), [react.dev - `'use client'`](https://react.dev/reference/rsc/use-client), [react.dev - Server Functions](https://react.dev/reference/rsc/server-functions), [react.dev - React 19](https://react.dev/blog/2024/12/05/react-19)

---

## 20. `useRef`: a value that survives renders without scheduling one

### The problem it solves

Every render runs your component function again from the top. Every variable declared inside it is created again, and whatever you put there last time is gone.

```jsx
function Timer() {
  let timerId = null;   // a brand new null on every render
  // ...
}
```

The value is not the problem. The lifetime is. You need something that outlives the render without being part of what the render produces.

### Why state is the wrong answer

`useState` also survives renders, but it survives by asking for another one. If what you are storing has nothing to do with the screen, you are paying for renders you do not need, and if you write it from an effect you get the loop everyone has written once:

```
render -> effect runs -> setState -> render -> effect runs -> ...
```

The fix is not a guard around the effect. It is the right tool: a value the screen does not depend on.

### What `useRef` returns

`useRef(initial)` returns one object, `{ current: initial }`, and React stores that object on the fiber's hook slot, the same slot list from §11. On the next render `useRef` hands you back the same object, so `.current` still holds what you left in it.

The box survives. The value inside it schedules nothing.

### Consequence 1: writing `.current` re-renders nothing

React does not read `.current` while it renders, so nothing about a write there can queue an update. That is not a side effect of the implementation, it is the definition of the tool: a ref is a value the render output does not depend on.

Which gives the whole rule in one line: **does the screen depend on it? state. does the work depend on it? ref.**

### Consequence 2: that is exactly what machinery needs

A timer id, an interval id, an abort controller, the DOM node itself, a "have I already sent this" flag, a counter read only inside a callback. All of them have to outlive the render, and none of them belongs in the markup.

### Consequence 3: reading or writing it during render is a bug

Render has to be pure (§5). Writing `.current` in the body changes a value on every render for a reason React cannot track, and reading it reads something that can change without React knowing. Both belong in effects and event handlers. React 19 warns when you write a ref during render, and the warning is worth taking seriously.

### Consequence 4: a ref is not reactive

Read `.current` in the render body and you get the value as it was at that moment. When it changes later there is no render, so the JSX you already produced stays as it was, showing the old value until something else happens to re-render the component.

This is the one that bites. `{ref.current}` printed in JSX looks exactly like state and behaves nothing like it.

### The DOM case, and why it lands on render versus commit

```jsx
const btn = useRef(null);
return <button ref={btn}>{label}</button>;
```

During the first render `.current` is `null`, because the button does not exist yet. React writes the node into the box during the **commit** phase (§13), at the moment it puts that node into the document.

That is why reading it in render gives `null` and reading it in an effect gives the node. Effects run after commit.

### Passing a ref down to a child

`ref` is not an ordinary prop. React reserves it. In React 18 and earlier a function component could not receive it at all, and you wrapped the child in `forwardRef` to opt in:

```jsx
const Input = forwardRef(function Input(props, ref) {
  return <input ref={ref} {...props} />;
});
```

In React 19 `ref` is a normal prop for function components, so new code does not need `forwardRef` for this.

When you do not want to hand out the whole node, `useImperativeHandle` lets the child expose a small API instead, such as `focus` and `scrollTo`, and keep everything else private.

### The fair question: why not a module variable?

Because a module variable is one box for the whole app. Two instances of the component write over each other and the last one rendered wins. A ref lives on the fiber, every instance has its own fiber, so every instance has its own box. The same reason two instances of a component do not share state (§11).

Run `node 16-useref/index.js` to watch the box survive while the render count stays where it is.

**Sources:** [react.dev - useRef](https://react.dev/reference/react/useRef), [react.dev - Referencing Values with Refs](https://react.dev/learn/referencing-values-with-refs), [react.dev - Manipulating the DOM with Refs](https://react.dev/learn/manipulating-the-dom-with-refs), [react.dev - forwardRef](https://react.dev/reference/react/forwardRef), [react.dev - useImperativeHandle](https://react.dev/reference/react/useImperativeHandle), [react.dev - React 19](https://react.dev/blog/2024/12/05/react-19)

---

## One answer, four consequences

Four things in this repo look like separate facts. They are one fact with four consequences, and once you see it the rest stops feeling arbitrary.

The fact: **React is a view layer, so it is a library and not a framework.**

A framework owns your app. It decides how you fetch, how you route, how you style, and it calls your code. A library is called by your code and does one job. React does one job: turn data into a description of the UI. Everything else, routing, data fetching, styling, is a package someone else wrote.

Now follow it out.

**One: React does not touch the DOM.** If React owned the browser, it could write DOM nodes directly. It does not, because the DOM is one host among several.

**Two: the output of a render is an element tree, not DOM nodes.** React has to describe the UI in a form any host can consume, so the output is plain objects. This is why the name "Virtual DOM" is the wrong one, and why this repo says element tree.

**Three: render and commit are split.** Building the description is host-independent, so it can be paused and thrown away. Applying it is host-specific, so it cannot. One pass cannot do both and still run on five hosts, which is why the phases were separated and the renderer owns the second one.

**Four: the same component code runs on the web and on mobile.** `<div>` and `<View>` come from the renderer, not from your component. Your component only ever produced objects.

So "why is there a Virtual DOM" and "why are render and commit separate" are the same question asked twice. The answer is the first line of this section.

---

## One render, start to finish

Everything above, in one line, in the order it happens. Follow it once, then go back to whichever link you want in detail.

**1. A trigger.** Something asks for a render: the first mount, or an update from `setState`, a context change, or a parent that rendered. -> [§9](#9-what-triggers-a-re-render)

**2. The queue.** Every `setState` pushes an update onto that hook's `updateQueue`. One render drains the queue, in order, which is what makes batching possible. -> [§14](#14-state-management)

**3. The new element tree.** React calls the component functions and collects what they return. This is the new tree, the one usually called the **new Virtual DOM**. The name is the wrong one for the reason in §8: at this point React does not know that a DOM exists. -> [§8](#8-from-jsx-to-the-screen)

**4. Reconciliation.** React walks the new tree against the **current fiber tree**, the one from the last render, node by node. The comparison itself is the **diffing**. -> [§10](#10-reconciliation-and-the-fiber-tree)

**5. The work in progress tree.** The walk produces a second fiber tree: what to keep, what to update, what to insert, what to delete, each marked with a flag, plus a deletion list. -> [§10](#10-reconciliation-and-the-fiber-tree)

**6. The commit phase.** React walks the flagged fibers and applies them: insert, update, delete, attach refs, run layout effects. Synchronous, not interrupted. -> [§13](#13-render-phase-and-commit-phase)

**7. The browser paint.** The DOM is different, so the browser paints. React's job ended at the previous step.

Two things to hold on to.

Steps 3 to 5 are the **render phase**. It writes nothing, so it can be paused, thrown away, or run twice. That is why `StrictMode` can double-invoke a component and the screen does not change.

Step 6 belongs to the **renderer**, not to React core. `react-dom` does it for the browser, `react-native` for native views. That is why the same component code runs on both.

And the whole chain exists to answer one question cheaply: what actually changed? Comparing two trees with no rules is on the order of n cubed, because any node could match any node. React replaces that search with three comparisons per node, and that is what takes a render from a billion operations down to a thousand.

---

## Quick questions

Short answers, each pointing at the section that goes into it.

- **Why does a component run twice in development?** `StrictMode` checks that it is pure. -> [§3](#3-strictmode)
- **Why can't I change props?** A writable prop is a second source of truth, and the object is shared with the parent. -> [§6](#6-one-way-data-flow-and-why-props-are-read-only)
- **Why does a child get an instance when used as a tag?** The tag becomes an element with the function as its `type`, so React creates a fiber for it. -> [§7](#7-component-and-component-instance)
- **Why not call a component as a function?** Its hooks land on the parent's fiber, and the hook order changes. -> [§7](#7-component-and-component-instance)
- **`createElement` or a JSX call?** Same element. The automatic runtime passes two arguments and needs no React import. -> [§8](#8-from-jsx-to-the-screen)
- **Is it the Virtual DOM?** It is an element tree. React targets more than the DOM. -> [§8](#8-from-jsx-to-the-screen)
- **Why is the fiber tree pausable?** Child, sibling and parent pointers let React compute the next unit of work and stop between nodes. -> [§10](#10-reconciliation-and-the-fiber-tree)
- **Why is the hook list a linked list?** The order in the code is the address, and a list needs no names and no resizing. -> [§11](#11-hooks)
- **Why does `count + 1` three times only add one?** Every line reads the same snapshot of the render, so the queue holds `1, 1, 1` and the last plain value wins. -> [§14](#14-state-management)
- **Why do Server Components exist?** Less JS shipped, data read where it already lives, credentials that never reach the browser. The first paint is still SSR's job. -> [§19](#19-server-components-and-how-they-differ-from-ssr)
- **Why do hooks break inside an `if`?** The slots shift, so a value is read by the wrong hook. -> [§11](#11-hooks)
- **What does an Error Boundary catch?** Render errors in its children. Not event handlers, not promises, not itself. -> [§15](#15-errors-and-error-boundary)
- **Why do lists need keys?** An array changes, and the index is not an identity. -> [§16](#16-why-keys-are-needed-in-list-rendering)
- **Why does a ref keep its value between renders?** `useRef` hands back the same object every time, and React keeps it on the hook slot. -> [§20](#20-useref-a-value-that-survives-renders-without-scheduling-one)
- **Why does changing a ref not update the screen?** React never reads `.current` while rendering, so a write queues no update. -> [§20](#20-useref-a-value-that-survives-renders-without-scheduling-one)

---

## Run the demos

Every folder holds an `index.js` that prints the proof, an `output.txt` with the real output, and a `README.md` with the question and the answer.

```
node 01-ssr-and-spa/index.js
node 02-components-and-jsx/index.js
node 03-create-element-vs-jsx-call/index.js
node 04-strict-mode/index.js
node 05-props-and-purity/index.js
node 06-lifting-state/index.js
node 07-component-instance/index.js
node 08-fiber-work-loop/index.js
node 09-diffing/index.js
node 10-hooks-linked-list/index.js
node 11-batching/index.js
node 12-keys-in-lists/index.js
node 13-error-boundary/index.js
node 14-effect-deps/index.js
node 15-synthetic-events/index.js
node 16-useref/index.js
```

No install, no dependencies, Node 18 or newer.

## Resources

Every section ends with its own sources, and every demo folder carries the same references, so a claim can be checked from wherever you are reading. Nothing here is stated without one.

### React documentation

- [react.dev - Learn React](https://react.dev/learn)
- [react.dev - Your First Component](https://react.dev/learn/your-first-component)
- [react.dev - Writing Markup with JSX](https://react.dev/learn/writing-markup-with-jsx)
- [react.dev - Passing Props to a Component](https://react.dev/learn/passing-props-to-a-component)
- [react.dev - Keeping Components Pure](https://react.dev/learn/keeping-components-pure)
- [react.dev - State: A Component's Memory](https://react.dev/learn/state-a-components-memory)
- [react.dev - Sharing State Between Components](https://react.dev/learn/sharing-state-between-components)
- [react.dev - Render and Commit](https://react.dev/learn/render-and-commit)
- [react.dev - Preserving and Resetting State](https://react.dev/learn/preserving-and-resetting-state)
- [react.dev - Rendering Lists](https://react.dev/learn/rendering-lists)
- [react.dev - Managing State](https://react.dev/learn/managing-state)
- [react.dev - Referencing Values with Refs](https://react.dev/learn/referencing-values-with-refs)
- [react.dev - Manipulating the DOM with Refs](https://react.dev/learn/manipulating-the-dom-with-refs)
- [react.dev - Synchronizing with Effects](https://react.dev/learn/synchronizing-with-effects)
- [react.dev - Removing Effect Dependencies](https://react.dev/learn/removing-effect-dependencies)

### React API reference and release notes

- [react.dev - StrictMode](https://react.dev/reference/react/StrictMode)
- [react.dev - createElement](https://react.dev/reference/react/createElement)
- [react.dev - useState](https://react.dev/reference/react/useState)
- [react.dev - useRef](https://react.dev/reference/react/useRef)
- [react.dev - forwardRef](https://react.dev/reference/react/forwardRef)
- [react.dev - useImperativeHandle](https://react.dev/reference/react/useImperativeHandle)
- [react.dev - useContext](https://react.dev/reference/react/useContext)
- [react.dev - Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks)
- [react.dev - Component](https://react.dev/reference/react/Component)
- [react.dev - Children](https://react.dev/reference/react/Children)
- [react.dev - Server Components](https://react.dev/reference/rsc/server-components)
- [react.dev - React 19](https://react.dev/blog/2024/12/05/react-19)
- [react.dev - useEffect](https://react.dev/reference/react/useEffect)
- [react.dev - use client](https://react.dev/reference/rsc/use-client)
- [react.dev - Server Functions](https://react.dev/reference/rsc/server-functions)

### React source code

- [React source - ReactJSXElement.js](https://github.com/facebook/react/blob/main/packages/react/src/jsx/ReactJSXElement.js)
- [React source - ReactSymbols.js](https://github.com/facebook/react/blob/main/packages/shared/ReactSymbols.js)
- [React source - ReactFiber.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiber.js)
- [React source - ReactFiberHooks.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberHooks.js)
- [React source - ReactChildFiber.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactChildFiber.js)
- [React source - ReactFiberBeginWork.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberBeginWork.js)
- [React source - ReactFiberCommitWork.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberCommitWork.js)
- [React source - ReactFiberWorkLoop.js](https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberWorkLoop.js)
- [React source - Scheduler.js](https://github.com/facebook/react/blob/main/packages/scheduler/src/forks/Scheduler.js)

### Legacy React docs and blog

- [React blog - Introducing the New JSX Transform](https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html)
- [React blog - Error Handling in React 16](https://legacy.reactjs.org/blog/2017/07/26/error-handling-in-react-16.html)
- [Legacy docs - Reconciliation](https://legacy.reactjs.org/docs/reconciliation.html)
- [Legacy docs - SyntheticEvent](https://legacy.reactjs.org/docs/events.html)
- [React 17 - changes to event delegation](https://legacy.reactjs.org/blog/2020/08/10/react-v17-rc.html)

### MDN

- [MDN - JavaScript data structures](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Data_structures)
- [MDN - SSR](https://developer.mozilla.org/en-US/docs/Glossary/SSR)
- [MDN - SPA](https://developer.mozilla.org/en-US/docs/Glossary/SPA)
- [MDN - Event bubbling and capture](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Event_bubbling)
- [MDN - Error.prototype.stack](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/stack)
- [MDN - Call stack](https://developer.mozilla.org/en-US/docs/Glossary/Call_stack)

### JavaScript engine, Node and tooling

- [V8 - Stack trace API](https://v8.dev/docs/stack-trace-api)
- [Node - --enable-source-maps](https://nodejs.org/api/cli.html#--enable-source-maps)
- [TC39 - Source map format](https://tc39.es/ecma426/)

### Tooling

- [Babel - transform-react-jsx](https://babeljs.io/docs/babel-plugin-transform-react-jsx)
- [hyperscript](https://github.com/hyperhype/hyperscript)

### Other frameworks

- [Angular](https://angular.dev/)
