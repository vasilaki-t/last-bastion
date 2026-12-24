# Classic V6 Necromancer positioning study (#246)
Base: d7c004dc54d2b93a994daa43504a30e6d10a0401. QA-only; no runtime tuning.
Prior exact V6 modern nine-route data: Necromancer 4/4 Easy, 0/4 Normal, 0/4 Hard, 0/4 Hell. Normal all 4 reached nine items, Hard 3/4; not evidence of item-lock.
Fresh paired Normal 50-wave seeds 1427/1451 × balanced/fortress × three heroes × two policies = 24 actual complete simulations. A policy variant replaces only existing bot's zero-direction move when nearest non-neutral non-waiting enemy is beyond current weapon range but within +4, with actual attack target command. All 24 finished with all nine exact recommended gear IDs. No engine modifications.
- Necromancer: 0/4 baseline to 3/4 explicit-focus; average wave 45.25 to 48.5, falls 8 to 9.
- Druid: 4/4 to 3/4, average wave 50 both; falls 3 to 0.
- Shaman: 3/4 to 2/4, average wave 49.25 both; falls 0 both.
These samples are small; explicit focus changes target choice and movement timing in multi-enemy combat, not a universal improvement. A separate controlled actual fixed-target probe (Necromancer, Druid, Shaman, Sokol, Archer; both policies) confirmed identical approach distances and basic attack damage, so the move0 heuristic is not proven broken: the live hero AI auto-approaches within range. No core defect or numerical hero adjustment justified. Don't use these results as human win rates.
Reproduction (isolated npm workspace with same source/dependencies):
node_modules/.bin/esbuild packages/sim/src/classic-necro-qa.ts --bundle --platform=node --format=esm --outfile=qa.mjs
node qa.mjs baseline 1427 normal
node qa.mjs closer 1427 normal
repeat at seed 1451. Probe same command using classic-necro-range-probe.ts.
