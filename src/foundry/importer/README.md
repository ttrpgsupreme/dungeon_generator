# Delve Forge Importer for Foundry VTT 14

Install either this small importer or the full Delve Forge module, which includes it.

1. Extract the module archive into Foundry's Data/modules directory. Check for dungeon-architect-importer/module.json. Restart Foundry and enable Delve Forge Importer in Manage Modules.
2. In Delve Forge, use Export > Foundry VTT 14. Leave that map ZIP intact.
3. As GM, open Configure Settings > Module Settings > Delve Forge Importer > Import dungeon ZIP. You can also use the ZIP button under Token Controls.
4. Select the map ZIP, check the floor names and counts, then click Create scenes. Review the new scenes in the Scenes directory before activating one.

The host must allow uploads to persistent module storage. Each import uses new filenames and creates separate inactive scenes. If a later step fails, the importer attempts to remove only scenes created in that run and reports uploaded background paths for manual cleanup.

The importer accepts original Delve Forge Foundry exports up to 256 MB and three floors. Recompressed archives, editable draft JSON, arbitrary Foundry exports and the module installer are unsupported. The scene ZIP contains no journal pages. To create linked journals use the full module with the editable draft.
