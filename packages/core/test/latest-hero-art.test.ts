import {it,expect} from 'vitest';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {LATEST_HERO_ART} from '../../debug-view/src/latestHeroArt';
import {HERO_ART as legacy} from '../../debug-view/src/heroArt';
it('only the five newest portraits are overridden, embedded bytes match exact source crops and original atlas is retained',()=>{
 const ids=['vera','sokol','niva','ravna','mirra'];expect(Object.keys(LATEST_HERO_ART)).toEqual(ids);
 const seen=new Set<string>();for(const id of ids){
  const data=LATEST_HERO_ART[id];expect(data.startsWith('data:image/jpeg;base64,')).toBe(true);
  const raw=Buffer.from(data.split(',')[1],'base64'),source=fs.readFileSync(new URL('../../../assets/heroes/'+id+'.jpg',import.meta.url));
  expect(raw.equals(source)).toBe(true);expect(raw.subarray(0,2)).toEqual(Buffer.from([255,216]));expect(raw.subarray(-2)).toEqual(Buffer.from([255,217]));
  seen.add(createHash('sha256').update(raw).digest('hex'));expect(legacy[id]).toBeUndefined();
 }
 expect(seen.size).toBe(5);expect(Object.keys(legacy)).toHaveLength(19);
 const atlas=fs.readFileSync(new URL('../../../assets/source/hero-portraits-atlas-original.png',import.meta.url));
 expect(createHash('sha1').update(Buffer.from('blob '+atlas.length+'\0')).update(atlas).digest('hex')).toBe('5dbaa244f608c27d973295b1de14d01b73692a97');
 expect(atlas.readUInt32BE(16)).toBe(1536);expect(atlas.readUInt32BE(20)).toBe(1024);
});
