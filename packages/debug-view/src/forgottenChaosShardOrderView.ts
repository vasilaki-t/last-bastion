import {CHAOS_SHARD_IDS,CHAOS_SHARD_CLUES,CHAOS_SHARD_ORDERS,flChaosShardEligible,flChaosShardNear} from '../../core/src/forgottenChaosShardOrder';
import type {FlChaosLandsCombatSnapshot} from '../../core/src/forgottenChaosLandsCombat';
type F=(ru:string,en:string)=>string;type Button=(act:string,title:string,sub?:string,disabled?:boolean)=>string;
export function renderChaosShardOrder(s:FlChaosLandsCombatSnapshot,F:F,b:Button,wrong=false){
 if(!flChaosShardEligible(s))return '';const q=s.shardOrder,keeper=flChaosShardNear(s,'chaos:keeper');
 let html='<article data-shard-order="'+(q.sealed?'sealed':q.started?'active':'ready')+'"><b>'+F('Порядок осколков','Order of the Shards')+'</b><small>'+F('Логическая загадка · только памятная печать, без бонусов к силе.','Logic puzzle · commemorative seal only, no power bonuses.')+'</small>';
 if(q.sealed)return html+'<small data-shard-seal>✧ '+F('Печать порядка получена','Seal of Order earned')+'</small></article>';
 if(!q.started)return html+'<small>'+F('Хранитель мироздания знает тайну трёх якорей.','The Reality keeper knows a secret of the three anchors.')+'</small>'+b(keeper?'shardstart':'shardgo:chaos:keeper',F('Поговорить с Хранителем','Speak to the Keeper'))+'</article>';
 html+='<small>'+F('Прочитай три надписи лично. Порядок посещения не важен.','Read all three inscriptions in person. Visit order does not matter.')+' · '+q.clues.length+'/3</small>';
 for(const id of CHAOS_SHARD_IDS){const clue=CHAOS_SHARD_CLUES[id],seen=q.clues.includes(id);html+='<small data-shard-clue="'+id+'">'+(seen?'✓ ':'○ ')+F(...clue.name)+(seen?' · '+F(...clue.text):'')+'</small>';if(!seen)html+=b((flChaosShardNear(s,id)?'shardread:':'shardgo:')+id,F(flChaosShardNear(s,id)?'Прочитать надпись':'К якорю',flChaosShardNear(s,id)?'Read inscription':'Go to anchor'),F(...clue.name));}
 if(q.clues.length===3){if(wrong)html+='<small role="status" data-shard-feedback>'+F('Не сходится. Попробуй другой порядок.','Not quite. Try another order.')+'</small>';html+='<small>'+F('Восстанови правильную последовательность. Ошибки не штрафуются.','Restore the correct sequence. Incorrect answers have no penalty.')+'</small>';if(!keeper)html+=b('shardgo:chaos:keeper',F('Вернуться к Хранителю','Return to Keeper'));else for(let i=0;i<CHAOS_SHARD_ORDERS.length;i++)html+=b('shardsolve:'+i,CHAOS_SHARD_ORDERS[i].map(id=>F(...CHAOS_SHARD_CLUES[id].name)).join(' → '));}
 return html+'</article>';
}
