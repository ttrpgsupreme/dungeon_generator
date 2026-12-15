# Delve Forge furnishing review

## Trying the preview

Run the repository's usual static server. Open [the study](./furnishing-review.html) for the reference board, scale comparisons, painting guide and identical room crops. In **Styles**, choose **Painted oak**. New maps start with Painted oak. Switching styles changes the rendering of existing reservations without regenerating any rooms. The nine earlier sets are still available.

Under **Edit → Items**, use **Add items** to browse or search for a type, construction or category. Choose a construction beside the thumbnail, or select Automatic for a room-informed choice. Click and move onto the map, or drag the card. Native drag and drop uses browser drag events, so use click-to-place for uninterrupted keyboard and wheel input. The star marks a favourite. The collection filter includes the last 16 placed types. Preferences and expanded sections are local to this browser.

**On map** includes all floors. Select a row to focus the item, including hidden or locked items. Change its custom group in the inspector. Hide removes the furnishing and its supported objects from the rendered map, including exported images. Independently configured lights are separate. Edit lock prevents manual changes until unlocked. Use the regeneration lock to retain a furnishing through a room redesign. Duplicate offsets the copy by half a square on each axis so it can be dragged away.

| While placing or moving | Action |
| --- | --- |
| Ctrl + wheel or bracket keys | Rotate five degrees |
| R or Shift + R | Turn a quarter turn in either direction |
| Shift + wheel or plus / minus | Resize by a quarter square |
| Hold Alt | Snap the centre to quarter squares |
| Escape or right-click | Cancel the current drag |
| Release | Apply the final position, size and angle in one undo step |

## Architecture and limits

The original map renderer already drew offscreen and cached original ink images. The editor kept a high-resolution crop above the backing map. Item dragging already had a separate canvas, but repainting the overlay could remove it. Pointer bursts repeatedly measured layout, ran hit tests and updated the DOM. Some pending tabletop operations read drag state after release. The original preview width test alone could not catch a missing or transparent image.

The editor now coalesces motion into animation frames. The preview uses the map item renderer with a centred pivot, a bucketed pixel density and a compositor transform. Final pointer coordinates are processed synchronously. Static geometry, lighting, persistence, validation and history do not run per pointer sample. Releasing still triggers the usual full validation and map redraw. Separate wheel commands on an already selected item remain separate edits. High zoom reserves up to 25% extra pixel density and reuses a sufficiently detailed crop during small changes. The crop stays bounded by 4096 pixels per edge and ten million pixels. A fast pan can still reveal a lower-resolution margin until the next crop arrives.

The library joins the existing composition records and room profiles with searchable sections, preview measurements, variants and placement metadata. No saved-map conversion is required. Generated rooms retain their original collision cells. Oak fits its drawings inside those reservations and extends support surfaces to cover attached objects. New manual sizes round to quarter squares. The five-foot scale sheet shows the intended sizes before these adjustments. All 196 items have a drawing and reference dimensions. Twelve items offer three named construction or fill choices. Automatic selection uses local purpose, wealth, condition, culture and biome. Existing generated maps retain their conservative grid reservations to avoid invalidating older layouts.

## Measurement

Open [the interaction benchmark](../tests/item-performance.html) without other tests running. In-app Chromium on Windows, Ryzen 5 3600XT, 12 logical processors, device pixel ratio 1, 1400 × 850 fixture. Seed Paint, inn, one level, Illustrated, parchment. The same script ran against ea6341c and the modified tree. Each run uses 12 warm-up frames and 60 measured frames with eight synthetic moves each and Ctrl + wheel every sixth frame. Times are median / 95th percentile in milliseconds.

| Rooms / props | Build | Frame interval | Event dispatch burst | Time to next animation callback |
| --- | --- | --- | --- | --- |
| 8 / 62 | Before | 16.70 / 19.60 | 4.30 / 6.70 | 16.60 / 19.60 |
| 8 / 62 | After | 16.60 / 17.90 | 0.10 / 0.40 | 15.50 / 16.70 |
| 72 / 426 | Before | 16.70 / 22.30 | 8.70 / 12.30 | 16.60 / 22.20 |
| 72 / 426 | After | 16.70 / 21.90 | 0.10 / 0.40 | 14.60 / 20.10 |

The [Painted oak run](../tests/item-performance.html?style=oak) measured 16.70 / 19.70 ms and 16.60 / 24.40 ms frame intervals on the small and large maps respectively. Both had 0.10 / 0.30 ms dispatch and 60/60 preview bounds. Next-callback timings were 15.60 / 18.70 and 14.70 / 22.60 ms.

Dispatch excludes deferred work. The next callback approximates input delay and excludes display scanout. Preview bounds were present on 60/60 frames in both versions. A second modified run gave frame p95 of 21.5 and 22.5 ms respectively. Short runs vary. The median is near 60 fps and the slowest frames still miss that budget.

## Reproduction and provenance

Run `node --test tests/*.test.js` and open [browser checks](../tests/browser.html). Composition fixtures exercise five candidate plans for each of 519 profiles. Additional shapes exercise viable plans and unsuitable-room behavior. The tests cover model validation, legacy drafts, preview pixels, style switching, editing, nested floors and Foundry bundle generation. A live Foundry server is outside this check.

The study links to the 2-Minute Tabletop catalogue, Typical Tavern, Broken Furniture, Dwarven Burrow, Metalsmith’s Workshop and Pandalf31’s village. The published thumbnails link back to the authors. The three user-supplied visual examples are displayed only in this local review workspace from untracked tmp/reference0.webp through tmp/reference2.webp. They are not packaged for redistribution. The 30 initial studies and 166 additional items in src/illustration/oak.js and src/illustration/oak-details.js are original programmatic drawings. No reference image is embedded in application assets or exported maps.
