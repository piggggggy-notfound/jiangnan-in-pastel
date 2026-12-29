// Architectural wash. The live depth, moving branches and occlusion come
// from the survey; form the final image from washes and broken brush lines.
import { paper } from './wash.mjs'
export const colourPlate =
  paper.slice(0, paper.indexOf('void main()')) +
  `
void main(){
 vec2 u=st0/px0;
 float scale=clamp(min(1./px0.x,1./px0.y)/760.,.8,1.65);
 vec2 xy=u/scale;
 float seed=fibers(floor(u))-.5;
 float tooth=pulp(u*vec2(.47,.64))-.5;
 float silk=pulp(u*vec2(.41,.091))-.5;
 float tide=pulp(xy*.026)-.5;
 float pool=pulp(xy*.066+1.63*tide)-.5;
 float flake=pulp(xy*vec2(.122,.20))-.5;
 float bloom=pool+.51*tide+.24*flake;
 vec3 sheetTone=vec3(.976,.961,.905)+(.026*seed+.015*tooth+.012*silk+.009*tide);
 vec2 px=px0*scale;
 vec2 warp=vec2(flake+.49*pool,pulp(xy*.17+32.)-.5+tide*.42);
 vec2 st=st0+px*(1.78*warp+vec2(.52*seed,.78*tooth));
 vec3 exact=pigment(st0);
 vec3 c=pigment(st);
 // Retain the grain in the washes while bringing small joinery back to its actual edge.
 float fine=smoothstep(.052,.26,abs(tone(exact-c)));
 c=mix(c,exact,.21+fine*.66);
 vec2 dx=vec2(px.x,0.),dy=vec2(0.,px.y);
 vec3 a=pigment(st+dx),b=pigment(st-dx),d=pigment(st+dy),e=pigment(st-dy);
 vec3 avg=(a+b+d+e)*.25;
 float lum=tone(c);
 vec2 grad=vec2(tone(a-b),tone(d-e));
 float slope=length(grad);
 vec2 along=normalize(vec2(-grad.y,grad.x)+vec2(.013,.007)+warp*.022);
 vec2 brush=px*along*(2.65+pool);
 vec2 dry=px*vec2(-along.y,along.x)*2.32;
 vec3 drag=(pigment(st+brush)+pigment(st-brush))*.5;
 vec3 spread=(pigment(st+dry)+pigment(st-dry))*.5;
 vec3 farWash=(pigment(st+brush*2.34+dry)+pigment(st-brush*2.34-dry)+pigment(st+dry*2.21-brush)+pigment(st-dry*2.21+brush))*.25;
 // Pigment runs farther along the stroke and collects on the dark bank.
 vec3 wash=mix(mix(c,avg,.41),drag,.34+.27*flake);
 wash=mix(wash,spread,.12+.09*pool);
 wash=mix(wash,farWash,.088+.081*tooth);
 wash=mix(wash,exact,clamp(.1+.44*fine+.19*smoothstep(.09,.42,slope),0.,.75));
 float L=tone(wash);
 float blank=smoothstep(.912,.962,min(lum,tone(avg))+.008*seed);
 float granule=bloom*.097+flake*.045+tooth*.036+silk*.034;
 float field=clamp(L+granule,0.,1.);
 float level=field*5.;
 field=mix(field,(floor(level)+smoothstep(.26,.74,fract(level)))*.2,.46);
 vec3 ink=vec3(.085,.156,.16);
 vec3 base=mix(ink,vec3(.471,.552,.564),smoothstep(.02,.53,field));
 base=mix(base,sheetTone,smoothstep(.36,.93,field));
 base=mix(base,mix(ink,sheetTone,field),.43);
 vec3 stain=wash-L;
 float leaf=smoothstep(.012,.13,wash.g-wash.r)*smoothstep(.01,.11,wash.g-wash.b);
 vec3 dye=mix(stain,vec3(-.087,.053,.005)+vec3(.203,.172,-.094)*smoothstep(.37,.72,L+bloom*.27),leaf*.83);
 vec3 paint=base+dye*(.72+.12*tide+.27*pool);
 // Sparse, tapered dry strokes, with a second broken nib on silhouettes.
 float washEdge=abs(tone(spread)-L);
 float line=smoothstep(.072,.38,slope+.16*washEdge+.11*flake);
 float nib=clamp(.66+.51*pool+.41*silk+.31*seed,.08,1.);
 float seam=smoothstep(.036,.20,tone(avg)-lum+.24*(tone(spread)-lum));
 float outline=smoothstep(.19,.66,slope)*smoothstep(.78,.974,max(tone(avg),lum));
 float stroke=(.53*line+.64*seam+.33*outline)*nib;
 float scratch=pulp(vec2(dot(xy,vec2(.36,.57)),dot(xy,vec2(.043,-.031)))+vec2(flake*.53,0.));
 float hatch=smoothstep(.69,.883,scratch)*(1.-smoothstep(.15,.668,L));
 paint=mix(paint,ink,clamp(stroke+.24*hatch,0.,.94));
 paint+=vec3(.028*seed+.018*silk+.018*tooth+.028*pool);
 float stainEdge=clamp((lum-tone(farWash))*.48,0.,.29)*smoothstep(-.39,.36,bloom);
 vec3 outColor=mix(paint,sheetTone,blank);
 outColor=mix(outColor,farWash,stainEdge);
 gl_FragColor=vec4(outColor,1.);
}
`
