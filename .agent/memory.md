# Agent Memory - bareiron Minecraft Server

## Project Overview
Bareiron is a minimalist Minecraft server written in C, designed for memory-restrictive embedded systems like ESP32. It targets Minecraft 1.21.8 (protocol 772).

## Build Commands

### Registry Generation (Required First!)
The registries must be generated before building. This requires:
1. Download Minecraft server JAR to `notchian/` directory
2. Run registry extraction with Java:
   ```bash
   cd notchian
   java -DbundlerMainClass="net.minecraft.data.Main" -jar server.jar --all
   ```
3. Generate C headers from registries:
   ```bash
   node build_registries.js
   ```

### Building
```bash
gcc src/*.c -O2 -Iinclude -o bareiron
```

Or use the provided build script (also runs the server):
```bash
./build.sh
```

For Windows (MinGW64):
```bash
gcc src/*.c -O2 -Iinclude -o bareiron.exe -static -lws2_32 -pthread
```

## Architecture Notes
- **src/procedures.c**: Core game logic, player handling, mob AI, server tick
- **src/packets.c**: Minecraft protocol packet handling
- **src/worldgen.c**: Terrain generation with biomes
- **src/structures.c**: Structure placement (trees, etc.)
- **include/globals.h**: Configuration options (#define flags)
- **include/registries.h**: Auto-generated block/item IDs

## Key Configuration Options (globals.h)
- `MAX_PLAYERS`: Player slots in memory (default: 16)
- `VIEW_DISTANCE`: Render distance in chunks (default: 2)
- `TIME_BETWEEN_TICKS`: Tick rate in microseconds (default: 1s)
- `ENABLE_SHOOTING_STARS`: New feature - meteor events at night

## Patterns Observed
- Features are toggled with `#ifdef` preprocessor directives
- Network packets use VarInt encoding (writeVarInt/readVarInt)
- Player data stored in fixed-size arrays for memory efficiency
- Block IDs use a 256-entry palette for compression
- Server tick runs periodic events based on `server_ticks` counter

## Lessons Learned
1. Registry headers must be generated from official Minecraft server data
2. Build is straightforward gcc compilation, no complex build system
3. Code uses minimal dependencies - standard C library + platform-specific networking
4. Memory-first design means fixed arrays, minimal heap allocation
5. UTF-8 strings in C require careful escaping (use string concatenation to avoid hex sequence issues)
