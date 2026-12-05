// Loads every data/*.json file the game uses into one object: { tunables, tiles, ... }.
const FILES = ['tunables', 'tiles', 'blocks', 'events', 'creatures'];

export async function loadData(base = 'data/') {
  const rows = await Promise.all(FILES.map(f => fetch(`${base}${f}.json`).then(r => r.json())));
  return Object.fromEntries(FILES.map((f, i) => [f, rows[i]]));
}
