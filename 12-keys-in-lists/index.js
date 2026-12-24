'use strict';

// State is stored by position. Keys tell React which item sits at a position.

const rows = [{ id: 'a', name: 'Ahmed' }, { id: 'b', name: 'Mona' }];

// 1. Without keys, React matches by index.
const stateByIndex = [false, true];
const reordered = [rows[1], rows[0]];
console.log('1 without keys:', reordered.map((row, i) => row.name + ': ' + stateByIndex[i]).join(' | '));

// 2. With keys, state follows the item.
const stateById = { a: false, b: true };
console.log('2 with keys:', reordered.map((row) => row.name + ': ' + stateById[row.id]).join(' | '));

// 3. The array can change at runtime. JSX positions cannot.
const before = ['a', 'b', 'c'];
const after = ['x'].concat(before);
console.log('3 before:', before.map((id, i) => i + ':' + id).join(', '));
console.log('3 after an insert:', after.map((id, i) => i + ':' + id).join(', '));

// 4. Every item after the insert now has a different index.
const moved = before.filter((id, i) => after.indexOf(id) !== i);
console.log('4 items whose index changed:', moved.join(', '));

// 5. Same type, same position, same props, different item: the bug.
console.log('5 position 0 held:', before[0], '| position 0 now holds:', after[0]);
console.log('5 same type and position:', true, '| same item:', before[0] === after[0]);
