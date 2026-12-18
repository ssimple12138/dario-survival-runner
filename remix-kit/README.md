# Dario Survival Runner remix kit

Everything you need to make your own Dario ban memes, comics, stickers or games. Free to edit and
reuse under [CC BY 4.0](LICENSE.md); credit **@Zyw00_12138**.

The fastest way to make a ban screenshot is the **[Ban Notice Maker](../ban-notice-maker.html)**:
edit the text, pick a portrait, download a 1200&times;675 PNG.

## What is in the kit

| Folder in the zip | Contents |
| --- | --- |
| `characters/` | Dario running, jumping, ducking, stumbling, banned, on the VPN hoverboard and the cloud jetpack, holding up a phone; the Trust &amp; Safety Inspector running and tackling |
| `portraits/` | Dario default, shocked, tired, relieved and alt-account (sunglasses), 512&times;512 transparent |
| `obstacles/` | 429 barrier, BE GOOD drone, 996 alert stack, WAIT approval gate, BAN train, risk drone, BAN HAMMER, THIS DECISION IS FINAL sign, gold VIP car |
| `items/` | Claude spark, token capsule, context scroll, safety shield, VPN capsule, API key, isolation box, cloud jetpack, prompt magnet, BIG-V pass, VPN hoverboard |
| `backgrounds/` | Prompt wasteland, deadline temple, context subway, 1280&times;720 |
| `audio/` | 8-bit sound effects and a 30-second chiptune loop (WAV) |
| `ban-screens/` | Ready-made "account on hold", "final decision", "4,000-like X appeal" and "ACCOUNT SUSPENDED" images, plus the Ban Notice Maker page |

`manifest.json` lists every sprite with its frame size and where the game uses it.

## Building the zip

```sh
node tools/make-remix-kit.mjs
```

This writes `dist/dario-survival-remix-kit.zip` from `assets/` and `remix-kit/`. Attach it to a GitHub
release or link it from your post.
