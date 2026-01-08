const fs = require("fs/promises");
const path = require("path");

// Overrides for block-to-item conversion
const blockToItemOverrides = {
  "grass_block": "dirt",
  "snowy_grass_block": "dirt",
  "stone": "cobblestone",
  "diamond_ore": "diamond",
  "gold_ore": "raw_gold",
  "redstone_ore": "redstone",
  "iron_ore": "raw_iron",
  "coal_ore": "coal",
  "copper_ore": "raw_copper",
  "snow": "snowball",
  "dead_bush": "stick"
};

// Blacklisted block name strings
const blockBlacklist = [
  "spruce_",
  "birch_",
  "jungle_",
  "acacia_",
  "dark_oak_",
  "mangrove_",
  "cherry_",
  "pale_oak_",
  "crimson_",
  "warped_",
  "bamboo_",
  "deepslate",
  "infested_",
  "stained_",
  "_terracotta",
  "_head"
];

// Whitelisted blocks - these are guaranteed to be included in exact order
// The existing code depends on specific B_xxx constants
const blockWhitelist = [
  // Core terrain blocks (must be in this order for existing code)
  "air",              // B_air = 0
  "water",            // B_water = 1
  "water_1",          // B_water_1 = 2
  "water_2",          // B_water_2 = 3
  "water_3",          // B_water_3 = 4
  "water_4",          // B_water_4 = 5
  "water_5",          // B_water_5 = 6
  "water_6",          // B_water_6 = 7
  "water_7",          // B_water_7 = 8
  "lava",             // B_lava = 9
  "lava_2",           // B_lava_2 = 10
  "lava_4",           // B_lava_4 = 11
  "lava_6",           // B_lava_6 = 12
  "stone",
  "dirt",
  "grass_block",
  "snowy_grass_block",
  "sand",
  "sandstone",
  "cobblestone",
  "bedrock",
  "oak_log",
  "oak_leaves",
  "oak_planks",
  "oak_sapling",
  "oak_wood",
  "mud",
  "ice",
  "snow",
  "snow_block",
  "short_grass",
  "dead_bush",
  "cactus",
  "lily_pad",
  "moss_carpet",
  "torch",
  // Slabs and building
  "oak_slab",
  "stone_slab",
  "cobblestone_slab",
  "glass",
  "glass_pane",
  "crafting_table",
  "furnace",
  "chest",
  "composter",
  // Ores
  "coal_ore",
  "iron_ore",
  "copper_ore",
  "gold_ore",
  "redstone_ore",
  "diamond_ore",
  // Storage blocks
  "coal_block",
  "iron_block",
  "copper_block",
  "gold_block",
  "redstone_block",
  "diamond_block",
  // Flowers
  "poppy",
  "dandelion",
  "azure_bluet",
  "oxeye_daisy",
  "cornflower",
  "lily_of_the_valley",
  "rose_bush",
  "peony",
  "sunflower",
  "lilac",
  // Plants
  "tall_grass",
  "fern",
  "large_fern",
  "red_mushroom",
  "brown_mushroom",
  "sugar_cane",
  "wheat",
  "farmland",
  "pumpkin",
  "melon",
  // Wood items
  "oak_fence",
  "oak_fence_gate",
  "oak_door",
  "oak_trapdoor",
  "oak_stairs",
  "oak_button",
  "oak_pressure_plate",
  "bookshelf",
  "ladder",
  "vine",
  // Stone variants
  "stone_stairs",
  "cobblestone_stairs",
  "stone_bricks",
  "mossy_stone_bricks",
  "cracked_stone_bricks",
  "chiseled_stone_bricks",
  "mossy_cobblestone",
  "bricks",
  "gravel",
  "clay",
  "coarse_dirt",
  "podzol",
  "mycelium",
  // Decoration
  "cobweb",
  "white_wool",
  "hay_block",
  "white_bed",
  "red_bed",
  // Redstone
  "redstone_wire",
  "redstone_torch",
  "lever",
  "stone_button",
  "note_block",
  "jukebox",
  "tnt",
  // Advanced
  "obsidian",
  "crying_obsidian",
  "glowstone",
  "sea_lantern",
  "lantern",
  "campfire",
  "smoker",
  "blast_furnace",
  "anvil",
  "enchanting_table",
  "brewing_stand",
  "cauldron",
  "hopper",
  "dispenser",
  "dropper",
  // Misc
  "netherrack",
  "soul_sand",
  "magma_block",
  "nether_bricks",
  "sponge",
  "wet_sponge",
  "bone_block",
  "spawner",
  "jack_o_lantern",
  "carved_pumpkin",
  "cocoa",
  "end_stone",
  "prismarine",
  "dark_prismarine",
  "prismarine_bricks",
  "sea_pickle",
  "kelp",
  "dried_kelp_block",
  "observer",
  "piston",
  "sticky_piston",
  "slime_block",
  "honey_block",
  "tripwire_hook",
  "daylight_detector",
  "target",
  "bell",
  "tube_coral_block",
  "brain_coral_block",
  "bubble_coral_block",
  "fire_coral_block",
  "horn_coral_block"
];

// Currently supported biomes
const biomes = [
  "plains",
  "mangrove_swamp",
  "desert",
  "snowy_plains",
  "beach",
  "forest",
  "taiga",
  "savanna",
  "jungle",
  "swamp",
  "meadow",
  "sunflower_plains",
  "birch_forest",
  "old_growth_pine_taiga"
];

// Damage types - keep these in sync with what the code expects
const damageTypes = [
  "generic", "fall", "lava", "cactus", "on_fire", "freeze", "drown",
  "starve", "mob_attack", "player_attack", "arrow", "explosion", "wither",
  "magic", "cramming", "thorns", "lightning_bolt", "void", "in_wall",
  "out_of_world", "sweet_berry_bush"
];

// Extract item and block data from PrismarineJS minecraft-data
async function extractItemsAndBlocks () {
  const dataPath = __dirname + "/package/minecraft-data/data/pc/1.21.8";

  // Load blocks and items from PrismarineJS data
  const blocksJson = JSON.parse(await fs.readFile(`${dataPath}/blocks.json`, "utf8"));
  const itemsJson = JSON.parse(await fs.readFile(`${dataPath}/items.json`, "utf8"));

  // Create name-id pair objects
  const blocks = {}, items = {}, blockRegistry = {};

  for (const block of blocksJson) {
    const name = block.name;
    // Check if a part of this block's name is in the blacklist
    let found = false;
    for (const str of blockBlacklist) {
      if (name.includes(str)) {
        found = true;
        break;
      }
    }
    if (found) continue;

    blocks[name] = block.defaultState;
    blockRegistry[name] = block.id;

    // Include "snowy" variants of blocks as well (grass_block)
    if (block.states && block.states.some(s => s.name === "snowy")) {
      const snowyState = block.minStateId + 1; // snowy state is typically +1
      blocks["snowy_" + name] = snowyState;
    }
  }

  // Handle water and lava fluid levels manually
  const waterBlock = blocksJson.find(b => b.name === "water");
  if (waterBlock) {
    for (let i = 1; i <= 7; i++) {
      blocks["water_" + i] = waterBlock.minStateId + i;
    }
  }
  const lavaBlock = blocksJson.find(b => b.name === "lava");
  if (lavaBlock) {
    for (let i = 2; i <= 6; i += 2) {
      blocks["lava_" + i] = lavaBlock.minStateId + i;
    }
  }

  for (const item of itemsJson) {
    items[item.name] = item.id;
  }

  /**
   * Create a block network ID palette.
   */
  const palette = {};
  const mapping = [], mappingWithOverrides = [];

  // Handle explicitly whitelisted blocks first
  for (const block of blockWhitelist) {
    if (!(block in blocks)) {
      console.warn(`Warning: block "${block}" not found in Minecraft data, skipping`);
      continue;
    }
    palette[block] = blocks[block];
    mapping.push(items[block] || 0);
    mappingWithOverrides.push(items[blockToItemOverrides[block]] || items[block] || 0);
    if (mapping.length === 256) break;
  }

  // Continue adding blocks with matching items up to 256
  for (const block in blocks) {
    if (mapping.length >= 256) break;
    if (!(block in items)) continue;
    if (block in palette) continue; // Skip already added blocks
    palette[block] = blocks[block];
    mapping.push(items[block] || 0);
    mappingWithOverrides.push(items[blockToItemOverrides[block]] || items[block] || 0);
  }

  return { blocks, items, palette, mapping, mappingWithOverrides, blockRegistry };
}

// Write an integer as a VarInt
function writeVarInt (value) {
  const bytes = [];
  while (true) {
    if ((value & ~0x7F) === 0) {
      bytes.push(value);
      return Buffer.from(bytes);
    }
    bytes.push((value & 0x7F) | 0x80);
    value >>>= 7;
  }
}

// Serialize a single registry
function serializeRegistry (name, entries) {
  const parts = [];

  parts.push(Buffer.from([0x07]));

  const nameBuf = Buffer.from(name, "utf8");
  parts.push(writeVarInt(nameBuf.length));
  parts.push(nameBuf);

  parts.push(writeVarInt(entries.length));

  for (const entryName of entries) {
    const entryBuf = Buffer.from(entryName, "utf8");
    parts.push(writeVarInt(entryBuf.length));
    parts.push(entryBuf);
    parts.push(Buffer.from([0x00]));
  }

  const fullData = Buffer.concat(parts);
  const lengthBuf = writeVarInt(fullData.length);

  return Buffer.concat([lengthBuf, fullData]);
}

// Serialize a tag update
function serializeTags (tags) {
  const parts = [];

  parts.push(Buffer.from([0x0D]));

  parts.push(writeVarInt(Object.keys(tags).length));

  for (const type in tags) {
    const identifier = Buffer.from(type, "utf8");
    parts.push(writeVarInt(identifier.length));
    parts.push(identifier);

    parts.push(writeVarInt(Object.keys(tags[type]).length));

    for (const tag in tags[type]) {
      const identifier = Buffer.from(tag, "utf8");
      parts.push(writeVarInt(identifier.length));
      parts.push(identifier);
      parts.push(writeVarInt(Object.keys(tags[type][tag]).length));
      for (const id of tags[type][tag]) {
        parts.push(writeVarInt(id));
      }
    }
  }

  const fullData = Buffer.concat(parts);
  const lengthBuf = writeVarInt(fullData.length);

  return Buffer.concat([lengthBuf, fullData]);
}

function toVarIntBuffer (array) {
  const parts = [];
  for (const num of array) {
    parts.push(writeVarInt(num));
  }
  return Buffer.concat(parts);
}

function toCArray (buffer) {
  const hexBytes = [...buffer].map(b => `0x${b.toString(16).padStart(2, "0")}`);
  const lines = [];
  for (let i = 0; i < hexBytes.length; i += 12) {
    lines.push("  " + hexBytes.slice(i, i + 12).join(", "));
  }
  return lines.join(",\n");
}

const requiredRegistries = [
  "cat_variant",
  "chicken_variant",
  "cow_variant",
  "frog_variant",
  "painting_variant",
  "pig_variant",
  "wolf_sound_variant",
  "wolf_variant",
  "damage_type"
];

async function convert () {
  const outputPath = __dirname + "/src/registries.c";
  const headerPath = __dirname + "/include/registries.h";

  const registryBuffers = [];

  // For mob variants, we just need one valid variant
  for (const registry of requiredRegistries) {
    if (registry.endsWith("variant")) {
      registryBuffers.push(serializeRegistry(registry, ["temperate"]));
    } else if (registry === "damage_type") {
      registryBuffers.push(serializeRegistry(registry, damageTypes));
    }
  }

  // Send biomes separately
  registryBuffers.push(serializeRegistry("worldgen/biome", biomes));
  // Send dimensions separately - we only use "overworld"
  registryBuffers.push(serializeRegistry("dimension_type", ["overworld"]));
  const fullRegistryBuffer = Buffer.concat(registryBuffers);

  const itemsAndBlocks = await extractItemsAndBlocks();

  const tagBuffer = serializeTags({
    "fluid": {
      "water": [ 1, 2 ],
      "lava": [ 3, 4 ]
    },
    "block": {
      "mineable/pickaxe": [
        itemsAndBlocks.blockRegistry["stone"],
        itemsAndBlocks.blockRegistry["stone_slab"],
        itemsAndBlocks.blockRegistry["cobblestone"],
        itemsAndBlocks.blockRegistry["cobblestone_slab"],
        itemsAndBlocks.blockRegistry["sandstone"],
        itemsAndBlocks.blockRegistry["ice"],
        itemsAndBlocks.blockRegistry["diamond_ore"],
        itemsAndBlocks.blockRegistry["gold_ore"],
        itemsAndBlocks.blockRegistry["redstone_ore"],
        itemsAndBlocks.blockRegistry["iron_ore"],
        itemsAndBlocks.blockRegistry["coal_ore"],
        itemsAndBlocks.blockRegistry["copper_ore"],
        itemsAndBlocks.blockRegistry["furnace"],
        itemsAndBlocks.blockRegistry["iron_block"],
        itemsAndBlocks.blockRegistry["gold_block"],
        itemsAndBlocks.blockRegistry["diamond_block"],
        itemsAndBlocks.blockRegistry["redstone_block"],
        itemsAndBlocks.blockRegistry["coal_block"],
        itemsAndBlocks.blockRegistry["copper_block"]
      ].filter(Boolean),
      "mineable/axe": [
        itemsAndBlocks.blockRegistry["oak_log"],
        itemsAndBlocks.blockRegistry["oak_planks"],
        itemsAndBlocks.blockRegistry["oak_wood"],
        itemsAndBlocks.blockRegistry["oak_slab"],
        itemsAndBlocks.blockRegistry["crafting_table"],
        itemsAndBlocks.blockRegistry["chest"]
      ].filter(Boolean),
      "mineable/shovel": [
        itemsAndBlocks.blockRegistry["grass_block"],
        itemsAndBlocks.blockRegistry["dirt"],
        itemsAndBlocks.blockRegistry["sand"],
        itemsAndBlocks.blockRegistry["snow"],
        itemsAndBlocks.blockRegistry["snow_block"],
        itemsAndBlocks.blockRegistry["mud"],
        itemsAndBlocks.blockRegistry["gravel"],
        itemsAndBlocks.blockRegistry["clay"],
        itemsAndBlocks.blockRegistry["farmland"]
      ].filter(Boolean),
      "leaves": [
        itemsAndBlocks.blockRegistry["oak_leaves"]
      ].filter(Boolean),
      "mineable/hoe": [
        itemsAndBlocks.blockRegistry["hay_block"],
        itemsAndBlocks.blockRegistry["dried_kelp_block"],
        itemsAndBlocks.blockRegistry["sponge"],
        itemsAndBlocks.blockRegistry["wet_sponge"]
      ].filter(Boolean)
    },
    "item": {
      "planks": [
        itemsAndBlocks.items["oak_planks"]
      ].filter(Boolean)
    }
  });

  const networkBlockPalette = toVarIntBuffer(Object.values(itemsAndBlocks.palette));

  const sourceCode = `\
#include <stdint.h>
#include "registries.h"

// Binary contents of required "Registry Data" packets
uint8_t registries_bin[] = {
${toCArray(fullRegistryBuffer)}
};
// Binary contents of "Update Tags" packets
uint8_t tags_bin[] = {
${toCArray(tagBuffer)}
};

// Block palette
uint16_t block_palette[] = { ${Object.values(itemsAndBlocks.palette).join(", ")} };
// Block palette as VarInt buffer
uint8_t network_block_palette[] = {
${toCArray(networkBlockPalette)}
};

// Block-to-item mapping
uint16_t B_to_I[] = { ${itemsAndBlocks.mappingWithOverrides.join(", ")} };
// Item-to-block mapping
uint8_t I_to_B (uint16_t item) {
  switch (item) {
    ${itemsAndBlocks.mapping.map((c, i) => c ? `case ${c}: return ${i};\n    ` : "").join("")}
    default: break;
  }
  return 0;
}
`;

  const headerCode = `\
#ifndef H_REGISTRIES
#define H_REGISTRIES

#include <stdint.h>

// Binary packet data (${fullRegistryBuffer.length + tagBuffer.length} bytes total)
extern uint8_t registries_bin[${fullRegistryBuffer.length}];
extern uint8_t tags_bin[${tagBuffer.length}];

extern uint16_t block_palette[256]; // Block palette
extern uint8_t network_block_palette[${networkBlockPalette.length}]; // Block palette as VarInt buffer
extern uint16_t B_to_I[256]; // Block-to-item mapping
uint8_t I_to_B (uint16_t item); // Item-to-block mapping

// Block identifiers
${Object.keys(itemsAndBlocks.palette).map((c, i) => `#define B_${c} ${i}`).join("\n")}

// Item identifiers
${Object.entries(itemsAndBlocks.items).map(c => `#define I_${c[0]} ${c[1]}`).join("\n")}

// Biome identifiers
${biomes.map((c, i) => `#define W_${c} ${i}`).join("\n")}

// Damage type identifiers
${damageTypes.map((c, i) => `#define D_${c} ${i}`).join("\n")}

#endif
`;

  await fs.writeFile(outputPath, sourceCode);
  await fs.writeFile(headerPath, headerCode);
  console.log(`Done. Wrote to registries.c and registries.h`);
  console.log(`Block palette size: ${Object.keys(itemsAndBlocks.palette).length}`);
}

convert().catch(console.error);
