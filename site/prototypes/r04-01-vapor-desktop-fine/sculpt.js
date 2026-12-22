/* NeonCreamSoda r04-01 — plaster SDF raymarcher (WebGL1, no library)
   pass 1: raymarch -> RGBA8 G-buffer (light, depth, normal angle, material|nz)
   pass 2: quantize to the 8 purple plaster colors (bayer 8x8 + engraving hatch + 1px outlines) */
(function(){
'use strict';
const VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

const FS1=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uA;uniform float uK;uniform float uStep;uniform float uPart;
uniform float uRot;uniform float uBy;uniform float uHy;uniform float uFT;uniform float uPinky;uniform float uPupil;uniform float uDZ;
uniform vec3 uL;
#define PI 3.14159265
float gHead,gCurl,gBody,gSoc;
vec2 r2(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float sdEll(vec3 p,vec3 r){float k0=length(p/r);float k1=length(p/(r*r));return k0*(k0-1.)/max(k1,1e-4);}
float sdCap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}
float sdRBox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float sdChBox(vec3 p,vec3 b,float c){vec3 q=abs(p)-b;float d=length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);
  d=max(d,(q.x+q.y+c)*.7071);d=max(d,(q.x+q.z+c)*.7071);d=max(d,(q.y+q.z+c)*.7071);return d;}
float hash3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vnoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);}

/* ---------------- bust ---------------- */
vec3 bustLocal(vec3 p){vec3 q=vec3(p.x-300.,(222.+uBy)-p.y,p.z);q.xz=r2(q.xz,uRot);return q;}
/* one curl of the 61: row r, slot k */
float rowN(float r){return r<.5?1.:r<1.5?6.:r<2.5?10.:r<3.5?12.:r<4.5?12.:r<5.5?11.:9.;}
float rowEx(float r){return r<3.5?0.:r<4.5?.87:r<5.5?1.40:1.92;}
float curlAt(vec3 q,float r,float th){
  if(r<-.5||r>6.5)return 1e3;
  float n=rowN(r),ex=rowEx(r);
  float S=6.2831853-2.*ex,sp=S/n;
  float off=ex>0.?.5:(mod(r,2.)*.5+.25);
  float tt=mod(th,6.2831853);
  float k=floor((tt-ex)/sp-off+.5);
  k=ex>0.?clamp(k,0.,n-1.):mod(k,n);
  float tc=ex+(k+off)*sp;
  float ph=r*PI/10.;
  vec3 dc=vec3(sin(ph)*sin(tc),cos(ph),sin(ph)*cos(tc));
  dc.yz=r2(dc.yz,.2);
  vec3 R=vec3(49.,56.,55.);
  vec3 nrm=normalize(dc/R);
  float fr=abs(mod(tc+PI,6.2831853)-PI);
  float sz=1.;
  if(r>2.5&&r<3.5)sz=mix(.66,1.,smoothstep(.2,1.3,fr));
  sz*=.9+.3*fract(sin(r*12.9+k*78.2)*437.5);
  vec3 c=dc*R+nrm*(2.2*sz);
  vec3 t1=normalize(cross(nrm,abs(nrm.y)>.95?vec3(1,0,0):vec3(0,1,0)));
  vec3 t2=cross(nrm,t1);
  float tw=fract(sin(r*3.7+k*11.3)*91.7)*6.2831;
  vec3 v=q-c;
  vec3 l=vec3(dot(v,t1),dot(v,nrm),dot(v,t2));
  l.xz=r2(l.xz,tw);
  l.yz=r2(l.yz,.25+.35*fract(sin(r*5.1+k*3.3)*55.3));
  float an=atan(l.z,l.x);
  float rise=(an/6.2831853)*2.4*sz;
  float mr=5.6*sz,mi=(2.3+.7*(an/6.2831853+.5))*sz;
  float d=length(vec2(length(l.xz)-mr,l.y-rise))-mi;
  d=min(d,length(l-vec3(0.,.6*sz,0.))-2.3*sz);
  return d;
}
float sdHair(vec3 p){
  vec3 q=p-vec3(0.,10.,-6.);
  vec3 qs=q/vec3(49.,56.,55.);
  float rl=length(qs);
  float bd=(rl-1.)*48.-11.;
  if(bd>4.)return bd;
  vec3 dir=qs/rl;
  dir.yz=r2(dir.yz,-.2);
  float phi=acos(clamp(dir.y,-1.,1.));
  float th=atan(dir.x,dir.z);
  float rf=phi/(PI/10.);
  float r0=floor(rf+.5);
  float r1=rf>r0?r0+1.:r0-1.;
  float d=min(curlAt(q,r0,th),curlAt(q,r1,th));
  /* diadem sunk between row 2 and 3 */
  float dd=length(vec2((rl-1.)*52.-3.2,(phi-.785)*52.))-1.9;
  return min(d,dd);
}
float sdFace(vec3 p,vec3 pm,float d){
  d=smin(d,sdCap(pm,vec3(5.,8.,50.),vec3(31.,9.5,40.),4.4),5.);
  d=smin(d,sdEll(pm-vec3(26.,-9.,34.),vec3(10.,6.5,8.)),8.);
  d=smax(d,-sdEll(pm-vec3(17.,0.,47.),vec3(12.,7.5,9.)),4.);
  vec3 pe=pm-vec3(17.,0.,38.);
  float eb=length(pe)-10.6;
  float sh=length(pe)-12.1;
  float ap=abs(pe.y+.6)-(4.3-pe.x*pe.x*.032);
  float lids=max(sh,-ap*1.3);
  lids=max(lids,-(pe.z-2.));
  /* 1px groove along the upper lid margin */
  lids=max(lids,-max(abs(ap-1.7)-.5,max(-(pe.y),-(sh+1.1))));
  d=min(smin(d,lids,2.),eb);
  /* nose */
  d=smin(d,sdCap(p,vec3(0.,3.,49.),vec3(0.,-21.,59.5),4.8),6.);
  d=smin(d,length(p-vec3(0.,-23.,58.5))-6.4,4.);
  d=smin(d,sdEll(pm-vec3(7.6,-26.,50.5),vec3(5.,4.4,5.)),3.);
  d=smax(d,-sdEll(pm-vec3(4.4,-29.6,54.5),vec3(2.2,1.3,3.)),1.);
  /* nose chip (right of tip) */
  d=max(d,-(length(p-vec3(-4.8,-22.5,63.))-4.));
  /* lips */
  d=smin(d,sdEll(p-vec3(0.,-36.5,47.5),vec3(12.,3.6,5.6)),3.);
  d=smin(d,sdEll(p-vec3(0.,-43.,46.),vec3(10.,3.9,5.6)),3.);
  d=smax(d,-max(max(abs(p.y+39.8)-.55,abs(p.x)-11.5),-(p.z-43.)),.6);
  d=smax(d,-(length(pm-vec3(12.6,-40.,45.))-2.),1.5);
  d=smax(d,-sdCap(p,vec3(0.,-29.8,56.6),vec3(0.,-33.4,53.4),1.2),1.2);
  d=smax(d,-sdCap(p,vec3(-6.,-49.5,46.),vec3(6.,-49.5,46.),1.4),2.);
  return d;
}
float sdEar(vec3 pm){
  vec3 e=pm-vec3(46.,-13.,-10.);
  e.yz=r2(e.yz,.25);
  float d=sdEll(e,vec3(4.,13.,8.5));
  float f=length(e.yz/vec2(12.5,8.5))-1.;
  float rim=length(vec2(f*9.,e.x-1.6))-2.3;
  d=smin(d,rim,2.);
  d=smin(d,sdEll(e-vec3(1.,-11.,1.2),vec3(3.,3.8,3.3)),2.);
  d=smax(d,-sdEll(e-vec3(4.,-1.,.8),vec3(2.8,5.5,4.)),2.);
  return d;
}
float sdHead(vec3 p){
  vec3 pm=vec3(abs(p.x),p.yz);
  float d=sdEll(p-vec3(0.,10.,-6.),vec3(49.,56.,55.));
  d=smin(d,sdEll(p-vec3(0.,-20.,8.),vec3(37.,44.,42.)),12.);
  d=smin(d,sdCap(pm,vec3(34.,-20.,-6.),vec3(13.,-54.,30.),9.),8.);
  d=smin(d,sdEll(p-vec3(0.,-57.,37.),vec3(11.,9.5,9.)),6.);
  d=smin(d,sdEll(p-vec3(0.,12.,27.),vec3(31.,20.,23.)),8.);
  d=smax(d,-(length(pm-vec3(50.,12.,16.))-6.5),5.);
  if(p.z>14.&&p.y<26.&&p.y>-70.&&abs(p.x)<46.)d=sdFace(p,pm,d);
  if(pm.x>28.&&p.y<12.&&p.y>-40.&&p.z<14.){
    d=smin(d,sdEar(pm),3.);
    /* chip on the upper rim of the left ear */
    d=max(d,-(length(p-vec3(48.,4.,-9.))-4.2));
  }
  if(gCurl>.5)d=min(d,sdHair(p));
  return d;
}
float crack2(vec2 q){
  vec2 a=vec2(-64.,-160.),b=vec2(-48.,-148.),c=vec2(-41.,-135.),e=vec2(-24.,-124.),f=vec2(-16.,-112.);
  float d=1e3;vec2 pa,ba;float h;
  pa=q-a;ba=b-a;h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);d=min(d,length(pa-ba*h));
  pa=q-b;ba=c-b;h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);d=min(d,length(pa-ba*h));
  pa=q-c;ba=e-c;h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);d=min(d,length(pa-ba*h));
  pa=q-e;ba=f-e;h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);d=min(d,length(pa-ba*h));
  return d;
}
float sdBody(vec3 p){
  vec3 pm=vec3(abs(p.x),p.yz);
  float d=sdCap(p,vec3(0.,-30.,-10.),vec3(0.,-116.,-6.),26.5);
  d=smin(d,sdCap(pm,vec3(30.,-40.,-12.),vec3(8.,-114.,19.),5.6),6.);
  d=smin(d,sdEll(p-vec3(0.,-84.,20.),vec3(5.,7.,5.)),4.);
  d=smin(d,sdCap(pm,vec3(16.,-108.,-12.),vec3(90.,-128.,-12.),19.),16.);
  d=smin(d,sdEll(p-vec3(0.,-200.,-10.),vec3(100.,92.,46.)),18.);
  d=smin(d,sdEll(pm-vec3(38.,-170.,12.),vec3(38.,27.,27.)),14.);
  d=smin(d,sdCap(pm,vec3(9.,-123.,15.),vec3(60.,-119.,5.),3.6),6.);
  d=smax(d,-(length(p-vec3(0.,-121.,24.))-6.),5.);
  d=smax(d,-sdCap(p,vec3(0.,-140.,37.),vec3(0.,-200.,40.),2.6),5.);
  /* round bust truncation */
  d=smax(d,length(p-vec3(0.,-55.,0.))-180.,3.);
  /* big chip at the left of the cut */
  d=max(d,-(length(p-vec3(-66.,-208.,32.))-15.));
  /* hairline crack */
  float g=max(crack2(p.xy)-.65,-(d+1.1));
  g=max(g,-p.z);
  d=max(d,-g);
  return d;
}
float sdSocle(vec3 p){
  vec2 q=vec2(length(vec2(p.x-300.,p.z)),(478.+uBy)-p.y);
  float d=max(q.x-29.,max(-q.y,q.y-22.));
  d=max(d,-(length(q-vec2(37.5,11.5))-8.5));
  d=min(d,length(q-vec2(35.,4.))-4.);
  d=min(d,length(q-vec2(31.,18.))-3.3);
  d=min(d,max(q.x-27.,abs(q.y-22.)-1.5));
  return d;
}
float sdPlinth(vec3 p){
  vec3 q=vec3(p.x-303.,p.y-(520.+uBy),p.z);
  float d=sdChBox(q,vec3(72.,36.,52.),2.);
  d=min(d,sdChBox(q-vec3(0.,-37.,0.),vec3(75.,4.,55.),2.));
  d=min(d,sdChBox(q-vec3(0.,37.,0.),vec3(76.,4.,56.),2.));
  float z=52.;
  for(int i=0;i<3;i++){float y=-24.+float(i)*6.;d=max(d,-(length(vec2(q.y-y,q.z-z))-1.3));}
  return d;
}
float mapBust(vec3 p){
  float d=1e3;
  if(gHead>.5||gBody>.5){
    vec3 q=bustLocal(p);
    if(gHead>.5)d=sdHead(q);
    if(gBody>.5)d=smin(d,sdBody(q),10.);
  }
  if(gSoc>.5){d=min(d,sdSocle(p));d=min(d,sdPlinth(p));}
  return d;
}

/* ---------------- column ---------------- */
float rEnt(float t){return t<.333?35.+.9*sin(t*3.*1.5708):35.9-5.9*pow((t-.333)/.667,1.5);}
float sdVolute(vec3 p,float cx,float dir){
  vec2 v=vec2((p.x-cx)*dir,p.y-62.);
  float rho=length(v);
  float R=19.,r0=3.2,b=(R-r0)/(6.*PI);
  float th=atan(v.y,v.x);if(th<0.)th+=6.2831853;
  float pitch=6.2831853*b;
  float kk=floor((rho-r0-b*th)/pitch);
  float lin=rho-(r0+b*(th+6.2831853*kk));
  float h=0.;
  if(kk<0.){h=rho<3.?2.6:0.;}
  else if(kk<3.){
    h-=1.6*(1.-smoothstep(.35,.95,lin));
    h-=1.6*smoothstep(pitch-.95,pitch-.35,lin);
    h+=1.1*smoothstep(pitch-2.2,pitch-1.8,lin)*(1.-smoothstep(pitch-1.15,pitch-.8,lin));
  }
  float zf=36.+8.*(1.-min(rho*rho/(R*R),1.))+h;
  float d=max(p.z-zf,max(rho-R-1.,12.-p.z));
  return d*.7;
}
float sdColumn(vec3 pw){
  vec3 p=vec3(pw.x-36.,pw.y,pw.z);
  float y=p.y;
  float rho=length(p.xz);
  float d=1e3;
  float ys=uFT-31.,L=ys-104.;
  if(y>98.&&y<ys+2.){
    float t=clamp((ys-y)/L,0.,1.);
    float r=rEnt(t);
    float ds=max(rho-r,max(104.-y,y-ys));
    float a=atan(p.x,p.z);float sg=6.2831853/24.;
    float da=mod(a+sg*.5,sg)-sg*.5;
    float fr=sg*r*.39;
    float ax=max(abs(y-(104.+L*.5))-(L*.5-8.-fr),0.);
    float df=length(vec3(rho-r-.3,da*r,ax))-fr;
    d=max(ds,-df);
  }
  /* attic base */
  if(y>ys-6.){
    float yb=uFT;
    d=min(d,sdChBox(vec3(p.x,y-(yb-5.),p.z),vec3(46.,5.,46.),1.5));
    d=min(d,length(vec2(rho-40.,y-(yb-15.)))-5.);
    float sc=max(rho-34.,abs(y-(yb-22.5))-3.);
    sc=max(sc,-(length(vec2(rho-39.,y-(yb-22.5)))-5.2));
    d=min(d,sc);
    d=min(d,length(vec2(rho-36.,y-(yb-27.5)))-2.8);
    d=min(d,max(rho-35.5,abs(y-(yb-31.))-1.));
  }
  /* capital */
  if(y<110.){
    d=min(d,length(vec2(rho-30.5,y-100.5))-2.9);
    float ye=clamp((97.-y)/19.,0.,1.);
    float re=31.+9.*sqrt(ye);
    float ech=max(rho-re,max(y-97.5,77.-y));
    float a=atan(p.x,p.z);float sg=6.2831853/24.;
    float da=mod(a+sg*.5,sg)-sg*.5;
    vec3 eg=vec3(rho-38.2,y-88.,da*38.);
    ech=smin(ech,sdEll(eg,vec3(3.4,6.2,3.8)),1.);
    float dt=abs(da)-sg*.5;
    vec3 dq=vec3(rho-38.,y-88.,dt*38.);
    float wdt=.7*clamp((95.-y)/10.,0.,1.);
    ech=min(ech,max(max(abs(dq.x)-1.8,abs(dq.y)-6.),abs(dq.z)-wdt));
    ech=max(ech,-max(abs(length(eg.xz)-4.6)-.5,abs(eg.y)-6.8));
    d=min(d,ech);
    d=min(d,sdVolute(p,-37.,-1.));
    d=min(d,sdVolute(p,37.,1.));
    float sag=-4.*(1.-(p.x*p.x)/(44.*44.));
    float can=max(max(abs(p.x)-44.,abs(y-46.+sag*.5)-6.5+sag*.5),max(p.z-(40.-2.*sin(clamp((y-39.)/14.,0.,1.)*PI)),-p.z));
    d=min(d,can);
    d=min(d,sdChBox(vec3(p.x,y-32.,p.z),vec3(55.,5.5,55.),1.5));
    vec3 bq=vec3(mod(p.x+2.5,5.)-2.5,y-38.2,p.z-55.);
    d=min(d,length(bq)-1.8);
    d=min(d,sdChBox(vec3(p.x,y+40.,p.z-2.),vec3(57.,64.,52.),1.));
    d=max(d,-(length(vec2(y-12.,p.z-54.))-1.2));
    d=max(d,-(length(vec2(y-2.,p.z-54.))-1.2));
  }
  return d;
}

/* ---------------- hand ---------------- */
float seg(vec3 q,float l,float ra,float rb){float h=clamp(q.y/l,0.,1.);return length(q-vec3(0.,l*h,0.))-mix(ra,rb,h);}
float wrk(vec3 q,float r){float rr=length(q.xz)-r;return min(length(vec2(rr,q.y-1.4)),length(vec2(rr,q.y+1.4)))-.62;}
float finger(vec3 p,vec2 b,float ang,vec3 L,float r,vec3 cu){
  vec3 q=p-vec3(b,0.);
  q.xy=r2(q.xy,ang);
  if(length(q-vec3(0.,(L.x+L.y+L.z)*.5,0.))>(L.x+L.y+L.z)*.5+r+8.)return length(q-vec3(0.,(L.x+L.y+L.z)*.5,0.))-(L.x+L.y+L.z)*.5-r;
  q.yz=r2(q.yz,cu.x);
  float d=seg(q,L.x,r,r*.94);
  vec3 q2=q-vec3(0.,L.x,0.);q2.yz=r2(q2.yz,cu.y);
  d=smin(d,seg(q2,L.y,r*.93,r*.86),2.);
  d=smin(d,sdEll(q2,vec3(r*1.1,r*.95,r*1.06)),2.2);
  d=smax(d,-wrk(q2,r*1.02),.7);
  vec3 q3=q2-vec3(0.,L.y,0.);q3.yz=r2(q3.yz,cu.z);
  d=smin(d,seg(q3,L.z,r*.86,r*.78),2.);
  d=smin(d,sdEll(q3,vec3(r*1.02,r*.85,r*.98)),2.);
  d=smax(d,-wrk(q3,r*.94),.7);
  vec3 nq=q3-vec3(0.,L.z*.6,r*.7);
  d=smin(d,sdEll(nq,vec3(r*.66,L.z*.36,r*.34)),.8);
  d=smax(d,-max(abs(sdEll(nq,vec3(r*.72,L.z*.42,r*.5)))-.35,-nq.z+.2),.4);
  return d;
}
vec3 handLocal(vec3 p){vec3 q=vec3(p.x-62.,(778.+uHy)-p.y,p.z);q.yz=r2(q.yz,.34);return q/1.18;}
float sdHand(vec3 pw){
  vec3 p=handLocal(pw);
  float d=sdRBox(p-vec3(2.,54.,0.),vec3(21.,32.,4.),7.5);
  d=smin(d,sdEll(p-vec3(-19.,34.,-2.),vec3(13.,22.,10.)),6.);
  d=smin(d,sdEll(p-vec3(24.,44.,-1.),vec3(8.,28.,9.)),5.);
  d=smin(d,sdEll(p-vec3(0.,12.,0.),vec3(24.,30.,12.5)),8.);
  for(int i=0;i<4;i++){float fi=float(i);vec2 kb=vec2(-19.+fi*13.5,95.-abs(fi-1.2)*3.);
    d=smin(d,length(p-vec3(kb.x,kb.y-4.,5.))-7.,5.);
    d=smin(d,sdCap(p,vec3(-6.+fi*5.,22.,8.5),vec3(kb.x,kb.y-6.,8.),1.9),3.);}
  d=smin(d,finger(p,vec2(-20.,97.),0.,vec3(27.,19.,16.),6.4,vec3(.02,.02,.02)),3.);
  d=smin(d,finger(p,vec2(-6.,99.),.12,vec3(29.,21.,17.),6.6,vec3(.16,.2,.14)),3.);
  d=smin(d,finger(p,vec2(8.,96.),.27,vec3(27.,19.,16.),6.2,vec3(.2,.26,.18)),3.);
  d=smin(d,finger(p,vec2(21.,89.),.5,vec3(21.,15.,13.),5.3,vec3(.24,.3+uPinky,.2+uPinky)),3.);
  d=smin(d,finger(p,vec2(-23.,34.),-.5,vec3(21.,17.,14.),8.,vec3(-.25,.1,.12)),4.);
  /* flat wrist cut */
  d=max(d,-(p.y-3.));
  return d*1.18;
}

/* ---------------- fallen drum ---------------- */
vec3 drumLocal(vec3 p){vec3 q=vec3(p.x-316.,(690.+uHy)-p.y,p.z);q.xz=r2(q.xz,-.44);q.yz=r2(q.yz,-.25);return q;}
float sdDrum(vec3 pw){
  vec3 q=drumLocal(pw);
  float rho=length(q.xy);
  float R=36.;
  float d=rho-R;
  float a=atan(q.x,q.y);float sg=6.2831853/24.;
  float da=mod(a+sg*.5,sg)-sg*.5;
  float fr=sg*R*.39;
  d=max(d,-(length(vec2(rho-R-.3,da*R))-fr));
  d=max(d,q.z-34.);
  d=max(d,dot(q,normalize(vec3(.5,.2,-1.)))-26.);
  d=max(d,dot(q,normalize(vec3(-.4,.6,-1.)))-30.);
  return d;
}

float map(vec3 p){
  if(uPart<1.5)return mapBust(p);
  if(uPart<2.5)return sdHand(p);
  if(uPart<3.5)return sdPlinth(p);
  if(uPart<4.5)return sdColumn(p);
  return sdDrum(p);
}
vec3 tet(int k){return k==0?vec3(1,-1,-1):k==1?vec3(-1,-1,1):k==2?vec3(-1,1,-1):vec3(1,1,1);}
float aoh(int k){return k==0?2.:k==1?5.:10.;}
float aow(int k){return k==0?.5:k==1?.3:.2;}

/* material: 1 bust 2 shaft 3 column 4 hand 5 drum 6 pedestal 7 fracture 8 specular 9 pupil 10 eyeball */
float matOf(vec3 p,vec3 n,float spec){
  if(uPart<1.5){
    vec3 q=bustLocal(p);
    if(p.y>455.+uBy+.5){return 6.;}
    vec3 pm=vec3(abs(q.x),q.yz);
    if(abs(length(q-vec3(-4.8,-22.5,63.))-4.)<.7)return 7.;
    if(abs(length(q-vec3(48.,4.,-9.))-4.2)<.7)return 7.;
    if(abs(length(q-vec3(-66.,-208.,32.))-15.)<.8)return 7.;
    vec3 pe=pm-vec3(17.,0.,38.);
    if(length(pe)<11.2&&pe.z>3.){
      if(uPupil>.5&&length(pe.xy-vec2(q.x>0.?-.8:.8,.3))<3.7)return 9.;
      return 10.;
    }
    bool el=(length(q-vec3(0.,-23.,58.5))<9.)||(q.y>14.&&q.y<44.&&q.z>24.&&abs(q.x)<26.)||(length(pe)<13.5&&pe.y>1.);
    if(el&&spec>.9)return 8.;
    return 1.;
  }
  if(uPart<2.5){vec3 q=handLocal(p);if(abs(q.y-3.)<.7)return 7.;return 4.;}
  if(uPart<3.5)return 6.;
  if(uPart<4.5){
    float ys=uFT-31.;
    if(p.y>104.&&p.y<ys)return 2.;
    if(p.y<84.&&p.y>40.&&spec>.9){vec2 v=vec2(abs(p.x-36.)-37.,p.y-62.);if(length(v)<9.)return 8.;}
    return 3.;
  }
  return 5.;
}

void main(){
  vec2 fc=gl_FragCoord.xy;
  vec2 w=uA+vec2(fc.x,-fc.y)*uK*uStep;
  float yl=222.+uBy-w.y;
  gHead=yl>-80.?1.:0.;gCurl=yl>-20.?1.:0.;gBody=yl<-22.?1.:0.;gSoc=w.y>450.+uBy?1.:0.;
  float z0=120.,z1=-120.;
  if(uPart>1.5&&uPart<2.5){z0=60.;z1=-115.;}
  else if(uPart>2.5){z0=75.;z1=-70.;}
  int st=0,k=0;float t=0.;vec3 pos=vec3(0.),nor=vec3(0.);float occ=0.,sh=1.,ts=1.5;bool hit=false;bool wantSh=false;
  vec3 Ld=normalize(uL);
  for(int i=0;i<100;i++){
    vec3 q;
    if(st==0)q=vec3(w,z0-t);
    else if(st==1)q=pos+.5*tet(k);
    else if(st==2)q=pos+nor*aoh(k);
    else q=pos+Ld*ts;
    float d=map(q);
    if(st==0){
      if(d<.3){hit=true;pos=q;st=1;k=0;}
      else{t+=d*.85;if(z0-t<z1||i>=72)break;}
    }else if(st==1){
      nor+=tet(k)*d;k++;
      if(k==4){nor=normalize(nor);st=2;k=0;}
    }else if(st==2){
      float h=aoh(k);occ+=clamp((h-d)/h,0.,1.)*aow(k);k++;
      if(k==3){
        wantSh=(uPart<1.5&&pos.y>452.+uBy)||(uPart>1.5&&uPart<2.5);
        if(wantSh){st=3;k=0;}else break;
      }
    }else{
      sh=min(sh,5.*d/ts);ts+=clamp(d,1.,9.);k++;
      if(k>=12||sh<.02)break;
    }
  }
  if(!hit){gl_FragColor=vec4(0.);return;}
  sh=clamp(sh,0.,1.);
  vec3 n=nor;
  vec3 nn=vec3(vnoise(pos*.9),vnoise(pos*.9+17.3),vnoise(pos*.9+41.7))-.5;
  n=normalize(n+nn*.16);
  float dif=max(dot(n,Ld),0.);
  float back=max(dot(n,normalize(vec3(.85,.12,-.5))),0.);
  float ao=clamp(1.-1.25*occ,0.,1.);
  float L=pow((.1+.95*dif*sh+.18*back)*(.4+.6*ao),.8);
  vec3 rf=reflect(-Ld,nor);
  float spec=pow(max(rf.z,0.),24.);
  float mat=matOf(pos,nor,spec);
  float dep=clamp((pos.z*uDZ+128.)/255.,0.,1.);
  float an=atan(n.y,n.x)/6.2831853+.5;
  float nzq=floor(clamp(n.z,0.,1.)*15.+.5);
  gl_FragColor=vec4(clamp(L,0.,1.),dep,an,(mat*16.+nzq)/255.);
}`;

const FS2=`
precision highp float;
uniform sampler2D uT;uniform vec2 uTS;uniform float uStep;uniform float uWire;
vec4 T(vec2 c){return texture2D(uT,(c+.5)/uTS);}
float bay2(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}
float bay8(vec2 a){return bay2(a*.25)*.0625+bay2(a*.5)*.25+bay2(a);}
float matOf(vec4 m){return floor(floor(m.a*255.+.5)/16.);}
vec3 nrmOf(vec4 m){float id=floor(m.a*255.+.5);float nz=mod(id,16.)/15.;float a=(m.b-.5)*6.2831853;float s=sqrt(max(0.,1.-nz*nz));return vec3(cos(a)*s,sin(a)*s,nz);}
vec3 C0=vec3(10.,6.,24.)/255.,C1=vec3(20.,12.,44.)/255.,C2=vec3(42.,30.,106.)/255.,C3=vec3(90.,72.,184.)/255.,C4=vec3(106.,88.,216.)/255.,C5=vec3(168.,152.,232.)/255.,C6=vec3(232.,228.,248.)/255.,C7=vec3(244.,241.,253.)/255.;
vec3 pal(float i){return i<.5?C0:i<1.5?C1:i<2.5?C2:i<3.5?C3:i<4.5?C4:i<5.5?C5:C6;}
float lineOn(float s,float cov,float b){float m=mod(s,3.);if(m<.5)return b<cov*1.9+.12?1.:0.;if(m<1.5)return b<(cov-.55)*2.2?1.:0.;return 0.;}
void main(){
  vec2 fc=floor(gl_FragCoord.xy);
  vec2 c=floor(fc/uStep);
  vec4 m=T(c);
  float mat=matOf(m);
  vec4 a1=T(c+vec2(-1.,0.)),a2=T(c+vec2(1.,0.)),a3=T(c+vec2(0.,1.)),a4=T(c+vec2(0.,-1.));
  float h1=matOf(a1),h2=matOf(a2),h3=matOf(a3),h4=matOf(a4);
  if(mat<.5){
    if(h1+h2+h3+h4>.5)gl_FragColor=vec4(C0,1.);else gl_FragColor=vec4(0.);
    return;
  }
  if(h1<.5||h2<.5||h3<.5||h4<.5){gl_FragColor=vec4(C1,1.);return;}
  float dp=m.g*255.;
  if(a1.g*255.-dp>6.||a2.g*255.-dp>6.||a3.g*255.-dp>6.||a4.g*255.-dp>6.){gl_FragColor=vec4(C1,1.);return;}
  vec3 n=nrmOf(m);
  if(dot(n,nrmOf(a2))<.6||dot(n,nrmOf(a3))<.6){gl_FragColor=vec4(C1,1.);return;}
  vec2 P=vec2(fc.x,-fc.y);
  vec2 pc=floor(P/uStep);
  if(uWire>.5){float q0=floor(dp/4.);if(floor(a2.g*255./4.)!=q0||floor(a3.g*255./4.)!=q0){gl_FragColor=vec4(C6,1.);return;}}
  if(mat>8.5&&mat<9.5){gl_FragColor=vec4(C1,1.);return;}
  if(mat>7.5&&mat<8.5){gl_FragColor=vec4(C7,1.);return;}
  if(mat>6.5&&mat<7.5){gl_FragColor=vec4(mod(pc.x+pc.y,2.)<.5?C7:C6,1.);return;}
  float L=m.r;
  float b=bay8(pc);
  vec3 col=pal(floor(clamp(L*6.+b,0.,6.)));
  if(L<.42){
    float s1,s2;
    if(mat>1.5&&mat<2.5){s1=pc.x;s2=pc.x+pc.y;}
    else if(mat<1.5||mat>9.5){
      vec2 nx=vec2(n.x,n.y);
      if(length(nx)<.25){s1=pc.x+pc.y;s2=pc.y-pc.x;}
      else{float q=mod(floor(atan(nx.y,nx.x)/.785398+.5),4.);
        if(q<.5){s1=pc.x;s2=pc.y;}else if(q<1.5){s1=pc.x+pc.y;s2=pc.y-pc.x;}else if(q<2.5){s1=pc.y;s2=pc.x;}else{s1=pc.y-pc.x;s2=pc.x+pc.y;}}
    }else{s1=pc.x+pc.y;s2=pc.y-pc.x;}
    float on=lineOn(s1,(.42-L)/.42,b);
    if(L<.24)on=max(on,lineOn(s2,(.24-L)/.24,fract(b+.5)));
    if(L<.10&&mod(pc.y,2.)<.5)on=1.;
    if(on>.5)col=C1;
    if(L<.06)col=on>.5?C1:C0;
  }
  gl_FragColor=vec4(col,1.);
}`;

function Sculpt(canvas,w,h){this.cv=canvas;this.w=w;this.h=h;this.ok=false}
Sculpt.prototype.init=function(cb){
  const t0=performance.now();
  let gl=null;
  try{gl=this.cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true,antialias:false,depth:false,stencil:false})||this.cv.getContext('experimental-webgl',{alpha:true,preserveDrawingBuffer:true,antialias:false})}catch(e){gl=null}
  if(!gl){cb(false,'nogl');return}
  this.gl=gl;
  const mk=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);return s};
  const vs1=mk(gl.VERTEX_SHADER,VS),f1=mk(gl.FRAGMENT_SHADER,FS1),vs2=mk(gl.VERTEX_SHADER,VS),f2=mk(gl.FRAGMENT_SHADER,FS2);
  const link=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,v);gl.attachShader(p,f);gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);return p};
  const p1=link(vs1,f1),p2=link(vs2,f2);
  const ext=gl.getExtension('KHR_parallel_shader_compile');
  const fin=()=>{
    if(!gl.getProgramParameter(p1,gl.LINK_STATUS)||!gl.getProgramParameter(p2,gl.LINK_STATUS)){
      this.err=(gl.getShaderInfoLog(f1)||'')+(gl.getShaderInfoLog(f2)||'')+(gl.getProgramInfoLog(p1)||'');cb(false,this.err);return}
    this.p1=p1;this.p2=p2;
    const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,this.w,this.h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER].forEach(k=>gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST));
    [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].forEach(k=>gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE));
    const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){cb(false,'fbo');return}
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.clear(gl.COLOR_BUFFER_BIT);
    this.tex=tex;this.fb=fb;gl.disable(gl.BLEND);gl.enable(gl.SCISSOR_TEST);
    this.U1={};this.U2={};
    ['uA','uK','uStep','uPart','uRot','uBy','uHy','uFT','uPinky','uPupil','uDZ','uL'].forEach(n=>this.U1[n]=gl.getUniformLocation(p1,n));
    ['uT','uTS','uStep','uWire'].forEach(n=>this.U2[n]=gl.getUniformLocation(p2,n));
    this.ok=true;this.compileMs=performance.now()-t0;cb(true)};
  if(ext){const poll=()=>{if(gl.getProgramParameter(p1,ext.COMPLETION_STATUS_KHR)&&gl.getProgramParameter(p2,ext.COMPLETION_STATUS_KHR))fin();else requestAnimationFrame(poll)};requestAnimationFrame(poll)}
  else setTimeout(fin,0);
};
/* rect in stage px (top-left origin). o: {part, step, rot, by, hy, ft, pinky, pupil, A:[x,y], K, DZ, L:[x,y,z], wire} */
Sculpt.prototype.draw=function(rect,o){
  if(!this.ok)return;const gl=this.gl,W=this.w,H=this.h,s=o.step||1;
  const x0=Math.max(0,Math.floor(rect.x)),y0=Math.max(0,Math.floor(rect.y)),x1=Math.min(W,Math.ceil(rect.x+rect.w)),y1=Math.min(H,Math.ceil(rect.y+rect.h));
  if(x1<=x0||y1<=y0)return;
  /* pass 1 into G-buffer (in texel units of step) */
  gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb);gl.viewport(0,0,W,H);
  const tx0=Math.floor(x0/s)-2,tx1=Math.ceil(x1/s)+2,tyT=Math.floor(y0/s)-2,tyB=Math.ceil(y1/s)+2;
  const Hs=Math.floor(H/s);
  gl.scissor(Math.max(0,tx0),Math.max(0,Hs-tyB),tx1-tx0,tyB-tyT);
  gl.useProgram(this.p1);const U=this.U1;
  /* world mapping: in step mode texel j (from bottom) maps to stage px center */
  const A=o.A||[0,H];
  gl.uniform2f(U.uA,A[0]+(s>1?(s/2-0.5)*0:0),A[1]);gl.uniform1f(U.uK,o.K||1);gl.uniform1f(U.uStep,s);gl.uniform1f(U.uPart,o.part);
  gl.uniform1f(U.uRot,o.rot||0);gl.uniform1f(U.uBy,o.by||0);gl.uniform1f(U.uHy,o.hy||0);gl.uniform1f(U.uFT,o.ft||563);
  gl.uniform1f(U.uPinky,o.pinky||0);gl.uniform1f(U.uPupil,o.pupil||0);gl.uniform1f(U.uDZ,o.DZ||1);
  const L=o.L||[-.55,-.65,.52];gl.uniform3f(U.uL,L[0],L[1],L[2]);
  gl.drawArrays(gl.TRIANGLES,0,3);
  /* pass 2 to canvas */
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);
  gl.scissor(x0,H-y1,x1-x0,y1-y0);
  gl.useProgram(this.p2);const V=this.U2;
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.tex);
  gl.uniform1i(V.uT,0);gl.uniform2f(V.uTS,W,H);gl.uniform1f(V.uStep,s);gl.uniform1f(V.uWire,o.wire||0);
  gl.drawArrays(gl.TRIANGLES,0,3);
};
Sculpt.prototype.sync=function(){if(!this.ok)return;const gl=this.gl,b=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b)};
window.Sculpt=Sculpt;
})();
