// Decay entering a tile: dead plants and creatures feed the soil's nutrients, capped at the tile max.
import { tileType } from './world.js';

export function addDecay(world, tile, amount) {
  tile.nutrients = Math.min(tileType(world, tile).max.nutrients, tile.nutrients + amount);
}
