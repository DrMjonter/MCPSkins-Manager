# MCPSkins skin upload format, version 1

**Export Skin** creates a ZIP named `MCPSkin_<skin-id>.zip`. The website detects it by the file **`mcpskins-skin.json` at the ZIP root**, not by the ZIP filename.

This is an interchange format for one skin. It is not a ready-to-install runtime pack. No upload or account connection is performed by the plugin.

## Detection

Parse `mcpskins-skin.json` as UTF-8 JSON and check:

```json
{
  "format": "mcpskins.skin",
  "format_version": 1
}
```

Reject unsupported format versions rather than guessing. The accompanying [JSON Schema](skin-upload-v1.schema.json) describes the envelope. MCPSkins skin and registry fields are preserved as open objects so new fields are not lost.

## ZIP layout

```text
mcpskins-skin.json
assets/mcpskins/textures/skins/tacz/uzi/uzi_copper.png
assets/mcpskins/textures/skins/tacz/uzi/uzi_copper_n.png
assets/mcpskins/textures/skins/tacz/uzi/uzi_copper_s.png
assets/mcpskins/textures/skins/tacz/uzi/uzi_copper_icon.png
assets/mcpskins/textures/skins/tacz/uzi/uzi_copper_hud.png
references/models/uzi_copper.geo.json
```

Only existing, related files are included. Other possible entries are LOD textures and models, skin animation JSON, PNG `.mcmeta` sidecars, custom rarity definitions, matching Collection Cases definitions and their referenced resources, and filtered skin-language files. Other skins, `.bbmodel` projects, numbered-frame workspaces, and unrelated pack assets are excluded.

## Manifest fields

| Field | Meaning |
| --- | --- |
| `format`, `format_version` | The format discriminator and schema version. Independent of the plugin version. |
| `exported_at` | UTC ISO timestamp. |
| `generator` | Plugin ID, name, and version. |
| `skin` | The exact saved skin entry, including unknown fields. This is the authoritative skin object. |
| `registry.path` | Original pack-relative registry path, such as `data/example/skins/uzi_skins.json`. |
| `registry.namespace` | Original registry data namespace. |
| `registry.metadata` | All original registry-level fields except `skins`, including `base_gun`/other base-item key, file author, and unknown fields. Other skin entries are never included. |
| `pack` | Source pack title, author, and optional version. Pack author is separate from skin authors. |
| `author` | Original per-skin author, registry author, and resolved effective skin author; each can be `null`. The pack author is never used as a skin-author fallback. |
| `rarity` | Resolved rarity ID, display name, color, and order. Unknown tiers have `null` color/order and a notice. |
| `manager` | Progress status (including custom definition), weapon display name, saved name prefix, model references, and whether a runtime custom model is present. |
| `assets` | File descriptors. Each includes ZIP `path`, `role`, `runtime_path`, byte `size`, and `content_type`. PNGs also include frame dimensions; models can include `model_reference`. |
| `supporting_data` | Relevant rarity, collection, and language definitions as `{kind, path, data}`. Corresponding files are included in the ZIP. |
| `relationships` | Referenced variant IDs and parent information. Parent records contain their ID, name, and levels that reward this variant. |
| `dependencies.weapon` | Required base weapon/item ID and type. The original gun pack/mod is not bundled. |
| `dependencies.skins` | Referenced skins not included in this single-skin upload, each marked `bundled: false`. |
| `dependencies.resources` | Resource-location strings found in included JSON whose assets are not present in the source pack. These may need external content. |
| `warnings` | Notices such as missing optional previews, unknown rarity definitions, or unbundled variants. |

### Asset roles and model behavior

Common roles are `color`, `normal`, `specular`, `icon`, `hud`, `hud_empty`, `lod`, plus their `_n`/`_s` companions. Other roles include `animation_metadata`, `animation`, `model`, `lod_model`, `editing_reference`, `rarity`, `collection`, `language`, and `resource`.

**`runtime_path: null` means reference-only.** Use these files for website previews or editing, but never copy them into runtime geometry overrides automatically. The plugin normally keeps stock geometry enabled even though an editing model exists.

Runtime models use roles `model` and `lod_model` and have an explicit `runtime_path`. `manager.custom_model` describes the main model; an LOD override can exist independently. `manager.main_reference` can describe the stock weapon's model even when there is no main-model override.

Color and normal/specular PNGs keep their saved bytes. Animated PNG strips retain their `.png.mcmeta`, including playback order and individual frame durations. No flattening, image conversion, or geometry simplification is performed.

## Recompiling a runtime pack

1. Validate the ZIP and manifest before extracting or displaying content.
2. Build the skin registry from `registry.metadata` plus `skins: [manifest.skin]`. Preserve unknown fields. When combining multiple uploads, group compatible entries by weapon/item type and registry defaults.
3. Preserve per-skin authors. If source registry authors differ when merging, materialize each entry's `author.effective` onto the output skin rather than letting another file's author replace it. Never substitute `pack.author`.
4. Copy runtime files to their explicit `runtime_path`. Skip files whose `runtime_path` is `null`. Resolve path/definition conflicts between uploads instead of silently overwriting them.
5. Include or merge relevant rarity and language definitions. Language files are filtered to this skin, its collection label, and included rarity IDs. Some rarity tiers still require a client resource-pack translation key.
6. Collection Cases metadata is optional and separate from core skin metadata. A `collection: "*"` definition is a source pack's global default; resolve its effective values for this collection before combining packs, or ask the user before applying it globally.
7. Resolve `dependencies.skins` before preserving variants/levels. Their IDs remain in the original skin object, but their entries and textures are not bundled. If the user wants a standalone skin, explicitly remove unresolved variant/level links in the compiled copy; do not alter the stored upload silently.
8. Keep the external weapon/mod dependency visible to downloaders. Stock geometry does not become self-contained simply because an editing reference is included.

If changing a skin ID or namespace, rewrite its related resource paths, model suffixes, localization keys, and variant/level references together. Do not simply rename the main PNG.

Manager progress status belongs to the website/editor layer, not the MCPSkins skin entry. It can be retained in website metadata or used to generate manager metadata for a downloaded project. It must not be inserted into runtime skin JSON as a new field.

## Import validation

Treat every community upload as untrusted even if it claims to come from this plugin. Reject absolute paths, traversal components, backslashes, drive prefixes, duplicate ZIP names, symbolic links, encrypted entries, and unsupported compression. Apply upload, expanded-size, entry-count, and image-dimension limits independently of the client. Decode and validate PNGs rather than trusting their headers or claimed dimensions.

Every `assets[].path` must exist exactly once and its size must match the descriptor. Every runtime destination must be a safe path under `assets/` or `data/`. Reject conflicting duplicate destinations. Parse and validate referenced JSON as data, never executable code; original geometry/resource JSON can contain comments or trailing commas. Compare inline supporting definitions with their included files and reject contradictions. Avoid unsafe prototype-key merges when preserving arbitrary JSON fields.

Author names and the generator identity are descriptive metadata, not proof of ownership or authentication.

## Export behavior

The exporter reads saved files, offers Save / Discard / Cancel for pending registry edits, and stops if related model/texture painting is unsaved. A missing primary color texture blocks export; optional missing images become notices. Source files are checked for changes while the archive is built. Pack contents and registries are not modified. The save dialog starts in the sibling `mcpskins/Packed` directory.
