// Perender WebGL2 mandiri. Cahaya matahari + langit diambil dari foto HDR yang sama dengan latar, bayangan diam dipanggang sekali saat mulai.
import * as D from './dunia.js';
import { modelCorak, corakBodi, modelAntena, CORAK, NT, ANT } from './mobil.js';
import { bangunSirkuit } from './sirkuit.js';
import { atlasSpanduk } from './sponsor.js';
import { VSIZE, hex } from './bentuk.js';
import { T as TR, ASPAL } from './trek.js';
import { modelFlora, JAUH, TINGGI } from './flora.js';
import { NTS } from './satwa.js';
const { N, S, HALF } = D, v3 = a => `vec3(${a.map(q => q.toFixed(4)).join()})`, WR = TR.warna, PB = ASPAL ? 2048 : 1024;   // PB: ukuran peta bayangan mobil

// ---- matriks (kolom-mayor)
export const mul = (a, b, o = new Float32Array(16)) => { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const persp = (f, a, n, z) => { const t = 1 / Math.tan(f / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]; };
const orto = (w, h, n, z) => [1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (z - n), 0, 0, 0, -(z + n) / (z - n), 1];
const nrm = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lihat = (e, t, u = [0, 1, 0]) => { const z = nrm([e[0] - t[0], e[1] - t[1], e[2] - t[2]]), x = nrm(crs(u, z)), y = crs(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]; };

// kabut tepi dunia: tanah melebur ke foto latar hanya di LUAR pagar (m dari pagar) dan tidak pernah di dekat kamera. Penjaga: tools/uji-kabut.mjs
const KABUT = [1, 9], PG = D.PAGAR;
const UMUM = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
uniform vec3 uSun,uSunE,uSH[9],uEye; uniform sampler2D uSky;
vec3 irr(vec3 n){ return max(vec3(0),uSH[0]*.282095+.488603*(uSH[1]*n.y+uSH[2]*n.z+uSH[3]*n.x)+1.092548*(uSH[4]*n.x*n.y+uSH[5]*n.y*n.z+uSH[7]*n.x*n.z)+.315392*uSH[6]*(3.*n.z*n.z-1.)+.546274*uSH[8]*(n.x*n.x-n.y*n.y)); }
vec3 TM(vec3 x){ x*=1.0; x=clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.); return pow(x,vec3(1./2.2)); }
vec3 pano(vec3 d){ float v=(1.5707963-asin(clamp(d.y,-1.,1.)))*.5658842; return textureLod(uSky,vec2(atan(d.z,d.x)*.15915494+.5,v>1.?2.-v:v),0.).rgb; } // foto berakhir 11 derajat di bawah cakrawala: di bawahnya dicerminkan, bukan ditarik jadi garis
float kabut(vec3 p){ vec2 d=max(max(vec2(${PG.x0.toFixed(1)},${PG.z0.toFixed(1)})-p.xz,p.xz-vec2(${PG.x1.toFixed(1)},${PG.z1.toFixed(1)})),0.); return smoothstep(${KABUT[0].toFixed(1)},${KABUT[1].toFixed(1)},length(d))*smoothstep(2.5,8.,distance(p,uEye))*(1.-smoothstep(.14,.19,(uEye.y-p.y)/distance(p,uEye))); }
`;
const LENTUR = `
uniform vec4 uAnt; vec3 lentur(vec3 p,float b,float u){ if(b<20.5) return p; float t=clamp((p.y-.088)/.225,0.,1.1),k=t*t; p.xz+=uAnt.xy*k; p.y-=dot(uAnt.xy,uAnt.xy)*k*1.7; if(b>21.5){ float s=.62+sin(uAnt.z*(2.5+uAnt.w*.35))*.22; p.z+=.125*u*(1.-cos(s)); p.x-=.125*u*sin(s)+sin(uAnt.z*(9.+uAnt.w)-u*5.5)*.018*u*(.45+.55*min(1.,uAnt.w*.12)); p.y-=u*u*.03*max(0.,1.-uAnt.w*.25)-sin(uAnt.z*13.-u*7.)*.004*u; } return p; }`;
const VS_MOBIL = UMUM + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aT; layout(location=3) in vec4 aC; layout(location=4) in vec3 aM;
uniform vec4 uB[${NT * 3}]; uniform mat4 uVP,uSM; uniform sampler2D uL; uniform float uMekar[4];${LENTUR}
out vec3 P,Nn,Lp; out vec2 T; out vec4 C; flat out vec3 M; out vec4 Q; out float Sh;
void main(){ int b=int(aM.y+.5)*3; vec3 p=lentur(aP,aM.y,aT.x); if(b>0&&b<15){ float r=length(p.yz); p.yz*=1.+uMekar[b/3-1]*smoothstep(.036,.057,r); }
 vec4 q=vec4(p,1.); P=vec3(dot(uB[b],q),dot(uB[b+1],q),dot(uB[b+2],q)); Nn=vec3(dot(uB[b].xyz,aN),dot(uB[b+1].xyz,aN),dot(uB[b+2].xyz,aN));
 Lp=aP; T=aT; C=aC; M=vec3(aM.x/255.,aM.yz); Q=uSM*vec4(P+normalize(Nn)*.004,1.); Sh=smoothstep(.25,.75,textureLod(uL,(P.xz+uSun.xz/uSun.y*(P.y-uB[1].w+.06)+${HALF}.)/${S}.,0.).b); gl_Position=uVP*vec4(P,1.); }`;
// corak buggy (1) & monster (2) off-road, dihitung di shader: tajam dari dekat dan semua warna memakai satu model
const SURYA = `uniform vec4 uSr;
// corak matahari & bulan: dasar kuning neon, gelombang biru bertepi putih berbintang, kap separuh matahari separuh bulan
vec3 surya(vec3 L){ float x=L.x*10.,y=L.y*10.,z=L.z*10.,v=(y-uSr.z)/uSr.w,k=2.1; vec3 c=uC0; float s=v-.24-.17*sin(z*k+1.),e=-z-1.12-(v-.5)*.5,b=max(gr(-s),gr(e)); c=mix(c,uC2,max(gr(.075-s),gr(e+.10))); c=mix(c,uC1,b);
 vec2 q=vec2(z+x*.75,y+abs(x)*.6)*3.1,i=floor(q),h=fract(sin(vec2(dot(i,vec2(12.98,78.23)),dot(i,vec2(39.35,11.13))))*43758.5),f=fract(q)-.5-(h-.5)*.4; float w=fwidth(q.x)+fwidth(q.y),a=atan(f.x,f.y),m=abs(fract(a*.79577+.5)-.5)*2.,r=.15+.16*h.y; c=mix(c,uC0,b*step(.3,h.x)*(1.-smoothstep(.2,.7,w))*smoothstep(-w,w,r*1.25*.2351/(.4*sin(.6283*(1.-m))+sin(.6283*m))-length(f)));
 vec2 d=vec2(x,z-uSr.x)/uSr.y; r=length(d); if(r<1.6&&v>.3&&v<.95){ w=(fwidth(d.x)+fwidth(d.y))*.7; a=atan(d.y,d.x);
#define GA(u) smoothstep(-w,w,u)
  if(x>0.){ c=mix(c,vec3(1.,.19,.0),GA(1.24+.20*sin(a*12.)-r)); c=mix(c,vec3(1.,.63,.0),GA(1.-r)); c=mix(c,vec3(.64,.04,.0),max(GA(.15-length((d-vec2(.42,.26))*vec2(1.,1.5))),GA(.055-abs(r-.55))*step(d.y,-.12))); }
  else { c=mix(c,uC1,GA(1.36-r)); c=mix(c,vec3(.86,.90,1.),GA(1.-r)); c=mix(c,vec3(.48,.57,.85),max(GA(.13-length(d-vec2(-.62,.50))),GA(.10-length(d-vec2(-.24,.72))))); c=mix(c,uC1,max(GA(.06-length((d-vec2(-.42,.26))*vec2(.4,1.))),GA(.055-abs(r-.55))*step(d.y,-.12))); }
  c=mix(c,uC1,max(GA(.035-abs(r-1.)),GA(.03-abs(d.x))*GA(1.-r))); } return c; }
`;
const POLA_TANAH = `uniform vec3 uC0,uC1,uC2; uniform vec4 uPl;
float gr(float e){ float w=fwidth(e)*.7+1e-5; return smoothstep(-w,w,e); } float pt(float e,float a,float b){ return gr(e-a)*gr(b-e); }
${SURYA}vec3 pola(vec3 L){ float x=abs(L.x)*10.,y=L.y*10.,z=L.z*10.; vec3 c=uC0;
 if(uPl.x<1.5){ if(uSr.y>0.) return mix(surya(L),vec3(.004,.005,.007),gr(.33-.06*(z-.07)-x)*pt(z,.05,.74)*gr(y-.25)*step(-1.12,z)); // buggy: perut gelap bergelombang, pecahan garis kecepatan, hidung bergaris, kaca kokpit
  if(z<-1.12&&y>.5){ c=mix(uC1,uC0,gr(x-.76)); float e=(y-.78)*1.2-(z+1.5); return mix(c,uC2,pt(e,-.05,.05)*gr(x-.76)); }
  float s=y-.02-.10*sin(z*2.6+1.1)-.10*max(0.,-z),d=fract((z+y*.9)*4.); c=mix(c,uC1,gr(-s)); c=mix(c,uC2,pt(s,0.,.035)); c=mix(c,uC2,pt(s,.075,.092));
  float e=-.42-z+(y-.3)*.9; c=mix(c,uC1,pt(e,-.55,0.)*gr(.62*(1.+e/.55)-d)*gr(s-.12)); c=mix(c,uC1,gr(e)*gr(s-.12)*gr(x-.18)); c=mix(c,uC2,pt(e,.04,.09)*gr(s-.12)*gr(x-.18));
  float k=.05+.08*(1.9-z),h=gr(z-.78); c=mix(c,uC1,gr(k-x)*h); c=mix(c,uC2,pt(x,k+.02,k+.055)*h);
  float w=gr(.33-.06*(z-.07)-x)*pt(z,.05,.74)*gr(y-.25); return mix(c,vec3(.004,.005,.007),w); }
 if(uSr.y>0.) return surya(L);
 // monster: garis kembar di kap & atap, buritan dua warna dengan garis menyapu naik di depan spatbor belakang, ambang pintu gelap
 float t=(-z-.93)-(y-.62)*.62,si=gr(x-.70),d=fract((z*.8-y)*5.); c=mix(c,uC1,pt(x,.10,.34)*(1.-si)*gr(y-1.02)); c=mix(c,uC2,pt(x,.38,.415)*(1.-si)*gr(y-1.02));
 c=mix(c,uC1,gr(t)); c=mix(c,uC1,pt(t,-.40,0.)*gr(.60*(1.+t/.40)-d)*si); c=mix(c,uC2,pt(t,.04,.09)); c=mix(c,uC2,pt(t,.13,.15)); float b=y-.62-.05*z; c=mix(c,uC1,gr(-b)*gr(-t)); c=mix(c,uC2,pt(b,.0,.025)*gr(-t)); return c; }`;
const FS_MOBIL = UMUM + `
in vec3 P,Nn,Lp; in vec2 T; in vec4 C; flat in vec3 M; in vec4 Q; in float Sh; out vec4 o;
uniform sampler2D uK,uEnv,uTanah; uniform sampler2DShadow uS; uniform float uD,uRem,uHt; uniform vec4 uB[${NT * 3}];
vec3 env(vec3 d,float l){ vec3 c=textureLod(uEnv,vec2(atan(d.z,d.x)*.15915494+.5,acos(clamp(d.y,-1.,1.))*.3183099),l).rgb; return c*c*6.; }
${ASPAL ? `uniform float uBara; uniform vec3 uC0,uC1,uC2; uniform vec4 uPl;
float gr(float e){ float w=fwidth(e)*.7+1e-5; return smoothstep(-w,w,e); } float pt(float e,float a,float b){ return gr(e-a)*gr(b-e); }
// pola cat tim dalam meter mobil asli: x dari tengah, y dari aspal, z ke depan
${SURYA}vec3 pola(vec3 L){ if(uSr.y>0.) return surya(L); float x=abs(L.x)*10.506,y=(L.y+.035)*10.506,z=L.z*10.506; vec3 c=uC0;
 if(uPl.x>6.5){ // 911 GT3 RS: panel gelap di kap & atap, ambang pintu gelap bertepi aksen, bilah miring menyapu ke spatbor belakang
  float si=gr(x-.68)*gr(1.02-y),k=.20+.20*smoothstep(1.35,2.3,z),d=fract((z-y*.8)*4.2); c=mix(c,uC1,gr(k-x)*(1.-si)*gr(y-.60)*gr(z+1.05)); c=mix(c,uC2,pt(x,k+.03,k+.06)*(1.-si)*gr(y-.60)*gr(z+1.05));
  float b=y-.40-.05*z; c=mix(c,uC1,gr(-b)*si); c=mix(c,uC2,pt(b,.0,.032)*si); float t=-z-.62-(y-.40)*.9; c=mix(c,uC1,gr(t)*gr(.52-t)*gr(.72*(1.-t/.52)-d)*si*gr(b)); c=mix(c,uC1,gr(-z-1.95+(y-.6)*.3)*gr(.60-y)); return c; }
 if(uPl.x>5.5){ // Ford GT: garis kembar dari hidung sampai buritan bertepi tipis, garis ganda di atas rok samping
  float at=1.-gr(x-.62)*gr(.98-y); c=mix(c,uC1,pt(x,.045,.215)*at); c=mix(c,uC2,pt(x,.250,.272)*at);
  float b=y-.315-.02*z,si=gr(x-.72)*gr(abs(z+.08)-.56); c=mix(c,uC1,pt(b,.0,.075)*si); c=mix(c,uC2,pt(b,.10,.120)*si); return c; }
 if(uPl.x>4.5){ // Huayra R: dasar gelap bergelombang dengan dua garis mengalir, garis kembar di kap, buritan terpecah garis kecepatan
  float s=y-.43-.09*sin(z*1.25+.9),d=fract((z+y*.8)*7.); c=mix(c,uC1,gr(-s)); c=mix(c,uC2,pt(s,0.,.036)); c=mix(c,uC2,pt(s,.075,.092));
  float e=-1.18-z+(y-.6)*.5; c=mix(c,uC1,gr(e)*gr(s-.12)); c=mix(c,uC1,pt(e,-.40,0.)*gr(.62*(1.+e/.40)-d)*gr(s-.12)); c=mix(c,uC2,pt(e,.05,.09)*gr(s-.12));
  float k=gr(z-.8); c=mix(c,uC1,gr(.13-x)*k); c=mix(c,uC2,pt(x,.165,.215)*k);
  float r=length(vec2(abs(z)-1.35,y-.31)),h=gr(x-.84)*gr(1.-y); c=mix(c,uC0,gr(.56-r)*h); c=mix(c,uC2,pt(r,.53,.56)*h); return c; } // spatbor & bibir pelek sewarna bodi
 if(uPl.x>3.5) return c;
 if(uPl.x>2.5){ // GT: buritan miring dua warna, garis aksen, pecahan garis kecepatan
  float t=z+y*.75+.62,d=fract((z*.9-y)*6.); c=mix(c,uC1,gr(-t)); c=mix(c,uC1,pt(t,0.,.42)*gr(.62*(1.-t/.42)-d)); c=mix(c,uC2,pt(t,-.10,-.055)); c=mix(c,uC2,pt(t,-.19,-.175));
  float h=z-1.72+x*.42; c=mix(c,uC1,gr(h)*gr(x-.36)); c=mix(c,uC2,pt(h,-.07,-.03)*gr(x-.36)); return c; }
 if(uPl.x>1.5){ // F1: biru tua berpola segitiga, sapuan merah, garis kuning, penutup mesin & hidung kuning
  vec2 q=vec2(z*4.2+y*2.4,y*4.8),f=fract(q); vec2 k=floor(q); float g=step(f.x,f.y); c*=.8+.75*fract(sin(dot(k+g*.37,vec2(12.98,78.23)))*43758.5)*smoothstep(1.3,-1.2,z);
  float s=y-.40+.27*(z+.35)*step(z,-.35)*-1.,l=clamp((-.05-z)*.16,0.,.17),d=fract(z*5.+y*3.); s=y-.44-max(0.,-z-.2)*.20; c=mix(c,uC2,gr(s)*gr(l-s)*gr(.10-z)); c=mix(c,uC1,pt(s,-.045,-.018)*gr(.10-z)); c=mix(c,uC2,pt(s,l+.02,l+.055)*gr(.55-d)*gr(-.25-z));
  float m=z+.66-(y-.95)*.7; c=mix(c,uC1,gr(m)*gr(.22-z)*gr(y-.745-x*.35)); c=mix(c,uC2,pt(m,-.075,-.03)*gr(y-.70)); float n=z-1.80-x*.5; c=mix(c,uC1,gr(n)*gr(.25-x)); c=mix(c,uC2,pt(n,-.09,-.035)*gr(.25-x)); c=mix(c,uC2,gr(x-.79)*gr(-y+.115)*gr(z-1.8)); return c; }
 if(uPl.x<.5){ float s=y-uPl.y-uPl.z*z-.05*step(z,-.62)-.05*step(z,-1.25),d=fract((z+y*.9)*8.); c=mix(c,uC1,gr(.70*(1.-s/.27)-d)*gr(s)*gr(.27-s)*gr(-.12-z)); c=mix(c,uC1,gr(-s)); c=mix(c,uC2,pt(s,.012,.042));
  float k=x-.15-.05*(z+2.)*step(z,1.2)*.5; float at=gr(y-.52); c=mix(c,uC1,gr(-k)*at); c=mix(c,uC2,pt(k,.028,.052)*at); }
 else { float t=z*uPl.z+(y-.5)*.85-uPl.y+x*.25; c=mix(c,uC1,gr(-t)); c=mix(c,uC2,pt(t,.07,.17)); c=mix(c,uC1,pt(t,.25,.31)); c=mix(c,uC2,pt(t,.40,.43)); float h=z-1.86+x*.30; c=mix(c,uC1,gr(h)); c=mix(c,uC2,pt(h,-.10,-.05)); float e=-1.50-z-(y-.5)*.55; c=mix(c,uC0,gr(e)); c=mix(c,uC2,pt(e,-.10,-.04)); }
 return c; }` : POLA_TANAH}
float bay(vec3 q){ vec2 t=q.xy*${PB}.-.5,f=fract(t),b=(floor(t)+.5)/${PB}.; float e=1./${PB}.; f=f*f*(3.-2.*f); return mix(mix(texture(uS,vec3(b,q.z)),texture(uS,vec3(b.x+e,b.y,q.z)),f.x),mix(texture(uS,vec3(b.x,b.y+e,q.z)),texture(uS,vec3(b+e,q.z)),f.x),f.y); }
void main(){ if(uHt!=0.){ vec2 g=mod(floor(gl_FragCoord.xy),2.); if((g.x<.5?(g.y<.5?.125:.875):(g.y<.5?.625:.375))>abs(uHt)) discard; } /* mobil hantu: tembus pandang tanpa pencampuran warna */ vec3 V=normalize(uEye-P),n=normalize(Nn); if(dot(n,V)<0.) n=-n; float ro=C.a,me=M.x; vec3 al=C.rgb*C.rgb; bool body=M.z>.5&&M.z<1.5;
${ASPAL ? ' vec3 em=M.z>6.5?vec3(0.):M.z>5.5?vec3(1.7,.20,.015)*uBara*uBara:al*(M.z<2.5||M.z>4.5?0.:M.z<3.5?1.1:.25+uRem*2.6); if(M.z>6.5) al=uC0; /* kain bendera */ if(body){ vec4 t=texture(uK,T); al=mix(pola(Lp),pow(t.rgb/max(t.a,.02),vec3(2.2)),t.a)*C.rgb*C.rgb; me*=1.-t.a; } else if(M.z>4.5&&M.z<5.5){ vec3 t=texture(uK,T).rgb; al*=pow(t,vec3(2.2)); }' : ` if(M.z>8.5) al=uPl.yzw*C.rgb*C.rgb; else if(M.z>7.5) al=uC0*C.rgb; else if(M.z>6.5) al=uC0; else if(body&&uPl.x>.5){ vec4 t=texture(uK,T); al=mix(pola(Lp),pow(t.rgb/max(t.a,.02),vec3(2.2)),t.a)*C.rgb*C.rgb; me=.3*(1.-t.a); } else if(body){ vec3 t=texture(uK,T).rgb; al=pow(t,vec3(2.2)); float mx=max(t.r,max(t.g,t.b)),mn=min(t.r,min(t.g,t.b)); me=.35*smoothstep(.3,.5,mx)*(1.-smoothstep(.72,.85,mn)); ro=mix(ro,.2,me); }`}
 vec3 up=vec3(uB[1].x,uB[4].x*0.+uB[1].y,uB[1].z); float hl=dot(P-vec3(uB[0].w,uB[1].w,uB[2].w),up);
 float ao=body?mix(.55,1.,smoothstep(-.03,.03,hl)):mix(.4,1.,smoothstep(-.045,.035,hl+n.y*.03));
 if(M.y>.5&&M.y<4.5) ao=.72+.28*n.y;
 // debu menempel: lebih tebal di bawah dan pada ban
 float dn=texture(uTanah,Lp.xz*3.1+Lp.y*2.3).g; float dk=clamp((dn*1.5+uD-1.05+smoothstep(.06,-.05,hl)*.45+(M.z>1.5&&M.z<2.5?.22+uD*.3:0.)+max(0.,n.y)*.1*uD)*1.5,0.,.86)*(body?uD:min(1.,uD+.25))${ASPAL ? '*0.' : ''};
 vec3 db=${v3(WR.debu)}*(.7+.6*dn); al=mix(al,db,dk); ro=mix(ro,.95,dk); me*=1.-dk;
 vec3 q=Q.xyz*.5+.5; float s=1.; if(abs(Q.x)<.99&&abs(Q.y)<.99) s=bay(vec3(q.xy,q.z-.0009)); s*=Sh;
 float nl=max(dot(n,uSun),0.),nv=max(dot(n,V),.03); if(M.y>21.5){ nl=max(nl,.55); ao=1.; } vec3 F0=mix(vec3(.045),al,me); al*=1.-me;
 float a=ro*ro; vec3 h=normalize(V+uSun); float nh=max(dot(n,h),0.),vh=max(dot(V,h),0.),d=nh*nh*(a*a-1.)+1.; float D=a*a/(d*d+1e-6)*.25/mix(nl*nv+.02,1.,a)*.32; vec3 F=F0+(1.-F0)*pow(1.-vh,5.);
 vec3 r=reflect(-V,n); vec3 Fe=F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.); vec3 e=env(r,ro*6.5); e*=1.25*mix(.45,1.,ao)*mix(1.,.55,(1.-s)*step(r.y,0.));
 vec3 c=al*(uSunE*nl*s+irr(n)*ao)+uSunE*nl*s*F*min(D,14.)+e*Fe*mix(1.,ao,.6);${ASPAL ? ' if(body){ float Fc=.04+.96*pow(1.-nv,5.),dc=nh*nh*(.0009-1.)+1.; c=c*(1.-Fc)+env(r,.4)*1.35*Fc*mix(.35,1.,ao)*mix(1.,.6,(1.-s)*step(r.y,0.))+uSunE*nl*s*.04*min(.0009/(dc*dc+1e-6)*.25,30.); }' : ''}${ASPAL ? ' c+=em;' : ''}
 if(uHt>0.) c=mix(c,vec3(.55,.8,1.),.38); o=vec4(TM(c),1.); }`;
const VS_BENDA = UMUM + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aT; layout(location=3) in vec4 aC; layout(location=4) in vec3 aM;
uniform mat4 uVP,uSB; uniform float uW; out vec3 P,Nn; out vec2 T; out vec4 C; flat out vec3 M; out vec4 Q;
void main(){ P=aP; if(aM.z>8.5){ float k=aT.x*aT.x; P.z+=sin(uW*5.+aP.x*3.+aT.x*5.+aT.y*2.)*.13*k; P.x-=.05*k*(1.+sin(uW*3.+aP.x)); } Nn=aN; T=aT; C=aC; M=vec3(aM.x/255.,aM.yz); Q=uSB*vec4(P+aN*.05,1.); gl_Position=uVP*vec4(P,1.); }`;
const FS_BENDA = UMUM + `
in vec3 P,Nn; in vec2 T; in vec4 C; flat in vec3 M; in vec4 Q; out vec4 o;
uniform sampler2D uA,uEnv,uBatu,uTanah,uRumput,uKulit; uniform sampler2DShadow uSS; uniform float uW;
void main(){ vec3 E=uEye-P; float jr=length(E); vec3 V=E/jr,n=normalize(Nn); if(dot(n,V)<0.) n=-n; vec3 al=C.rgb*C.rgb; float ro=C.a,me=M.x,ao=.7+.3*n.y,tr=0.; int k=int(M.z+.5);
 if(k==3){ vec2 u=abs(Nn.y)>.7?P.xz*vec2(.35,5.):vec2(P.x+P.z,P.y)*(abs(Nn.y)<.3&&C.r>0.?vec2(.5,6.):vec2(1.)); vec3 t=texture(uTanah,u*.6).rgb; al*=.35+t.r*2.7; }
 else if(k==4){ vec3 w=pow(abs(n),vec3(4.)); w/=w.x+w.y+w.z; al=(texture(uBatu,P.zy*.9).rgb*w.x+texture(uBatu,P.xz*.9).rgb*w.y+texture(uBatu,P.xy*.9).rgb*w.z)*C.rgb*1.5*vec3(.98,1.,1.04); float g=dot(al,vec3(.33)); al=mix(vec3(g),al,.62); }
 else if(k==5){ float f=T.x*8./.021,wd=fwidth(f),r=mix(cos(f*6.2832),0.,clamp(wd*1.6-.3,0.,1.)); al*=.72+.36*r; n=normalize(n+vec3(0,1,0)*r*.12); ao*=.8+.2*r; vec3 t=texture(uTanah,P.xz*1.3).rgb; al=mix(al,t*.9,clamp(.75-n.y*.35+t.r*.8-.55,0.,.8)); }
 else if(k==6){ vec3 t=texture(uA,T).rgb; al=pow(t,vec3(2.2))*.9; tr=.25; }
 else if(k==14&&!gl_FrontFacing) al=vec3(.012);
 else if(k==14&&gl_FrontFacing){ vec3 t=pow(texture(uA,T).rgb,vec3(1.05)); vec2 d=fract(P.xy*vec2(0.,14.)+vec2((P.x+P.z)*14.,0.))-.5; float g=smoothstep(26.,6.,jr); t*=1.-g*.35*smoothstep(.28,.5,max(abs(d.x),abs(d.y))); float w=fract(uW*.11)*3.2-1.1,s=T.x+(T.y-.77)*1.1-w; t+=vec3(.75,.95,1.)*.30*exp(-s*s*170.)*(.25+t); o=vec4(mix(min(t*1.06,1.),pano(-V),smoothstep(60.,220.,jr)*.4),1.); return; }
 else if(k==7){ vec2 u=abs(Nn.y)>.6?P.xz:vec2(P.x+P.z,P.y); float a=texture(uRumput,u*1.35).g,b2=texture(uRumput,u.yx*vec2(2.6,2.1)+.37).g,f=a*.55+b2*.75; f=smoothstep(.05,.42,f); al*=mix(.22,1.35,f); ao*=.5+.5*f; n=normalize(n+vec3(a-b2,f-.5,b2-a)*1.1); }
 else if(k==9) tr=.8;
 else if(k==10){ vec3 t=texture(uKulit,T*vec2(2.,3.)).rgb; al=t*t*C.rgb*1.6; }
 else if(k==13){ vec3 w=pow(abs(n),vec3(4.)); w/=w.x+w.y+w.z; vec3 t=texture(uTanah,P.zy*1.7).rgb*w.x+texture(uTanah,P.xz*1.7).rgb*w.y+texture(uTanah,P.xy*1.7).rgb*w.z; al=t*C.rgb*1.5; n=normalize(n+(t-.2)*.9); }
 else if(k==12){ vec2 u=P.xz; float rk=exp(-jr*.13)*1.3; n=normalize(vec3(sin(u.x*5.+uW*1.3+sin(u.y*3.))*.012+sin(u.y*11.-uW*2.+u.x*4.)*.010,1./max(rk,.02),cos(u.y*6.-uW*1.1+sin(u.x*4.))*.012+sin(u.x*13.+uW*1.7)*.008)); vec3 r=reflect(-V,n); r.y=abs(r.y); float f=.03+.97*pow(1.-max(dot(n,V),0.),5.); float ss=texture(uSS,Q.xyz*.5+.5-vec3(0,0,.0006)); vec3 kr=TM(vec3(.10,.085,.05)*(uSunE*uSun.y*(.35+.65*ss)+irr(vec3(0,1,0)))); vec3 c=mix(kr,pano(r)*.94,f)+vec3(1.,.93,.8)*pow(max(dot(r,uSun),0.),420.)*ss*.9; o=vec4(mix(c,pano(-V),smoothstep(30.,150.,jr)*.5),1.); return; }
 vec3 q=Q.xyz*.5+.5; float s=texture(uSS,vec3(q.xy,q.z-.0006)); float nl=dot(n,uSun);
 vec3 c=al*(uSunE*(max(nl,0.)+tr*max(-nl,0.)*.6)*s+irr(n)*ao); vec3 h=normalize(V+uSun); float a=ro*ro,nh=max(dot(n,h),0.),d=nh*nh*(a*a-1.)+1.; c+=uSunE*max(nl,0.)*s*mix(vec3(.04),al,me)*min(a*a/(d*d+1e-5)*.3,6.);
 if(me>.1){ vec3 r=reflect(-V,n),e=textureLod(uEnv,vec2(atan(r.z,r.x)*.15915494+.5,acos(r.y)*.3183099),ro*6.).rgb; c+=e*e*6.*al*me; }
 o=vec4(mix(TM(c),pano(-V),smoothstep(30.,150.,jr)*.5),1.); }`;
const VS_TANAH = UMUM + `
layout(location=0) in vec3 aG; uniform vec3 uC; uniform highp sampler2D uH; uniform mat4 uVP,uSM; out vec3 P; out vec4 Q;
void main(){ vec2 g=uC.xy+aG.xy; ivec2 t=ivec2(clamp(g,0.,${N - 1}.)); P=vec3(g.x*${S / N}-${HALF}.,texelFetch(uH,t,0).r-aG.z*uC.z,g.y*${S / N}-${HALF}.); Q=uSM*vec4(P,1.); gl_Position=uVP*vec4(P,1.); }`;
const FS_TANAH = UMUM + `
in vec3 P; in vec4 Q; out vec4 o; uniform sampler2D uL,uM,uTanah,uTanahN,uRumput,uRumputN${ASPAL ? ',uJ' : ''}; uniform sampler2DShadow uS; uniform vec4 uMb[4]; uniform float uHalus,uZ;
float bay(vec3 q){ vec2 t=q.xy*${PB}.-.5,f=fract(t),b=(floor(t)+.5)/${PB}.; float e=1./${PB}.; f=f*f*(3.-2.*f); return mix(mix(texture(uS,vec3(b,q.z)),texture(uS,vec3(b.x+e,b.y,q.z)),f.x),mix(texture(uS,vec3(b.x,b.y+e,q.z)),texture(uS,vec3(b+e,q.z)),f.x),f.y); }
void main(){ vec3 E=uEye-P; float jr=length(E); vec3 V=E/jr; float kb=kabut(P); vec2 g=(P.xz+${HALF}.)/${S}.; vec4 L=texture(uL,g),m=texture(uM,g+.5/${N}.);
 vec2 u=P.xz*.62; mat2 R=mat2(.8,.6,-.6,.8);
 vec3 t1=texture(uTanah,u).rgb,t2=texture(uTanah,R*P.xz*.17).rgb,tn=texture(uTanahN,u).rgb,r1=texture(uRumput,R*P.xz*.45).rgb;
#ifdef RINGAN
 vec3 r2=r1,rn=vec3(.5,.5,r1.g*1.1);
#else
 vec3 r2=texture(uRumput,P.xz*.093).rgb,rn=texture(uRumputN,R*P.xz*.45).rgb;
#endif
 float far=smoothstep(3.,16.,jr*uZ);
 vec3 tc=mix(t1,t1*.35+t2*.65,.35+.35*far)*${v3(WR.tanah)}; tc*=mix(.8,1.18,m.a);
 vec3 rc=(r1*.5+r2*.5); float lum=dot(rc,vec3(.3,.6,.1)); rc=mix(vec3(lum),rc,${WR.pekat.toFixed(2)})*${v3(WR.rumput)}*mix(vec3(1.),vec3(1.22,1.02,.95),smoothstep(.35,.8,m.a))*1.02;
 float hb=m.r+(tn.b-rn.b)*.55*(1.-abs(m.r*2.-1.)); float w=smoothstep(.4,.6,hb);
${ASPAL ? ` // aspal: tepi tegas, garis cat, kerb merah-putih di sisi dalam tikungan
 vec2 jl=texture(uJ,g+.5/${N}.).rg; float l=abs(jl.x),fl=fwidth(jl.x)*.75+.002,nb=t1.r+tn.b*.5; w=max(1.-smoothstep(${(D.HW + .22).toFixed(2)},${(D.HW + .26).toFixed(2)}+fl,l+(rn.b-.5)*.04),step(.5,m.r)*0.);
 rc*=1.+.13*(smoothstep(-.12,.12,sin(P.x*1.35))-.5)*(1.-.4*far);
 float aus=smoothstep(.25,.75,nb*.8+t2.g*.5),ct=max(1.-smoothstep(.022,.022+fl,abs(l-${(D.HW - .16).toFixed(2)})),0.); tc=mix(tc,vec3(.62,.61,.57),ct*mix(.55,.92,aus));
 float kb2=smoothstep(.45,.55,m.b)*smoothstep(${(D.HW - .03).toFixed(2)}-fl,${(D.HW - .03).toFixed(2)},l)*(1.-smoothstep(${(D.HW + .30).toFixed(2)},${(D.HW + .30).toFixed(2)}+fl,l)); tc=mix(tc,mix(vec3(.50,.035,.03),vec3(.66,.65,.62),smoothstep(-.12,.12,jl.y))*(.7+.4*aus),kb2); w=max(w,kb2);
` : ''} // jalur padat yang licin oleh ban
 float gr=m.g*(.75+.5*t2.r); tc=mix(tc,tc*vec3(.6,.57,.55),gr*.8); tc=mix(tc,tc*1.16,m.b*${ASPAL ? '0.' : '.8'});
 vec3 c=mix(rc,tc,w); vec2 d=mix(rn.xy*2.-1.,(tn.xy*2.-1.)*mix(1.25,.45,m.g),w)*(1.-.75*far); vec3 mn=vec3(L.r*2.-1.,0,L.g*2.-1.); mn.y=sqrt(max(.05,1.-dot(mn,mn)));
 vec3 n=normalize(mn+vec3(d.x,0,-d.y)*uHalus); float ao=L.a*(.72+.28*mix(rn.b,tn.b,w));
 vec3 q=Q.xyz*.5+.5; float s=1.; if(abs(Q.x)<1.&&abs(Q.y)<1.){ q.z-=.0007; s=bay(q);
 s=mix(s,1.,smoothstep(.82,1.,max(abs(Q.x),abs(Q.y)))); }
 for(int i=0;i<4;i++){ vec2 v=P.xz-uMb[i].xy; float f=dot(v,uMb[i].zw),l=dot(v,vec2(uMb[i].w,-uMb[i].z)); float k=exp(-pow(f/.25,2.)*pow(f/.25,2.)-pow(l/.18,2.)*pow(l/.18,2.)); ao*=1.-.72*k*step(.1,abs(uMb[i].z)+abs(uMb[i].w)); }
 float sh=L.b*s,nl=max(dot(n,uSun),0.); vec3 c2=c*(uSunE*nl*sh+irr(mn)*ao);
 vec3 h=normalize(V+uSun); float nh=max(dot(n,h),0.); c2+=uSunE*sh*nl*(.018+.10*pow(1.-max(dot(V,h),0.),4.))*pow(nh,mix(10.,34.,gr*w))*mix(.5,2.2,gr*w);
 vec3 dsp=TM(c2); vec3 pn=pano(-V); dsp=mix(dsp,pn,max(kb,smoothstep(20.,150.,jr)*.45)); o=vec4(dsp,1.); }`;
const VS_RUMPUT = UMUM + `
layout(location=0) in vec4 aB; layout(location=1) in vec4 aI; layout(location=2) in vec4 aJ; uniform mat4 uVP,uSM; uniform float uW,uR; uniform vec4 uMb[4]; uniform sampler2D uL; out vec3 K,K0,Q; out float F;
void main(){ float a=aJ.x*6.2832,c=cos(a),s=sin(a); vec3 b=aI.xyz; float jr=distance(b,uEye),sk=aI.w*smoothstep(uR,uR*.62,jr); vec3 p=vec3(aB.x*c+aB.z*s,aB.y,aB.z*c-aB.x*s); float t=aB.y; float tbl=1.+jr*.07;
 vec3 q=p*sk; float an=sin(uW*2.1+b.x*.9+b.z*.6)*.5+sin(uW*4.7+b.x*3.1+aB.w*6.)*.22; q.xz+=vec2(.8,.5)*(an*.16+.07)*t*t*sk; q.xz+=(p.xz-p.xz*0.)*0.;
 for(int i=0;i<4;i++){ vec2 v=b.xz+q.xz-uMb[i].xy; float l=length(v),k=smoothstep(.36,.08,l)*step(.1,abs(uMb[i].z)+abs(uMb[i].w)); q.xz+=v/(l+.01)*k*.16*t; q.y*=1.-.8*k; }
 vec3 P=b+q; vec2 g=(b.xz+${HALF}.)/${S}.; vec4 L=textureLod(uL,g,0.); Q=(uSM*vec4(P,1.)).xyz*.5+.5; float sh=L.b;
 vec3 V=normalize(uEye-P); vec3 hj=mix(${v3(WR.helai[0])},${v3(WR.helai[1])},aJ.y),kr=${v3(WR.helai[2])}; vec3 al=mix(hj,kr,aJ.z*.8)*mix(.75,1.2,fract(aB.w*7.3));
 vec3 n=normalize(vec3(p.x*.9,.55+t*.4,p.z*.9)); float nl=max(dot(n,uSun),0.)*.62+.16; float tl=pow(max(dot(-V,uSun),0.),3.)*1.1*t; vec3 w0=al*irr(vec3(0,1,0))*mix(.32,1.1,t)*L.a,wr=w0+al*uSunE*(nl+tl)*sh*mix(.42,1.12,t);
 K=TM(wr); K0=TM(w0); F=max(kabut(P),smoothstep(20.,150.,jr)*.45); gl_Position=uVP*vec4(P,1.); }`;
const FS_RUMPUT = UMUM + `in vec3 K,K0,Q; in float F; out vec4 o; uniform sampler2DShadow uS; void main(){ vec2 e=abs(Q.xy-.5); float s=max(e.x,e.y)<.5?texture(uS,vec3(Q.xy,Q.z-.001)):1.; o=vec4(mix(K0,K,s),1.); }`;
const VS_FLORA = (bayang) => UMUM + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aT; layout(location=3) in vec4 aC; layout(location=4) in vec3 aM; layout(location=5) in vec4 aI; layout(location=6) in vec4 aJ;
uniform mat4 uVP,uSB; uniform float uW; out vec3 P,Nn; out vec2 T; out vec4 C; flat out vec3 M; out vec4 Q;
void main(){ vec3 p=vec3(aP.x*aJ.y+aP.z*aJ.x,aP.y,aP.z*aJ.y-aP.x*aJ.x)*aI.w; vec3 n=vec3(aN.x*aJ.y+aN.z*aJ.x,aN.y,aN.z*aJ.y-aN.x*aJ.x); float g=step(10.5,aM.z)*min(1.,p.y*.35+.15); p.xz+=g*(sin(uW*1.1+aI.x*.7+p.y*.6)*.05+sin(uW*3.1+aP.x*5.+aI.z)*.022)*vec2(.9,.5); P=aI.xyz+p; Nn=n; T=aT; C=vec4(aC.rgb,aJ.w); M=vec3(aJ.z,aM.y,aM.z); Q=uSB*vec4(P+n*.06,1.); gl_Position=uVP*vec4(P,1.); }`;
const FS_FLORA = UMUM + `
in vec3 P,Nn; in vec2 T; in vec4 C; flat in vec3 M; in vec4 Q; out vec4 o; uniform sampler2D uDaun,uKulit; uniform sampler2DShadow uSS;
void main(){ if(C.a<.99&&fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))>C.a) discard; vec3 E=uEye-P; float jr=length(E); vec3 V=E/jr,n=normalize(Nn); vec3 al; float a=1.,tr=0.,s; bool daun=M.z>10.5;
 if(daun){ vec4 t=texture(uDaun,T); a=clamp((t.a-.36)/max(fwidth(t.a),.08)+.5,0.,1.); if(a<.12) discard; al=t.rgb*t.rgb*mix(${v3(WR.daun[0])},${v3(WR.daun[1])},M.x)*C.r; tr=.75; vec4 q=Q; s=texture(uSS,q.xyz*.5+.5-vec3(0,0,.012)); }
 else { if(dot(n,V)<0.) n=-n; vec3 t=texture(uKulit,vec2(T.x*2.,P.y*.45)).rgb; al=t*t*mix(1.25,.95,M.x); n=normalize(n+vec3(t.r-.35,0,t.g-.35)*.7); s=texture(uSS,Q.xyz*.5+.5-vec3(0,0,.0008)); }
 float nl=dot(n,uSun); float d=daun?max(nl*.6+.4,0.)*.8:max(nl,0.); float tl=daun?pow(max(dot(-V,uSun),0.),2.)*tr:0.;
 vec3 c=al*(uSunE*(d+tl)*s+irr(n)*(daun?C.r*.9:.62+.38*n.y*0.+.2)); if(daun){ vec3 h=normalize(V+uSun); c+=uSunE*s*.035*pow(max(dot(n,h),0.),14.); }
 o=vec4(mix(TM(c),pano(-V),max(kabut(P)*.55,smoothstep(16.,120.,jr)*.55)),a); }`;
const FS_BFLORA = UMUM + `in vec2 T; flat in vec3 M; out vec4 o; uniform sampler2D uDaun; void main(){ if(M.z>10.5&&textureLod(uDaun,T,2.).a<.42) discard; o=vec4(1.); }`;
const VS_SATWA = (bayang) => UMUM + `
layout(location=0) in vec4 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; layout(location=3) in vec3 aB; uniform vec4 uB[${NTS * 3}]; uniform float uSk; uniform mat4 uVP; uniform sampler2D uL; uniform highp sampler2D uH; out vec3 P,Nn,Lp; out vec4 C; out float F,Sh;
void main(){ int a=int(aB.x+.5)*3,b=int(aB.y+.5)*3; float w=aB.z/255.; vec4 q=vec4(aP.xyz*uSk,1.); vec4 r0=mix(uB[b],uB[a],w),r1=mix(uB[b+1],uB[a+1],w),r2=mix(uB[b+2],uB[a+2],w); P=vec3(dot(r0,q),dot(r1,q),dot(r2,q)); Nn=vec3(dot(r0.xyz,aN),dot(r1.xyz,aN),dot(r2.xyz,aN)); Lp=q.xyz; C=aC; F=aP.w/160.;
${bayang ? `float y0=uB[1].w; vec2 g=P.xz-uSun.xz/uSun.y*max(P.y-y0,0.); vec2 h=clamp((g+${HALF}.)*${(N / S).toFixed(1)},0.,${N - 1}.); P=vec3(g.x,texelFetch(uH,ivec2(h),0).r+.03,g.y); Sh=textureLod(uL,(g+${HALF}.)/${S}.,0.).b*(1.-kabut(P)); gl_Position=uVP*vec4(P,1.); gl_Position.z-=.0002*gl_Position.w;` : `Sh=smoothstep(.2,.7,textureLod(uL,(P.xz+uSun.xz/uSun.y*(P.y-uB[1].w+.05)+${HALF}.)/${S}.,0.).b); gl_Position=uVP*vec4(P,1.);`} }`;
const FS_BSATWA = UMUM + `in float Sh; out vec4 o; void main(){ o=vec4(mix(vec3(1.),vec3(.47,.50,.56),Sh*.95),1.); }`;
const FS_SATWA = UMUM + `
in vec3 P,Nn,Lp; in vec4 C; in float F,Sh; out vec4 o; uniform float uPola; uniform sampler2D uTanah,uBatu;
vec2 h2(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xx+p.yz)*p.zy); }
vec2 vor(vec3 x){ vec3 i=floor(x),f=fract(x); float a=9.,b=9.; for(int k=-1;k<=1;k++) for(int j=-1;j<=1;j++) for(int q=-1;q<=1;q++){ vec3 g=vec3(q,j,k); vec2 r=h2(i+g+40.); vec3 d=g+vec3(r,fract(r.x*7.+r.y*3.))*.75-f; float e=dot(d,d); if(e<a){ b=a; a=e; } else if(e<b) b=e; } return sqrt(vec2(a,b)); }
void main(){ vec3 E=uEye-P; float jr=length(E); vec3 V=E/jr,n=normalize(Nn); vec3 al=C.rgb*C.rgb; int k=int(uPola+.5); vec2 u=vec2(Lp.z,Lp.y)+Lp.x*.35; float n1=texture(uTanah,u*.55).g,n2=texture(uTanah,u*2.3).g; float ro=.75;
 if(F>-90.){ if(k==1){ float s=sin(F*6.2832+(n1-.25)*3.); float w=min(fwidth(F)*3.,.7); al=mix(al,vec3(.012,.010,.009),smoothstep(-.22-w,.02+w,s)*step(.18,C.g)); }
  else if(k==2){ vec2 v=vor(Lp*vec3(5.2,4.1,4.6)); float e=smoothstep(.05,.13,v.y-v.x)*smoothstep(.55,.95,Lp.y); al=mix(al,vec3(.24,.105,.035)*(.75+n1*1.1),e*step(.3,C.r)*(1.-smoothstep(4.1,4.2,Lp.y))); }
  else if(k==3){ float s=sin(F*6.2832+(n1-.25)*6.)+(n2-.25)*.5; al=mix(al,vec3(.014,.010,.008),smoothstep(.42,.62,s)*step(.25,C.r)); }
  else if(k==4){ vec3 t=texture(uBatu,u*1.6).rgb; float q=dot(t,vec3(.33)); al*=.55+q*1.7; n=normalize(n+(t-.35)*.35); al=mix(al,vec3(.27,.16,.085),smoothstep(.7,.1,Lp.y)*.4); }
  else if(k==5){ vec2 v=vor(vec3(Lp.x*9.,Lp.y*13.,Lp.z*11.)); al=mix(al,vec3(.62,.52,.40),smoothstep(.27,.2,v.x)*smoothstep(.62,.7,Lp.y)*smoothstep(.98,.9,Lp.y)*smoothstep(.42,.3,Lp.z)*.8); } }
 al*=(k==4||k==0)?1.:.72+n2*1.05; if(F<-150.) ro=.12; if(!gl_FrontFacing&&k!=0) n=n;
 float nl=dot(n,uSun),nv=max(dot(n,V),0.); vec3 h=normalize(V+uSun); float a2=ro*ro*ro*ro,nh=max(dot(n,h),0.),d=nh*nh*(a2-1.)+1.; float ao=C.a;
 vec3 c=al*(uSunE*(k==0?max(nl,0.)*.8+.25:max(nl*.92+.08,0.))*Sh+irr(n)*ao*1.05)+uSunE*Sh*max(nl,0.)*min(a2/(d*d+1e-5)*.012,4.); c+=al*pow(1.-nv,3.)*(irr(vec3(0,1,0))*.35+uSunE*Sh*.18)*(k==4?.3:1.);
 o=vec4(mix(TM(c),pano(-V),max(kabut(P)*.5,smoothstep(20.,130.,jr)*.5)),1.); }`;
const VS_PENUH = `#version 300 es
out vec2 U; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); U=p; gl_Position=vec4(p*2.-1.,1.,1.); }`;
const FS_LANGIT = UMUM + `in vec2 U; uniform mat4 uIV; out vec4 o; void main(){ vec4 a=uIV*vec4(U*2.-1.,1.,1.); vec3 d=normalize(a.xyz/a.w-uEye); vec3 c=pano(d); float s=max(dot(d,uSun),0.); c+=vec3(1.,.93,.8)*(pow(s,900.)*.7+pow(s,40.)*.10); o=vec4(c,1.); }`;
const FS_PANGGANG = `#version 300 es
precision highp float; precision highp sampler2DShadow; in vec2 U; out vec4 o; uniform highp sampler2D uH; uniform sampler2DShadow uSS; uniform mat4 uSB;
float h(vec2 g){ g=clamp(g*${N}.,vec2(0.),vec2(${N - 2}.)); ivec2 i=ivec2(g); vec2 f=g-vec2(i); return mix(mix(texelFetch(uH,i,0).r,texelFetch(uH,i+ivec2(1,0),0).r,f.x),mix(texelFetch(uH,i+ivec2(0,1),0).r,texelFetch(uH,i+ivec2(1,1),0).r,f.x),f.y); }
void main(){ float e=1./${N}.; float y=h(U); vec3 n=normalize(vec3(h(U-vec2(e,0))-h(U+vec2(e,0)),2.*${S / N},h(U-vec2(0,e))-h(U+vec2(0,e))));
 vec3 P=vec3(U.x*${S}.-${HALF}.,y,U.y*${S}.-${HALF}.); vec4 q=uSB*vec4(P+n*.05,1.); vec3 s=q.xyz*.5+.5; float a=0.; for(int i=0;i<16;i++){ float r=sqrt((float(i)+.5)/16.)*.0011,t=float(i)*2.39996; a+=texture(uSS,vec3(s.xy+r*vec2(cos(t),sin(t)),s.z-.0008)); } a/=16.;
 float occ=0.; for(int i=0;i<12;i++){ float t=float(i)*.5236; vec2 d=vec2(cos(t),sin(t)); float mx=0.; for(int j=1;j<=4;j++){ float r=.14*pow(2.,float(j)); mx=max(mx,(h(U+d*r/${S}.)-y)/r); } occ+=mx/sqrt(1.+mx*mx); } o=vec4(n.x*.5+.5,n.z*.5+.5,a,clamp(1.-occ/12.*1.3,0.,1.)); }`;
const VS_BAYANG = (mobil) => `#version 300 es
precision highp float; layout(location=0) in vec3 aP; ${mobil ? `layout(location=2) in vec2 aT; layout(location=4) in vec3 aM; uniform vec4 uB[${NT * 3}];${LENTUR}` : ''} uniform mat4 uVP; void main(){ ${mobil ? 'int b=int(aM.y+.5)*3; vec4 q=vec4(lentur(aP,aM.y,aT.x),1.); vec3 p=vec3(dot(uB[b],q),dot(uB[b+1],q),dot(uB[b+2],q));' : 'vec3 p=aP;'} gl_Position=uVP*vec4(p,1.); }`;
const FS_KOSONG = `#version 300 es
precision mediump float; out vec4 o; void main(){ o=vec4(1.); }`;
const VS_JEJAK = UMUM + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aU; uniform mat4 uVP; uniform sampler2D uL; out vec3 T; out float Sh; void main(){ T=aU; Sh=textureLod(uL,(aP.xz+${HALF}.)/${S}.,0.).b; vec4 p=uVP*vec4(aP,1.); p.z-=.00012*p.w; gl_Position=p; }`;
const FS_JEJAK = UMUM + `in vec3 T; in float Sh; out vec4 o; void main(){ float v=T.y/.024,w=fwidth(v),x=abs(T.x); float b=${ASPAL ? '1.' : 'smoothstep(.2,.45,abs(fract(v+x*.9)-.5))'}; b=mix(b,.55,clamp(w*1.5-.2,0.,1.)*${ASPAL ? '0.' : '1.'}); float a=T.z*smoothstep(1.,.8,x)*(.35+.65*b); vec3 c=TM(${ASPAL ? 'vec3(.010,.010,.011)' : 'vec3(.105,.066,.04)'}*(uSunE*.45*Sh+.35)); o=vec4(c,a); }`;
const VS_DEBU = UMUM + `layout(location=0) in vec4 aI; layout(location=1) in vec4 aJ; uniform mat4 uVP; uniform vec3 uRt,uUp; uniform sampler2D uL; out vec2 T; out vec4 K;
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; float a=aJ.x,s=sin(a),k=cos(a); vec2 r=vec2(c.x*k-c.y*s,c.x*s+c.y*k); vec3 P=aI.xyz+(uRt*r.x+uUp*r.y)*aI.w; T=vec2((c.x*.5+.5+aJ.z)/4.,c.y*.5+.5); float sh=textureLod(uL,(aI.xz+${HALF}.)/${S}.,0.).b; vec3 V=normalize(uEye-P); float tl=pow(max(dot(-V,uSun),0.),4.); vec3 al=mix(${v3(WR.bubuk)},${ASPAL ? 'vec3(.10,.21,.03)' : v3(WR.bubuk) + '*.36'},step(2.5,aJ.z))*aJ.w; K=vec4(TM(al*(uSunE*(.42+tl*.9)*mix(.3,1.,sh)+irr(vec3(0,1,0)))),aJ.y); gl_Position=uVP*vec4(P,1.); }`;
const FS_DEBU = `#version 300 es
precision mediump float; in vec2 T; in vec4 K; uniform sampler2D uP; out vec4 o; void main(){ float a=texture(uP,T).r*K.a; o=vec4(K.rgb,a); }`;

export async function buatPerender(canvas, muat, tahap = () => { }, kawanan = null) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, depth: true, stencil: !!TR.satwa.length, powerPreference: 'high-performance' }); if (!gl) throw new Error('WebGL2 tidak tersedia');
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic'); const [img, cahaya] = muat; const jeda = () => new Promise(r => setTimeout(r, 0));
  const R = { triF: 0 }, NOL = [0, 0, 0, 0];
  // --- program
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); p[t] = h; } gl.linkProgram(p); return p; };
  const daftar = { mobil: [VS_MOBIL, FS_MOBIL], benda: [VS_BENDA, FS_BENDA], tanah: [VS_TANAH, FS_TANAH], tanahR: [VS_TANAH, FS_TANAH.replace('precision highp float;', '#define RINGAN\nprecision highp float;')], rumput: [VS_RUMPUT, FS_RUMPUT], langit: [VS_PENUH, FS_LANGIT], panggang: [VS_PENUH, FS_PANGGANG], bMobil: [VS_BAYANG(1), FS_KOSONG], bBenda: [VS_BAYANG(0), FS_KOSONG], bTanah: [VS_TANAH, FS_KOSONG], jejak: [VS_JEJAK, FS_JEJAK], debu: [VS_DEBU, FS_DEBU], ...(TR.flora.length ? { flora: [VS_FLORA(), FS_FLORA], bFlora: [VS_FLORA(), FS_BFLORA] } : {}), ...(TR.satwa.length ? { satwa: [VS_SATWA(0), FS_SATWA], bSatwa: [VS_SATWA(1), FS_BSATWA] } : {}) }, PR = {};
  for (const k in daftar) PR[k] = prog(...daftar[k]); await jeda();
  const UNIT = { uSky: 0, uEnv: 1, uTanah: 2, uTanahN: 3, uRumput: 4, uRumputN: 5, uBatu: 6, uL: 7, uM: 8, uS: 9, uSS: 10, uK: 11, uH: 12, uA: 13, uP: 14, uDaun: 15, uKulit: 16, uJ: 17 };
  tahap(.55); await jeda();
  // --- tekstur
  const pasang = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
  const tex = (unit, src, { srgb = 0, mip = 1, clampT = 0, clampS = 0 } = {}) => { const t = gl.createTexture(); pasang(unit, t); gl.texImage2D(gl.TEXTURE_2D, 0, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); const P = (a, b) => gl.texParameteri(gl.TEXTURE_2D, a, b); P(gl.TEXTURE_WRAP_S, clampS ? gl.CLAMP_TO_EDGE : gl.REPEAT); P(gl.TEXTURE_WRAP_T, clampT ? gl.CLAMP_TO_EDGE : gl.REPEAT); P(gl.TEXTURE_MAG_FILTER, gl.LINEAR); P(gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) { gl.generateMipmap(gl.TEXTURE_2D); if (aniso && mip > 1) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, mip); } return t; };
  const maxT = gl.getParameter(gl.MAX_TEXTURE_SIZE); let sk = img.langit; if (maxT < 4096) { const c = document.createElement('canvas'); c.width = 2048; c.height = 576; c.getContext('2d').drawImage(sk, 0, 0, 2048, 576); sk = c; }
  tex(UNIT.uSky, sk, { mip: 0, clampT: 1 }); tex(UNIT.uEnv, img.env, { clampT: 1 }); tex(UNIT.uTanah, img.tanah, { srgb: 1, mip: 4 }); tex(UNIT.uTanahN, img.tanah_n, { mip: 2 }); await jeda(); tex(UNIT.uRumput, img.rumput, { srgb: 1, mip: 4 }); tex(UNIT.uRumputN, img.rumput_n, { mip: 2 }); tex(UNIT.uBatu, img.batu, { srgb: 1, mip: 2 }); tex(UNIT.uA, atlasSpanduk(img.nuvora), { mip: 4 }); if (img.daun) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); tex(UNIT.uDaun, img.daun, { mip: 2, clampS: 1, clampT: 1 }); tex(UNIT.uKulit, img.kulit, { mip: 2 }); }
  for (const k in img) img[k] = null; tahap(.65); await jeda();
  { const t = gl.createTexture(); pasang(UNIT.uH, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, N, N, 0, gl.RED, gl.FLOAT, D.tinggi); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); }
  { // peta bahan: r tanah/rumput, g jalur licin, b tanah gembur, a variasi
    const d = new Uint8Array(N * N * 4), G = D.garis, gd = new Float32Array(N * N).fill(9); for (let i = 0; i < G.n; i++) for (let q = 0; q < 8; q++) { const j = (i + 1) % G.n, t = q / 8, x = G.x[i] + (G.x[j] - G.x[i]) * t, z = G.z[i] + (G.z[j] - G.z[i]) * t, ci = Math.round((x + HALF) * N / S), cj = Math.round((z + HALF) * N / S); for (let b = -9; b <= 9; b++) for (let a = -9; a <= 9; a++) { const o = (cj + b) * N + ci + a, e = Math.hypot((ci + a) * S / N - HALF - x, (cj + b) * S / N - HALF - z); if (e < gd[o]) gd[o] = e; } }
    const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    const r1 = new Float64Array(N), r2 = new Float64Array(N), r3 = new Float64Array(N), dl = S / N; for (let j = 0; j < N; j++) { const z = j * S / N - HALF; D.barisDerau(r1, -HALF * .35 + 40, dl * .35, z * .35); D.barisDerau(r2, -HALF * 1.7, dl * 1.7, z * 1.7 + 9); D.barisDerau(r3, -HALF * .12 + 5, dl * .12, z * .12); for (let i = 0; i < N; i++) { const o = j * N + i, x = i * S / N - HALF, l = Math.abs(D.lat[o]), n1 = r1[i], n2 = r2[i], e = l + (n1 - .5) * 1.5 + (n2 - .5) * .8; const pit = ss(5.5, 3.5, Math.hypot(x * .8, z - 31) + (n2 - .5) * 2); d[o * 4] = 255 * Math.max(ss(D.HW + 1.35, D.HW + .35, e), ss(.74, .84, n1) * .62, pit * .9); d[o * 4 + 1] = 255 * ss(.85, .15, gd[o] + (n2 - .5) * .3) * ss(D.HW + .1, D.HW - .4, l); d[o * 4 + 2] = 255 * ss(1.2, 2, l + (n2 - .5) * .6) * ss(3.2, 2.2, l); if (ASPAL) { const q = D.kerb[o]; d[o * 4] = 0; d[o * 4 + 2] = q ? 255 : 0; } d[o * 4 + 3] = 255 * (r3[i] * .6 + n1 * .4); } }
    const t = gl.createTexture(); pasang(UNIT.uM, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
  if (ASPAL) { // letak melintang & fase garis putus-putus, disaring halus supaya cat jalan tajam
    const d = new Float32Array(N * N * 2), Jl = D.jalur, np = Math.round(Jl.L / .9) * 2 * Math.PI / Jl.L; for (let i = 0; i < N * N; i++) { d[i * 2] = Math.min(20, Math.max(-20, D.lat[i])); if (d[i * 2] > -4 && d[i * 2] < 4) d[i * 2 + 1] = Math.cos(D.sepanjang[i] * np); } const t = gl.createTexture(); pasang(UNIT.uJ, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, N, N, 0, gl.RG, gl.FLOAT, d); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); }
  tahap(.75); await jeda();
  { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'), im = g.createImageData(512, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 512; x++) { const t = x >> 7, u = (x % 128) / 64 - 1, v = y / 64 - 1, r = Math.hypot(u, v); let n = 0, a = .5; for (let o = 0; o < 4; o++) { const f = 3 * 2 ** o; n += D.noise(u * f + t * 31 + 50, v * f + 50) * a; a *= .5; } const k = t === 3 ? (Math.max(Math.abs(u) + Math.abs(v) * .4, Math.abs(v) + Math.abs(u) * .3) < .7 ? 1 : 0) : Math.max(0, 1 - r) ** .8 * Math.max(0, Math.min(1, n * 2.6 - .55 - r * .4)); im.data[(y * 512 + x) * 4] = k * 255; im.data[(y * 512 + x) * 4 + 3] = 255; } g.putImageData(im, 0, 0); tex(UNIT.uP, c, { clampS: 1, clampT: 1 }); }
  // --- geometri
  const kirim = m => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW); const A = (l, n, t, z, o) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, z, VSIZE, o); }; A(0, 3, gl.FLOAT, false, 0); A(1, 3, gl.BYTE, true, 12); A(2, 2, gl.UNSIGNED_SHORT, true, 16); A(3, 4, gl.UNSIGNED_BYTE, true, 20); A(4, 3, gl.UNSIGNED_BYTE, false, 24); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW); return { a, n: m.n, t: m.i.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, b: m.i.BYTES_PER_ELEMENT, grup: m.grup }; };
  const MD = ASPAL ? await import('./touring.js') : null; await MD?.siap(); const antM = MD && [kirim(modelAntena(0)), kirim(modelAntena(1))]; const mesh = CORAK.map(k => k.berkas ? null : MD ? [kirim(MD.model(k, 0)), kirim(MD.model(k, 1))] : [kirim(modelCorak(k, 0)), kirim(modelCorak(k, 1))]), corak = CORAK.map(k => k.berkas ? null : tex(UNIT.uK, MD ? MD.kulit(k) : corakBodi(k, 1024), { mip: 4, clampS: 1, clampT: 1 })); const unduh = {}, MT = async () => MD || await import('./tanah.js'), sekali = (k, f) => unduh[k] ||= f().catch(e => { delete unduh[k]; throw e; }), siapkan = i => { const c = CORAK[i], m = sekali('m' + c.berkas, async () => { const g = (await (await MT()).muat(c.berkas)).map(kirim); gl.bindVertexArray(null); return g; }), t = sekali('t' + c.lembar, async () => { const g = await (await MT()).lembar(c.lembar); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const x = tex(UNIT.uK, g, { mip: 4, clampS: 1, clampT: 1 }); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); return x; }); /* bentuk & lembar warna dipakai bersama oleh semua warna */ return Promise.all([m, t]).then(([g, x]) => { corak[i] = x; mesh[i] = g; catK[i] = cat(CORAK[i]); }, e => { console.warn('mobil tidak termuat', e.message); mesh[i] = mesh[0]; corak[i] = corak[0]; catK[i] = catK[0]; /* sinyal putus: pakai mobil pertama, dicoba lagi saat dipilih */ }); }; tahap(.85); await jeda();
  const sirkuit = kirim(bangunSirkuit());
  // petak tanah 8 m: kisi 65x65 + rok penutup celah, 4 tingkat rincian
  const CH = 64, nCh = N / CH, tan = (() => { const v = []; for (let j = 0; j <= CH; j++) for (let i = 0; i <= CH; i++) v.push(i, j, 0); const rok = {}, tepi = (i, j) => { const k = i + ',' + j; if (!(k in rok)) { rok[k] = v.length / 3; v.push(i, j, 1); } return rok[k]; }; const lod = [1, 2, 4, 8].map(s => { const x = [], id = (i, j) => j * (CH + 1) + i; for (let j = 0; j < CH; j += s) for (let i = 0; i < CH; i += s) x.push(id(i, j), id(i, j + s), id(i + s, j + s), id(i, j), id(i + s, j + s), id(i + s, j)); for (let q = 0; q < CH; q += s) for (const [a, b] of [[[q, 0], [q + s, 0]], [[q + s, CH], [q, CH]], [[0, q + s], [0, q]], [[CH, q], [CH, q + s]]]) x.push(id(...a), id(...b), tepi(...b), id(...a), tepi(...b), tepi(...a)); return x; });
    const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(v.flatMap((q, i) => i % 3 === 2 ? [q, 0] : [q])), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.UNSIGNED_BYTE, false, 4, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); const all = lod.flat(); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(all), gl.STATIC_DRAW); let o = 0; const L = lod.map(l => { const r = [o * 2, l.length]; o += l.length; return r; });
    const c = []; for (let j = 0; j < nCh; j++) for (let i = 0; i < nCh; i++) { let lo = 1e9, hi = -1e9; for (let b = 0; b <= CH; b += 2) for (let q = 0; q <= CH; q += 2) { const h = D.tinggi[Math.min(N - 1, j * CH + b) * N + Math.min(N - 1, i * CH + q)]; lo = Math.min(lo, h); hi = Math.max(hi, h); } const w = CH * S / N, cx = (i + .5) * w - HALF, cz = (j + .5) * w - HALF; c.push({ i: i * CH, j: j * CH, c: [cx, (lo + hi) / 2, cz], r: Math.hypot(w / 2, w / 2, (hi - lo) / 2) + .1 }); } return { a, L, c }; })();
  tahap(.92); await jeda();
  // rumput: rumpun helai 3D per petak 4 m; urutan acak => bisa digambar sebagian sesuai jarak
  const rmp = (() => { const rnd = D.acak(11), bl = [], ix = []; for (let b = 0; b < 8; b++) { const a = b * 2.4 + rnd(), r = .12 + rnd() * .55, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .55 + rnd() * .45, wd = .045 + rnd() * .03, la = rnd() * 6.28, lx = Math.cos(la) * (.18 + rnd() * .5), lz = Math.sin(la) * (.18 + rnd() * .5), px = -Math.sin(la) * wd, pz = Math.cos(la) * wd, o = bl.length / 4, id = rnd(); for (const [t, w] of [[0, 1], [.5, .8]]) for (const s of [-1, 1]) bl.push(x + lx * t * t * .9 + px * w * s, t * h, z + lz * t * t * .9 + pz * w * s, id); bl.push(x + lx, h * .95, z + lz, id); ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3, o + 2, o + 3, o + 4); }
    const sel = [], data = []; let tot = 0; for (let cz = -44; cz < 40; cz += 4) for (let cx = -56; cx < 52; cx += 4) { const l = []; for (let q = 0; q < 1100; q++) { const x = cx + rnd() * 4, z = cz + rnd() * 4, a = Math.abs(D.latDi(x, z)); if (Math.hypot(x * .8, z - 31) < 4.6 || (TR.kubangan && D.tinggiDi(x, z) < D.AIR_Y + .06)) continue; const tp = a > 90 ? 1 : Math.max(0, Math.min(1, (a - (TR.pembatas ? TR.pembatas + .12 : D.HW + .55)) / (TR.pembatas ? .5 : 1.7))); if (!tp || (a > 90 && q >= 300)) { rnd(); continue; } const nn = D.noise(x * .5 + 7, z * .5), n2 = D.noise(x * .18 + 90, z * .18), pd = a > 90 ? 1 : tp * tp * (.35 + nn); if (rnd() > pd * TR.rumput.lebat || D.noise(x * .35 + 40, z * .35) > .76) continue; const y = D.tinggiDi(x, z), tg = (a > 90 ? 1.35 : .5 + .7 * tp) * (.55 + nn * .75) * (.75 + rnd() * .5); l.push([x, y - .006, z, .125 * tg * (1 + (TR.rumput.tinggi - 1) * (a > 90 ? 1 : tp * tp)), rnd() * 255, rnd() * 255, Math.min(1, Math.max(0, n2 * 1.9 - .75 + rnd() * .45)) * 255, 0]); } if (l.length < 4) continue; sel.push({ o: tot, n: l.length, c: [cx + 2, D.tinggiDi(cx + 2, cz + 2), cz + 2], r: 3.1 }); tot += l.length; data.push(l); }
    const buf = new ArrayBuffer(tot * 20), f = new Float32Array(buf), u = new Uint8Array(buf); let o = 0; for (const l of data) for (const q of l) { f.set(q.slice(0, 4), o * 5); u.set(q.slice(4), o * 20 + 16); o++; }
    // satu VAO + buffer per petak: tidak perlu mengarahkan ulang atribut tiap gambar (mahal di sebagian driver)
    const vb = gl.createBuffer(), eb = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(bl), gl.STATIC_DRAW);
    sel.forEach((s, i) => { s.a = gl.createVertexArray(); gl.bindVertexArray(s.a); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb); if (!i) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(buf, s.o * 20, s.n * 20), gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 20, 16); gl.vertexAttribDivisor(1, 1); gl.vertexAttribDivisor(2, 1); });
    return { sel, n: ix.length, tot }; })();
  // --- flora: instans per jenis, disaring CPU tiap gambar
  const flo = TR.flora.length ? (() => { const J = {}; for (const { t } of TR.flora) { const buat = lod => { const g = kirim(modelFlora(t, lod)), b = gl.createBuffer(); gl.bindVertexArray(g.a); gl.bindBuffer(gl.ARRAY_BUFFER, b); const l = D.flora.filter(f => f.t === t); gl.bufferData(gl.ARRAY_BUFFER, l.length * 32, gl.DYNAMIC_DRAW); for (const k of [5, 6]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, (k - 5) * 16); gl.vertexAttribDivisor(k, 1); } return { ...g, b, d: new Float32Array(l.length * 8), k: 0, l }; }; J[t] = [buat(0), buat(1)]; J[t].l = J[t][0].l; J[t].l.forEach(f => { f.sn = Math.sin(f.yaw); f.cs = Math.cos(f.yaw); f.pudar = 1; }); } return J; })() : null;
  const isiFlora = (g, f, q) => { const o = g.k++ * 8, d = g.d; d[o] = f.x; d[o + 1] = f.y; d[o + 2] = f.z; d[o + 3] = f.s; d[o + 4] = f.sn; d[o + 5] = f.cs; d[o + 6] = f.w; d[o + 7] = q; }, gFlora = () => { let n = 0; for (const t in flo) for (const g of [flo[t][0], flo[t][1]]) if (g.k) { gl.bindVertexArray(g.a); gl.bindBuffer(gl.ARRAY_BUFFER, g.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, g.d, 0, g.k * 8); gl.drawElementsInstanced(gl.TRIANGLES, g.n, g.t, 0, g.k); n++; R.triF += g.n / 3 * g.k; } return n; };
  const sat = kawanan ? Object.fromEntries(Object.entries(kawanan.model).filter(([k]) => TR.satwa.some(q => q[0] === k)).map(([k, m]) => [k, m.lod.map(l => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, l.v, gl.STATIC_DRAW); const A = (i, n, t, z, o) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, z, 20, o); }; A(0, 4, gl.SHORT, false, 0); A(1, 3, gl.BYTE, true, 8); A(2, 4, gl.UNSIGNED_BYTE, true, 12); A(3, 3, gl.UNSIGNED_BYTE, false, 16); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, l.i, gl.STATIC_DRAW); return { a, n: l.n }; })])) : null;
  // --- pautan program diperiksa paling akhir: kompilasi berjalan di latar selagi geometri dibuat
  tahap(.97); await jeda();
  for (const k in PR) { const p = PR[k]; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(k + ': ' + (gl.getShaderInfoLog(p[gl.VERTEX_SHADER]) || '') + (gl.getShaderInfoLog(p[gl.FRAGMENT_SHADER]) || '') + gl.getProgramInfoLog(p)); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); } p.u = u; gl.useProgram(p); for (const n in UNIT) if (u[n]) gl.uniform1i(u[n], UNIT[n]); if (u.uSun) gl.uniform3fv(u.uSun, cahaya.sun); if (u.uSunE) gl.uniform3fv(u.uSunE, cahaya.sunE); if (u.uSH) gl.uniform3fv(u.uSH, cahaya.sh.flat()); }
  // --- FBO bayangan
  const petaBayang = (unit, s) => { const t = gl.createTexture(); pasang(unit, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, s, s); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, a, b); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); return { f, s, t }; };
  const sun = cahaya.sun, bDiam = petaBayang(UNIT.uSS, 2048), bMob = petaBayang(UNIT.uS, PB);
  const vS = lihat([sun[0] * 80, sun[1] * 80, sun[2] * 80], [-2, 0, -2]), SB = mul(orto(66, 42, 1, 160), vS); let SM = new Float32Array(16);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  const pakai = k => { gl.useProgram(PR[k]); return PR[k].u; };
  const gTanah = (u, lod, saring) => { gl.bindVertexArray(tan.a); for (const c of tan.c) { const l = lod(c); if (l < 0) continue; gl.uniform3f(u.uC, c.i, c.j, .04 + l * .1); gl.drawElements(gl.TRIANGLES, tan.L[l][1], gl.UNSIGNED_SHORT, tan.L[l][0]); } };
  { gl.bindFramebuffer(gl.FRAMEBUFFER, bDiam.f); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); let u = pakai('bBenda'); gl.uniformMatrix4fv(u.uVP, false, SB); gl.bindVertexArray(sirkuit.a); gl.drawElements(gl.TRIANGLES, sirkuit.n, sirkuit.t, 0); if (flo) { u = pakai('bFlora'); gl.uniformMatrix4fv(u.uVP, false, SB); R.triF = 0; for (const t in flo) for (const f of flo[t].l) isiFlora(flo[t][0], f, 1); gFlora(); } u = pakai('bTanah'); gl.uniformMatrix4fv(u.uVP, false, SB); gTanah(u, () => 1); gl.disable(gl.POLYGON_OFFSET_FILL);
    const W = 2048, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + UNIT.uL); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, W); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, W, W); u = pakai('panggang'); gl.uniformMatrix4fv(u.uSB, false, SB); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(null); const kv = gl.createVertexArray(); gl.bindVertexArray(kv); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); PR.kv = kv; }
  // --- jejak ban (cincin) & debu
  const NJ = 4000, jb = new Float32Array(NJ * 4 * 6), jej = (() => { const a = gl.createVertexArray(); gl.bindVertexArray(a); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, jb.byteLength, gl.DYNAMIC_DRAW); for (const l of [0, 1]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 24, l * 12); } const ix = new Uint16Array(NJ * 6); for (let i = 0; i < NJ; i++) ix.set([0, 1, 2, 2, 1, 3].map(q => q + i * 4), i * 6); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); return { a, b, i: 0, n: 0, kotor: [] }; })();
  const ND = 420, db = new Float32Array(ND * 8), deb = (() => { const a = gl.createVertexArray(); gl.bindVertexArray(a); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, db.byteLength, gl.DYNAMIC_DRAW); for (const l of [0, 1]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, l * 16); gl.vertexAttribDivisor(l, 1); } return { a, b }; })();
  gl.bindVertexArray(null); tahap(1);

  const cat = k => [...[k.a, k.b, k.c].map(h => hex(h).map(v => v ** 2.2)), k.pola], catK = CORAK.map(k => k.pola ? cat(k) : [NOL.slice(1), NOL.slice(1), NOL.slice(1), NOL]), kainB = CORAK.map(k => hex(k.bendera || k.a).map(v => v ** 2.2)), bersama = {}, frus = []; Object.assign(R, {
    gl, siapkan: i => mesh[i] && (!i || mesh[i] !== mesh[0]) ? null : siapkan(i), kualitas: { rumput: 1, jarak: 15, halus: .95 }, skala: 1, stat: {},
    ukuran(w, h) { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } },
    // tambah segmen jejak: titik kiri/kanan lama & baru
    jejak(a, b, c, d, v0, v1, al) { const o = jej.i * 24; const P = (k, p, x, v) => { jb[o + k] = p[0]; jb[o + k + 1] = p[1]; jb[o + k + 2] = p[2]; jb[o + k + 3] = x; jb[o + k + 4] = v; jb[o + k + 5] = al; }; P(0, a, -1, v0); P(6, b, 1, v0); P(12, c, -1, v1); P(18, d, 1, v1); jej.kotor.push(jej.i); jej.i = (jej.i + 1) % NJ; jej.n = Math.min(NJ, jej.n + 1); },
    debu: db, gambar(kam, mobil, nDebu, waktu) {
      const w = canvas.width, h = canvas.height, VP = mul(persp(kam.fov, w / h, kam.dekat || .04, 260), lihat(kam.e, kam.t, kam.u)); R.VP = VP; const fr = frus; for (let i = 0; i < 6; i++) { const s = i & 1 ? -1 : 1, k = i >> 1, p = [VP[3] + s * VP[k], VP[7] + s * VP[4 + k], VP[11] + s * VP[8 + k], VP[15] + s * VP[12 + k]], l = Math.hypot(p[0], p[1], p[2]); fr[i] = p.map(q => q / l); } const tampak = (c, r) => { for (let i = 0; i < 5; i++) { const p = fr[i]; if (p[0] * c[0] + p[1] * c[1] + p[2] * c[2] + p[3] < -r) return false; } return true; }, jrk = c => Math.hypot(c[0] - kam.e[0], c[1] - kam.e[1], c[2] - kam.e[2]);
      const kz = Math.tan(kam.fov / 2) / .6; let dc = 0, tri = 0; const fok = mobil[0].p; for (const m of mobil) { m.jr = jrk(m.p); m.tampak = tampak(m.p, .4); m.lod = m.jr * Math.tan(kam.fov / 2) > (R.kualitas.ringan ? 1.5 : 2.4) ? 1 : 0; }
      // bayangan mobil
      const rs = kam.bayang || 6; SM = mul(orto(rs, rs, 1, 40), lihat([fok[0] + sun[0] * 20, fok[1] + sun[1] * 20, fok[2] + sun[2] * 20], fok)); gl.bindFramebuffer(gl.FRAMEBUFFER, bMob.f); gl.viewport(0, 0, PB, PB); gl.clear(gl.DEPTH_BUFFER_BIT); let u = pakai('bMobil'); gl.uniformMatrix4fv(u.uVP, false, SM); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.2, 2);
      for (const m of mobil) { if (!mesh[m.corak]) { siapkan(m.corak); continue; } if (m.hantu || Math.hypot(m.p[0] - fok[0], m.p[2] - fok[2]) > rs) continue; const g = mesh[m.corak][m === mobil[0] && (ASPAL || CORAK[m.corak].berkas) ? m.lod : 1]; gl.uniform4fv(u.uB, m.T); gl.uniform4fv(u.uAnt, m.ant || NOL); gl.bindVertexArray(g.a); gl.drawElements(gl.TRIANGLES, g.n, g.t, 0); dc++; tri += g.n / 3; if (antM) { const q = antM[m.lod]; gl.bindVertexArray(q.a); gl.drawElements(gl.TRIANGLES, q.n, q.t, 0); dc++; tri += q.n / 3; } }
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT | (sat ? gl.STENCIL_BUFFER_BIT : 0));
      const mb = new Float32Array(16); mobil.filter(m => !m.hantu).slice(0, 4).forEach((m, i) => { const l = Math.hypot(m.R[2], m.R[8]) || 1, hh = Math.max(0, 1 - Math.max(0, m.p[1] - D.tinggiDi(m.p[0], m.p[2]) - .09) * 4); if (hh > .3) mb.set([m.p[0], m.p[2], m.R[2] / l, m.R[8] / l], i * 4); });
      const siap = k => { const u = pakai(k); gl.uniformMatrix4fv(u.uVP, false, VP); if (u.uEye) gl.uniform3fv(u.uEye, kam.e); if (u.uSM) gl.uniformMatrix4fv(u.uSM, false, SM); if (u.uSB) gl.uniformMatrix4fv(u.uSB, false, SB); if (u.uMb) gl.uniform4fv(u.uMb, mb); if (u.uW) gl.uniform1f(u.uW, waktu); return u; };
      u = siap('mobil'); for (const m of mobil) { if (!m.tampak || m.sembunyi || !mesh[m.corak]) continue; pasang(UNIT.uK, corak[m.corak]); gl.uniform4fv(u.uB, m.T); gl.uniform4fv(u.uAnt, m.ant || NOL); gl.uniform1fv(u.uMekar, m.mekar); gl.uniform1f(u.uD, m.debu); gl.uniform1f(u.uHt, m.hantu ? m.jr < 1.1 ? .3 : m.hantu : -(m.pudar || 0)); if (u.uPl) { const k = catK[m.corak]; gl.uniform3fv(u.uC0, k[0]); gl.uniform3fv(u.uC1, k[1]); gl.uniform3fv(u.uC2, k[2]); gl.uniform4fv(u.uPl, k[3]); if (u.uSr) gl.uniform4fv(u.uSr, CORAK[m.corak].sr || NOL); } if (u.uRem) gl.uniform1f(u.uRem, m.gas < 0 ? 1 : 0); if (u.uBara) gl.uniform1f(u.uBara, m.bara || 0); const g = mesh[m.corak][m.lod]; gl.bindVertexArray(g.a); gl.drawElements(gl.TRIANGLES, g.n, g.t, 0); dc++; tri += g.n / 3; if (antM) { const q = antM[m.lod]; gl.uniform3fv(u.uC0, kainB[m.corak]); gl.bindVertexArray(q.a); gl.drawElements(gl.TRIANGLES, q.n, q.t, 0); dc++; tri += q.n / 3; } }
      u = siap('benda'); gl.bindVertexArray(sirkuit.a); for (const g of sirkuit.grup) if (tampak(g.c, g.r)) { gl.drawElements(gl.TRIANGLES, g.n, sirkuit.t, g.a * sirkuit.b); dc++; tri += g.n / 3; }
      if (sat) { u = siap('satwa'); for (const e of kawanan.ekor) { const h = e.m.H * e.s, c = [e.x, e.y + h * .8, e.z], d = jrk(c); e.tampak = tampak(c, h * 1.3) && d < 78; e.jr = d; if (!e.tampak) continue; const g = sat[e.jenis][d * kz > h * (R.kualitas.ringan ? 7 : 11) * (e.m.pola === 1 ? 1.5 : 1) ? 1 : 0]; gl.uniform4fv(u.uB, e.B); gl.uniform1f(u.uSk, e.m.sk); gl.uniform1f(u.uPola, e.m.pola); gl.bindVertexArray(g.a); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0); dc++; tri += g.n / 3; } }
      if (flo) { const kj = (R.kualitas.ringan ? .72 : 1) / Math.max(.35, kz), sx = fok[0] - kam.e[0], sy = fok[1] - kam.e[1], sz = fok[2] - kam.e[2], ss = sx * sx + sy * sy + sz * sz, pohon = { rimba: 1, akasia: 1 }; R.triF = 0; for (const t in flo) { const g = flo[t]; g[0].k = g[1].k = 0; const [d0, d1] = JAUH[t], [ty, tr, tt] = TINGGI[t], b = !!pohon[t]; for (const f of g.l) { const dx = f.x - kam.e[0], dz = f.z - kam.e[2], c = [f.x, f.y + ty * f.s, f.z], d = Math.hypot(dx, dz); if (d > (b ? d1 : d1 * kj) || !tampak(c, tr * f.s)) continue;
          // pohon yang menghalangi pandangan ke mobil memudar
          let q = 1; if (ss > .2) { const k = Math.max(0, Math.min(1, ((c[0] - kam.e[0]) * sx + (c[1] - kam.e[1]) * sy + (c[2] - kam.e[2]) * sz) / ss)), e = Math.hypot(kam.e[0] + sx * k - c[0], (kam.e[1] + sy * k - c[1]) * .6, kam.e[2] + sz * k - c[2]), l = b ? 2.5 * f.s : .7 * f.s; if (k > .02 && k < .985 && e < l) q = kam.mode === 1 ? .16 : b && kam.e[1] - f.y < 2 ? 1 : .25; } f.pudar += Math.max(-.08, Math.min(.08, q - f.pudar)); const tepi = b ? 1 : Math.min(1, (d1 * kj - d) / (d1 * kj * .2)); isiFlora(g[d < d0 * kj ? 0 : 1], f, Math.min(f.pudar, tepi)); } }
        u = siap('flora'); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); dc += gFlora(); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); tri += R.triF; }
      u = siap(R.kualitas.ringan ? 'tanahR' : 'tanah'); gl.uniform1f(u.uHalus, R.kualitas.halus); gl.uniform1f(u.uZ, kz); gl.enable(gl.CULL_FACE); gl.frontFace(gl.CCW); gTanah(u, c => { if (!tampak(c.c, c.r)) return -1; const d = (jrk(c.c) - c.r) * kz, l = d < 2.5 ? 0 : d < 15 ? 1 : d < 38 ? 2 : 3; dc++; tri += tan.L[l][1] / 3; return l; }); gl.disable(gl.CULL_FACE);
      if (sat) { u = siap('bSatwa'); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); gl.depthMask(false); for (const e of kawanan.ekor) { if (e.F.terbang) continue; const h = e.m.H * e.s, p = h * .7 / Math.max(.25, sun[1]); if (e.jr > 45 / Math.max(.4, kz) || !tampak([e.x - sun[0] * p, e.y, e.z - sun[2] * p], p + h)) continue; const g = sat[e.jenis][e.jr < 7 ? 0 : 1]; gl.uniform4fv(u.uB, e.B); gl.uniform1f(u.uSk, e.m.sk); gl.bindVertexArray(g.a); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0); dc++; tri += g.n / 3; } gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); }
      if (jej.n) { gl.bindBuffer(gl.ARRAY_BUFFER, jej.b); if (jej.kotor.length > 200) gl.bufferSubData(gl.ARRAY_BUFFER, 0, jb); else for (const i of jej.kotor) gl.bufferSubData(gl.ARRAY_BUFFER, i * 96, jb, i * 24, 24); jej.kotor.length = 0; siap('jejak'); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(jej.a); gl.drawElements(gl.TRIANGLES, jej.n * 6, gl.UNSIGNED_SHORT, 0); gl.depthMask(true); gl.disable(gl.BLEND); dc++; }
      if (R.kualitas.rumput > 0) { const RJ = R.kualitas.jarak / Math.max(.18, kz); u = siap('rumput'); gl.uniform1f(u.uR, RJ); const pk = []; let jm = 0; for (const s of rmp.sel) { const d = Math.max(0, jrk(s.c) - s.r); if (d > RJ || !tampak(s.c, s.r)) continue; const n = s.n * R.kualitas.rumput * (1 - .8 * Math.sqrt(d / RJ)); jm += n; pk.push([s, n]); }
        const kr = Math.min(1, (6800 * R.kualitas.rumput + 700) * (kz < .5 ? .75 : 1) / (jm + 1)); for (const [s, n0] of pk) { const n = Math.ceil(n0 * kr); gl.bindVertexArray(s.a); gl.drawElementsInstanced(gl.TRIANGLES, rmp.n, gl.UNSIGNED_SHORT, 0, n); dc++; tri += n * rmp.n / 3; } }
      u = siap('langit'); gl.uniformMatrix4fv(u.uIV, false, balik(VP)); gl.bindVertexArray(PR.kv); gl.drawArrays(gl.TRIANGLES, 0, 3); dc++;
      if (nDebu) { gl.bindBuffer(gl.ARRAY_BUFFER, deb.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, db, 0, nDebu * 8); u = siap('debu'); const z = nrm([kam.e[0] - kam.t[0], kam.e[1] - kam.t[1], kam.e[2] - kam.t[2]]), x = nrm(crs([0, 1, 0], z)); gl.uniform3fv(u.uRt, x); gl.uniform3fv(u.uUp, crs(z, x)); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(deb.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nDebu); gl.depthMask(true); gl.disable(gl.BLEND); dc++; }
      gl.bindVertexArray(null); R.stat = { dc, tri: Math.round(tri), rumpun: rmp.tot };
    }
  }); return R;
}
export function balik(m) { const o = new Float32Array(16), [a, b, c, d, e, f, g, h, i, j, k, l, n, p, q, r] = m, A = a * f - b * e, B = a * g - c * e, C = a * h - d * e, E = b * g - c * f, F = b * h - d * f, G = c * h - d * g, H = i * p - j * n, I = i * q - k * n, J = i * r - l * n, K = j * q - k * p, L = j * r - l * p, M = k * r - l * q, t = 1 / (A * M - B * L + C * K + E * J - F * I + G * H); return o.set([(f * M - g * L + h * K) * t, (c * L - b * M - d * K) * t, (p * G - q * F + r * E) * t, (k * F - j * G - l * E) * t, (g * J - e * M - h * I) * t, (a * M - c * J + d * I) * t, (q * C - n * G - r * B) * t, (i * G - k * C + l * B) * t, (e * L - f * J + h * H) * t, (b * J - a * L - d * H) * t, (n * F - p * C + r * A) * t, (j * C - i * F - l * A) * t, (f * I - e * K - g * H) * t, (a * K - b * I + c * H) * t, (p * B - n * E - q * A) * t, (i * E - j * B + k * A) * t]), o; }
// susun 21 tulang mobil dari keadaan fisika -> larik vec4 (baris 3x4)
import { SPEK as SP } from './fisika.js';
export function tulang(m, T) {
  const R = m.R, p = m.geo?.[0][2] < 0 && R[4] < 0 ? [m.p[0], m.p[1] - R[4] * .065, m.p[2]] : m.p, set = (b, X, Y, Z, O) => { for (let k = 0; k < 3; k++) { const o = b * 12 + k * 4; T[o] = X[k]; T[o + 1] = Y[k]; T[o + 2] = Z[k]; T[o + 3] = O[k]; } };
  const l = [R[0], R[3], R[6]], u = [R[1], R[4], R[7]], f = [R[2], R[5], R[8]], W = (x, y, z) => [p[0] + l[0] * x + u[0] * y + f[0] * z, p[1] + l[1] * x + u[1] * y + f[1] * z, p[2] + l[2] * x + u[2] * y + f[2] * z], ad = (a, b, s, t) => [a[0] * s + b[0] * t, a[1] * s + b[1] * t, a[2] * s + b[2] * t];
  set(0, l, u, f, p); if (m.antP) { const [x, y, z, s] = m.antP, O = W(x - ANT.x * s, y - ANT.y * s, z - ANT.z * s), k = a => a.map(e => e * s), L = k(l), U = k(u), F = k(f); set(21, L, U, F, O); set(22, L, U, F, O); } else { set(21, l, u, f, p); set(22, l, u, f, p); }
  m.roda.forEach((r, i) => {
    const q0 = m.geo?.[r.sz > 0 ? 0 : 1], cy = SP.yTop - r.pL - (q0 ? q0[2] : 0), cx = r.sx * ((q0 ? q0[0] : m.tx || SP.tx) - Math.abs(cy + .012) * .06), cz = r.sz * (q0 ? q0[1] : SP.tz), C = W(cx, cy, cz), cam = ASPAL ? -r.sx * (r.sz > 0 ? .10 : .05) : (cy + .008) * .9 * r.sx, cs = Math.cos(cam), sn = Math.sin(cam), l1 = ad(l, u, cs, -sn), u1 = ad(l, u, sn, cs), a = r.st, X = ad(l1, f, Math.cos(a), -Math.sin(a)), Z = ad(l1, f, Math.sin(a), Math.cos(a));
    set(5 + i, X, u1, Z, C); const c = Math.cos(r.a), s = Math.sin(r.a); set(1 + i, X, ad(u1, Z, c, s), ad(u1, Z, -s, c), C);
    // porok dimodelkan untuk sisi kiri & kanan lewat tanda di mesh
    const arah = (A, B, up) => { let d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]]; const n = Math.hypot(...d); d = d.map(q => q / n); let x = [up[1] * d[2] - up[2] * d[1], up[2] * d[0] - up[0] * d[2], up[0] * d[1] - up[1] * d[0]]; const xl = Math.hypot(...x); x = x.map(q => q / xl); return [x, [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]], d, n]; };
    const A = W(r.sx * .024, -.02, cz), B = W(cx - r.sx * .036, cy - .013, cz), q = arah(A, B, u), k = q[3] / .075; set(9 + i, q[0], q[1], q[2].map(e => e * k), A);
    const pd = q0?.[3], gs = pd ? pd[2] : r.sz > 0 ? -.017 : .017, A2 = W(r.sx * (pd ? pd[0] : .05), pd ? pd[1] : r.sz > 0 ? .032 : .043, cz + gs), B2 = ad(ad(A, B, .36, .64), u, 1, .004).map((e, j) => e + f[j] * gs * .765), h = arah(A2, B2, f); set(13 + i, h[0], h[1], h[2], A2); const o = A2.map((e, j) => e + h[2][j] * .015), n = h[3] - .02; set(17 + i, h[0], h[1], h[2].map(e => e * n), o);
  }); return T;
}
