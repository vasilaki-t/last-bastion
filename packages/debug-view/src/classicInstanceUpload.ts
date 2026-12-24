import type {BufferAttribute} from 'three';
/** All dynamic instances are packed from zero through mesh.count each frame.
 * Upload only that prefix; an empty mesh has no current instances to submit. */
export function markInstancePrefix(attribute:BufferAttribute|null|undefined,count:number){
 if(!attribute||!Number.isFinite(count)||count<=0)return;
 const used=Math.min(attribute.count,Math.floor(count))*attribute.itemSize;
 if(!used)return;
 // A culled previous frame may have left a range queued. The latest complete prefix supersedes it.
 attribute.clearUpdateRanges();attribute.addUpdateRange(0,used);attribute.needsUpdate=true;
}
