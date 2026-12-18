# Dario Survival Runner

English endless-runner builds of the satirical Dario / Claude ban game.

| File | Version |
| --- | --- |
| `01-dino-english.html` | Chrome Dino style side-scroller |
| `02-temple-run-english.html` | Temple Run style |
| `03-subway-surfers-english.html` | Subway Surfers style |
| `assets/` | Source sprites, obstacles, audio, and unused backgrounds |

Each HTML file is self-contained. Download it and open it in a browser, or open `index.html` and pick a version.

The background images in `assets/backgrounds/` are included as source material and are not used by the current builds.

## Editing a game

Edit the template in `src/`, not the HTML file in the repository root. Templates reference images and sounds as `asset:assets/...` paths, and the build inlines them as base64 data URIs:

```sh
node tools/build.mjs          # rebuild all three games
node tools/build.mjs --check  # fail if a built file is out of date
```

The build fails if a referenced asset is missing, so an image that exists only on one machine shows up as an error instead of a silently missing sprite. It needs Node.js 18 or later and has no dependencies.

Two asset folders exist only to keep the inlined files small:

- `assets/dino/` holds the 190 px sprite copies the dino build has always used.
- `assets/small/` holds 256 px copies of the portraits, a 128 px BAN HAMMER icon, and an 11 kHz 8-bit copy of the chiptune BGM.

## Where the newer assets appear

- **Dino**: shocked, relieved and alt-account portraits on the ban and X appeal cards, the phone-in-hand appeal sprite, BAN HAMMER and THIS DECISION IS FINAL obstacles, gold VIP cars on the stage 3 lane, and VPN / API key / isolation box pieces for the Isolation Rush.
- **Temple Run**: stumble, banned and VPN hoverboard poses, a BAN HAMMER sprite for the demon, the FINAL sign as a barrier, a gold VIP car on the stage 3 lane, and portraits on the ban and revive screens.
- **Subway Surfers**: the Trust & Safety Inspector sprite with a tackle on capture, stumble, banned, hoverboard and jetpack poses, proper icons for the magnet, BIG-V pass, jetpack and hoverboard pickups, the FINAL sign as a lane blocker, and portraits on the ban card and stumble warning.
- **All three**: looping chiptune BGM, a like-counter tick during the 4,000-like appeal, and a news alert with each stage ticker.
