# Shorts

One edit per file, each cut from the takes `capture.mjs` records, rendered by
`compose.mjs` with `REEL_EDIT` pointing at the file. A file exports `name`
(the output file's name), `voice` (lines keyed by beat, as `VOICE` in
compose.mjs) and `beats(h)`, which returns the beat list from the helpers
`h.box`, `h.boxesOf`, `h.WIDE` and `h.FULL`.

```sh
REEL_OUT=/tmp/reel REEL_EDIT=scripts/ad-content/reel/shorts/arsenal.mjs \
  ADS_TTS_PYTHON=~/.headpin-tts/bin/python ADS_TTS_MODELS=~/kokoro \
  node scripts/ad-content/reel/compose.mjs
```

They are for the social accounts' weekly posts, and follow the reel's rules:
only what the free app has under a "Free" pill, and a Pro feature only under a
"Pro" pill.

## Carousels

The still carousels are rendered by `scripts/ad-content/carousel/render.mjs`
from the decks in `scripts/ad-content/carousel/decks/` (one JSON file per post,
named by its day). Render each deck twice: once at 1080 x 1350 for Instagram,
and once with `CAROUSEL_H=1920` for TikTok's photo mode.
