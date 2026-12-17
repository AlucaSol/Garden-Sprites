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
- Push near a log end to swing it. A gardener or pest in the destination can stop it. Pass through brambles with the arrow, enter either stump to tunnel, or brush a scent blossom to lure pests. First use of each feature earns 25 points.
- Walk near a plugged spring for 75 points. Water advances to a flower gate or stepping stones. Finish all dirt and water objectives and wait for the exit to part.
- Leaving earns 100 points, plus 25 for first out in a pair. A catch-free finish earns another 200. Draws give no round win.

**Level Select** lists 30 gardens. Clear the highest unlocked level to unlock the next. **Debug mode** temporarily unlocks everything. Press **Space** during a local round to toggle wall and enemy immunity for all local gardeners. Objectives still apply. Debug selection alone does not change saved unlocks. For development, set `UNLOCK_ALL` in `src/config.js`.

## Online Garden

1. The host chooses **Host Room**, selects an unlocked level and shares the six-character code privately.
2. The other gardener chooses **Join Room**, enters the code and selects **Connect**.
3. Both choose **Ready**. The host controls Gardener 1, the guest controls Gardener 2. Either can request a pause. The host resumes, restarts and advances levels.

Online mode loads [PeerJS 1.5.5](https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js) on demand. PeerJS's public cloud handles signalling. A reliable WebRTC data connection carries input, events and snapshots. The host runs the 30 Hz simulation and sends snapshots every other tick and on important events. The guest interpolates movement. Only sequenced, bounded movement input and room controls are accepted from the guest.

Keep the host page open and visible. Hidden tabs may be throttled. A lost connection pauses the game once detected. Use **Retry** on the host and reconnect the guest using the original code. No host migration is available. Internet access to the CDN and signalling service is required. Restrictive NAT or firewall configurations can prevent direct WebRTC connections without a custom TURN relay. No custom relay is configured.

## Project guide

| Files | Purpose |
| --- | --- |
| `index.html`, `style.css`, `src/main.js`, `src/ui.js` | Canvas, menus, fixed-step loop, sidebar, settings and results |
| `src/config.js` | Edit `SCORE`, `SPEED`, `GAIT`, timers and `progression(n)` for enemy counts, speeds, decision delays and mistakes |
| `src/levels.js`, `src/grid.js` | Handcrafted tutorial, seeded generation, validation, directed graph and BFS |
| `src/game.js`, `src/motion.js` | Simulation, scoring, triggers, movement, collision, AI and atomic log turns |
| `src/input.js`, `src/network.js` | Keyboard and gamepads, room lifecycle, input validation and replication |
| `src/assets.js`, `src/render.js`, `src/sound.js` | Registry, world drawing, pooled effects and original Web Audio synthesis |
| `art/`, `assets/` | SVG authoring scripts and ready-to-serve default and override packs |

Levels 2–30 use deterministic depth-first carving, extra loops, a protected boundary start and a distant exit. Each numbered seed retries deterministically until the geometry passes validation. Both resting log orientations must work solo. Validation also checks the directed bramble return path, pre-flow access to the spring, paired dead-end stumps, spawn positions, occupancy and the first junction. Chasers cannot enter either sanctuary.

To add a feature, assign it to a level in `progression`, reserve its cells in `build` and extend `validate`. Update `canCross` and `blocked` together for barriers. Process proximity and credit in `Game.mechanisms`, increment the map revision on committed topology changes, and include mutable state in `snapshot` and `Replica.accept`. Add art keys, draw in `Renderer.pieces` and test the solo route and transitions. Use at most two feature families per map.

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

With Node.js 22.12 or newer, run `node --test` from the root. There is no install step. The tests cover generation, simulated solo traversal without enemies, gameplay rules, live-chaser stress, replication and asset files. Browser checks are separate. To repeat online verification, use two visible windows, host and join, complete the tutorial, pause from the guest, resume on the host, then reload the guest and reconnect. Check the tally and restored paths on both screens.
#   G a r d e n - S p r i t e s  
 