import type {Game} from '@lb/core';
/** A one-shot UI order, never authorizes repairs until the hero reaches the actual shop. */
export class RepairActivation {
 private game:Game|null=null;
 arm(g:Game){this.game=g;}
 cancel(){this.game=null;}
 pending(g:Game,shopWant:string|null){if(this.game!==g||shopWant!=='bastion'||g.state!=='playing'||!g.w.alive[g.heroId]||g.autoRepair){this.cancel();return false;}return true;}
 arrive(g:Game,shopWant:string|null){if(!this.pending(g,shopWant)||!g.atShop('bastion',true))return false;this.cancel();return true;}
}
