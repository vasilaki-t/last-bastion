type F=(ru:string,en:string)=>string;
type Resources={gold:number;ore:number;crystals:number};
type Cost=Partial<Resources>;
/** Presentation only: regional actions still enforce their existing costs and
 * range. Keep the reason near each disabled control as the player scrolls. */
export function regionalShopStatus(distance:number,near:boolean,hero:Resources,F:F){
 const reason=(cost:Cost={})=>!near?F('Подойдите к торговцу','Approach merchant'):hero.gold<(cost.gold??0)?F('Не хватает золота','Not enough gold'):hero.ore<(cost.ore??0)?F('Не хватает руды','Not enough ore'):hero.crystals<(cost.crystals??0)?F('Не хватает кристаллов','Not enough crystals'):'';
 const withReason=(text:string,why:string)=>[text,why].filter(Boolean).join(' · ');
 return {
  distance:near?F('Рядом','Nearby'):distance+F(' кл.',' tiles'),
  reason,
  withReason,
 };
}
