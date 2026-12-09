# MCPSkins Manager

## 1.2.5

- Added Export Skin for community uploads, including a versioned metadata manifest, related assets, author credits, and manager information.
- Added Export Each to save selected skins as individual community gallery uploads.
- Kept batch exports responsive and added progress feedback, skipped-skin reports, and protection for existing exports.

## 1.2.4

- Reworked how file system is handled. Now set the path in `Select Pack` to your MCPSkins directory. Detects and populates list based on existing packs. Press `New Pack` in pack selection list to create a new pack.

- Updated and refreshed Neo, Soft, Frutiger Aero, and Dark themes.
- Added more tooltips
- Added settings & defaults for the following:
    - Update checker
    - Default and custom statuses
    - Auto hiding arms/magazine when opening model
    - HUD/Icon defaults

## 1.2.3

### Major Changes

- Added an icon and HUD generator with transparent previews, adjustable sizes, padding, rotation, and optional rarity glow. Saved images directly to the skin's icon and HUD files, with confirmation before replacing existing images.

### Quality of Life

- Added **Generate Icons / HUD** as a toolbar action.
- Made arms and extended magazines hidden when opening a model.

## 1.2.2

### Major Changes

- Added LOD generation and status indicators
- Added pack exporting with individual skin selection. Includes a clean runtime ZIP and a full backup option with project files.

### Quality of Life

- Fixed errors when deleting skins or generating LODs.
- Added custom statuses with names, colors, and sort order.
- Added an optional health-check filter for Planned(5) and lower-order statuses.
- Reworked collections manager.
- Added individual skin deletion with options to keep asset files or remove them along with the entry. Included confirmation and cleanup of variant links and level rewards.

## 1.2.1

### Major Changes

- **Animated textures:** Added Blockbench's native Flipbook Editor support, separate PNG frame imports, and vertical strip imports. Included automatic texture and `.png.mcmeta` preparation, custom frame timing, and interpolation.
- **Collection Cases editor:** Added collection metadata editing, case pricing, reward settings, Global Defaults, and an odds preview for the pack's saved skins.
- **Collection renaming:** Added the ability to update a collection name and its matching skin entries across the pack together.
- **New Pack:** Added new pack creation with automatic folder setup and protection for existing packs.
- **Settings:** Added saved preferences for skin defaults, asset preparation, appearance, and health checks, plus a factory reset option.

### Quality of Life

- Added a resizable skin list that remembered its height and stayed within the available space.
- Added **Duplicate Current Frame** as a toolbar action for quicker animation editing.
- Made stock geometry the default for new skins and added controls for enabling custom models or returning to stock geometry.
- Improved Health Check and removed HUD/icon aspect-ratio warnings.
- Added quick access to wikis, Discord, and template files.
- Expanded hover tooltips for clearer explanations.

## 1.2.0

### Major Changes

- **Gun pack scanning:** Find weapons and attachments in TaCZ folders and ZIP packs, plus melee weapons, throwables, and consumables from installed LesRaisins JARs. Discovered IDs appear in the weapon dropdown.
- **Automatic asset preparation:** Finds the source geometry and creates skin-specific copies of missing textures, normal/specular maps, icons, and available HUD/LOD textures. Existing skin files are kept.
- **LesRaisins editing:** Prepare geometry, UV textures, icons, and available maps for melee weapons, throwables, and consumables. Geometry is a Blockbench editing reference; MCPSkins currently applies texture and icon changes to these items.
- **Variants and leveling:** Group skins as variants and set level rewards using kill, headshot, and player-kill goals. Renaming a skin updates its variant links, and duplicates start with empty variant and level lists.
- **More skin fields:** Add skin authors, subtitles, and Limited Edition badges. Skin authors stay separate from the pack author, with support for registry-file author defaults.
- **Rarity manager:** Create custom tiers or override built-in ones. Edit names, colors, order, translation keys, fusion costs, and fusion targets, including weighted targets. Rarity dropdowns, sorting, and default colors use the selected pack's definitions.
- **Live pack health:** The header icon updates automatically as saved files change: red for errors, yellow for warnings, and green when there are no active issues. Ignore individual warnings per pack and restore them later if you need to.
- **Update checker:** Notifies you when a new version is pushed to github.

### Quality of Life

- Split the Asset Inspector into **Data**, **Skin**, and a collapsible **Advanced** section, with clearer headings and subtle field separators.
- Add hover help beside field titles and red asterisks for required fields.
- Hide the fusion-weight input until **Override Fusion Weight** is checked.
- Add **Save and Continue** to unsaved-edit prompts so you can save before switching skins or packs.
- Let **Add Level** create a row before variants are selected. Choosing a reward adds that skin to the variant list automatically.
- Mark variants with a purple diamond in the list. Hover it to see their parent skin.
- Move Health Check beside the pack title and Refresh beside search as small icon buttons.
- Move Rescan into **Gun Packs...** and show a completion summary by item type, including custom rarities.
- Make **Open Folder** create the asset folder when it doesn't exist.
- Remember source choices when packs provide conflicting assets, and keep prepared assets usable when their source pack is unavailable.
- Support different registry filenames and all supported item families while keeping the manual asset workflow available.
- Show the plugin version in its title and update the README for the current workflow.

## 1.1.0

- Make Ctrl/Cmd+A select all pack skins, including filtered-out entries, with a hidden-selection count.

- Add scoped keyboard navigation, selection, duplication, search/save/pack shortcuts, and an in-plugin shortcut guide.

- Add a sortable Progress column, ordered Planned, WIP, Complete, then unassigned.
- Lower the desktop minimum to Blockbench 5.1.0 and support its legacy start-screen section API.

- Add Pack Health Check with saved-file diagnostics and issue navigation.
- Add auto-saving WIP, Planned, and Complete status flags through a context submenu, including multi-selection support.

- Extend the glass design to Neo and Soft with matching light surfaces and coral or lavender accents.

- Rework Frutiger Aero with sky-blue glass surfaces, glossy buttons, readable text, and a matching header and table.

- Sort rarity by common, uncommon, rare, epic, legendary instead of alphabetically.

- Add an automatically populated collection filter beside the rarity filter.

- Add an auto-saving Author field above Recent Packs, updating pack metadata and the remembered author.

- Add a persistent Recent Packs table to Select Pack with Name, Author, Path, and remembered namespaces.

- Add an inline editable pack title with automatic per-pack metadata saving in `mcpskins_manager.json`.

- Add a sortable New column at the right edge of the skin list.

- Add Duplicate Skin to the entry context menu, with unique copy IDs and copies of existing geometry and textures on save.
- Add Ctrl/Cmd and Shift multi-selection with shared metadata editing, mixed-value indicators, and disabled identity controls.
- Preserve untouched fields during bulk saves, check all selected entries for conflicts, and recover batch drafts.
- Show subtle 3:1 HUD and 1:1 icon aspect ratio hints when their images are missing.

## 1.0.8

- Fix Open Model importing shared default normal and specular maps. Missing skin maps are now copied from the defaults to `<skin_id>_n.png` and `<skin_id>_s.png` before import.
- Preserve existing skin maps and original default files, including when reopening an existing skin geometry.

## 1.0.7

- Native dockable panel and start-screen access for Blockbench desktop 5.2.2 or newer.
- Search, rarity filters, sorting, skin metadata editing, and texture previews.
- Direct pack-directory selection with compatible MCPSkins pack settings.
- Searchable suggestions for 54 default TaCZ gun IDs and support for custom IDs.
- Remembered custom weapon-name prefixes and per-skin prefix overrides.
- Open existing skin geometry or create missing model and base-texture copies.
- Import matching normal and specular maps in base-color, normal, specular order.
- Preserve loaded painting, unknown registry fields, and existing asset files.
- Unsaved-draft recovery, discard confirmations, and checks for entries changed on disk.

Save Skin saves registry metadata. Save model and painted texture changes separately through Blockbench.
