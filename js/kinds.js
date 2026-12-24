// The row of buttons for picking a kind of book.
import { FAMILY } from '../art/colors.js';
import { STAMP } from '../art/books.js';
import { TYPES } from './library.js';
import { cssColor, icon } from './ui.js';

export const kindColor = (type) => cssColor(FAMILY[type][type === 'funny' ? 3 : 2], 5);
export function kinds(box, name, { all = false, onPick }) {
  for (const { id, name: text } of (all ? [{ id: '', name: 'All' }] : []).concat(TYPES)) {
    const label = document.createElement('label'), input = document.createElement('input'); Object.assign(input, { type: 'radio', name, value: id, ariaLabel: text }); input.onchange = () => onPick(id || null);
    label.append(input); if (id) { label.style.setProperty('--c', kindColor(id)); for (const [when, color] of [['off', '#7a4a1e'], ['on', '#f0c988']]) icon(label, STAMP[id], 3, color).classList.add(when); } const span = document.createElement('span'); span.textContent = text; label.append(span); box.append(label);
  }
  return { set(id) { for (const i of box.querySelectorAll('input')) i.checked = i.value === (id ?? ''); } };
}
