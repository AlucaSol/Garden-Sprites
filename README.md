# Garden Sprites

Restore every dirt path by walking over it, free any blocked spring and leave through the flowering thorns. In a pair, both gardeners must escape. The higher score takes the round. Wins carry across retries and levels until you return to the menu.

## Play locally

Serve this directory over HTTP. From the project root, the included optional loopback server runs with a recent Node.js installation and no packages.

```sh
node tools/serve.mjs
```

Open [http://127.0.0.1:8080](http://127.0.0.1:8080) and choose **Local Garden → One Player**. Stop the server with Ctrl+C. To use another port, run `node tools/serve.mjs 8081`. An ordinary static server such as `python -m http.server 8080 --bind 127.0.0.1` also works. Opening the HTML directly with `file://` will break module and manifest loading.

To publish, upload **index.html**, **style.css**, **src/** and **assets/** together, preserving case and directories. Use HTTPS and serve JS as JavaScript and SVG as image/svg+xml. No build, package installation, accounts, Node runtime on the host or backend are needed. Local play loads all art and sound locally.

| Mode | Movement |
| --- | --- |
| Solo or local Gardener 1 | WASD. A connected controller takes priority. Use the left stick or D-pad. Disconnect to return to WASD. |
| Local Gardener 2 | Arrow keys |
| Online | Either keyboard layout or the first controller, independently on each computer |

Press a controller button to let the browser detect it. Move diagonally by combining directions. **Esc** or **Menu** pauses. Use **Settings** to mix master, music and effects. Progress, selected level, best scores, fastest times and volumes use this site's localStorage key `garden.sprites.1`.

- Each new tile earns 10 points, or 5 each on simultaneous contact. Catches cost 100. The gardener returns after one second with two seconds of immunity.
- In pairs, path flowers match the gardener who earned the points. A half-pink, half-blue flower marks shared credit. Crossing a watered patch leaves its colours and scores unchanged.
- Push near a log end to swing it. A gardener or pest in the destination can stop it. Pass through brambles with the arrow, enter either stump to tunnel, or brush a scent blossom to lure pests. First use of each feature earns 25 points.
- Garden levels 23, 26 and 29, odd Himalayan levels from 31 through 59, and Outer Space levels 83, 86 and 89 have four regions connected by rotating logs. Green rings mark open passes and red crosses mark closed ones. Shut one to force a detour or close every exit from a valley to trap ground enemies. Gold links make adjacent logs swing together for one 25-point bonus on first use. Stand in the swing of any linked log to stop a rival from reopening the pass. Birds and winged aliens can still jump the walls. Closed passes also stop ray gun shots.
- A white-flowered thorn curtain is a two-way gardener shortcut or the door to a shelter. A shelter can have two or three ways out. Dirt inside still needs grass.
- Beetles follow the shortest walking route. Caterpillars sprint on sight. Break their view and slip away from the last spot they saw. A raven that stops and turns toward a hedge may hop into a shelter. Its landing gives you a brief head start.
- Walk near a plugged spring for 75 points. Step on hidden gutter sections to uncover them in any order. Both gardeners share discoveries. Water waits at gaps and resumes automatically once you connect the next section. The gate blooms or the stones rise when water arrives. Only gardeners can cross a blooming hedge. Pond stepping stones also let enemies through.
- Leaving earns 100 points, plus 25 for first out in a pair. A catch-free finish earns another 200. Draws give no round win.

The game follows the browser window as you rotate your phone or tablet. If the browser stays upright, tap the tilted phone on the home screen or choose **Menu → Rotate screen** while playing. Tap again to switch back. This only turns the game on your device. It returns to automatic rotation when the browser changes orientation or you reload.

Use the fullscreen icon beside the sound control to toggle fullscreen on supported devices. On tablets the game tries to show touch pads automatically. Toggle **On-screen controls** in Settings, including during a pause. Solo play uses the left pad, local pairs have both, and online players see only their own pad. Hold or slide between arrows to steer.

Between rounds, press **Space** to advance as the local player or online host. Multiplayer starts with a shared three-second countdown on every new level or restart. The clock, both players and all enemies wait for GO.

**Level Select** starts with 30 gardens. Finishing the Royal Garden opens the Himalayas tab with Snowline. The remaining 29 mountain levels appear individually as you progress. Existing saves with all gardens unlocked and a recorded level 30 finish also qualify. Prayer flags mark gardener-only crossings. The stream crab, jumping spider, snow leopard, red panda and bearded vulture follow the beetle, caterpillar, cat, crow and raven roles respectively. Mountain movement speed rises from 5% to 15% above level 30. Wrong turns are 25% less likely for enemies that can make them. Scouts remember sightings 20% longer and the snow leopard predicts turns 20% more often. Finishing the Himalayas unlocks **Outer Space** (61–90). A saved finish on level 60 also counts. Both gardeners start on grass near the lander. Two cyan shields lead out and block aliens and their shots. The ship is scenery you can walk behind. Grow all the paths and complete the water puzzles to activate the portal.

The green alien sprints on sight, the winged alien hops walls, and the orange gunner pursues like a beetle. Look for its warning mark and glowing muzzle. Step sideways before the shot. A hit counts as a regular catch. Shots travel at gardener speed until they strike a barrier. Space uses the Garden speed and decision settings for levels 1–30.

**Archipelago** opens after level 90, including on older saves with a recorded solo or multiplayer finish. Levels 91–120 start at high tide. Grow the light sand, then enter the open treasure chest. The darker rippled sand and wooden planks are crossings and do not count toward completion. The anchor marks your dry starting spot.

- Each island has a loop. Dodge the pirate, the skeleton and the red parrot. It can hop over obstacles and fly across flooded channels to follow you from island to island.
- Cross the channels at low tide. When **Seek land** appears, you have four seconds before water starts flowing in from the sea. Wait on an island or on a plank bridge. Enemies can also use bridges.
- The tide costs the same 100 points as an enemy catch and returns you to the anchor. Enemies head for dry ground during the warning. Those caught underwater fade away and return on the same square as it drains. Archipelago has no springs or irrigation puzzles.

**Pyramids** opens after level 120. The plates on levels 121–150 fire matching spikes. On even levels every press also swaps the raised and lowered walls. Watch out for mummies waiting beside walls.

**Castle** opens after level 150. Levels 151–180 contain six to eight wards. Grow every tan floor tile, including the dungeon cells, then leave through the portcullis. Pits, boulder doorways and spinning walls don’t count toward completion. There are no sprinklers.

- Walk into a spinning wall in the direction of the arrow. It carries you through, even if you release the controls. Both gardeners can cross together. Only gardeners can use the walls.
- A shield marks a refuge. Wait there until the knight passes the exit. The suits of armour patrol separate circuits at 80% of your speed.
- Two bats patrol opposite halves of each castle. They can hunt down the middle, but keep at least four columns apart. They fly at half your speed and rest for four to eight seconds. Bats can fly past the start, but never land within two tiles of it.
- A doorway flashes for one second before releasing a boulder. Duck into a cell with a shackle to let it pass. Boulders roll into dark doorways or drop into pits. A hit costs 100 points and sends you back to the entrance.

Clear the highest unlocked level to unlock the next. **Debug mode** temporarily unlocks everything. Press **Space** during a local round to toggle wall and enemy immunity for all local gardeners. Objectives still apply. Debug selection alone does not change saved unlocks. For development, set `UNLOCK_ALL` in `src/config.js`.

## Online Garden

1. The host chooses **Host Room**, selects an unlocked level and shares the six-character code privately.
2. The other gardener chooses **Join Room**, enters the code and selects **Connect**.
3. Both choose **Ready**. The host controls Gardener 1, the guest controls Gardener 2. Either can request a pause. The host resumes, restarts and advances levels.

Online mode loads [PeerJS 1.5.5](https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js) on demand. PeerJS's public cloud handles signalling. A reliable WebRTC data connection carries input, events and snapshots. The host runs the 30 Hz simulation and sends snapshots every other tick and on important events. Both peers generate the same layout from the numbered level. Snapshots carry its seed, a coverage bitset, actor poses, log positions and swing timing, behaviour, speed and any timed raven crossing. Only the host runs the AI. The guest interpolates movement. Refresh both browsers after deploying an update. Only sequenced, bounded movement input and room controls are accepted from the guest.

Keep the host page open and visible. Hidden tabs may be throttled. A lost connection pauses the game once detected. Use **Retry** on the host and reconnect the guest using the original code. No host migration is available. Internet access to the CDN and signalling service is required. Restrictive NAT or firewall configurations can prevent direct WebRTC connections without a custom TURN relay. No custom relay is configured.

## Project guide

| Files | Purpose |
| --- | --- |
| `index.html`, `style.css`, `src/main.js`, `src/ui.js` | Canvas, menus, fixed-step loop, sidebar, settings and results |
| `src/config.js` | Edit `SCORE`, `SPEED`, `GAIT`, timers and `progression(n)` for enemy counts, speeds, decision delays and mistakes |
| `src/levels.js`, `src/grid.js`, `src/fairness.js`, `src/passes.js` | Handcrafted tutorial, seeded generation, validation, directed graph and BFS |
| `src/islands.js`, `src/tide.js`, `src/coast.js` | Island charts, high-tide circuits, flood timing, retreat routes and coast rendering |
| `src/castle.js`, `src/keep.js`, `src/castle-view.js` | Ward layouts, one-way walls, patrols, bat flights, boulder timing and art |
| `src/game.js`, `src/motion.js` | Simulation, scoring, triggers, movement, collision and atomic log turns |
| `src/ai.js`, `src/raven.js` | Target selection, sight, search memory, hop timing and safe returns |
| `src/input.js`, `src/network.js` | Keyboard and gamepads, room lifecycle, input validation and replication |
| `src/assets.js`, `src/render.js`, `src/landscape.js`, `src/sound.js` | Registry, world drawing, pooled effects and original Web Audio synthesis |
| `art/`, `assets/` | SVG authoring scripts and ready-to-serve default and override packs |

Levels 2–90 use deterministic depth-first carving, extra loops, a protected boundary start and a distant exit. Each numbered seed retries deterministically until the geometry passes validation. Single-log levels must work solo in both orientations. On multi-log levels, all passes start open. Validation removes the crossing edges and checks that every valley retains access to its side of every pivot. Stump tunnels stay within one valley. Tests compare all combinations of open and closed passes with the expected routes for players and enemies. Validation also checks the directed bramble return path, pre-flow access to the spring, paired dead-end stumps, spawn positions, occupancy and the first junction. The exact spawn and exit cells stay protected.

### Tuning and performance

- In `src/config.js`, `FAIRNESS` controls branch lengths, shortcut spacing and detours, the hedge budget and shelter sizes, probabilities and exit counts. Each branch is traced along legal moves to a fork or escape. An overlong branch can be trimmed, connected with a new dirt path or given a two-way gardener-only hedge. The default limit is five cells, roughly 1.1 seconds at full speed.
- `src/fairness.js` checks the reachable exterior from an enemy spawn with the actual curtain edges blocked. Every unprotected corridor must be connected at the start and every protected interior must be excluded. It checks both single-log orientations and water states. A gardener-only crossing reuses `safe.thorns.closed`. No override keys changed.
- `ENEMIES` in `src/config.js` sets speed multipliers, sight, memory, and the raven's hop probability, cooldown and phase lengths in 30 Hz ticks. `progression(n)` still controls the underlying difficulty curve. The raven checks its return route before hopping into a shelter. It starts seeking a way out after three seconds, even if its usual ten-second cooldown is running.
- The renderer rasterises sprites on demand and stores static terrain on an offscreen canvas. Changed paths are painted as growth completes. Resizing, loading another maze, turning a single legacy log or reloading the asset pack refreshes the cache. The display buffer is capped at 4 million pixels and 2× device scale.
- Open [the performance view](http://127.0.0.1:8080/?perf=1) or append `?perf=1` to a hosted URL to see FPS, frame time, draw time and host or local simulation cost. Omit the query parameter for ordinary play.

To add a feature, assign it to a level in `progression`, reserve its cells in `build` and extend `validate`. Update `canCross` and `blocked` together for barriers. Process proximity and credit in `Game.mechanisms`, increment the map revision on committed topology changes, and include mutable state in `snapshot` and `Replica.accept`. Add art keys, draw in `Renderer.pieces` and test the solo route and transitions. Use at most two feature families per map. The passes in `PASS_LAYOUTS` are part of the terrain layout.

## Replace art

Put a transparent image such as `mint-hat.svg` in `assets/overrides/`. Map its key in `assets/overrides/manifest.json` like this.

```json
{
  "character.gardener.one.body": {
    "src": "mint-hat.svg",
    "type": "image",
    "anchor": [0.5, 0.5],
    "scale": 1,
    "forward": "up",
    "frames": 1
  }
}
```

Reload. Paths are relative to the corresponding pack. Only `src` is needed to inherit the other defaults. Canvas anchors are fractions from the top left. Sprites face negative Y. The renderer can correct `right`, `down` or `left` art. For a horizontal sprite strip set `frames` and optional `fps`. Menu and sidebar images use the whole file. Replace `ui.player.one` separately for the sidebar. Leave feet and insect legs off the body art.

The Garden players and portraits carry across all six worlds, including any Garden overrides. The space pack lives in `assets/space/`. Regenerate its SVGs with `node art/space.mjs`. Use the `space.` prefix for world overrides, for example `space.decor.lander` or `space.chaser.gunner.body`.

The mountain pack lives in `assets/himalaya/`. Run `node art/himalaya.mjs` to regenerate it. Prefix a key from its manifest with `himalaya.` in the overrides manifest to change only the mountain version, for example `himalaya.chaser.cat.body`. Terrain variants use suffixes .1 through .3 alongside the base key.

Castle uses `assets/castle/`. Run `node art/castle.mjs` to rebuild its SVGs and manifest. Castle overrides use the `castle.` prefix, for example `castle.chaser.knight.body`.

Archipelago uses `assets/archipelago/`. Rebuild its sprites with `node art/archipelago.mjs`. The pirate uses `archipelago.chaser.beetle.body`, the two skeleton variants use `archipelago.chaser.cat.body` and `archipelago.chaser.crow.body`, and the red parrot uses `archipelago.chaser.raven.body`.

The manager tries the override, the default, then a visible leaf fallback with a warning. Remove the mapping to revert. Edit SVGs directly or edit the masters and run `node art/make.mjs` to regenerate **default** files. Regeneration overwrites direct default edits and preserves overrides. Audio is procedural. Tune the named `sounds` entries in `src/sound.js`.

### Complete image keys

```text
character.gardener.one.body    character.gardener.two.body
chaser.cat.body                chaser.crow.body
chaser.raven.body              chaser.beetle.body
chaser.caterpillar.body
tile.path.dirt                 tile.path.grass              tile.lawn
wall.hedge.straight            wall.hedge.corner
wall.hedge.end                 wall.hedge.junction
safe.thorns.closed
exit.thorns.left.closed        exit.thorns.right.closed
exit.thorns.left.blooming      exit.thorns.right.blooming
interactive.log
interactive.channel.dry        interactive.channel.flowing
interactive.water.plugged      interactive.water.released
interactive.bloom_gate.closed  interactive.bloom_gate.open
interactive.bramble.one_way    interactive.stump.entrance
interactive.scent_blossom
decor.flower.blue              decor.flower.yellow          decor.flower.pink
decor.pond                     decor.stepping_stones
effect.leaf_burst              effect.grass_growth          effect.exit_bloom
menu.background                menu.logo
ui.player.one                  ui.player.two
ui.local    ui.online   ui.levels   ui.settings   ui.help   ui.debug
ui.sound    ui.mute     ui.lock     ui.pause      ui.sprout
ui.solo     ui.duo
```

## Verify

With Node.js 22.12 or newer, run `node --test` from the root. Run `node tools/audit.mjs` for a separate reproducible sweep of 890 maze seeds, covering levels 2–90. Pass another count as the first argument to vary the sample size. There is no install step. The Castle tests run a solo gardener through all 30 levels with active enemies and hazards. They also check multiplayer wall crossings, patrol routes, refuge access, boulder timing and online state. The Archipelago tests cover all 30 island charts, flood connectivity, solo traversal with live tides, enemy retreat and recovery, and multiplayer snapshots. The tests also cover generation, simulated solo traversal without enemies, gameplay rules, live-chaser stress, replication and asset files. Browser checks are separate. To repeat online verification, use two visible windows, host and join, complete the tutorial, pause from the guest, resume on the host, then reload the guest and reconnect. Check the tally and restored paths on both screens.
