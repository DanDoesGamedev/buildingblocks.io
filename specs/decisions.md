# Decisions (append-only)

Newest at the bottom. Never edit an old entry; add a new one that supersedes it.

| Date | Decision | Why | Supersedes |
|---|---|---|---|
| 2026-12-04 | Repo `buildingblocks.io` from the DDGD.io template, private, hub status `wip` | Dan's choice; hub shows only public repos | |
| 2026-12-04 | Stack: vanilla JS + canvas, 2D top-down (provisional, see open question) | Template default; no build step; matches no-3D constraint | |
| 2026-12-04 | MVP is a priority cut, not a jam time-box | Dan: "not for a jam" | Earlier 15-hour jam plan |
| 2026-12-04 | MVP has one plant (shrub) and one tile (soil), but includes seeds | A loop where blocks make blocks needs reproduction; without it the player only maintains a fixed set | Earlier plan's 2-stage shrub with no seeds |
| 2026-12-04 | Fail state = ecosystem collapse; no forced win, score = days survived | Notion *Developing MVP Plan*: sandbox, only loss is a world that cannot support life | Earlier "keep 5 plants alive 10 days" goal |
| 2026-12-04 | Tiers are milestones, each with an Epic issue; one issue per block, tile or creature | CLAUDE.md: one issue = one thing; content rows parallelise across agent sessions | |
| 2026-12-04 | Extra creature roster (Bananaconda etc.) is one backlog issue | No mechanics specified yet; per-creature issues would be empty | |
| 2026-12-04 | Rudimentary creature framework + Core/Star Worm move into Tier 2 | Dan (ChatGPT notes): creatures too risky for MVP, a rudimentary version can be early Tier 2; worms need least pathing | Creature framework in Tier 5 |
| 2026-12-04 | MVP plant is the shrub, not a tree | Trees need trunk/branch/leaf networks (multi-block); ChatGPT plan's tree MVP rejected | ChatGPT Tier 1 |
| 2026-12-05 | Tile start values vary in smooth patches (`tile_start_jitter`, seeded) | Uniform soil leaves no better tile to move a shrub to, so the hook cannot be tested | |
| 2026-12-05 | Sim lives in `js/sim/` as pure modules with `node --test` tests; CI runs them via `npm test` | Headless, deterministic checks for each issue's Done-when | |
| 2026-12-05 | Need level = emptiest resource as %; health falls below `min`, holds `min`..`base`, recovers at `base`+; growth 0 below `base`, linear to full at `optimal` | #21 "no health loss above min"; one scarce need limits the plant (Liebig) | #20 empty/not-empty rule |
| 2026-12-05 | Last growth tier is the mature form: no age death in Tier 1 | No tier issue specifies old age or stagnation; revisit at playtest 1 | |
| 2026-12-05 | Tiles regenerate only up to their type's `start` value; decay is the only way above it. Regen rates are one map, `tile_regen_per_tick` | Makes decay worth something (feeding the soil) and keeps regen data-driven per attribute | `tile_*_regen_per_tick` keys |
| 2026-12-05 | First build has a days-survived target (`target_days`, 10); reaching it shows a banner and the game continues as a sandbox | Dan, 2026-12-05 | "no forced win" (2026-12-04) |
| 2026-12-05 | View hotkeys Z/X/C/V, numbers N | 0-3 are speed; Q/E/WASD are camera | |
| 2026-12-05 | Collapse needs the guard spent; a seed only counts as hope if some free tile (its own or a drag target) meets its non-light sprout needs | The player can still save a game by dragging a seed; light returns each morning | |
| 2026-12-05 | Shrubs now die of age: reproduce 1200 ticks, stagnant 480, then death (`growth.lifecycle`) | #33 | "Last growth tier is the mature form: no age death in Tier 1" |
| 2026-12-05 | Shrub lifecycle: 2 cycles of 720 reproduce + 240 stagnant (~8 days mature) | #34; starting values for playtest 1 | 1200/480 single cycle (#33) |
| 2026-12-05 | Bush: two orthogonally adjacent reproducing shrubs merge by an `events.json` mtth row (`merge` effect) into one bush on one tile; bush is `impassable`, `draggable: false`, `shades` | Single-tile keeps the grid model; merging frees a tile; rooted so it is a commitment |  |
| 2026-12-05 | Decay is a per-tile pool turned into nutrients at `decay_per_tick` (0.1), times the strongest worm `decay_mult` on the tile | #43 needs decay to take time so worms can speed it up | Instant decay on death (#23) |
| 2026-12-05 | Worms: nocturnal, live on wet/very wet tiles, seek decay, ride dragged blocks; Core Worm cap 1 per 24 tiles (8), Star Worm 1 per 192 (1), rare, glows | #43; starting values for playtest |  |
| 2026-12-05 | `version: "0.2"` in `ddgd.json`; hub `/ddgd-version.js` shows tiny "Title v0.2" bottom-right while playing. `#hud` marked `data-ddgd-bottom-bar` so the badge rides above it (HUD wraps to ~120px on phones). Checked at 1440×900 and 390×844 touch: no sideways scroll, no overlap | Dan: version every game. Rule: live 1.0, wip/with repo 0.2, other 0.1 | |
