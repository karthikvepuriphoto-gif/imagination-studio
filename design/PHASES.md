# Later phases (design notes only, not built)

## Phase 2: Missions and Surprise me
- Missions: short prompts ("Make a poster for your dream team", "Design a
  trophy for the best pet") with a sticker pack and a scene picked for each.
  Stored as data next to the packs; no network.
- Surprise me: picks a random scene, 3 stickers and a title idea. Child can
  keep or reroll each part.
- Badges stay on the device; no leaderboards or sharing.

## Phase 3: Optional AI helpers (off by default, grown-up switch)
- Runs only against the family's own ComfyUI on the home PC (RTX 3080) over
  the home network. No API keys in the browser and no paid service.
- Uses: turn a drawing into a coloured scene, make a custom sticker from a
  short text, remove a photo background.
- A grown-up enters the ComfyUI address in the Grown-ups area. Results come
  back as a new layer the child can move or delete; the original drawing is
  never changed.
- Content safety: fixed prompt templates with a word filter, safe models only,
  and the child sees results before they're added.

## Phase 4: Voice
- On-device speech (the browser's own speech recognition where available) for
  "add a star", "make the text bigger". No audio is stored or sent elsewhere.
- Read-aloud of mission prompts for younger kids.
