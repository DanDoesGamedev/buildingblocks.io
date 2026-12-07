# Building Blocks

> Drag living blocks around a garden grid. Their growth and decay reshape the soil beneath; keep the ecosystem alive.

**[▶ Play in your browser](https://dandoesgamedev.github.io/buildingblocks.io/)** · [Hub](https://dandoesgamedev.github.io/) · [Roadmap & issues](https://github.com/DanDoesGamedev/buildingblocks.io/issues)

![Building Blocks gameplay](docs/screenshot.jpg)

## How it works

- Plants drain tiles, grow, seed and die; decay enriches the soil.
- Move blocks to better tiles using overlay views (moisture, food, light, heat).
- Collapse if no life is left. Otherwise it's a relaxed sandbox.

Inspired by Factorio-style chains, *Terra Nil* and *Oxygen Not Included*.

## At a glance

| | |
|---|---|
| **Status** | Work in progress (v0.2) |
| **Players** | Solo |
| **Stack** | Vanilla JS + canvas (2D top-down) |

## Development

| Need | Where |
|---|---|
| Design | `specs/design.md` |
| Decisions (append-only) | `specs/decisions.md` |
| Project rules for agents | `CLAUDE.md` |
| Run tests | `npm test` |
| Hub card | `ddgd.json` (synced hourly by the hub) |

Static site with no build step, deployed to GitHub Pages on push to `main`.

---
Part of [DanDoesGamedev](https://dandoesgamedev.github.io/) · Built from the [DDGD.io template](https://github.com/DanDoesGamedev/DDGD.io).
