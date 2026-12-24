# Classic 50-wave balance V6

New fixed solo Normal/Hard/Hell only. Easy stays V5; earlier V4/V5 saves and historical ratings, co-op, adaptive/endless, expeditions and story rules are unchanged. Initial pressure remains unchanged; late peaks are Normal 4.10/3.15, Hard 4.45/3.55, Hell 6.05/4.50 (HP/damage). The optional current-route QA bot purchases the actual recommended nine-item equipment route; its default remains the historical bot for reproducibility.

Observed bot outcomes, not human win rates or guarantees:

- Easy V5, four seeds pooled 148/192 = 77.08% (last two 78/96 = 81.25%). Unchanged.
- Normal V6, independent seeds 1217/1237: 50/96 = 52.08%; one capped timeout counted as nonwin.
- Hard V6, same seeds: 29/96 = 30.21%.
- Final Hell V6, separate fresh seed 1277: 5/48; independent seed 1291: 4/48; pooled 9/96 = 9.38% (approximate 95% Wilson interval 5.0–16.9%). Earlier Hell curve results in the 1217/1237 CSVs refer to the superseded 5.70/4.25 candidate, not the final Hell peak.

Each seed: 24 heroes × 2 strategies, fixed 50 waves, actual engine purchases. Full current-route records and calibration CSVs are included. To reproduce final per-tier results use `HEROES=all node --import tsx packages/sim/src/classic-v6-heldout.ts current <tier> <seed>` from the checkout. The calibration runner is separate. Native `tools/test-classic-v6-final-native.py` verifies old V5 resume, new Normal V6 re-open, Easy V5, Hell late configuration, local relay co-op V4 and controlled record namespace; the latter is not a played victory.
