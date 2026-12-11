# Dungeon Architect

A seeded dungeon generator and Foundry VTT v14 module. Version 0.1.0 implements the first playable foundation of the Dungeon Architect v0.2 design: an independent generation engine, a browser editor, original ink illustrations and a native scene compiler.

## Try it locally

Requires Node.js 22 or later. No npm dependencies or build step are required.

```powershell
npm start
```

Open **http://127.0.0.1:4173**, or double-click **Start-Dungeon-Architect.cmd** on Windows. Keep the terminal open while using the editor. Opening `index.html` directly with `file://` will not load ES modules.

Choose the purpose, condition, room count, floors and seed, then **Generate dungeon**. Scroll over the map to zoom, drag to pan, and click a room to edit its key. Use **Fit map** to see the entire floor. Narrow windows have a **Room details** drawer.

Saving room edits protects the room from content regeneration. Undo and redo include generation, edits, locks, water state and exploration turns. A new full layout replaces the previous dungeon, including its locks; undo restores it.

**Save JSON** creates a portable editable model; **Open JSON** restores it. Browser drafts save automatically to local storage, separately for each Foundry world and GM. PNG exports cover the selected floor; the printable HTML room key covers the whole dungeon.

## Install in Foundry v14

1. Run `npm run package` to create `dist/dungeon-architect-v0.1.0.zip`.
2. Extract the `dungeon-architect` folder into your Foundry user data `Data/modules` directory. `module.json` must be directly inside that folder.
3. Restart Foundry, open a v14 world, and enable **Dungeon Architect** in **Manage Modules**.
4. As GM, use the dungeon button in Token Controls, or **Configure Settings → Module Settings → Dungeon Architect → Open Dungeon Architect**.
5. Generate/open a dungeon, then click **Create Foundry scenes**.

The compiler creates one Scene per floor using v14 Level backgrounds, native collision walls, ordinary/locked/secret doors, ambient lights, room Regions and map notes linked to a **private GM journal**. Two stairs connect each neighboring floor pair. Journal pages link to destination rooms and floor scenes. The GM moves tokens between scenes; automatic stair teleportation is not implemented.

New scenes do not replace or activate an existing scene. Static scenes remain usable after disabling the module. To reopen a stored model:

```js
game.modules.get('dungeon-architect').api.openJournal(game.journal.getName('Your dungeon name'));
```

### Managed hosts

Background images use the configured v14 `FilePicker.implementation.uploadPersistent` API and module storage. No external server, paid API or writable module installation directory is needed. **Live Foundry v14 and Forge acceptance testing is still required**; neither host was available during implementation. Failed compilation rolls back its newly created documents. Successfully uploaded backgrounds remain, with their paths reported for manual cleanup.

## Implemented

- Deterministic string seeds with independent geometry, content, adventure and illustration streams.
- 5–150 rooms, 1–3 floors, 1–3 surface entrances, three exploration complexity settings.
- Monastery, dwarven fortress, gothic crypt and fungal cavern themes; five conditions and three palettes.
- Connected rectangular, octagonal, rounded and asymmetric cavern rooms; A* corridors; public spanning routes; loops, secret doors, locked connections and shortcuts.
- Multiple vertical routes, three distinct public clue sources, rival faction motivations, functional room templates and clearance-aware furnishings.
- 54 original transparent PNG assets in 18 families; procedural individual masonry, rock contours, flagstones, water lines and hatching.
- Map, topology, history, faction and asset views; editable room keys; room locks; content/art regeneration; 30-step undo/redo.
- Connected waterworks preview and deterministic exploration event proposals for the GM.
- Player/GM PNGs, editable JSON, printable room keys and native Foundry document generation.

## Current limits

This release establishes the playable foundation; it does not implement every phase of the design document.

- The original procedural ink artwork is a prototype, not Canvas of Kings artwork or the proposed 170-asset library. Curved rooms and caverns currently use tactical cell contours.
- Structural geometry editing, custom connections, free object placement, external content packs, structural history simulation and system encounter adapters are future work. Encounter actors, tokens and mechanical hazards are not generated.
- Player PNGs omit room numbers, faction information, clue text and secret-door letters. Secret doors use masonry illustrations, but the whole physical footprint is present. Use Foundry token vision and fog to conceal unexplored rooms/passages; a full-map PNG reveals that geometry.
- Furnishings are composited decorations, not movable Tiles or collision blockers; required central paths remain clear.
- Waterworks and exploration turns update the draft. Foundry exports are snapshots and do not synchronize later changes. Faction events are suggestions, not automatic tactical simulation.
- Prefer 10–40 rooms per floor. A 150-room single floor can produce a roughly 10,000-pixel image; split large dungeons across floors on lower-memory devices.
- Code uses native JavaScript modules to keep installation build-free; the proposed TypeScript toolchain is deferred.

## Verify and package

```powershell
npm test
npm run test:seeds
npm run package
```

The 14 Node tests check determinism, boundary sizes, public reachability, floor transitions, wall coverage, furnishing access, clues, locks, undo/redo, imports, private data separation and compilation/rollback with mocked Foundry services.

With `npm start` running, open **http://127.0.0.1:4173/tests/browser.html** for 16 real browser checks covering PNG decoding, initial fitting, editing, generation, floors, water state, persistence and deterministic player rendering. The harness uses an isolated draft key and creates no Foundry documents. Both suites and a 2,000-seed audit passed during implementation. Live Foundry and Forge testing remains outstanding.

To rebuild the original illustrations, install Python/Pillow and run `python scripts/draw-assets.py`. Runtime users do not need Python. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the pipeline and extension points. No proprietary third-party game artwork is bundled.
