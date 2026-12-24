# 01 - Where does the page come from: the server or the browser?

**Q:** Before React, how did a page get onto the screen, and what changed when JavaScript started building it?

**A:** Server-side rendering builds the HTML on the server and sends a document for each request. The browser parses it into DOM nodes, hydration attaches handlers, and the browser paints. An SPA skips the round trip: JavaScript builds the screen from state in the browser. The price is that the screen only changes when your code changes it, so the state and the UI can drift apart.

**What the demo proves**
- A server render is a string built from data, and hydration only attaches handlers to nodes that already exist.
- A client render copies state onto the screen once.
- Changing state does not change the screen on its own.
- One value is usually read by more than one node, so a manual patch has to be repeated everywhere.

**Run:** `node 01-ssr-and-spa/index.js`

**Sources (same as §1):** [react.dev - renderToString](https://react.dev/reference/react-dom/server/renderToString), [react.dev - hydrateRoot](https://react.dev/reference/react-dom/client/hydrateRoot), [react.dev - Server Components](https://react.dev/reference/rsc/server-components), [MDN - SSR](https://developer.mozilla.org/en-US/docs/Glossary/SSR), [MDN - SPA](https://developer.mozilla.org/en-US/docs/Glossary/SPA)
