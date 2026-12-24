# Prospective Hard-only balance QA (not executed)
Current two new exact classic cohorts: Hard17/48 seed1601 and22/48 seed1627. Existing frozen V6 Hard 16/48 seed1217 and13/48 seed1237, same peak4.45/3.55; pooled68/192=35.4%. Target30% bot wins. Fresh both above target, old data closer; avoid overfit. Do not alter published V6.
Candidate QA peak [4.60,3.65] vs [4.45,3.55] only in separate classic Hard processes, exact same V6 late pressure ramp from fraction .30, length=(waves-10)/40 bounded, all other numbers unchanged. No effect opening or map/gear/hero. QA harness current-solo-hard-style-qa-260.ts committed106bea9d334eea09fc31e8c10fc7ae227fa4e91b from original exact baseline source; optional HARD_PEAK only accepts classic Hard. STYLE changes recommendation property via actual UI seam, not stats. No candidate outcome claimed.
In authorized isolated writable copy with installed dependencies, fetch/copy harness to packages/sim/src/current-solo-hard-style-qa-260.ts. Bundle:
```sh
mkdir -p research/hard-qa
node_modules/.bin/esbuild packages/sim/src/current-solo-hard-style-qa-260.ts --bundle --platform=node --format=esm --outfile=research/hard-qa/audit.mjs
for seed in 1601 1627 1753; do
 node research/hard-qa/audit.mjs classic hard "$seed" all both > "research/hard-qa/base-$seed.jsonl"
 HARD_PEAK=4.60,3.65 node research/hard-qa/audit.mjs classic hard "$seed" all both > "research/hard-qa/candidate-$seed.jsonl"
done
```
Seed1753 independently predeclared before any candidate results; both arms all24 heroes × balanced/fortress =48 each per seed. Paired outcome by seed, hero, strategy; report exact numerator/denominator, unfinished separately and win-to-loss/loss-to-win discordant counts. Baseline may differ if actual core changed since #260; then paired current source comparison controls. Do not replace previous results. Acceptance candidate substantially nearer30 pooled (ideally25–35%) and independent1753 closer or not worse, no new unfinished and no large additional persistently weak individual class effects. If candidate overshoots or uncertainty dominated, keep V6.
Optional hero-style QA only (actual legal route recommendations, no tuning):
```sh
for tier in normal hard; do
 for style in balanced assault; do
  HEROES=vera,stoneguard,chronist STYLE="$style" node research/hard-qa/audit.mjs classic "$tier" 1733 all both > "research/hard-qa/style-$tier-$style.jsonl"
 done
done
```
This is a small exploratory matched sample; do not infer class buffs/nerfs from four games per style or combine with the separate ordinary cohort. Stoneguard weak classic but strong expedition, hence mode-specific.
## Future runtime if (and only if) actual paired QA supports candidate
- Keep CAMPAIGN_V6_PEAK and campaignV6Pressure byte-compatible in packages/content/src/campaignV4.ts. Add separate exported campaignV7HardPressure using exact same late formula and [4.60,3.65] only for hard; fallback V6. Export via content/index.ts. No hero stats/other difficulty/modes change.
- In Game options/properties (core/src/game.ts) add optional campaignSoloV7 boolean, authoritative true iff campaignSoloV6 true plus newDifficultyId(opts.difficulty)==='hard' plus opts.waves===50 (classic new fixed 50 ordinary solo only; existing V6 gating excludes endless/adaptive/coop/story/academy/expedition/legacy). Select V7HardPressure above V6 only when true. Add a unique new hash mix only when true; old false/absent hashes exactly unchanged. Do not modify relay/protocol or group rules.
- New menu starts in debug-view/src/main.ts only set flag for hard fixed50 solo; startRun forwards explicit flag, current save resume/checkpoint carry/next chapter preserve existing flag, not substitute default true on old games. Existing classic V6 Hard, non50 Hard, co-op, expedition, arena, adaptive, endless and all other difficulties retain original semantics. Replay of historical run must not opt into V7 implicitly.
- debug-view/src/save.ts SaveMeta optional flag, persist only actual Game flag, resume exact explicit true; old absent/false stays false, malformed/ineligible true rejected or canonical false according to existing save policy. campaignCheckpoint.ts optional boolean and canonical true requires V6 true, hard, waves50, no adaptive; add to chapter entry/next, checkpointMeta and chapterMatches. No reset of old data.
- Separate local rank key v7-hard only. history.ts balanceRankId append optional soloV7 arg and only hard; rankDifficultyName v7-hard explicit, readHistory accepts v7 only solo. recordData.ts extend prefix and restrict v7-hard to p1c, reject all other v7-*; preserve existing v4/v5/v6/coop37 keys. main.ts journal difficulty option, filters, fallback and hero record current/prior labels include v7-hard, historical v6-hard shown separately. Existing rank and replay hashes never reinterpret. UI current difficulty descriptive target remains target not win-rate telemetry.
- Tests mimic campaign-v6-solo.test.ts, additionally all24 actual V7 Hard initial wave through30% exact V6, late peak correct, nonHard/20/30/75/100/adaptive/legacy/expedition/co-op 2–4/endless/academy/story false with exact existing hash; deterministic V6 old serialized run resume and checkpoint/retry/next-carry; V7 new save/resume exact hash, new flag in next chapter. Native actual Hard selected standard50 new flag, historical saved V6 reload exact, current/historical separate rank filter, invalid v7 keys rejected. Full suite + actual bot heldout on final bytes and native before any publication.
No runtime edits, candidate results absent; current read-only agent prepared this spec for authorized isolated publisher evaluation.