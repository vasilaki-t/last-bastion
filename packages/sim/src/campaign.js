// Chapter 1 → chapter 2 with carry-over: `tsx campaign.ts <heroes,comma> [seeds]`.
import { playCampaign } from './bot';
const heroes = process.argv[2].split(','), seeds = Number(process.argv[3] ?? 1);
for (const h of heroes)
    for (let i = 0; i < seeds; i++)
        console.log(h, JSON.stringify(playCampaign(400 + i, h).map(r => JSON.stringify(r))));
