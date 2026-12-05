// #38 Stages: named bands over a tile attribute (tunables.stages.<attr>, ascending by max).
// Rules and UI read the stage instead of the raw value.
export function stageOf(world, attr, value) {
  const bands = world.data.tunables.stages?.[attr];
  if (!bands) return null;
  return bands.find(b => value <= b.max) ?? bands.at(-1);
}
