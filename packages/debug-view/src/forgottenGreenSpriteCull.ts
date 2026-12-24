/** A sprite wholly outside the canvas cannot contribute pixels or a clickable hit. */
export function greenSpriteVisible(left:number,top:number,width:number,height:number,viewportWidth:number,viewportHeight:number){
 return left<viewportWidth&&top<viewportHeight&&left+width>0&&top+height>0;
}
