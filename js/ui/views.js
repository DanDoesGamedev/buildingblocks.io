// #27 Overlay views. Each view is a row in tunables.views: { id, label, key, tile?, resource?, low?, high? }.
// A view with `tile` paints that tile attribute as a low->high heat-map (0..`max`, else the tile max, else 1)
// and, if it names a `resource`, bars each plant's level of it.

export const mix = (a, b, f) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = s => Math.round(((pa >> s) & 255) + ((((pb >> s) & 255) - ((pa >> s) & 255)) * f));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};

// Share (0-1) of an attribute's max; light is already 0-1.
export function share(tile, attr, type, viewMax) {
  const max = viewMax ?? type.max[attr] ?? 1;
  return Math.max(0, Math.min(1, tile[attr] / max));
}

// On-screen buttons, built from data. Returns a function that marks the active view.
export function buildViewButtons(el, t, onPick, onNumbers) {
  const buttons = t.views.map(v => {
    const b = document.createElement('button');
    b.textContent = `${v.label} (${v.key.replace('Key', '')})`;
    b.onclick = () => onPick(v.id);
    el.append(b);
    return [v.id, b];
  });
  const nums = document.createElement('button');
  nums.textContent = `Numbers (${t.numbers_key.replace('Key', '')})`;
  nums.onclick = onNumbers;
  el.append(nums);
  return (activeId, numbersOn) => {
    for (const [id, b] of buttons) b.classList.toggle('on', id === activeId);
    nums.classList.toggle('on', numbersOn);
  };
}
