# Local artwork packs for Delve Forge

Design proposal. Start with loose transparent PNGs from a user-selected folder. The first pilot should cover a desk, chair, empty table, decorated table, mug and book. This tests rotation, surface placement and alternate art in a single room.

## What the mapper would show

1. Group filenames by likely item. Suggest "Writing Desk Oak 02" as a desk variant. Ask for review when multiple roles match. A bedside table and a dining table support different props.
2. Show a thumbnail beside the built-in symbol on a grid. Let the user mark the physical bounds, front edge, clear tabletop and any areas already painted with clutter. Apply the calibration to related variants.
3. Preview a furnished room with the same seed before and after. Offer pack defaults per project and an individual override in the item inspector.
4. Store images locally in IndexedDB. Allow sharing just the mapping and credit information. Track the creator, source, terms and attribution for each pack. Check the specific pack terms for the intended export.

## Example mapping

The filenames and measurements here are illustrative.

```json
{
  "version": 1,
  "id": "local.study",
  "items": [
    {
      "type": "desk",
      "variant": "oak",
      "file": "Furniture/Writing Desk Oak 02.png",
      "cells": [2, 1],
      "bounds": [0.05, 0.08, 0.90, 0.80],
      "pivot": [0.5, 0.48],
      "rotationOffset": 90,
      "surface": [0.12, 0.15, 0.76, 0.60],
      "occupied": [[0.12, 0.15, 0.20, 0.30]]
    },
    {
      "type": "mug",
      "variant": "pewter",
      "file": "Props/Mug 01.png",
      "cells": [0.25, 0.25]
    }
  ]
}
```

Rectangles use normalized left, top, width and height in the original image. Align physical bounds with the existing footprint, allowing transparent padding and painted shadows outside it. Apply the clockwise correction around the pivot before the item's rotation. Transform the surface rectangles into furniture-local coordinates for slot checks.

## Integration

- Keep the existing item type, size, locks and child positions in the map. Resolve art by explicit variant, then seeded compatible variant, then built-in drawing. Save stable pack and variant IDs so folder order cannot change a map.
- In core/tabletop.js, test proposed slots against clear and occupied areas. For an existing desk with a manually positioned book, reject any art variant that would cover that book. A pre-set banquet table can have an empty list of usable surfaces.
- Use the same image resolver for the editor, gallery, map and Foundry export. Preload only used variants. If a pack is missing, show a relink notice and retain every editable item with default art.
- Test by switching art on a rotated desk, reloading with the pack absent, then relinking it. Compare map geometry, child positions and generated layout IDs at each step. Test repeated counter sections separately so a long counter never stretches a single painted drawer.
