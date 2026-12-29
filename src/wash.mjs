export const vertex = `
fibre=uv;
 coord=transformed;face=normal;
 if(kind==14){
  float u=fibre.x;
  float weight=1.-pow(1.-u,2.21);
  float leaf=fibre.y;
  float phase=seconds*(4.1+.72*sin(seq))+seq*6.32+transformed.y*4.;
  vec3 pt=transformed;
  pt.y+=leaf*leaf*(.0035+.027*flutter)*sin(phase);
  pt=hinge+arc_turn(pt-hinge,recoil*smoothstep(.50,.94,u));
  pt=arc_turn(pt-attach,reach*weight);
  transformed=attach+drifted+arc_turn(pt,carried);
 }
 if(kind==9){
  float y=fibre.y;
  float bend=y*y*(1.38-.38*y);
  float cane_reach=.51+.55*smoothstep(3.,7.9,transformed.y/max(y,.08));
  float phase=seconds*(3.78+.89*sin(seq*2.38))+seq*2.37+transformed.z*3.8+transformed.x*3.2;
  float flex=fibre.x*fibre.x;
  float rustle=(sin(phase+transformed.y*4.)+.37*sin(phase*1.8+transformed.y))*(.013+flutter*.064)*flex;
  transformed.xz+=sway*bend*cane_reach+vec2(.61*rustle,rustle);
  transformed.x=max(transformed.x,2.81+.29*smoothstep(5.15,5.55,transformed.y));
  transformed.y+=rustle*.89-.111*dot(sway,sway)*bend*y*cane_reach;
 }
 if(kind==8){
  float hem=clamp((2.75-transformed.y)*1.9,0.,1.);
  transformed.z+=hem*hem*(.026+.025*sin(seconds*3.3+transformed.x*3.)+flutter*.16);
 }
 if(kind==6)transformed.z+=min(.65,pow(max(transformed.y,0.),2.))*(.018+.014*sin(seconds*2.4+transformed.x*5.+transformed.z*2.));
 if(kind==10){
  float u=fibre.x;
  float phase=seconds*(3.13+.97*cos(seq*3.51))+transformed.z*6.+transformed.x*4.+seq*2.38;
  float rustle=u*u*(.005+.018*flutter)*(sin(phase)+.39*sin(phase*2.63+transformed.y*9.8));
  transformed.xz+=sway*u*(seq>21.5?.114:.082)+vec2(rustle*.31,rustle*.79);
  transformed.y+=rustle*.65-u*u*dot(sway,sway)*.027;
 }
 if(kind==11){
  float u=fibre.x;
  float v=seconds*(2.55+.89*cos(seq*2.41))+transformed.z*3.45+transformed.x*2.9+seq;
  float jiggle=(.017+.049*flutter)*sin(v);
  transformed.xz+=u*sway*.182+u*u*vec2(jiggle,.53*jiggle);
  transformed.y+=u*u*(jiggle*.529-.033*dot(sway,sway));
 }
 if(kind==12){
  transformed.y+=.007*sin(transformed.x*5.71+seconds*2.)+.006*cos(transformed.z*10.2+seconds);
 }
`

export const fragment = `
vec3 col=diffuseColor.rgb;
 vec3 p=coord;
 vec2 uv=abs(face.y)>.74?p.xz:abs(face.x)>.68?p.zy:p.xy;
 float grain=h2(floor(gl_FragCoord.xy))-.5;
 float fine=val(uv*81.);
 float daub=val(uv*3.5)+.48*val(uv*11.)+.22*fine-.85;
 float ao=1.;
 if(kind==0){
  col=chestnut(fibre,col);
  col*=.72+.28*smoothstep(.45,.92,p.y+.14*daub);
  totalEmissiveRadiance=col*vec3(.139,.108,.081);
  if(p.y>1.194&&p.y<1.197&&p.z>2.15){
   vec2 tab=vec2(p.x-(p.x<0.?-1.682:1.664),p.z-2.568);
   vec2 cup=vec2(abs(tab.x)-.323,tab.y-.077);
   float occlusion=.53*exp(-dot(tab,tab)*48.)+.49*exp(-dot(cup,cup)*208.);
   col*=1.-occlusion;
   totalEmissiveRadiance*=1.-occlusion;
  }
  if(p.z>2.38&&p.z<2.58&&p.y>3.66&&p.y<4.24){
   float shade=smoothstep(.0,.089,abs(p.y-4.137));
   col*=(.67+.33*shade)*(.63+.37*smoothstep(.0,.127,p.y-3.66));
   vec2 ivy=(p.xy-vec2(-1.618,4.182))*vec2(2.2,4.3);
   col*=1.-.42*exp(-dot(ivy,ivy));
  }
 }else if(kind==1){
  float wear=daub*.5+.53*val(uv*1.57)+.17*val(uv*26.);
  float rust=smoothstep(.58,.75,wear+(1.-smoothstep(.4,1.37,p.y))*.36);
  float weather=1.-smoothstep(.25,1.3,p.y+.65*daub);
  col*=mix(vec3(1.),vec3(.65,.57,.48),rust*.74);
  col*=mix(vec3(1.),vec3(.51,.56,.33),weather*.87);
  col*=1.0+daub*.186+.079*(fine-.5);
  ao*=.76+.24*smoothstep(.23,1.22,p.y);
 }else if(kind==2){
  col*=.97+.48*daub+.16*(fine-.5);
  if(p.y<.45&&p.y>.415&&p.z>1.5){
   vec2 pool=vec2(abs(p.x)-1.676,p.z-2.53)*vec2(1.31,1.91);
   vec2 foot=vec2(abs(abs(p.x)-1.87)-.7,p.z-3.285);
   col*=1.-.44*exp(-dot(pool,pool))-.41*exp(-dot(foot,foot)*18.);
  }
 }else if(kind==3){
  col*=1.+daub*.18+.073*(fine-.5);
  float glaze=clamp(face.y*.55+face.x*.27+face.z*.32+.35,0.,1.);
  float shine=pow(max(0.,dot(face,vec3(.481,.547,.685))),18.);
  col*=.79+.36*glaze;
  if(p.z>2.23&&p.z<2.99&&p.y>1.18&&p.y<1.52){
   col+=vec3(.17,.205,.185)*shine*smoothstep(.24,.52,col.r);
   col*=.66+.34*smoothstep(1.195,1.246,p.y);
  }
  if(p.z>3.55&&p.z<4.42&&p.x< -1.16&&p.x> -2.72&&p.y>.286){
   float grooves=val(vec2(69.*(p.x-p.z+.095*sin(p.y*15.)),9.*p.y));
   float lichens=smoothstep(.66,.93,val(p.xy*39.)*.52+val(p.yz*19.)*.48);
   col*=.69+.82*grooves+.38*daub;
   col=mix(col,vec3(.167,.158,.048),lichens*.71);
  }
  totalEmissiveRadiance=col*vec3(.101,.091,.076);
 }else if(kind==4){
  totalEmissiveRadiance=vec3(.189,.076,.024)*smoothstep(.073,.42,col.r);
 }else if(kind==5){
  col*=1.04+.71*val(uv*vec2(11.,34.))+.37*daub;
  totalEmissiveRadiance=col*vec3(.055,.065,.082);
 }else if(kind==7){
  vec2 edge=abs(p.xz-vec2(0.,.5))-vec2(2.83,2.95);
  float dist=length(max(edge,vec2(0.)));
  float shrub=length((p.xz-vec2(3.6,-.34))*vec2(1.2,.54));
  float path=length((p.xz-vec2(0.,4.25))*vec2(.63,.9));
  float fog=smoothstep(.16,1.563,min(dist,min(shrub-.12,path-.27))+daub*.54);
  col=mix(vec3(.397,.349,.233)*(.91+.64*daub),vec3(.83,.773,.65),fog);
  col*=mix(vec3(1.),vec3(.52,.64,.32),1.-smoothstep(.49,1.49,shrub+daub*.56));
  ao=.61+.39*smoothstep(.0,.62,dist+.13*daub);
  vec2 basin=vec2(p.x-(p.x<0.?-2.186:2.123),p.z-(p.x<0.?3.977:3.938));
  float rootshade=.70*exp(-dot(basin,basin)*(p.x<0.?10.:15.));
  col*=(1.-fog)*(1.-rootshade);
  fog*=1.-rootshade;
  totalEmissiveRadiance=vec3(.94,.91,.824)*fog;
 }else if(kind==12){
  float u=seconds;
  vec2 q=p.xz;
  float drift=val(q*vec2(.88,1.56)+vec2(.083*u,-.053*u));
  float bands=val(q*vec2(5.8,19.)+drift*3.8+vec2(-.3*u,.68*u));
  float pattern=val(q*vec2(8.24,46.)+vec2(u,-u));
  float age=u-pulse.z;
  float ripple=length(q-pulse.xy)-age*1.35;
  float wake=(1.-smoothstep(.02,.35,abs(ripple)))*(1.-smoothstep(.0,1.98,age))*sin(38.*ripple);
  vec3 river=mix(vec3(.092,.242,.219),vec3(.261,.516,.419),drift);
  river+=vec3(.061,.083,.074)*(bands+pattern-.83)+.24*wake;
  river+=vec3(.37,.36,.282)*smoothstep(.722,.902,bands*.67+pattern*.33);
  float rim=1.-smoothstep(.014,.41,fibre.x+.34*(daub-.35));
  river=mix(vec3(.063,.186,.199),vec3(.361,.554,.446),drift*.85+.124*daub);
  river+=vec3(.47,.44,.385)*(smoothstep(.671,.85,bands*.67+pattern*.33)*.65+.5*wake);
  river*=1.+.206*(bands-.4)+.137*(pattern-.5);
  river=mooring(q,skiff0,speeds.x,u,river);
  river=mooring(q,skiff1,speeds.y,u,river);
  river*=1.-.21*smoothstep(.653,.937,val(q*1.5+.112*drift));
  river*=1.-fibre.y*.78;
  river*=.75+.33*smoothstep(.21,1.16,fibre.x);
  col=river*.78*(1.-rim);
  totalEmissiveRadiance=mix(river*.297,vec3(.94,.91,.824),rim);
 }else if(kind==13){
  float fall=length(p.xz*vec2(.94,1.))+.53*daub;
  float fade=smoothstep(2.33,5.16,fall+daub*.83);
  col=vec3(.587,.525,.412)*(1.-fade)*(.95+.381*daub);
  totalEmissiveRadiance=mix(vec3(.049,.037,.021),vec3(.94,.91,.824),fade);
 }else if(kind==9||kind==6||kind==10||kind==11){
  totalEmissiveRadiance=col*(kind==10?vec3(.169,.177,.102):vec3(.087,.122,.049));
 }
 if(china&&kind!=13&&kind!=7&&kind!=12){
  float gray=dot(col,vec3(.26,.62,.12));
  float salt=val(uv*30.)+.51*val(uv*64.)+.26*fine-.89;
  float slab=val(uv*2.+daub*.12)+.49*daub;
  if(kind==5){
   // Slate is laid in overlapping courses. Chipped edges pick up light.
   float lichen=smoothstep(.65,1.17,slab+salt*.46);
   float stripe=sin(160.*p.y+daub*1.94);
   float course=0.;
   if(fibre.x>1.){
    vec2 cell=fract(fibre+.016*daub);
    float across=1.-4.*(cell.x-.5)*(cell.x-.5);
    float joint=smoothstep(.831,.998,cell.y);
    course=.16+.27*across+.42*(1.-smoothstep(.0,.11,cell.y))-.53*joint;
   }
   col=mix(vec3(.041,.061,.066),vec3(.204,.245,.232),clamp(gray*3.93-.219+.21*daub,0.,1.));
   col*=.611+.21*daub+.243*salt+stripe*.041+course;
   col+=vec3(.117,.119,.08)*lichen*.704;
   totalEmissiveRadiance=col*.15;
  }else if(kind==1&&gray>.23){
   // Limewash, flaked brick courses and creeping damp along the plinth.
   vec2 st=vec2(uv.x,p.y);
   float tide=val(st*vec2(12.,2.4))+.29*salt;
   float age=1.-smoothstep(.42,1.493,p.y+.39*daub-.44*tide);
   vec2 brick=st*vec2(3.3,7.9)+.037*salt;
   brick.x+=.5*mod(floor(brick.y),2.);
   vec2 cell=abs(fract(brick)-.5);
   float line=smoothstep(.435,.50,max(cell.x,cell.y));
   float show=smoothstep(.68,1.13,age*.57+daub*.64+tide*.4);
   vec3 lime=vec3(.919,.872,.751)*(.93+.125*daub+.084*salt);
   lime*=1.-age*.276-.22*smoothstep(.85,1.22,slab+.4*salt);
   col=mix(lime,vec3(.193,.204,.167)*(.58+line*.68+h2(floor(brick))*.48),show);
   totalEmissiveRadiance=lime*.097;
  }else if(kind==2){
   float seams=val(uv*5.+.3*daub)+.21*salt+.087*val(uv*43.);
   float vein=(1.-smoothstep(.006,.04,abs(seams-.437)));
   float wet=1.-smoothstep(.11,.71,p.y+.44*daub);
   float moss=smoothstep(.72,1.15,slab+.25*salt+wet*.29);
   col=mix(col,vec3(.821,.931,.956)*gray,.74);
   col*=1.058+.19*daub+.22*salt-.232*vein-.448*wet;
   col=mix(col,col*vec3(.499,.668,.301),moss);
  }else if(kind==0||kind==15){
   float split=val(vec2(fibre.x*2.,fibre.y*82.));
   col*=.859+.233*daub+.283*salt+(kind==0?.62:.18)*(split-.48);
   col+=vec3(.084,.066,.045)*smoothstep(.49,.79,salt+.26*daub);
  }else if(kind==14){
   col*=.89+.31*daub+.169*salt;
   totalEmissiveRadiance=col*vec3(.122,.156,.097);
  }else if(kind==3){
   col*=.97+.221*daub+.264*salt;
  }
 }
 diffuseColor.rgb=max(vec3(0.),col*(1.+grain*.047));

 diffuseColor.rgb*=ao;
`

export const helpers = `
float h2(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float val(vec2 uv){
 vec2 cell=floor(uv);
 vec2 t=fract(uv);
 t=t*t*(3.0-2.0*t);
 return mix(mix(h2(cell),h2(cell+vec2(1,0)),t.x),mix(h2(cell+vec2(0,1)),h2(cell+vec2(1)),t.x),t.y);
}
// Flow lines bulge around occasional eyes. Filter very fine latewood at distance.
vec3 chestnut(vec2 q,vec3 albedo){
 vec2 cell=floor(q/vec2(1.27,.342));
 vec2 eye=(fract(q/vec2(1.27,.342))-.5)*vec2(1.27,.342);
 eye-=vec2(h2(cell+5.)-.5,h2(cell+11.)-.5)*vec2(.48,.143);
 float amount=smoothstep(.42,.8,h2(cell));
 float r2=dot(eye*vec2(11.,42.),eye*vec2(11.,42.));
 float knot=amount*exp(-r2*.46);
 float flow=q.y+.056*(val(q*vec2(1.65,3.6))-.5)+.011*(val(q*vec2(3.8,19.))-.5);
 flow-=eye.y*2.34*knot;
 float cut=step(16.,q.x);
 float annual=mix(flow,length(q-vec2(20.023,-.047))+.003*val(q*34.),cut);
 float layer=annual*32.+1.18*val(vec2(q.x*.52,annual*18.))+.12*val(q*vec2(5.,69.));
 float clarity=1.-smoothstep(.21,.70,fwidth(layer));
 float ridge=smoothstep(.22,.98,sin(layer*6.2831853))*clarity;
 float band=val(vec2(q.x*.97,annual*36.));
 float silk=val(vec2(q.x*6.,annual*159.));
 float pore=smoothstep(.67,.88,val(vec2(q.x*26.,annual*288.)))*clarity;
 float lightness=1.046+.654*(band-.45)+.183*(silk-.5)-ridge*.161-pore*.163;
 lightness-=knot*(.32+.155*cos(14.*sqrt(r2)));
 vec3 timber=albedo*vec3(1.21,1.21,1.169)*lightness;
 timber+=vec3(.019,.009,.004)*(.56+silk*.66);
 return mix(timber,timber*vec3(.78,.73,.67),cut);
}
// Dark reflection of each hull, displaced by short surface waves, and a wake on the trailing side.
vec3 mooring(vec2 p,vec4 boat,float velocity,float u,vec3 pigment){
 if(boat.w<.1)return pigment;
 vec2 d=p-boat.xy;
 float alpha=boat.z;
 vec2 q=vec2(dot(d,vec2(cos(alpha),-sin(alpha))),dot(d,vec2(sin(alpha),cos(alpha))));
 float turbulence=val(q*vec2(7.,39.)+u*.49)-.5;
 q.y+=.104*turbulence+.037*sin(31.*q.x+u);
 float side=abs(q.y),len=q.x*2./boat.w;
 float footprint=side-(.056+.435*min(1.,boat.w/3.25)*(1.-len*len));
 float reflection=1.-smoothstep(-.18,.47,footprint);
 vec3 base=mix(pigment,vec3(.017,.055,.054),reflection*.82);
 float wave=abs(len-velocity*.13)*.65+side;
 float foam=sin(45.*footprint-3.6*u+turbulence*3.);
 float feather=(1.-smoothstep(.04,.45,abs(footprint)))*smoothstep(.63,.94,foam);
 float tail=-q.x*sign(velocity)-.35*boat.w;
 float surf=(1.-smoothstep(.02,.18,abs(side-.28-.28*tail)))*smoothstep(.0,.65,tail)*(1.-smoothstep(.88,1.79,tail));
 return base+vec3(.47,.54,.49)*(feather*.54+surf*(.39+.49*turbulence)*min(1.,abs(velocity)));
}
// Rotation vectors, composed from the free end inwards.
vec3 arc_turn(vec3 p,vec3 v){
 float w=length(v);
 vec3 n=v/max(.000001,w);
 vec3 c=cross(n,p);
 return p+sin(w)*c+(1.-cos(w))*cross(n,c);
}
`

export const paper = `
varying vec2 st0; uniform sampler2D sheet; uniform vec2 px0;


float fibers(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float pulp(vec2 q){
 vec2 p=floor(q),t=fract(q);
 t=t*t*(3.-2.*t);
 return mix(mix(fibers(p),fibers(p+vec2(1,0)),t.x),mix(fibers(p+vec2(0,1)),fibers(p+vec2(1)),t.x),t.y);
}
vec3 pigment(vec2 uv){return linearToOutputTexel(texture2D(sheet,uv)).rgb;}
float tone(vec3 c){return dot(c,vec3(.263,.637,.10));}
void main(){
 vec2 st=st0,px=px0;
 vec2 uv=st/px;
 float tooth=fibers(floor(uv))-.5;
 float pulpFine=pulp(uv*vec2(.71,.22))-.5;
 float mist=pulp(uv*.022)-.5;
 float pool=pulp(uv*.071+mist*1.46)-.5;
 float silk=pulp(uv*vec2(.052,.321)+pool*.56)-.5;
 float flow=mist*.47+pool*.74+silk*.26;
 // Sample the centre unwarped. Only the wash wicks into the paper.
 vec2 dx=vec2(px.x,0.),dy=vec2(0.,px.y);
 float L=tone(pigment(st));
 float a=tone(pigment(st+dx)),b=tone(pigment(st-dx));
 float c=tone(pigment(st+dy)),d=tone(pigment(st-dy));
 float mean=(a+b+c+d)*.25;
 vec2 slope=vec2(a-b,c-d);
 float edge=length(slope);
 vec2 along=normalize(vec2(-slope.y,slope.x)+vec2(.017,.008));
 vec2 brush=px*along*(1.72+pool*.72);
 vec2 across=vec2(-along.y,along.x)*px*(2.26+mist);
 float stroke=tone(pigment(st+brush)+pigment(st-brush))*.5;
 float wash=tone(pigment(st+across)+pigment(st-across))*.5;
 float detail=smoothstep(.017,.145,max(edge,abs(L-mean)*2.));
 float light=mix(mix(L,mean,.19),stroke,.14);
 light=mix(light,wash,.08*(1.-detail));
 light=mix(light,L,.83*detail);
 // Dry edges, graded washes, broad reserves of untouched paper.
 float water=flow*.104+silk*.037+pulpFine*.027;
 float field=clamp(light+water*(1.-.82*detail),0.,1.);
 float ink=1.-smoothstep(.068,.903,field);
 ink=.74*pow(ink,1.47)+.225*(1.-field);
 float bone=smoothstep(.018,.169,mean-L);
 float seam=smoothstep(.09,.48,edge)*smoothstep(-.05,.069,mean-L);
 float dry=clamp(.79+pool*.43+silk*.51+tooth*.27,.17,1.);
 ink+=min(1.-ink,.47*bone+.28*seam)*dry;
 ink-=min(ink,.28*smoothstep(.025,.215,L-mean));
 float spread=max(0.,L-wash)*smoothstep(-.21,.33,flow);
 ink=clamp(ink+.084*spread-.018,0.,1.);
 ink*=1.-smoothstep(.902,.96,min(mean,L));
 vec3 sheetWhite=vec3(.979,.971,.944);
 vec3 carbon=vec3(.073,.076,.077);
 vec3 color=mix(sheetWhite,carbon,ink);
 color+=vec3(.019*tooth+.012*pulpFine+.007*mist+.006*silk);
 gl_FragColor=vec4(color,1.);
}
`

export const turnFn = `
vec3 arc_turn(vec3 p,vec3 v){
 float w=length(v);
 vec3 n=v/max(.000001,w);
 vec3 c=cross(n,p);
 return p+sin(w)*c+(1.-cos(w))*cross(n,c);
}
`
