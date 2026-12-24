import {FL_CHAOS_LANDMARKS,FL_CHAOS_CROSSING_SEAL,flChaosCrossingSeal,type FlChaosLandmarkId} from '../../core/src/forgottenChaosLandsLandmarks';
import type {ChaosLandsGate} from '../../core/src/forgottenChaosLandsMap';
type Translate=(ru:string,en:string)=>string;
type Button=(action:string,title:string,sub?:string,disabled?:boolean)=>string;
/** Native journal fragment. All text comes from the static locale catalog, no save-provided HTML. */
export function renderChaosChronicle(known:readonly FlChaosLandmarkId[],gates:ReadonlySet<ChaosLandsGate>,F:Translate,button:Button){
 const label=(v:{name:string;en:string})=>F(v.name,v.en);
 const next=FL_CHAOS_LANDMARKS.find(l=>!known.includes(l.id)&&(!l.gate||gates.has(l.gate)));
 let html='<article data-chaos-chronicle><b>'+F('Летопись осколков','Chronicle of fragments')+' · '+known.length+'/'+FL_CHAOS_LANDMARKS.length+'</b><small>'+F('Исследуй настоящие мосты и руины. Летопись необязательна и не даёт прибавок к статам.','Explore real bridges and ruins. The chronicle is optional and grants no stats.')+'</small></article>';
 if(flChaosCrossingSeal(known))html+='<article data-chaos-seal="'+FL_CHAOS_CROSSING_SEAL.id+'"><b>◆ '+label(FL_CHAOS_CROSSING_SEAL)+'</b><small>'+F('Памятный знак шести связей.','Commemorative seal of six links.')+'</small></article>';
 if(next)html+='<div class="flRows">'+button('landmark:'+next.id,F('Следующее место: ','Next site: ')+label(next))+'</div>';
 html+='<div class="flRows">'+FL_CHAOS_LANDMARKS.filter(l=>known.includes(l.id)).map(l=>'<article data-chaos-landmark="'+l.id+'"><b>✓ '+label(l)+'</b><small>'+F(l.ru,l.descEn)+'</small>'+button('landmark:'+l.id,F('Проложить путь','Plot route'))+'</article>').join('')+'</div>';
 return html;
}
