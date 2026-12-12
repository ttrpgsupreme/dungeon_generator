# Architecture

## Independent model and pipeline

`src/core/generator.js` returns a versioned plain JSON model. Generation has no Foundry, DOM or network dependencies. `schemaVersion: 1` governs portable imports. Save the model itself to preserve edits across future generator/content versions.

String seeds feed independently named Mulberry32 streams. Changing palette, furnishing density or optional adventure controls cannot consume geometry randomness. Content regeneration increments a room revision without changing its footprint or connections. Re-inking increments the illustration revision.

The pipeline normalizes bounded settings, distributes rooms across floors, places rooms using site-specific plans, and adds optional loops between nearby branches. Each site has three [layout families](Layout-References.md) defined in src/content/forms.js. The seed selects a family for each floor unless the user selects one explicitly. Built sites use the room programme in `src/core/purpose.js` and orientation rules in `src/core/site-plan.js`. A rule places a role next to a related role, with seeded choices of wall, offset, separation and room dimensions. Towers grow from a central rotunda with cross arms, satellite turrets or paired spires. Caves and fortified compounds use the anchors in `src/content/architecture.js` and grow from open walls. Extra rooms repeat practical uses appropriate to the site. Each room is carved from horizontal spans around a connected core. Passages can follow a seeded sinusoidal centreline with widened shoulders. Heap-based A* routes corridors while preserving a moat around unrelated rooms on spread-out plans. Compact buildings allow passages directly against a wall, with partitions sealing incidental contact. Door cuts come from room/corridor transitions. Surface entrances and two independent stair routes per neighboring floor pair complete access.

Functional templates choose room content. Furnishings avoid central paths and door approaches. History, factions and three distinct publicly accessible clue sources enrich the model. The waterworks spreads through connected rooms from its control room. Validation checks public graph access, actual cell connectivity, overlaps, furnishings and clue redundancy.

The topology view shows intended connections; corridor intersections can create extra physical shortcuts. Graph circuit count is a diagnostic, not a score for adventure quality.

## Illustration

`floorSet` unions room, corridor and entrance cells. `contours` traces exposed grid boundaries into closed rings, cuts corners while pinning door jambs and entrances, and seals incidental room contacts. **The same segments drive illustration and Foundry collision walls.**

Canvas 2D composites original, locally cached PNGs and procedural masonry/rock/floor detail. `assets/catalog.json` records footprints, tags, clearance and anchors. Authored source contours live in `scripts/draw-assets.py`. No runtime image service, CDN font or proprietary game asset is required.

Player rendering suppresses the GM annotation pass. Secret doors use masonry art. The entire physical footprint remains in the image, intended for Foundry fog-of-war; dynamic secret-passage concealment/reveal is future work.

## Editor

`mountEditor(element, options)` serves both standalone and Foundry ApplicationV2 hosts. It returns `{model, load(model), dispose()}`; the model getter returns a clone. Options are `initialModel`, `storageKey` and `onCompile`. History keeps 30 snapshots. Imports enforce bounds before rendering, editable strings are HTML-escaped, and drawing uses offscreen buffers with generation tokens to avoid overlapping render races.

## Foundry

`compileLevelData` builds plain payloads. `createFoundryDungeon` injects document, upload and rendering services so transaction behavior can be tested outside Foundry.

Each floor uses a separate Scene with a native v14 Level. At 50 pixels per five-foot square, background offsets, walls, lights, notes and Regions align. Regions use the underlying room cells, so angled wall corners can differ slightly from the room trigger boundary. Multiple floors use journal-linked stairs; the GM moves tokens between scenes.

The model, room keys, hidden truths and faction descriptions belong to a JournalEntry with default ownership NONE. Scene flags contain only generator version and floor index; Region names use area numbers. Notes link to private pages. Creation never activates a scene or modifies existing scenes.

Backgrounds use `FilePicker.implementation.uploadPersistent`. Failure deletes only newly created documents, in reverse order. Uploaded images are retained and reported rather than deleted through undocumented host APIs. Core schema acceptance, hosting uploads and ordinary player visibility still need live v14/Forge verification.

```js
const architect = game.modules.get('dungeon-architect').api;
architect.open();
const model = architect.generate({seed:'iron-vigil',theme:'fortress',rooms:30,levels:2});
architect.open(model);
await architect.createScenes(model); // GM only; creates new documents
architect.openJournal(game.journal.getName(model.name));
```

## Next milestones

1. Live v14/Forge verification with GM and player accounts.
2. Modular anchored wall PNGs, richer illustration groups and continuous cave polygons.
3. Structural editing and partial geometry regeneration with protected boundaries.
4. Environmental document synchronization and secret-passage reveal.
5. Content packs and system-specific compendium encounter adapters.
