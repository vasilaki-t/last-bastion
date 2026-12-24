/** One static material for the actual circular plaza. Stable integer stone counts per annulus. */
export const CLASSIC_PLAZA_STONE_FRAGMENT = `
if (vW.y > 0.1) {
  float W = 2.6, r = length(vW.xz), ring = floor(r / W);
  float midR = (ring + 0.5) * W;
  float n = max(8.0, 2.0 * floor(midR * 0.83));
  float a = atan(vW.z, vW.x) / 6.2831853 + 0.5;
  float seg = a * n + ring * 0.5, id = mod(floor(seg), n);
  float radial = fract(r / W), across = fract(seg);
  float gr = min(min(radial, 1.0-radial)*W, min(across,1.0-across)*6.2831853*max(r,0.4)/n);
  float stone = h21(vec2(id,ring));
  float grain = h21(floor(vW.xz*3.2));
  // Fine surface variation, deep mortar and a restrained raised stone edge.
  diffuseColor.rgb *= 0.77 + stone * 0.27 + grain * 0.045;
  diffuseColor.rgb *= mix(0.62,1.0,smoothstep(0.035,0.12,gr));
  float bevel = smoothstep(0.085,0.15,gr)*(1.0-smoothstep(0.19,0.29,gr));
  diffuseColor.rgb *= 1.0 + bevel * 0.10;
  // Two bronze inlays and a segmented darker outer ring, all flush with existing paving.
  float trim = 1.0 - smoothstep(0.09,0.19,min(abs(r-uPlazaR*0.77),abs(r-uPlazaR*0.94)));
  diffuseColor.rgb = mix(diffuseColor.rgb,vec3(0.45,0.29,0.13),trim*0.64);
  float edge = smoothstep(uPlazaR*0.955,uPlazaR*0.985,r);
  diffuseColor.rgb *= 1.0-edge*0.17;
  if(uSnow>0.5) diffuseColor.rgb = mix(diffuseColor.rgb,vec3(0.95,0.97,1.0),smoothstep(0.55,0.9,stone)*0.6);
}
`;
/** CPU equivalent of the shader ring partition, for seam and stable-paver regression. */
export function classicPlazaStoneAt(x:number,z:number){
 const r=Math.hypot(x,z),ring=Math.floor(r/2.6),n=Math.max(8,2*Math.floor((ring+.5)*2.6*.83));
 const seg=(Math.atan2(z,x)/(Math.PI*2)+.5)*n+ring*.5;
 return {ring,n,id:((Math.floor(seg)%n)+n)%n};
}
