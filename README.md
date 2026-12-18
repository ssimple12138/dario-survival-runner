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

`ban-notice-maker.html` lets anyone write their own "This decision is final" notice and download it as a PNG.

## Publishing

The games are static HTML, so any static host works. The links in the games point to Vercel:

1. On vercel.com: Add New → Project → import `ssimple12138/dario-survival-runner` (a private repository is fine).
2. Name the project `banthropic`, leave Framework Preset on Other, no build command, output directory `.` (the repository root).
3. Deploy. The site is `https://banthropic.vercel.app/` if that name is free; Vercel shows the real address after the first deploy.

That address is what the score cards, the Ban Notice Maker credit line and the link preview in `index.html` point to. If Vercel gives a different address, change `url` in `src/share.json`, run `node tools/build.mjs`, and push. The X handle on the score cards is set in the same file.

`index.html` includes Open Graph and Twitter card tags with `og-image.png`, so a link posted on X shows a large preview image. `.nojekyll` keeps GitHub Pages from processing the files if you host there instead.

## Remix kit

The art and audio are licensed under CC BY 4.0, see [`remix-kit/LICENSE.md`](remix-kit/LICENSE.md). `node tools/make-remix-kit.mjs` packs the sprites, portraits, obstacles, items, backgrounds, sounds, ready-made ban screens and the Ban Notice Maker into `dist/dario-survival-remix-kit.zip`, which is meant to be attached to a GitHub release. The ban screen images in `remix-kit/ban-screens/` are exports of the Ban Notice Maker's four templates.

## Editing a game

Edit the template in `src/`, not the HTML file in the repository root. Templates reference images and sounds as `asset:assets/...` paths, and the build inlines them as base64 data URIs:

```sh
node tools/build.mjs          # rebuild the games, index.html and the Ban Notice Maker
node tools/build.mjs --check  # fail if a built file is out of date
```

The build fails if a referenced asset is missing, so an image that exists only on one machine shows up as an error instead of a silently missing sprite. It needs Node.js 18 or later and has no dependencies.

`assets/dino/` keeps the inlined dino build small:

- It holds the 190 px sprite copies the dino build has always used.
- The newer sprites and the BGM are already size-optimized, so the builds inline them directly.

## Where the newer assets appear

- **Dino**: shocked, relieved and alt-account portraits on the ban and X appeal cards, the phone-in-hand appeal sprite, BAN HAMMER and THIS DECISION IS FINAL obstacles, gold VIP cars on the stage 3 lane, and VPN / API key / isolation box pieces for the Isolation Rush.
- **Temple Run**: stumble, banned and VPN hoverboard poses, a BAN HAMMER sprite for the demon, the FINAL sign as a barrier, a gold VIP car on the stage 3 lane, and portraits on the ban and revive screens.
- **Subway Surfers**: the Trust & Safety Inspector sprite with a tackle on capture, stumble, banned, hoverboard and jetpack poses, proper icons for the magnet, BIG-V pass, jetpack and hoverboard pickups, the FINAL sign as a lane blocker, and portraits on the ban card and stumble warning.
- **All three**: looping chiptune BGM, a like-counter tick during the 4,000-like appeal, and a news alert with each stage ticker.

After the 4,000-like appeal, the unban reply and the run's score stay on screen until the player clicks "Back to work" or presses Space, so there is time to take a screenshot. Every new run and every resume starts with a 3-2-1 countdown.

## Promo trailer

`promo/trailer.html` is a 60-second, 1920&times;1080 trailer drawn from the game's sprites. `node promo/render.mjs` renders it with headless Chrome and ffmpeg to `promo/out/dario-survival-runner-trailer.mp4` (H.264 + AAC, ready for X); `--cut short --out banthropic-first-post-25s.mp4` renders the 25-second cut for the first post, and `--stills 3,25` writes single frames for checking the layout.
