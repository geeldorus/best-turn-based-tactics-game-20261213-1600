# Sunbanner Ledger — bank the banners, or press on

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/geeldorus/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/geeldorus/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

An original turn-based tactics game built for the [make.fun best turn-based tactics game bounty](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
(referral: https://make.fun/r/wrkfr1gn).

**The ledger lends you valor.** Every field you win pays in *unbanked* valor.
Bank it at camp and it is yours forever, wounds mend, the streak ends. Press
on and the next field pays ×1.5 — but wounds stay, another foe joins, and if
the company falls the whole unbanked pile is gone. Fallen banners die
forever; their names go in the memorial. That carry-or-bank decision, priced
exactly on every screen, is the game.

## What's in it

- **48 named battlefields × 3 conditions (Dawn / Rain / Emberwind) = 144
  forms**, laid out by **8 seeded terrain generators** (Riverbend, Twin
  Hills, Forest Wall, Shrine Ring, Broken Bridge, Thorn Maze, Open Charge,
  Quarry Steps)
- **128 unit forms** — 32 classes × 4 ranks (Recruit → Legend), from Banner
  Knights and Ember Mages to Stone Golems and Sky Archers
- **144 skills** (36 bases × 4 rarities: volleys, burns, stuns, mends,
  aegises…) and **96 relics** (24 bases × 4 rarities), all with real numbers
- **12 named commanders** with readable traits — Mira Sunbanner, Captain Vex
  the Toll-Taker, Madame Cinder, Queen Ashveil…
- **The PLAN line**: every order is priced before you give it, computed by
  the same engine that resolves it — exact damage, hit chance, cover,
  counter-attack, one alternative with its own exact numbers, and the
  objective maths (shrines held, tiles to the next shrine, par turns left)
- **Silhouettes you can read**: every class fights in its own shape — banner
  knights behind tower shields, hooded archers, pointed-hat mages, medics in
  white aprons, pike pennants, horse-and-lance riders, stone golems — on
  team-coloured base rings, with intent labels that never clip or collide
- Terrain that changes the plan: pine cover (−3 damage, −20% to be hit),
  hills (+1 range, +2 damage), fords, ruined walls, banner shrines paying
  +25 unbanked valor a turn
- Enemy intents written above every foe (⚔ → name damage, 🏹, ✚ heal,
  💫 stunned, 🔥 burning), status effects, counter-attacks, permadeath,
  recruitment, relic shop, healing, **36 feats**, a codex, **ascension
  tiers 0–3**, a battle replay log, and a campaign that saves to
  localStorage
- Code-drawn art and WebAudio synthesis only; no network, no build step

## Controls

- Click a blue-banner unit, then a blue tile to move or a red-ringed foe to strike
- **1 / 2** skills (then click the target) · **G** guard · **E** end turn
- **B** bank unbanked valor at camp · **M** mute · **Esc** back
- Hover any foe: the PLAN line reprices the order instantly

## Run it

Serve `game/` with any static server and open `index.html`, or hand the
entry in the make.fun way: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

MIT licensed. All names, art and sounds are original.
