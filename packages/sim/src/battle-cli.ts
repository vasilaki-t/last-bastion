// Headless combat simulator: `pnpm battle [runs]` — the bot plays full games with each hero (no purchases yet: stage 2).
import { content } from '@lb/content';
import { playHeadless } from './bot';
const runs = Number(process.argv[2] ?? 5);
for (const hero of Object.keys(content.heroes)) {
  const rs = Array.from({ length: runs }, (_, i) => playHeadless(100 + i, hero));
  const waves = rs.map(r => r.wave).sort((a, b) => a - b);
  console.log(`${hero.padEnd(8)} побед ${rs.filter(r => r.state === 'won').length}/${runs}, волна поражения: ${waves.join(' ')}, уровень ~${Math.round(rs.reduce((a, r) => a + r.level, 0) / runs)}`);
}
