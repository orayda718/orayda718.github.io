/*
  garden.js: flowers grown from parameters, drawn live in WebGL2.

  1. Petals, stems and stamens are drawn into an off-screen "film". Each layer
     absorbs light the way an X-ray does: thin tissue is pale, folds and
     overlaps go dark. Nothing needs sorting because absorption just adds up.
  2. A second pass develops that film as a print: plain X-ray, halftone,
     rhinestone, pixels, scanlines, ASCII or contour lines.

  The canvas holds only what the flowers absorb, on black. CSS blends it over
  the page with `mix-blend-mode: difference`, so the same flower reads as ink on
  pale paper and as a glowing negative on black.
*/

export const PRINT = { xray: 0, halftone: 1, rhinestone: 2, pixel: 3, scan: 4, ascii: 5, contour: 6, glass: 7 };

/* What a pane of glass does: [blur in px, width of a rib, width of the bent rim]. */
export const GLASS = { frost: [30, 0, 20], reed: [7, 38, 14], pill: [3, 0, 13] };

const NOISE = `
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+7.1; a*=.5; } return s; }
`;

const PETAL_VS = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec2 aUV;            // u across the petal (-1..1), v from base to tip
uniform vec2 uView, uHead; uniform float uScale, uTime, uBloom, uSeed, uFlutter;
uniform mat3 uRot;
uniform vec4 uShape;   // length, width, belly, point
uniform vec4 uPose;    // open angle, curl, cup, twist
uniform vec4 uEdge;    // ruffle, ruffle frequency, tear, base radius
uniform vec3 uRing;    // first angle, angle step, stagger
out vec2 vUV; out vec3 vN; out float vId, vHalf;
${NOISE}
float halfWidth(float v){
  float p=uShape.z, q=uShape.w;
  float peak=pow(p/(p+q),p)*pow(q/(p+q),q);          // so width means the widest point
  return uShape.y*pow(max(v,1e-4),p)*pow(max(1.-v,0.),q)/peak;
}
vec3 petal(vec2 uv, float id, float b){
  float u=uv.x, v=uv.y, s0=uSeed*17.+id*3.7;
  float ang=uRing.x+uRing.y*id+(hash(vec2(id,uSeed))-.5)*.16;
  float len=uShape.x*mix(.62,1.,b)*(1.+(hash(vec2(id+9.,uSeed))-.5)*.14);
  len*=1.-uEdge.z*(noise(vec2(u*4.+s0,s0))*.7+noise(vec2(u*15.,s0*2.))*.45)*smoothstep(.35,1.,v);
  float a=mix(.07,uPose.x,b)+(hash(vec2(id+3.,uSeed))-.5)*.22*b;
  a+=sin(uTime*.9+s0)*.022*uFlutter;
  float c=mix(.22,uPose.y,b)+sin(uTime*.7+s0*1.7)*.05*uFlutter; if(abs(c)<.01) c=.01;
  float th=a+c*v;
  float r=(cos(a)-cos(th))/c*len+uEdge.w, h=(sin(th)-sin(a))/c*len;
  vec3 er=vec3(cos(ang),0.,sin(ang)), et=vec3(-sin(ang),0.,cos(ang)), up=vec3(0,1,0);
  vec3 N=-cos(th)*er+sin(th)*up;
  float tw=uPose.w*(.4+v); vec3 X=et*cos(tw)+N*sin(tw); N=N*cos(tw)-et*sin(tw);
  float w=halfWidth(v)*mix(.62,1.,b), s=u*w, cup=mix(3.2,uPose.z,b); if(abs(cup)<.02) cup=.02;
  float au=abs(u), rf=uEdge.x*(.3+.7*b);
  float ruf=rf*(v*v*pow(au,1.4)*sin(uEdge.y*v*3.1+sign(u)*1.7+s0+uTime*.5*uFlutter)
               +smoothstep(.4,.95,v)*.34*sin(u*uEdge.y*.8+s0*1.3));
  return er*r+up*h+X*sin(cup*s)/cup+N*((1.-cos(cup*s))/cup+ruf);
}
void main(){
  float id=float(gl_InstanceID);
  float d=uRing.z*hash(vec2(id+5.,uSeed));
  float b=smoothstep(0.,1.,clamp((uBloom*(1.+uRing.z)-d),0.,1.));
  vec3 p=petal(aUV,id,b); const float e=.012;
  vec2 du=vec2(aUV.x>0.?-e:e,0.), dv=vec2(0.,aUV.y>.5?-e:e);
  vec3 n=cross(petal(aUV+du,id,b)-p, petal(aUV+dv,id,b)-p)*sign(du.x*dv.y);  // same facing on every vertex
  p=uRot*p; vN=uRot*n; vUV=aUV; vId=id; vHalf=halfWidth(aUV.y);
  vec2 q=uHead+vec2(p.x,-p.y)*uScale/(1.-p.z*.16);
  gl_Position=vec4(q/uView*vec2(2,-2)+vec2(-1,1),0.,1.);
}`;

const PETAL_FS = `#version 300 es
precision highp float; precision highp int;
in vec2 vUV; in vec3 vN; in float vId, vHalf;
uniform float uSeed, uDense, uTime; uniform vec3 uTint;
uniform vec4 uMark;    // veins, midrib, spots, dark margin
out vec4 o;
${NOISE}
float fan(float x){ float w=fwidth(x); float d=abs(fract(x)-.5);
  return smoothstep(w*1.15,w*.2,.5-d)*smoothstep(.55,.2,w); }
void main(){
  float u=vUV.x, v=vUV.y, s=uSeed*31.+vId*5.3, au=abs(u);
  float face=abs(normalize(vN).z);
  float wash=fbm(vec2(u*1.6+s,v*2.6-s));
  float body=(.2+.55*wash*wash+.16*noise(vec2(u*9.+s,v*3.)))/(face*.88+.2);
  body*=mix(1.35,.8,smoothstep(0.,.8,v));
  float wob=u*(1.+.18*v)+(noise(vec2(v*4.+s,u*2.))-.5)*.09;
  float wob2=wob+(noise(vec2(u*5.+s,v*7.))-.5)*.05;
  float hatch=.35+.9*noise(vec2(floor(wob2*30.)*1.7+s,v*5.));
  float veins=fan(wob*5.+.5)*.62+fan(wob2*15.)*.42*smoothstep(.02,.22,v)*(.4+hatch*.6)+fan(wob2*30.)*.5*hatch*smoothstep(.12,.4,v)+fan(wob2*60.)*.42*hatch*smoothstep(.4,.7,v);
  float a=body+veins*uMark.x*mix(1.,.45,v)*(.55+.8*wash);
  a+=uMark.y*exp(-u*u*46.)*(1.-v*.8);
  float cellN=9.; vec2 c=vec2(u*cellN*.62,v*cellN*1.5), ci=floor(c);
  float sp=length(fract(c)-.5-(vec2(hash(ci+s),hash(ci-s))-.5)*.5);
  a+=uMark.z*step(.42,hash(ci*1.7+s))*smoothstep(.3,.2,sp)*smoothstep(.78,.4,v)*smoothstep(.06,.18,v);
  float rim=max(smoothstep(.45,1.,au+(wash-.5)*.5),smoothstep(.68,1.,v+(wash-.5)*.3));
  a+=uMark.w*rim*rim;
  a+=2.6*exp(-v*9.);
  a+=1.1*smoothstep(fwidth(u)*2.1,fwidth(u)*.4,1.-au)*(.55+.45*wash);
  o=vec4(1.-exp(-a*uDense*uTint),1.);
}`;

const THREAD_VS = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec2 aTS;            // t along, s across
uniform vec2 uView; uniform float uTime;
uniform int uKind;                         // 0: stem in page pixels, 1: stamens in flower space
uniform vec2 uP[4]; uniform vec2 uWide;    // stem: width at root and head
uniform float uGrow;
uniform vec2 uHead; uniform float uScale, uBloom, uSeed; uniform mat3 uRot;
uniform vec4 uStamen;                      // length, spread, thread width, anther width
out float vS, vT, vPx;
${NOISE}
vec2 stem(float t){ float k=1.-t; return k*k*k*uP[0]+3.*k*k*t*uP[1]+3.*k*t*t*uP[2]+t*t*t*uP[3]; }
vec2 stamen(float t,float id){
  float a=id*2.39996+uSeed*6., f=sqrt((id+.5)/max(1.,float(gl_InstanceID)+1.));
  float open=mix(.25,1.,uBloom);
  float tilt=uStamen.y*(.25+.75*hash(vec2(id,uSeed)))*open;
  float len=uStamen.x*(.72+.4*hash(vec2(uSeed,id+2.)))*mix(.5,1.,uBloom);
  tilt*=.55+.75*t; tilt+=sin(uTime*1.1+id)*.02;
  vec3 p=vec3(cos(a)*sin(tilt),cos(tilt),sin(a)*sin(tilt))*len*t;
  p=uRot*p; return uHead+vec2(p.x,-p.y)*uScale/(1.-p.z*.16);
}
void main(){
  float t=aTS.x, id=float(gl_InstanceID), w; vec2 p,q;
  if(uKind==0){ float g=t*uGrow; p=stem(g); q=stem(g+.004); w=mix(uWide.x,uWide.y,g); w*=(smoothstep(1.02,.97,t)*.4+.6)*mix(.35,1.,smoothstep(0.,.12,g)); }
  else { p=stamen(t,id); q=stamen(t+.01,id);
    float head=smoothstep(.8,.9,t)*smoothstep(1.03,.95,t);
    w=(uStamen.z+uStamen.w*head)*uScale; }
  w=max(w,.55)+1.;
  vec2 d=normalize(q-p+1e-5); p+=vec2(-d.y,d.x)*aTS.y*w;
  vS=aTS.y; vT=t; vPx=w;
  gl_Position=vec4(p/uView*vec2(2,-2)+vec2(-1,1),0.,1.);
}`;

const THREAD_FS = `#version 300 es
precision highp float; precision highp int;
in float vS, vT, vPx; uniform float uDense; uniform vec3 uTint; uniform int uKind; out vec4 o;
void main(){
  float d=abs(vS)*vPx, r=vPx-1., cover=smoothstep(r+.9,r-.4,d);
  float s=min(d/max(r,.6),1.);
  if(uKind==0) cover*=smoothstep(0.,.16,vT);
  float tube=uKind==0 ? .55+.95*pow(s,5.)+.25*smoothstep(.25,.0,abs(vS+.15)) : 1.5;
  o=vec4((1.-exp(-tube*uDense*uTint))*cover,1.);
}`;

const PRINT_VS = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`;

const PRINT_FS = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uFilm, uGlyphs, uPic; uniform vec2 uRes; uniform float uDpr, uTime, uGlyphN;
const int BANDS=12, PANES=14, TRAIL=24;
uniform float uBandY[BANDS]; uniform int uBandMode[BANDS]; uniform int uBandAlt[BANDS]; uniform float uBandFilm[BANDS];
uniform vec4 uPane[PANES], uPaneLook[PANES]; uniform int uPanes;   // x, y, width, height; corner, blur, rib, rim
uniform vec3 uTrail[TRAIL], uDrop;                                 // where the fog was wiped; the pointer
uniform float uFade; uniform vec4 uPicBox, uPicLook;                                    // place; shape, how far the door is open, strength, corner
out vec4 o;
${NOISE}
vec3 film(vec2 px,float cell){ return textureLod(uFilm,px/uRes,max(0.,log2(cell)-.6)).rgb; }
float peak(vec3 c){ return max(c.r,max(c.g,c.b)); }
vec3 ink(vec3 c,float l){ return c/max(l,.02)*mix(.62,.97,smoothstep(.05,.7,l)); }
vec3 develop(int m, vec2 px){
  if(m==0) return textureLod(uFilm,px/uRes,0.).rgb;
  if(m==7){ // cast in glass: clear inside, bright along the folds, with a thin film of colour
    float e=2.6*uDpr; vec3 c=film(px,4.*uDpr); float l=peak(c), h=peak(textureLod(uFilm,px/uRes,0.).rgb);
    vec2 g=vec2(peak(film(px+vec2(e,0),e))-peak(film(px-vec2(e,0),e)),peak(film(px+vec2(0,e),e))-peak(film(px-vec2(0,e),e)));
    vec2 w=vec2(peak(film(px+vec2(e,0)*5.,e*4.))-peak(film(px-vec2(e,0)*5.,e*4.)),peak(film(px+vec2(0,e)*5.,e*4.))-peak(film(px-vec2(0,e)*5.,e*4.)));
    vec3 n=normalize(vec3(-g*2.2-w*1.5,1.)); float rim=smoothstep(.0,.75,1.-n.z);
    vec3 thin=.5+.5*cos(6.283*(vec3(.02,.3,.6)+l*.7+dot(n.xy,vec2(.5,-.3))));
    thin=mix(thin,vec3(1.,.66,.82),.5);
    float spark=pow(max(dot(n,normalize(vec3(-.5,.62,.6))),0.),22.);
    float body=h*(1.-.62*smoothstep(.45,1.,l));
    return min(vec3(.96),(body*vec3(.42,.27,.36)+thin*rim*.85+vec3(1.,.95,.98)*spark*.8)*smoothstep(.02,.16,l)); }
  if(m==1){ float s=6.*uDpr; vec2 id=floor(px/s); vec3 c=film((id+.5)*s,s); float l=peak(c);
    float r=sqrt(smoothstep(.03,.95,l))*.68*s, d=length(px-(id+.5)*s);
    return ink(c,l)*smoothstep(r+.6*uDpr,r-.6*uDpr,d)*step(.06,l); }
  if(m==2){ float s=6.5*uDpr; vec2 id=floor(px/s); vec3 c=film((id+.5)*s,s); float l=peak(c);
    vec3 e=film((id+vec2(1.5,.5))*s,s), f=film((id+vec2(.5,1.5))*s,s);
    float edge=abs(peak(e)-l)+abs(peak(f)-l);
    float body=smoothstep(.12,.85,l), keep=step(hash(id*.71),.16+body*1.1+edge*2.2);
    float tw=.55+.45*sin(uTime*(1.2+2.*hash(id))+hash(id+3.)*6.28);
    float r=s*(.1+.3*body+.09*tw), d=length(px-(id+.5)*s);
    return ink(c,l)*(.3+.5*body+.35*tw)*keep*step(.05,l)*smoothstep(r+.6*uDpr,r-.6*uDpr,d); }
  if(m==3){ float s=9.*uDpr; vec2 id=floor(px/s); vec3 c=film((id+.5)*s,s); float l=peak(c);
    float th=mod(id.x+2.*mod(id.y,2.)+mod(id.y,2.)*mod(id.x,2.),4.)/4.-.375;
    float q=floor(smoothstep(.03,1.,l)*5.+th+.5)/5.; vec2 g=fract(px/s);
    return c/max(l,.02)*clamp(q,0.,1.)*step(.05,l)*(g.x>.93||g.y>.93?.82:1.); }
  if(m==4){ float s=5.*uDpr; float ix=floor(px.x/s); vec2 at=vec2((ix+.5)*s,px.y); vec3 c=film(at,s); float l=peak(c);
    float w=smoothstep(.02,.95,l)*.92, d=abs(fract(px.x/s)-.5)*2., a=1.4/s*uDpr;
    return ink(c,l)*smoothstep(w+a,w-a,d)*step(.045,l); }
  if(m==5){ vec2 s=vec2(6.5,10.)*uDpr; vec2 id=floor(px/s); vec3 c=film((id+.5)*s,s.x); float l=peak(c);
    float n=floor(clamp(smoothstep(.03,.92,l)+(hash(id+floor(uTime*1.5))-.5)*.09,0.,.999)*uGlyphN);
    vec2 g=clamp((px-id*s)/s,.06,.94); g.y=1.-g.y;
    float t=texture(uGlyphs,vec2((n+g.x)/uGlyphN,g.y)).r;
    return ink(c,l)*t*step(.05,l); }
  float s=6.*uDpr; vec3 c=film(px,s*1.4); float l=peak(c);
  float f=px.y/s-l*5.5+uTime*.12; float w=fwidth(f), d=abs(fract(f)-.5);
  float line=smoothstep(.10+.2*l+w,.10+.2*l-w*.3,.5-d);
  return ink(c,l)*line*smoothstep(.03,.1,l);
}
// Tints for paper absorb red least; tints for film glow red most. Swap a colour
// that has crossed over, so nothing turns green.
vec3 suit(vec3 c, bool onFilm){
  float hi=peak(c), s=hi-min(c.r,min(c.g,c.b));
  if(onFilm&&c.r<hi-.004) return vec3(hi,hi-s*.8,hi-s*.62);
  if(!onFilm&&c.g<c.r-.004) return vec3(hi*.42,hi,hi*.82);
  return c;
}
// Positions below count from the top left, like the page does.
vec3 print_(int m, vec2 p){ return develop(m,vec2(p.x,uRes.y-p.y)); }
float corner(vec2 p, vec4 r, float k){ vec2 q=abs(p-r.xy-r.zw*.5)-r.zw*.5+k; return length(max(q,0.))+min(max(q.x,q.y),0.)-k; }
// Frosted glass scatters light: average a disc of the film, with a little grain.
vec3 frost(vec2 p, float rad){
  float turn=hash(floor(p))*6.283, lod=max(0.,log2(rad*.42)); vec3 c=vec3(0);
  for(int i=0;i<14;i++){ float f=float(i), a=f*2.39996+turn; vec2 q=p+vec2(cos(a),sin(a))*sqrt((f+.5)/14.)*rad; c+=textureLod(uFilm,vec2(q.x,uRes.y-q.y)/uRes,lod).rgb; }
  return c/14.;
}
float wiped(vec2 p){
  float w=0., R=74.*uDpr;
  for(int i=0;i<TRAIL-1;i++){ vec3 a=uTrail[i], b=uTrail[i+1]; if(a.z<=0.) continue; vec2 d=b.xy-a.xy; if(b.z<=0.) d=vec2(0);
    float t=clamp(dot(p-a.xy,d)/max(dot(d,d),1.),0.,1.); w=max(w,a.z*smoothstep(R,R*.35,length(p-a.xy-d*t))); }
  return w;
}
vec3 picture(vec2 p, float lod){
  vec2 u=(p-uPicBox.xy)/uPicBox.zw; float shape=uPicBox.z/uPicBox.w;     // fill the frame, keep the top left
  if(uPicLook.x>shape) u.x*=shape/uPicLook.x; else u.y*=uPicLook.x/shape;
  return textureLod(uPic,clamp(u,.002,.998),lod).rgb;
}
vec3 show(vec2 p, int m, float clear){
  vec2 q=p; float rad=0., pill=0.;
  for(int i=0;i<uPanes;i++){ vec4 r=uPane[i], k=uPaneLook[i]; float d=corner(p,r,k.x); if(d>=0.) continue;
    // the rim of a pane is rounded, so it bends what is behind it
    float rim=k.w>0.?max(0.,1.+d/k.w):0.; if(rim>0.){ vec2 e=vec2(1.,0.); vec2 n=normalize(vec2(corner(p+e.xy,r,k.x)-corner(p-e.xy,r,k.x),corner(p+e.yx,r,k.x)-corner(p-e.yx,r,k.x))+1e-5); q-=n*rim*rim*k.w*1.9; }
    if(k.z>0.) q.x+=(fract((p.x-r.x)/k.z)-.5)*k.z*1.9;
    rad=max(rad,k.y); if(k.z<=0.&&k.y<12.*uDpr) pill=smoothstep(0.,-1.5*uDpr,d); }
  if(rad>12.*uDpr) rad*=1.-wiped(p); rad*=clear;
  vec3 c=rad<.6*uDpr?print_(m,q):rad<3.*uDpr?mix(print_(m,q),frost(q,rad),smoothstep(.6*uDpr,3.*uDpr,rad)):frost(q,rad);
  // the project's picture, behind a door of reeded glass
  float in_=corner(p,uPicBox,uPicLook.w); if(uPicLook.z>0.&&in_<0.){
    float door=uPicBox.x+uPicBox.z*uPicLook.y, x=p.x-door; vec3 t;
    float open=x<0.?1.:1.-clear;
    vec3 seen=picture(p,0.)*.86;
    float w=uPicBox.z/17., f=fract(x/w); vec2 b=vec2(p.x+(f-.5)*w*1.5,p.y); vec3 soft=vec3(0);
    for(int i=0;i<6;i++){ float a=float(i)*2.4+hash(floor(p))*6.283; soft+=picture(b+vec2(cos(a),sin(a))*(2.+float(i)*1.7)*uDpr,2.4); } soft/=6.;
    float l=dot(soft,vec3(.3,.55,.15));
    vec3 tone=mix(vec3(.13,.05,.08),vec3(.4,.22,.28),l*l*.7+.3*l); tone=mix(tone,soft*.42,.35);
    tone*=.62+.5*smoothstep(0.,.55,f)*smoothstep(1.,.6,f); tone+=vec3(1.,.9,.94)*(.16*smoothstep(.14,.02,f)+.05*smoothstep(.9,1.,f));
    t=mix(tone,seen,open); t+=vec3(1.,.93,.96)*.7*smoothstep(1.6*uDpr,0.,abs(x))*step(.002,uPicLook.y);
    float a=uPicLook.z*smoothstep(0.,-1.2*uDpr,in_), front=peak(c)*mix(1.,.9,open);
    c=mix(c,t*(1.-front)+c+vec3(.043,.024,.027),a);
    c=mix(c,c*c*.16+vec3(.4,.1,.19),pill*a); }                             // the button on it is dark enough to read
  return c;
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y); int b=0;
  for(int i=1;i<BANDS;i++) if(p.y>=uBandY[i]) b=i;
  vec2 d=p-uDrop.xy; float r=length(d)/max(uDrop.z,1.); vec3 c;
  if(uDrop.z>1.&&r<1.){ // the pointer is a drop of glass: it magnifies, and its edge splits the light
    float dome=sqrt(1.-r*r), edge=pow(r,7.); float k=1.-.3*dome-edge*.55, s=.028+.05*edge; int m=uBandAlt[b];
    c=vec3(show(uDrop.xy+d*(k-s),m,0.).r,show(uDrop.xy+d*k,m,0.).g,show(uDrop.xy+d*(k+s),m,0.).b); }
  else c=show(p,uBandMode[b],1.);
  // Between paper and film neither ink nor glow reads well, so the flowers melt away there.
  for(int i=1;i<BANDS;i++) if(abs(uBandFilm[i]-uBandFilm[i-1])>.5) c*=smoothstep(.12,.55,abs(p.y-uBandY[i])/uFade);
  o=vec4(uBandMode[b]==7&&r>=1.||uPicLook.z>0.&&corner(p,uPicBox,uPicLook.w)<0.?c:suit(c,uBandFilm[b]>.5),1.);
}`;

/* ---------- species ------------------------------------------------------ */

const TAU = Math.PI * 2;
// shape [length, width, belly, point]  pose [open, curl, cup, twist]
// edge [ruffle, frequency, tear, base] mark [veins, midrib, spots, margin]
const L = (n, shape, pose, edge, mark, ring = {}) => ({
  n, shape, pose, edge, mark, from: ring.from ?? 0, step: ring.step ?? TAU / n, stagger: ring.stagger ?? 0.5, dense: ring.dense ?? 1,
});

export const SPECIES = {
  poppy: {
    name: 'Poppy', layers: [
      L(3, [1.0, .66, .95, .34], [.72, .62, .95, .14], [.075, 5, .1, .03], [.55, 0, 0, 0]),
      L(4, [.9, .6, .95, .32], [.42, .5, 1.15, -.12], [.07, 6, .12, .02], [.55, 0, 0, 0], { from: .6 }),
    ], stamens: [[46, .36, 1.15, .0035, .016], [1, .2, 0, .07, .03]],
  },
  anemone: {
    name: 'Anemone', layers: [
      L(5, [1.02, .47, .8, .4], [1.0, .38, .7, .16], [.05, 5, .07, .05], [.75, 0, 0, .1]),
      L(5, [.86, .42, .85, .4], [.72, .42, .8, -.1], [.05, 6, .05, .04], [.75, 0, 0, .1], { from: .63 }),
    ], stamens: [[54, .34, 1.35, .003, .017], [1, .15, 0, .1, .02]],
  },
  lily: {
    name: 'Lily', layers: [
      L(3, [1.28, .27, .72, .85], [.62, 1.15, 1.0, .1], [.045, 7, 0, .03], [.7, .75, .55, 0]),
      L(3, [1.2, .34, .75, .78], [.55, 1.05, .85, -.06], [.06, 7, 0, .02], [.7, .65, .7, 0], { from: TAU / 6 }),
    ], stamens: [[6, .92, .62, .006, .024], [1, 1.02, .2, .01, .02]],
  },
  tulip: {
    name: 'Tulip', layers: [
      L(3, [1.32, .44, .8, .46], [.3, .62, 1.0, .18], [.07, 5, .32, .03], [.6, .15, 0, .12]),
      L(3, [1.18, .42, .85, .5], [.62, 1.0, .85, -.2], [.1, 5, .28, .03], [.6, .15, 0, .16], { from: 1.1 }),
    ], stamens: [[7, .34, .4, .008, .02]],
  },
  orchid: {
    name: 'Orchid', layers: [
      L(3, [1.08, .3, .85, .62], [1.36, .22, .55, .04], [.025, 4, 0, .012], [.8, .25, .35, .25], { from: -Math.PI / 2, dense: .9 }),
      L(2, [1.0, .52, .95, .5], [1.38, .2, .5, .08], [.05, 5, 0, .012], [.9, .1, .3, .35], { from: -Math.PI / 2 + 1.12, step: TAU - 2.24 }),
      L(1, [.62, .34, 1.3, .35], [.6, 1.5, 1.8, 0], [.09, 8, .1, .03], [1, .4, 1.4, .7], { from: Math.PI / 2, dense: 1.35 }),
    ], stamens: [[1, .26, .2, .045, .035]],
  },
  hibiscus: {
    name: 'Hibiscus', layers: [
      L(5, [1.12, .56, 1.15, .36], [.92, .62, .6, .3], [.09, 7, .06, .008], [1, .1, 0, .06]),
    ], stamens: [[26, .8, .22, .003, .014], [1, .98, .12, .016, .02]],
  },
};

const LEAF = L(1, [1, .2, .7, .85], [.4, .7, .9, .1], [.02, 4, 0, 0], [.9, .7, 0, 0]);

export const TINT = {
  // light: how strongly each channel is absorbed (reads as ink on pale paper)
  rose: [.56, 1, .88], wine: [.38, 1, .8], smoke: [.94, 1, .97], mauve: [.72, 1, .9],
  // dark: what the negative glows on black
  glow: [1, .52, .64], pearl: [1, .86, .88], blush: [1, .68, .76], ember: [1, .3, .42],
};

/* ---------- helpers ------------------------------------------------------ */

export function random(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const rot = (yaw, tilt, roll) => {
  const [cy, sy, cx, sx, cz, sz] = [Math.cos(yaw), Math.sin(yaw), Math.cos(tilt), Math.sin(tilt), Math.cos(roll), Math.sin(roll)];
  // Rz(roll) * Rx(tilt) * Ry(yaw), column-major
  const m = [[cy, 0, sy], [sx * sy, cx, -sx * cy], [-cx * sy, sx, cx * cy]];
  const a = m[0].map((v, i) => cz * v - sz * m[1][i]), b = m[0].map((v, i) => sz * v + cz * m[1][i]);
  return new Float32Array([a[0], b[0], m[2][0], a[1], b[1], m[2][1], a[2], b[2], m[2][2]]);
};
const bez = (p, t) => { const k = 1 - t; return [0, 1].map(i => k * k * k * p[0][i] + 3 * k * k * t * p[1][i] + 3 * k * t * t * p[2][i] + t * t * t * p[3][i]); };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };

/* ---------- flower ------------------------------------------------------- */

export class Flower {
  constructor(o) {
    Object.assign(this, {
      species: SPECIES.poppy, x: 0, y: 0, root: [0, 0], scale: 200, yaw: 0, tilt: .6, roll: 0, seed: .3, dense: 1,
      tint: TINT.rose, stemTint: TINT.smoke, stem: 1, stemWidth: [3.4, 2.2], bend: .4, leaves: [], bloom: 1, grow: 1,
      visible: true, sway: 1, fixed: false,
    }, o);
    this.ox = this.oy = this.vx = this.vy = this.nod = this.vn = 0;
  }
  step(dt, t, wind) {
    const w = Math.sin(t * .5 + this.seed * 20) + .5 * Math.sin(t * 1.13 + this.seed * 47);
    const k = 9, c = 3.2;
    this.vx += (-k * (this.ox - w * 7 * this.sway) - c * this.vx) * dt + wind[0];
    this.vy += (-k * this.oy - c * this.vy) * dt + wind[1];
    this.ox = clamp(this.ox + this.vx * dt, -120, 120); this.oy = clamp(this.oy + this.vy * dt, -80, 80);
  }
}

/* ---------- renderer ----------------------------------------------------- */

const BANDS = 12, PANES = 14, TRAIL = 24; // the same numbers as in the print shader
const GLYPHS = " .:;~+=xo*%#&@";

export class Garden {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 is not available');
    this.canvas = canvas; this.flowers = []; this.wings = []; this.quality = 2;
    this.bands = [{ y: -1e6, mode: 0, alt: 1 }]; this.panes = []; this.trail = []; this.drop = [0, 0, 0]; this.pic = null; this.fade = 1;
    this.petal = this.program(PETAL_VS, PETAL_FS); this.thread = this.program(THREAD_VS, THREAD_FS); this.print = this.program(PRINT_VS, PRINT_FS);
    this.petalGrid = this.grid(28, 34, (i, j) => [i * 2 - 1, 1 - (1 - j) ** 1.25]);
    this.stemGrid = this.grid(2, 56, (i, j) => [j, i * 2 - 1]);
    this.empty = gl.createVertexArray();
    this.glyphs = this.glyphTexture(); this.blank = this.picture();
  }
  program(vs, fs) {
    const gl = this.gl, p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n);
    }
    return { p, u };
  }
  grid(nx, ny, f) {
    const gl = this.gl, v = [], idx = [], cols = nx === 2 ? 2 : nx + 1;
    for (let j = 0; j <= ny; j++) for (let i = 0; i < cols; i++) v.push(...f(i / (cols - 1), j / ny));
    for (let j = 0; j < ny; j++) for (let i = 0; i < cols - 1; i++) { const a = j * cols + i; idx.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols); }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    gl.bindVertexArray(null); return { vao, n: idx.length };
  }
  glyphTexture() {
    const gl = this.gl, c = document.createElement('canvas'), w = 28, h = 44; c.width = w * GLYPHS.length; c.height = h;
    const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, h); x.fillStyle = '#fff';
    x.font = '600 40px ui-monospace, Menlo, Consolas, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
    [...GLYPHS].forEach((g, i) => x.fillText(g, (i + .5) * w, h * .52));
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  /** Load a picture onto the graphics card, to be seen through glass. */
  picture(image) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    if (image) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  resize(w, h) {
    const gl = this.gl;
    let dpr = Math.min(window.devicePixelRatio || 1, this.quality); dpr = Math.min(dpr, Math.sqrt(6.5e6 / (w * h)));
    const W = Math.round(w * dpr), H = Math.round(h * dpr);
    this.w = w; this.h = h; this.dpr = dpr;
    if (this.canvas.width === W && this.canvas.height === H && this.film) return;
    this.canvas.width = W; this.canvas.height = H;
    if (this.film) { gl.deleteTexture(this.film); gl.deleteFramebuffer(this.fbo); gl.deleteFramebuffer(this.msaa); gl.deleteRenderbuffer(this.rb); }
    this.film = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.film);
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(W, H))) + 1, gl.RGBA8, W, H);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.film, 0);
    this.rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.rb);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), gl.RGBA8, W, H);
    this.msaa = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.msaa);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.rb);
  }
  add(o) { const f = new Flower(o); this.flowers.push(f); return f; }

  drawLayer(l, head, scale, R, f, bloom, dense, tint, seed) {
    const gl = this.gl, u = this.petal.u;
    gl.uniform2f(u.uHead, head[0], head[1]); gl.uniform1f(u.uScale, scale); gl.uniformMatrix3fv(u.uRot, false, R);
    gl.uniform1f(u.uBloom, bloom); gl.uniform1f(u.uSeed, seed); gl.uniform1f(u.uDense, dense * l.dense);
    gl.uniform3fv(u.uTint, tint); gl.uniform1f(u.uFlutter, f.sway);
    gl.uniform4fv(u.uShape, l.shape); gl.uniform4fv(u.uPose, l.pose); gl.uniform4fv(u.uEdge, l.edge); gl.uniform4fv(u.uMark, l.mark);
    gl.uniform3f(u.uRing, l.from, l.step, l.stagger);
    gl.drawElementsInstanced(gl.TRIANGLES, this.petalGrid.n, gl.UNSIGNED_SHORT, 0, l.n);
  }

  render(time, sx, sy) {
    const gl = this.gl, { w, h } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.msaa); gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);

    const list = [];
    for (const f of this.flowers) {
      if (!f.visible || (f.grow <= 0 && f.stem)) continue;
      const ox = f.fixed ? 0 : sx, oy = f.fixed ? 0 : sy;
      const head = [f.x + f.ox - ox, f.y + f.oy - oy], root = [f.root[0] - ox, f.root[1] - oy], m = f.scale * 1.7;
      if (Math.max(head[1] + m, root[1]) < 0 || Math.min(head[1] - m, root[1]) > h || Math.max(head[0] + m, root[0]) < 0 || Math.min(head[0] - m, root[0]) > w) continue;
      const roll = f.roll - f.ox * .0035, R = rot(f.yaw + f.ox * .002, f.tilt + f.oy * .003, roll);
      const len = Math.hypot(head[0] - root[0], head[1] - root[1]), ax = [R[3], -R[4]];
      const via = f.via?.map(p => [p[0] + f.ox * .5 - ox, p[1] + f.oy * .5 - oy]); // a stem can be led along its own path
      const curve = via ? [root, ...via, head] : [root, [root[0] + f.bend * len * .3, root[1] + (head[1] - root[1]) * .4], [head[0] - ax[0] * len * .34, head[1] - ax[1] * len * .34 + len * .06], head];
      const tip = f.stem ? bez(curve, f.grow) : head;
      list.push({ f, head: tip, R, curve, near: head[1] + m > 0 && head[1] - m < h });
    }

    gl.useProgram(this.thread.p); let u = this.thread.u;
    gl.uniform2f(u.uView, w, h); gl.uniform1f(u.uTime, time); gl.bindVertexArray(this.stemGrid.vao);
    gl.uniform1i(u.uKind, 0);
    for (const { f, curve } of list) if (f.stem) {
      gl.uniform2fv(u.uP, curve.flat()); gl.uniform2f(u.uWide, f.stemWidth[0], f.stemWidth[1]); gl.uniform1f(u.uGrow, f.grow);
      gl.uniform1f(u.uDense, .95 * f.stem); gl.uniform3fv(u.uTint, f.stemTint);
      gl.drawElements(gl.TRIANGLES, this.stemGrid.n, gl.UNSIGNED_SHORT, 0);
    }
    gl.uniform1i(u.uKind, 1);
    for (const { f, head, R, near } of list) if (near) {
      gl.uniform2f(u.uHead, head[0], head[1]); gl.uniform1f(u.uScale, f.scale); gl.uniformMatrix3fv(u.uRot, false, R);
      gl.uniform1f(u.uBloom, ease(f.bloom)); gl.uniform1f(u.uSeed, f.seed); gl.uniform3fv(u.uTint, f.tint); gl.uniform1f(u.uDense, 1.25 * f.dense);
      for (const [n, len, spread, wide, tip] of f.species.stamens) {
        gl.uniform4f(u.uStamen, len, spread, wide, tip); gl.drawElementsInstanced(gl.TRIANGLES, this.stemGrid.n, gl.UNSIGNED_SHORT, 0, n);
      }
    }
    for (const b of this.wings) if (b.on) {
      gl.uniform2f(u.uHead, b.x - (b.fixed ? 0 : sx), b.y - (b.fixed ? 0 : sy)); gl.uniform1f(u.uScale, b.scale); gl.uniform3fv(u.uTint, b.tint); gl.uniform1f(u.uDense, 1.6);
      gl.uniform1f(u.uBloom, 1); gl.uniform1f(u.uSeed, .2);
      gl.uniformMatrix3fv(u.uRot, false, rot(0, .1, b.dir)); gl.uniform4f(u.uStamen, .42, 0, .035, .02); gl.drawElementsInstanced(gl.TRIANGLES, this.stemGrid.n, gl.UNSIGNED_SHORT, 0, 1);
      gl.uniformMatrix3fv(u.uRot, false, rot(0, .1, b.dir + Math.PI)); gl.uniform4f(u.uStamen, .5, 0, .03, 0); gl.drawElementsInstanced(gl.TRIANGLES, this.stemGrid.n, gl.UNSIGNED_SHORT, 0, 1);
      gl.uniformMatrix3fv(u.uRot, false, rot(1.2, 0, b.dir)); gl.uniform4f(u.uStamen, .85, .62, .005, .016); gl.drawElementsInstanced(gl.TRIANGLES, this.stemGrid.n, gl.UNSIGNED_SHORT, 0, 2);
    }

    gl.useProgram(this.petal.p); u = this.petal.u;
    gl.uniform2f(u.uView, w, h); gl.uniform1f(u.uTime, time); gl.bindVertexArray(this.petalGrid.vao);
    for (const { f, head, R, curve, near } of list) {
      for (const lf of f.leaves) {
        const g = clamp((f.grow - lf.t) * 4); if (g <= 0) continue;
        const p = bez(curve, lf.t); if (p[1] < -300 || p[1] > h + 300) continue;
        this.drawLayer(LEAF, p, lf.size * f.scale * g, rot(lf.yaw ?? .3, lf.tilt ?? .15, lf.roll + f.ox * .002), f, g, lf.dense ?? .5, f.stemTint, f.seed + lf.t);
      }
      if (near) for (const l of f.species.layers) this.drawLayer(l, head, f.scale, R, f, clamp(f.bloom), f.dense, f.tint, f.seed);
    }
    for (const b of this.wings) if (b.on) this.drawWings(b, sx, sy);

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.msaa); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fbo);
    const W = this.canvas.width, H = this.canvas.height;
    gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.BLEND);
    gl.useProgram(this.print.p); u = this.print.u; gl.bindVertexArray(this.empty);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.glyphs); gl.uniform1i(u.uGlyphs, 1);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.film); gl.uniform1i(u.uFilm, 0);
    const bands = this.bands.slice(0, BANDS); while (bands.length < BANDS) bands.push({ y: 1e9, mode: 0, alt: 0 });
    gl.generateMipmap(gl.TEXTURE_2D);
    const D = this.dpr, panes = this.panes.slice(0, PANES), flat = (list, n, size) => { const a = new Float32Array(n * size); list.forEach((v, i) => a.set(v.map(x => x * D), i * size)); return a; };
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.pic?.texture ?? this.blank); gl.uniform1i(u.uPic, 2);
    gl.uniform1i(u.uPanes, panes.length); gl.uniform4fv(u.uPane, flat(panes.map(p => p.box), PANES, 4)); gl.uniform4fv(u.uPaneLook, flat(panes.map(p => p.look), PANES, 4));
    gl.uniform3fv(u.uTrail, Array.from({ length: TRAIL }, (_, i) => { const t = this.trail[i]; return t ? [t[0] * D, (t[1] - sy) * D, t[2]] : [0, 0, 0]; }).flat());
    gl.uniform1f(u.uFade, Math.max(1, this.fade) * D); gl.uniform3f(u.uDrop, ...this.drop.map(v => v * D));
    if (this.pic) { gl.uniform4f(u.uPicBox, ...this.pic.box.map(v => v * D)); gl.uniform4f(u.uPicLook, this.pic.shape, this.pic.open, this.pic.on, this.pic.corner * D); } else gl.uniform4f(u.uPicLook, 1, 0, 0, 0);
    gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uDpr, this.dpr); gl.uniform1f(u.uTime, time); gl.uniform1f(u.uGlyphN, GLYPHS.length);
    gl.uniform1fv(u.uBandY, bands.map(b => (b.y - sy) * this.dpr));
    gl.uniform1iv(u.uBandMode, bands.map(b => b.mode)); gl.uniform1iv(u.uBandAlt, bands.map(b => b.alt));
    gl.uniform1fv(u.uBandFilm, bands.map(b => +!!b.film));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  drawWings(b, sx, sy) {
    const fore = L(1, [1.05, .42, 1.5, .42], [Math.PI / 2, .02, .1, 0], [.012, 5, .05, 0], [1.3, .2, 0, 1.5]);
    const hind = L(1, [.78, .4, 1.1, .34], [Math.PI / 2, .02, .1, 0], [.02, 7, .08, 0], [1.3, .1, .9, 1.3]);
    const head = [b.x - (b.fixed ? 0 : sx), b.y - (b.fixed ? 0 : sy)], f = { sway: 0 };
    for (const s of [1, -1]) {
      // lie the wing in the picture plane, then fold it around the body
      const fold = s * b.flap, c = Math.cos(b.dir), n = Math.sin(b.dir), cf = Math.cos(fold), sf = Math.sin(fold);
      const R = new Float32Array([cf * c, cf * n, -sf, 0, 0, 1, -n, c, 0]);
      fore.from = s > 0 ? .62 : Math.PI - .62; hind.from = s > 0 ? -.62 : Math.PI + .62;
      this.drawLayer(fore, head, b.scale, R, f, 1, 1.15, b.tint, .37); this.drawLayer(hind, head, b.scale, R, f, 1, 1.05, b.tint, .61);
    }
  }
}
