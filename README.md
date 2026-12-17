# Delve Forge

A seeded dungeon generator and Foundry VTT v14 module. Version 0.2.0 implements the first playable foundation of the Delve Forge v0.2 design: an independent generation engine, a browser editor, original ink illustrations and a native scene compiler.

## Towns and cities

Choose **Locations → Towns & cities**. Use the environment filter to narrow the library, then choose a landscape, livelihood and residents. The four scale buttons set 8, 16, 32 or 56 ground plots. Custom settlements support 5–72 plots, up to three floors and 150 keyed spaces in total. Automatic walls progress from open boundaries to timber palisades and stone curtains. Override them under **Outer wall**.

The market and gates anchor the main streets. Lanes follow irregular ward boundaries and share routes to building entrances. Search the room list by district. Toggle **Roofs** for the ground-floor overview or open an editing tool to work inside. PNG exports follow the roof setting. Foundry scenes use playable interiors. Livestock and planted rows are illustrations attached to the plot.

### Settlement profiles

New towns automatically generate a settlement profile. Local trades, prosperity and security influence which buildings appear. To add a profile to an existing town, open **Info → History → Add settlement profile to this map**. Adding or editing a profile preserves the layout and households.

### History and rumours

Under **Info → History**, open **History & rumours** to set age, depth, turbulence, magic, politics, report counts and tone. A shared region name gives neighbouring towns the same recent incident with consequences specific to their trade. These settings carry into the next town generated from the editor. Custom event counts exclude the present day, connected sites and the optional shared regional event.

**New rumours** draws fresh reports from the saved facts. **New timeline** replans the past and rebuilds dependent facts. **Refresh history** reconciles older saves and map or profile edits with the current generation settings. Review the preview before applying. Refreshing may change residents and factions. Undo restores the previous draft.

Open **GM notebook** for historical sites, current affairs, public reports, secrets, storylines and NPC knowledge. Inspect a linked room to see its historical traces. **Adventure seeds** include proposed destinations. **Plan** starts a connection from the source building. The GM places clues and treasure. Direct Foundry compilation includes the notebook and site details in the private journal.

Run `node scripts/audit-towns.mjs 100` or `node scripts/audit-towns.mjs 1000` to check generated references, dates, causes, final conditions, repeated reports and diversity. The diversity score counts distinct sets of projects regardless of order or wording.

Under **Info → Businesses**, select **Create PF2e market** to add inventory and cash to eligible shops. See the [market guide](docs/pf2e-market.md) for prices and restocking.

The population estimate includes unnamed residents. Save an edit to keep it through rerolls, or clear the field and save to use the generated value again. Map JSON preserves the profile and persistent location, building and room IDs. Direct Foundry scene creation includes the profile in the GM journal. The scene ZIP omits the journal.

### Residents

Open **Info → Residents** to explore the settlement’s relationship map. Drag to pan, scroll or pinch to zoom, and use **Fit** to see the whole network. With the map focused, use the arrow keys to pan, **+** and **−** to zoom, and **0** to fit. Use the menu button to hide the directory and give the map more space.

Group people by household, faction, room or workplace. Select a group heading to zoom in. The directory sorts by name, number of ties, age or occupation. Search by name, role, faction or room and press **Enter** to locate the first match.

Gold arrows point from parent to child or older to younger generation. Siblings and cousins have two-way arrows. Pink links join partners, and dashed blue arrows point to faction leaders. Use the legend buttons to hide individual link types.

Select a portrait and choose **Isolate ties** to center the map on that person’s direct relationships. Select another portrait to follow the connection. **All residents** clears the search and restores the full network with the current link filters. The side panel also lists household members and people at the same location. Open the numbered room to find someone on the floor plan, or expand **Personal details & GM notes** for roleplaying cues and secrets.

Select a resident and choose **Family tree** to see their household by generation. Labels describe each person’s relationship to the household head. **Show town** restores the wider network. Existing saves keep their recorded residents until you refresh history. Refreshing can change relatives, jobs and factions.

### Buildings and employment

New settlement profiles with at least 12 plots prioritize the Smithy, Watch House and housing when space permits. Private shops can take their owner's surname. The register in a building's room inspector links to its operator, employees, tenants and regular customers. Civic buildings have a supervisor. Select a person to see their workplace and any recorded home, or open **Info → Residents → Group by → Workplace** to browse staff.

Green arrows point from employers to employees. Purple arrows point from landlords to tenants. Assignments use the saved household roster and available buildings. A shop can run with just its owner, and some households have no mapped home. Regenerating households can change assignments.

## Try it locally

Requires Node.js 22 or later. No npm dependencies or build step are required.

```powershell
npm start
```

Open **http://127.0.0.1:4173**, or double-click **Start-Delve-Forge.cmd** on Windows. Keep the terminal open while using the editor. Opening `index.html` directly with `file://` will not load ES modules.

In **Design**, choose the site type, current condition and size. The site sets the room list, architecture and mystery. The condition adds physical traces, sensory details and exploration events. Keep the same seed and site to compare conditions on the same layout. **Generate dungeon** rolls a fresh seed. **Recreate a seed** uses your specified seed. Move **Room shape** fully left for rectangular rooms. Corridor curvature is independent under **Rooms & passages**. Open **Rooms** to search by number or name, or click a chamber to open **Details**. On small screens use **Settings** to open the sidebar. Drag anywhere to pan. Scroll over a point or pinch to zoom. With the map focused, use the arrow keys to pan, **+** and **−** to zoom, and **0** or **Fit** to see the whole floor. Choose **Edit → Rooms** to move rooms. Shift-drag or middle-drag to pan while editing. The map style selector switches between Black ink and coloured finishes without changing the layout.

Open **Icons & doors** to preview eight furnishing sets. Select a set to apply it to all floors, then return to **Map**. **Match set** follows the furnishing style. Pick a specific door to override it. Door artwork leaves passage width, lock state and Foundry collision geometry intact. Only the GM layer shows padlocks and secret-door markers. JSON saves retain both choices.

## Editing the map

Choose **Edit**, then pick a tool above the map. The list on the left follows the tool. Selecting a path, item or light from the list zooms to it. On narrow screens use **Browse** and **Inspector** to open the panels. Hold Shift while dragging to pan without changing tools.

- **Rooms** opens the selected room's layout controls. Drag to move a room. Dropping it over another room previews a join and asks before combining them.
- **Paths** lets you bend a line or drag a lettered endpoint to another wall. Choose a width from 5 to 25 feet in the inspector and change each door independently. Each end supports Normal, Locked, Secret or No door. Auto fits one door per five feet. Choose one for a single wide door, or split the opening into equal doors. The highlighted span snaps to available straight wall and narrows at corners or adjacent doorways. Shared openings use a single set of doors. Bridges stay narrow. Roads across open yards change their painted width.
- **Items** lets you search by furnishing or room, drag within that room, step one square at a time, rotate or remove. Hold **Ctrl** and scroll over the map to rotate the selected item in 90-degree steps. Right-click the map or press **Esc** to deselect. Disabled directions would block a route, overlap furniture or leave the room.
- **Lights** lets you adjust a source or add one to an open floor square.

Press Escape during a drag to cancel it. Undo and redo preserve your zoom while editing.

In the room inspector, expand **Edit this room** to change its purpose, outline, width, height or furnishing density. Dimensions are in five-foot tiles. The centre and passage routes stay fixed. A rejected edit leaves the original room intact. Use **Save** to retain overrides in JSON. A seed alone cannot restore individual edits.

Saving room edits protects the room from content regeneration. Undo and redo include generation, edits, locks, water state and exploration turns. A new full layout replaces the previous dungeon, including its locks; undo restores it.

**Save JSON** creates a portable editable model; **Open JSON** restores it. Browser drafts save automatically in IndexedDB, separately for each Foundry world and GM. Existing localStorage drafts migrate on a successful save. Local storage remains available as a fallback. See the [content guide](docs/content.md) for location definitions and validation. PNG exports cover the selected floor; the printable HTML room key covers the whole dungeon.

## Doors, lighting and Foundry exports

Choose **Walls** in the Style panel to change the finish across floors. **Match location** restores the generated material. The symbol catalogue shows all twelve finishes side by side. The castle's outer defences have a separate setting.

In **Lights**, adjust **Scene darkness** separately for each floor. The slider runs from daylight at 0% to full darkness at 100%. The default is 78%. The preview and Foundry export use the same setting.

With **GM key** enabled, open **Paths** and select a doorway dot. Set A and B separately to Normal, Secret, Locked or No door. Shared cuts update together. A yard has no wall to attach a door to. An intentional lock or secret on a required route can leave players dependent on finding it.

Choose **Lights** to inspect the automatic sources. Select one to change its preset, colour or bright and dim radii in feet. Drag a source to move it. Choose **Add light** and click a walkable square to add a torch. Lighting is previewed on the map and included in PNGs while **Lights** is active. Click **Lights** again or change tools to leave the preview. Foundry retains the light and darkness settings. Room details and GM journals count square centres in bright, dim and dark areas with doors closed. The preview approximates light coverage without simulating token vision.

In **Rooms** or **Paths**, select a room or path and press **Delete** or use its inspector button. Review the connected routes and any proposed replacement paths before confirming. Undo restores the complete edit.

In **Items**, select a furnishing and press **Delete** or **Remove item**. Undo restores its position and rotation. Artwork such as floor patterns and condition marks is separate from the furnishings.

## Import a Foundry ZIP

The packaged Delve Forge Importer runs independently of the editor. The full module includes the same importer. Install either package, enable it in your v14 world and use **Import dungeon ZIP** in Token Controls or Module Settings as GM. Select the original ZIP from **Export > Foundry VTT 14**, review the floor counts and click **Create scenes**. The importer uploads each PNG, uses the host's returned path and creates inactive scenes. Private journal pages require the full editor and draft.

For a manual scene export, use **Export > Foundry VTT 14**. Unzip the archive, upload its PNG folder to Foundry User Data and import each JSON into a separate blank scene. On The Forge or another host with different media paths, select the corresponding uploaded PNG in the level background settings. Keep the scene dimensions and grid unchanged. The ZIP has live scene lights and clean backgrounds. Keep the scene files private because they include secret doors. Use the module workflow below to also create a linked GM journal and map notes.

## Install in Foundry v14

1. Run `npm run package` to create `dist/dungeon-architect-v0.2.0.zip`.
2. Extract the `dungeon-architect` folder into your Foundry user data `Data/modules` directory. `module.json` must be directly inside that folder.
3. Restart Foundry, open a v14 world, and enable **Delve Forge** in **Manage Modules**.
4. As GM, use the dungeon button in Token Controls, or **Configure Settings → Module Settings → Delve Forge → Open Delve Forge**.
5. Generate/open a dungeon, then click **Create scenes**.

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
- 31 site types with 95 layout families, 24 current conditions, four map finishes and eight icon sets.
- Monster dens include dire wolves, kobolds, basilisks, ghouls, spiders, trolls and dragons. Floor and wall materials vary by seed and floor. Dragon lairs have one Hoard Vault on the final floor, as far as possible from the nearest entrance along public routes.
- Mines generate three-square haulage passages with narrow trestles at crossings. Each floor traces a continuous rail line from the entrance or stair landing through public routes. Carts park on straight stretches.
- In **Great keep** and **Concentric castle**, choose a rectangular, round or octagonal keep. Each chamber remains editable. The inner curtain of a concentric castle follows the selected outline.
- [100 new map symbols](docs/Field-Guide.png) bring the catalogue to 170. Search by name or select **On this map** to see the items placed across all floors.
- [Cave and den studies](docs/Cave-Terrain.png) show the six new sites. Choose **Natural formations** or **Monster dens** in the site category picker. Choose **All sites** to browse the full list.

On eligible surface maps, **Winding river** can vary with the seed, run along the approach, or pass through the site. **Through the site** reserves two banks before placing the buildings and routing bridges. Cave rivers use the same bank and bridge planning. The generator can fall back to a riverside approach if there is no space to split the map.

[Underground crossings](docs/Crossings.png) vary by site. Other features such as crevasses, lava channels, ravines and inlets have their own generation rules. Bridges follow passage routes. The GM decides the movement costs and effects of illustrated terrain.

See [workshops and underground chambers](docs/Workshop-Features.png) and [halls, courts and dens](docs/Hall-Features.png) for the 69 room features. The generator chooses one per eligible floor, sometimes two on floors with ten or more rooms. Open Details for the matching interaction. Choose Antique parchment to see the coloured artwork.
- Connected rectangular, octagonal, rounded and asymmetric cavern rooms; A* corridors; public spanning routes; loops, secret doors, locked connections and shortcuts.
- Multiple vertical routes, three distinct public clue sources, rival faction motivations, functional room templates and clearance-aware furnishings.
- 54 original transparent PNG assets in 18 families; procedural individual masonry, rock contours, flagstones, water lines and hatching.
- Map, history, resident, faction and asset views with editable room keys, room locks, content and art regeneration and 30-step undo/redo.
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

With `npm start` running, open **http://127.0.0.1:4173/tests/browser.html** for 33 browser checks covering PNG decoding, initial fitting, editing, generation, floors, water state, persistence and deterministic player rendering. The harness uses an isolated draft key and creates no Foundry documents. Both suites and a 2,000-seed audit passed during implementation. Live Foundry and Forge testing remains outstanding.

To rebuild the original illustrations, install Python/Pillow and run `python scripts/draw-assets.py`. Runtime users do not need Python. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the pipeline and extension points. No proprietary third-party game artwork is bundled.
