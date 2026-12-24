# #260 actual deterministic solo balance audit
Exact source cc6f95f70b5e3c91a02ae8a87500ba8885528ffa. Harness packages/sim/src/current-solo-audit-260.ts committed b61adeaecdc1893e6fe0eeaa7d3f5b1920c8c32c. All 1728 runs completed and summary inspected before cloud executor reset; local raw JSONL and CSV were lost when cloud scratch reset, so this is the retained exact observed aggregate, not an assertion the raw result artifact survives. Reproduce with esbuild bundle and node as harness, no paid API. No gameplay runtime edits.
## Ordinary classic, 50 waves, chapter/map1 as actual UI starts
Actual latest V5 Easy and V6 normal/hard/hell, no adaptive, modern nine-item route reference bot, balanced and fortress spending. All 24 heroes × 4 difficulties × 2 strategies × 2 fresh fixed seeds1601 and1627 =384. Distinct from expedition and from human win rates.
|difficulty|seed1601|seed1627|wins/96|win rate|unfinished|9 gear slots|
|---|---:|---:|---:|---:|---:|---:|
|easy|33/48|39/48|72|75.0%|0|96|
|normal|25/48|27/48|52|54.2%|1|95|
|hard|17/48|22/48|39|40.6%|0|91|
|hell|3/48|7/48|10|10.4%|0|70|
Normal resolved-only 52/95=54.7%. Existing earlier same V6 Hard frozen peak4.45/3.55 independent seeds1217 and1237 gave16/48 and13/48; pooled all four seeds68/192=35.4%, not decisive broad global retune. Fresh Hard both above target30, warrants scoped QA-only calibration. Easy/Normal/Hell near targets with expected seed variance. No actual player telemetry.
Classic most pronounced weak Vera and Stoneguard each3/16 (1/8 seed1601,2/8 seed1627). Vera easy3/4, normal/hard/hell0/4 each, 14/16 nine slots; Stoneguard easy0/4, normal3/4, hard/hell0/4,15/16 nine slots. Stoneguard strong in other mode, do not homogenize. Warrior showed large seed dependence. No stat buff supported. Huntress normal fortress seed1601 unfinished at tick130000; exact replay with same policy still playing at150000, full wall13800 and four boss HP intact, edge crowd plates, after early approach 7202 movement commands and1082 casts but attack commands stayed fixed15. Same seed existing alternate finaleTargeting (real numbered boss focus) resolved legitimate loss at tick88944, wall0, Void Herald killed, Siege Breaker361596→22754 HP (others intact). Reference bot policy issue, not core inability to finish.
## Ordinary 10-wave expedition, all seven real maps
Separate control cohort with zero persistent bonus and actual current modern heroBalance4/5 + specific hero flags (Lera/Frost/Assassin, Archer hard/hell, Alchemist nonhell, crystal wardens). Existing reference uses plaza/numbered finale focus, balanced spending, actual autoRepair and autoGear reserve1, no optional hunt/frontier/contract. All24×7×4×2 fixed seeds1663/1697 =1344. Actual map geometry, not impossible classic fresh chapter.
|difficulty|seed1663|seed1697|wins/336|rate|unfinished|9 gear slots|
|---|---:|---:|---:|---:|---:|---:|
|easy|128/168|123/168|251|74.7%|0|297|
|normal|96/168|103/168|199|59.2%|0|272|
|hard|65/168|70/168|135|40.2%|0|232|
|hell|25/168|33/168|58|17.3%|0|167|
Per-map exact wins out of48 on each difficulty (overall number 192/map):
|route|easy|normal|hard|hell|
|---|---:|---:|---:|---:|
|ash|33|31|16|6|
|crystal|38|27|22|9|
|desert|38|28|23|9|
|meadow|36|28|23|9|
|sunken|35|23|11|8|
|swamp|37|29|15|10|
|winter|34|33|25|7|
Strong Stoneguard41/56 (20/28,21/28; tiers13,11,11,6), despite weak classic; Mage36/56 (14,22); Ravna and Paladin32/56 each. Low Alchemist18/56 (8,10; tiers9,4,4,1), Warrior19/56 (10,9; tiers11,5,3,0), Huntress19/56 (8,11; tiers10,7,1,1). Vera23/56 expedition, not consistently as weak as classic. Samples reference bot policy specific; no human retention data and no global numerical change.
A separate fresh-seed equipment-style exploratory QA and modest Hard-only late curve experiment were planned; cloud reset interrupted scratch before style completion and before Hard alternative launch. Do not claim their results. Existing runtime unchanged and prior user games preserved. Reattach restored repository but read-only and dependencies missing; further executable tests require writable isolated computer.