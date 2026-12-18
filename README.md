# Ninth Tide — Star-Chart Duel

A complete original card game for make.fun's best-card-game-20261218-0000:
**36 cards** in four suits (Tide ≋, Ember ♨, Root ❦, Star ✦) with a
suit-advantage ring (Tide>Ember>Root>Tide +2 damage, Star +1 vs all),
**six abilities** (Shield, Pierce, Surge, Draw, Heal, Ward), **three rival
keepers** (Mira of the Shallows, Bram the Kiln-King, The Ninth Keeper) with
distinct decks, life totals and AI temperaments, energy growth to 8, hero
shields, fatigue, a full 36-card codex, synthesized WebAudio sound (no audio
files), and mouse + keyboard play (1–8 play a card, Space ends turn, C codex,
M mute). Title screen, duel table with both hands and both boards, readable
cost/attack/health on every card, life totals, and win + loss settlement
screens with full match statistics.

Play: `node serve.ts`, then open http://localhost:8080 — or open
`game/index.html` in desktop Chrome. No network requests; all files are
under `game/`.

Source layout: `game/src/cards.js` (the 36-card set), `ai.js` (rivals +
decisions), `battle.js` (duel engine), `ui.js` (all screens), `audio.js`
(synth), `main.js` (input wiring). `main.ts` hands the entry in via the
vendored `vendor/makefun-game.ts`.

License: MIT (see LICENSE).
