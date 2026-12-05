// Loads data/*.json from disk so sim modules can be tested without a browser.
import { readFileSync } from 'node:fs';

const read = f => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url), 'utf8'));

export function loadData() {
  return { tunables: read('tunables'), tiles: read('tiles'), blocks: read('blocks'), events: read('events'), creatures: read('creatures') };
}
