# Building Blocks — Design

> **One line:** a relaxed, nature-themed automation sandbox with idle-game crossover. You drag living blocks around a garden grid; their growth and decay reshape the tiles beneath, and you keep the ecosystem alive and growing.

| Status | Size | Players | Stack | Based on |
|---|---|---|---|---|
| wip | multi-month (tiered) | solo | Vanilla JS + canvas (2D top-down) | Own GGJ21 prototype `ggj21_buildingblocks`; Factorio-like chains, Terra Nil, Oxygen Not Included |

**Kill if:** after MVP playtest 1, moving a struggling shrub to a better tile is not a decision you *want* to make (it feels like chores, not puzzle-solving).

Sources: Notion *Building Blocks* (Plants, Game Design, Technical Design, Developing MVP Plan), the full design dump, and the GGJ21 jam build. Several Notion sub-pages (Class System Catalogue, Class Dependencies, Development Backlog, Blocks, Core Game Loop) are blank. ChatGPT planning notes (pasted by Dan, 2026-12-04) supplied genre and scope answers; its tier plan was not adopted where it put trees in the MVP.

---

## 1. Core loop

```mermaid
flowchart LR
  O[Observe: views, hover, warnings] --> A[Adjust: drag blocks to better tiles]
  A --> T[Tick: plants drain tiles, grow, seed, die]
  T --> D[Decay enriches tiles] --> O
  T --> X{Any life left?}
  X -- no --> L[Collapse: restart]
```

- **Hook:** blocks change the tiles they stand on, and tiles decide whether blocks live. Moving a block moves its effect.
- **Fail state:** ecosystem collapse — no living plants and no seed that can still sprout. Later: creature overpopulation.
- **Win state:** sandbox. The player sets the goal (self-sustaining garden, reshape the biome). The game tracks days survived and plants alive as a score.
- **Feel:** relaxed. Waiting and incremental stage improvements (idle crossover), with a factory-like sense of plants and animals servicing each other into emergent networks.
- **Long term:** follow growth/evolution chains to unlock new blocks, then creature logistics chains (worker animals as automation).

## 2. Rules

### Time
- The game ticks constantly. Speed: pause, 1×, 2×, 4× (hotkeys 0–3).
- One day = `ticks_per_day`. Phases: morning (lit), day (very lit), evening (dark), night (very dark).
- Events fire on fixed ticks, chance per tick, or MTTH (mean time to happen).

### Tiles
- Every tile has **moisture**, **nutrients**, **warmth**, **light**, **flammability** (MVP uses moisture, nutrients, light).
- Plants drain moisture and nutrients slowly; tiles regenerate slowly; decay adds nutrients; rain adds moisture.
- **Tile flipping (post-MVP):** conditions accumulate over many ticks. When an attribute overflows, the tile becomes a new type, spends some attributes, resets to a base state, and cannot flip again for a cooldown.
- Stages, not raw numbers, are shown to the player: moisture very wet → very dry; temperature very cold → very warm; light very dark → very lit.
- Tile temperature = base (time of day) + proximity (fire +2 within 2 tiles) + weather (rain −1).

### Plants
- Resources: **energy** (light), **water**, **food** (nutrients). Each drains per tick at a per-plant rate.
- Gain: energy from light, water from tile moisture / nearby water, food from tile nutrients.
- **Health** falls while a critical need is empty; recovers while needs are met (not while stagnant).
- **Growth thresholds:** below *min* = no growth; *base* = growth starts; *optimal* = full rate.
- **Lifecycle:** seed → growth tiers → reproduce → stagnant → death. Some plants cycle reproduce/stagnant several times (**activity cycles**).
- Death produces **decay** → tile nutrients.
- **Simple plants** (shrub, fungi) are self-contained. **Complex plants** (trees) are networks: trunk needs energy from branches/leaves; roots move water/food.
- Plants are spawners: seeds, flowers, fruit, other blocks.

### Blocks
- Drag and drop with a ghost; drop is validated against the tile type.
- Some blocks are impassable (trunk, bush, stacked stone).
- Creatures cannot be touched; you move their **nest/target blocks** instead.

### Edge cases
- **Check order:** a plant adjusts its tile *then* checks its needs, so it can starve its own tile. Decide in MVP whether plants store a buffer first (open question).
- **Softlock:** the opening shrub must either be protected or spawn conditions must be repeatable on valid tiles.
- Dropping onto an occupied or invalid tile returns the block to where it was picked up.

## 3. Content as data

Everything the player meets is a row in `data/*.json`. Logic reads rows; it never hard-codes them. A new plant, tile or creature should need no new code unless it adds a new rule hook.

| File | One row is | Key fields |
|---|---|---|
| `data/tiles.json` | one tile type | `id`, `colour`, `start`, `max`, `growth_mult`, `placeable`, later `flip_to`, `flip_needs`, `reverts_when` |
| `data/blocks.json` | one block (plant, seed, stone, nest…) | `id`, `category`, `placeable_on`, `max_health`, `resources`, `growth.tiers`, `produces`, `sprouts_into` |
| `data/creatures.json` (Tier 5) | one creature | `id`, `role`, `schedule`, `spawn_needs`, `cap_per_blocks`, `nest_block`, `targets` |
| `data/events.json` (Tier 2) | one event hook | `id`, `trigger` (`tick`/`mtth`/`life_phase`/`growth_tier`), `effect` |
| `data/tunables.json` | feel constants | see below |

```json
{ "id": "shrub", "category": "plant", "placeable_on": ["soil"],
  "resources": { "energy": { "drain": 0.3, "gain_from": "light" } },
  "growth": { "min": 10, "base": 30, "optimal": 70, "tiers": [{ "id": "seedling", "ticks": 200 }] } }
```

### Tunables (`data/tunables.json`)

| Key | Meaning | Start value |
|---|---|---|
| `ticks_per_second` | sim rate at 1× | 4 |
| `ticks_per_day` | length of a day | 240 |
| `day_phases` | phase shares and light level | morning .6 / day 1 / evening .3 / night 0 |
| `health_loss_per_tick` / `health_gain_per_tick` | health swing | 0.5 / 0.25 |
| `decay_nutrients_on_death` | nutrients a dead plant gives its tile | 40 |
| `tile_*_regen_per_tick` | passive tile recovery | 0.02 |
| `camera_*` | pan speed, zoom limits | 600, 0.5–2.5 |
| `idle_squish_*` | idle animation | 0.04, 0.8 Hz |

## 4. Screens

```mermaid
flowchart LR
  T[Title] --> P[Garden] --> C[Collapse summary] --> T
  P -->|Esc| S[Pause / settings] --> P
```

**Garden HUD:** bottom bar (phase, day, speed, plants alive) · hover tooltip (block or tile stats) · view buttons + hotkeys (Standard, Water, Food, Light; Heat in Tier 2) · always-on critical warnings on blocks · later a select panel (type, needs, function, effect).

## 5. MVP (first build)

Not time-boxed to a jam; it is the smallest build that proves the hook.

- [ ] Grid of soil tiles with moisture, nutrients, light
- [ ] Tick, speed control, day/night phases
- [ ] Camera pan and zoom
- [ ] Block data + drag/drop with ghost and validation
- [ ] Shrub: three resources, health, growth tiers, seeds
- [ ] Death → decay → nutrients; tile drain and regen
- [ ] Warnings, hover stats, overlay views (toggleable numbers are an acceptable first pass), info bar
- [ ] Collapse fail state and restart
- [ ] Idle squish + death particles
- [ ] Playtest 1 and tuning pass

## 6. Roadmap

One issue = one thing. Tiers are GitHub milestones; each tier has an Epic issue. Order inside a tier is a suggestion.

Game Epic: #1

| # | Issue | Tier | Status |
|---|---|---|---|
| #2 | **Epic: Tier 1 — MVP: core loop** | Tier 1 | Do first |
| #13 | Grid and tile data model | Tier 1 | Do first |
| #14 | Game tick and speed control | Tier 1 | Do first |
| #15 | Camera pan and zoom | Tier 1 | Do first |
| #16 | Day/night cycle | Tier 1 | Do first |
| #17 | Block data model and factory | Tier 1 | Do first |
| #18 | Drag and drop blocks | Tier 1 | Do first |
| #19 | Shrub resources: energy, water, food | Tier 1 | Do first |
| #20 | Plant health | Tier 1 | Do first |
| #21 | Growth thresholds and tiers | Tier 1 | Do first |
| #22 | Shrub seeds and sprouting | Tier 1 | Do first |
| #23 | Death, decay and tile regeneration | Tier 1 | Do first |
| #24 | Opening state and softlock guard | Tier 1 | Do first |
| #25 | Critical need warnings | Tier 1 | Do first |
| #26 | Hover stats tooltip | Tier 1 | Do first |
| #27 | Overlay views and hotkeys | Tier 1 | Do first |
| #28 | Info bar | Tier 1 | Do first |
| #29 | Collapse fail state and restart | Tier 1 | Do first |
| #30 | Idle squish and death particles | Tier 1 | Do first |
| #31 | Playtest 1 and tuning pass | Tier 1 | Do first |
| #3 | **Epic: Tier 2 — Depth: lifecycle and living tiles** | Tier 2 | Next |
| #32 | Block event hooks | Tier 2 | Next |
| #33 | Reproduce and stagnant stages | Tier 2 | Next |
| #34 | Activity cycles | Tier 2 | Next |
| #35 | Bush from combined shrubs | Tier 2 | Next |
| #36 | Tile transition system | Tier 2 | Next |
| #37 | Grass tile | Tier 2 | Next |
| #38 | Moisture stages | Tier 2 | Next |
| #39 | Temperature stages and heat view | Tier 2 | Next |
| #40 | Drop preview | Tier 2 | Next |
| #41 | Save and load | Tier 2 | Next |
| #42 | Creature framework (rudimentary) | Tier 2 | Next |
| #43 | Core Worm and Star Worm | Tier 2 | Next |
| #4 | **Epic: Tier 3 — Environment: light, weather, fire** | Tier 3 | Later |
| #44 | Light stages | Tier 3 | Later |
| #45 | Rain weather event | Tier 3 | Later |
| #46 | Water source block | Tier 3 | Later |
| #47 | Evaporation and drying | Tier 3 | Later |
| #48 | Stone block | Tier 3 | Later |
| #49 | Sand tile | Tier 3 | Later |
| #50 | Fire: flammability, ignition and spread | Tier 3 | Later |
| #51 | Ash tile | Tier 3 | Later |
| #5 | **Epic: Tier 4 — Plants: fungi, trees, produce** | Tier 4 | Later |
| #52 | Fungi block | Tier 4 | Later |
| #53 | Tree: seed, sapling, trunk | Tier 4 | Later |
| #54 | Tree: branches | Tier 4 | Later |
| #55 | Tree: leaves | Tier 4 | Later |
| #56 | Z-layer and shade | Tier 4 | Later |
| #57 | Root networks | Tier 4 | Later |
| #58 | Flowers and fruit | Tier 4 | Later |
| #59 | Pollination requirement flag | Tier 4 | Later |
| #6 | **Epic: Tier 5 — Creatures I: helpers** | Tier 5 | Later |
| #60 | Nectar Bee | Tier 5 | Later |
| #61 | Manglow | Tier 5 | Later |
| #7 | **Epic: Tier 6 — Creatures II: ecosystem balance** | Tier 6 | Later |
| #62 | Lemon Ant and Grape Ant | Tier 6 | Later |
| #63 | Cherrin | Tier 6 | Later |
| #64 | Melog and log block | Tier 6 | Later |
| #65 | Fighart | Tier 6 | Later |
| #66 | Cranwulf and stone den | Tier 6 | Later |
| #67 | Plumhog | Tier 6 | Later |
| #68 | Overpopulation fail state | Tier 6 | Later |
| #8 | **Epic: Tier 7 — Tree catalogue** | Tier 7 | Later |
| #69 | Oakpine (Wall Tree) | Tier 7 | Later |
| #70 | Willowpalm (Drinking Tree) | Tier 7 | Later |
| #71 | Birchcedar (Resin Tree) | Tier 7 | Later |
| #72 | Mangrovemaple (Lagoon Tree) | Tier 7 | Later |
| #73 | Ironbamboo (Iron Tree) | Tier 7 | Later |
| #74 | Ashcypress (Ashgrave Tree) | Tier 7 | Later |
| #75 | Cherryfir (Renewal Tree) | Tier 7 | Later |
| #76 | Sequoiabaobab (Bulb Tree) | Tier 7 | Later |
| #77 | Eucalyptree (Spider Tree) | Tier 7 | Later |
| #78 | Elmvine (Root Tree) | Tier 7 | Later |
| #79 | Moon Tree | Tier 7 | Later |
| #80 | Light Fungi | Tier 7 | Later |
| #81 | Reed and Pad (aquatic) | Tier 7 | Later |
| #9 | **Epic: Tier 8 — Tile catalogue** | Tier 8 | Later |
| #82 | Moss tile | Tier 8 | Later |
| #83 | Clay tile and waterlogging | Tier 8 | Later |
| #84 | Rock tile | Tier 8 | Later |
| #85 | Snow tile | Tier 8 | Later |
| #86 | Lava tile | Tier 8 | Later |
| #10 | **Epic: Tier 9 — Polish and tools** | Tier 9 | Later |
| #87 | Select panel | Tier 9 | Later |
| #88 | Activity animation and particles | Tier 9 | Later |
| #89 | Fake wind | Tier 9 | Later |
| #90 | Sound and music | Tier 9 | Later |
| #91 | Group select, move and delete | Tier 9 | Later |
| #92 | Touch input | Tier 9 | Later |
| #93 | Rotatable 2.5D view (parked) | Tier 9 | Later |
| #11 | **Epic: Tier 10 — World structure and modes** | Tier 10 | Later |
| #94 | Seasons | Tier 10 | Later |
| #95 | Gameplay events | Tier 10 | Later |
| #96 | Biomes | Tier 10 | Later |
| #97 | Mode: revive a barren world | Tier 10 | Later |
| #98 | Mode: competing ecosystems | Tier 10 | Later |
| #99 | Production chains: resin and ironwood | Tier 10 | Later |
| #100 | Tutorial | Tier 10 | Later |
| #101 | Settings and accessibility | Tier 10 | Later |
| #12 | **Epic: Tier 11 — Content backlog** | Tier 11 | Later |
| #102 | Extra creature roster | Tier 11 | Later |


## 7. Inspiration

- **Notion:** *Plants* — resources, thresholds, lifecycle, tree catalogue
- **Notion:** *Game Design* — core loop, ecosystem interactions, long-term goals, fail states
- **Notion:** *Technical Design* — controls, views, interface, block events
- **Notion:** *Developing MVP Plan* — 5×5 bush-only MVP, tutorialisation, softlock risk, check-order question
- **Prior art:** `ggj21_buildingblocks` — bush → branch → leaf where blocked cardinal directions stop spawning; day phases; 1/2/3 speed. CC0 art and audio credited in its readme can be reused for placeholders.
- **ChatGPT notes:** Dan's answers — no biomes or weather in MVP; creatures only rudimentary, early Tier 2; overlays may start as numbers; sandbox first
- **Prior art:** Terra Nil (restore a barren map), Oxygen Not Included (overlay views), Factorio (production chains).

## 8. Open questions

- [ ] Stack: the notes assume Godot (built-in drag/drop, 2D-on-3D rotatable grid). This repo is a static web game. Keep vanilla JS + canvas, or export Godot to web? → Dan, before MVP work starts
- [ ] Check order: should plants buffer resources before draining tiles? → MVP playtest
- [ ] Win condition: pure sandbox, or a days-survived target for the first build? → Dan
- [ ] Produce vs seed: different lifecycle requirements? → Tier 4 design
- [ ] Rotatable 2D-on-3D grid conflicts with the no-3D constraint → Dan (parked in Tier 9)
- [ ] Snow and lava tiles have no spawn or revert rules yet → Tier 8 design
- [ ] Moon tree has no description → Tier 7 design
- [ ] How do tiles inform block placement beyond validation (preview of effect on drop)? → Tier 2

---

Decisions go in [`decisions.md`](decisions.md) (append-only).
