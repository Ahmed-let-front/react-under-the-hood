# 15 - One listener, or one per element?

**Q:** React gives every element an `onClick`. Is there a listener on every element?

**A:** No. React attaches one listener per event type to the root container, and works out the path when the event fires.

**What the demo proves**
- Four elements in the tree, and only two listeners on the root, one per event type.
- A click on the deepest node bubbles to the root and dispatches three handlers, target first, then up.
- Adding an element adds no listener, because the listener was never on the element.

**Run:** `node 15-synthetic-events/index.js`

**Sources (same as §18):** [Legacy docs - SyntheticEvent](https://legacy.reactjs.org/docs/events.html), [React 17 release candidate - changes to event delegation](https://legacy.reactjs.org/blog/2020/08/10/react-v17-rc.html)
