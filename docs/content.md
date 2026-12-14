# Editing Delve Forge content

Start with a single location in [src/content/data/locations](../src/content/data/locations). The [wizard tower](../src/content/data/locations/tower.json) shows floor assignments, the [castle](../src/content/data/locations/castle.json) shows room relationships, and the [dragon lair](../src/content/data/locations/dragon.json) shows material and lighting choices.

## Example change

To give the wizard's study a telescope, open tower.json, find the room named Study and change its station to `["telescope", "globe", "quill"]`. Keep its slot and name. Reload the editor and generate a new tower or reroll that room's contents. The generator tries the tools in order and may omit items when space is tight. Opening an existing draft preserves its furnishings.

## How the definitions work

The browser and Node load the same JSON modules. [catalog.js](../src/content/catalog.js) checks references and builds indexes once at startup. Use `siteFor('tower').byName.get('Study')` for a room record, `roomIndex('tower','Study')` for its saved slot, and `siteFor('tower').byLayout` for named layouts. Treat catalog records as read-only. Per-map changes belong in the generated model.

| Field | Purpose |
| --- | --- |
| id | Permanent location key used by saved maps. |
| environment | Library groups and environment filters, exterior flag, and river mode. A river can be surface, underground or none. |
| architecture | Plan family, finish, alternative wall and floor materials and parameters used by the layout algorithm. |
| layouts | Named variants. Optional changes identify a role, parent role and preferred compass sides. Role numbers refer to the location's program order. |
| rooms | Each room needs a unique name and zero-based slot. Append new slots. Reordering the records is safe. Reusing or renumbering slots changes the meaning of old saves. |
| base, recipe | Base supplies the underlying room use. Recipe selects a furnishing plan from furnishings.json. A wild room can supply a cluster with its focal item first. |
| station | Ordered list of optional tools for the room. |
| program, repeat | Assignment order and repeat pool for standard locations. Duplicate names in the repeat pool are intentional. |
| affinities | Preferred adjacent base room uses. Local rules override shared preferences. |
| storeys, unique | Tower hub, entry and priority list for each floor. A nested list picks one option. A sample chooses count rooms. Unique rooms stay out of the repeat pool. |
| landmarks, wonder | Interactive descriptions and motifs. A tower room carries its own wonder. |
| lighting | Preferred preset, optional alternate and probability of the first preset. The phase determines when the choice runs relative to conditions and room uses. |

Shared definitions live in [data](../src/content/data). Edit furnishings.json for fixture groups and shared room preferences, conditions.json for condition descriptions and props, settings.json for filter names and light presets, items.json for item text, and styles.json for palettes.

New bundled locations need an import and array entry in [locations.js](../src/content/data/locations.js). Preserve registration order for existing locations. Reuse supported plan families, layout styles, artwork and item IDs. Specialized geometry, routing, physical light placement, prop drawing and condition effects remain JavaScript. A new algorithm or symbol needs corresponding code.

## Verification and saves

Run `node --test tests/catalog.test.js` for registration, slot stability, invalid-reference checks and fallback storage. Run `npm test` for the full unit suite. With `npm start` running, visit `/tests/browser.html` for editor and export checks.

The drafts store in the delve-forge IndexedDB database uses the existing standalone, seed-link and Foundry world/user keys. Older drafts migrate after a successful write. If IndexedDB fails the editor tries localStorage. Presets remain in localStorage. Drafts are local to the browser and origin. Use Save JSON to keep a portable copy. Editing a bundled definition requires a reload.
