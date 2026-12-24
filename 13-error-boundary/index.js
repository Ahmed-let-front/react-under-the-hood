'use strict';

// A render that throws never reaches the commit phase. That is why a boundary
// can keep the last good screen.

const dom = { text: 'last good screen' };

function renderPhase(tree) {
  const output = [];
  for (const node of tree) {
    if (node.throws) throw new Error(node.type + ' failed');
    output.push(node.type);
  }
  return output;
}

function commit(output) {
  dom.text = output.join(' + ');
}

// 1. A child throws during render, so nothing is committed.
const tree = [{ type: 'Header' }, { type: 'Broken', throws: true }, { type: 'Footer' }];
try {
  commit(renderPhase(tree));
} catch (err) {
  console.log('1 error:', err.message);
}
console.log('1 screen after the failed render:', dom.text);

// 2. A boundary catches it and commits a fallback instead.
function renderWithBoundary(tree) {
  try {
    return { ok: true, output: renderPhase(tree) };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}
const result = renderWithBoundary(tree);
commit(result.ok ? result.output : ['ErrorBoundary fallback']);
console.log('2 screen with a boundary:', dom.text);

// 3. No boundary anywhere: the tree is unmounted.
function renderRoot(tree) {
  try {
    commit(renderPhase(tree));
  } catch (err) {
    dom.text = '';
  }
}
renderRoot(tree);
console.log('3 screen with no boundary:', JSON.stringify(dom.text));

// 4. A boundary does not catch an event handler.
function onClick() {
  throw new Error('click failed');
}
try {
  onClick();
} catch (err) {
  console.log('4 event handler error:', err.message);
}
console.log('4 boundary caught it:', false);
