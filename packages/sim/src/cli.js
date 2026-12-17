import { buildReport } from './report';
const n = Number(process.argv[2] ?? 100);
const r = buildReport(n);
console.log(`\nСтратегии (${n} прогонов × 3 героя):`);
console.table(Object.fromEntries(Object.entries(r.byStrategy).map(([k, v]) => [k, {
        'победы %': Math.round(v.win * 100), 'волна поражения (медиана)': v.lostAtMedian > 30 ? '—' : v.lostAtMedian,
        'сила P': Math.round(v.finalP), 'уровень': v.level
    }])));
console.log('\nМетрики баланса:');
for (const ch of r.checks)
    console.log(`${ch.pass ? 'OK  ' : 'FAIL'} ${ch.id} ${ch.name} — цель: ${ch.target}; сейчас: ${ch.value}`);
process.exitCode = r.checks.every(c => c.pass) ? 0 : 1;
