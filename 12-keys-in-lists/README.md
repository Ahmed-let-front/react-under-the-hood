# 12 - Why does a list need keys?

**Q:** Five identical components in a row have the same type and the same position. Why does an array of them need a key?

**A:** Because the array changes at runtime. React matches children by position, so when an item is inserted or removed, the component at a position is reused with another item's props while keeping the old state. A key says which item a position holds, so state follows the item.

**What the demo proves**
- Without keys, a reorder leaves each checked state at its old position.
- With keys, the same reorder keeps each state with its item.
- Inserting at the front changes the index of every item after it.
- Position 0 holds a different item with the same type and the same props shape.

**Run:** `node 12-keys-in-lists/index.js`

**Sources (same as §16):** [react.dev - Rendering Lists](https://react.dev/learn/rendering-lists), [react.dev - Preserving and Resetting State](https://react.dev/learn/preserving-and-resetting-state)
