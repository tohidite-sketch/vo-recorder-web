// Edges made of paper, fire, paint and ink, around a photo, a cut-out, a text or the whole picture.
import { alphaOf, distance } from './field.js';
/** how far each of them reaches over the shape, in units of the look */
export const REACH = { etorn: 104, escis: 104, eburnt: 108, ephoto: 98, estamp: 8, ebrush: 2 };
/* sf(u): how far the point lies inside the shape, in units of the look. P: the place in the same units */
export const ED = `uniform sampler2D SF;uniform vec3 c2;uniform float q8;
float sf(vec2 u){return texture(SF,u).r/q0;}
vec2 P;
#define NZ(s,k) (fbm(P/(s)+float(k)*7.31+seed)-.5)
float aa(){return max(1.,1.2/q0);}
float lin(vec2 v){vec2 i=floor(v),f=fract(v);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec4 un(vec2 u){vec4 s=A(u);return s.a>.003?vec4(s.rgb/s.a,s.a):vec4(0);}
/* the picture at u; next to the edge of a cut-out its colour goes on */
vec3 pic(vec2 u){vec4 s=un(u);if(s.a>.5)return s.rgb;vec3 c=s.rgb*s.a;float w=s.a;for(int i=0;i<12;i++){float f=float(i);vec4 k=un(u+vec2(cos(f*2.4),sin(f*2.4))*(3.+f*1.6)*q0/res);c+=k.rgb*k.a;w+=k.a;}return w>.01?c/w:vec3(.5);}
/* c with mask m on its shadow; on the whole picture the ground lies under it */
vec4 done(vec2 u,vec3 c,float m,float sh){float s=sh*q7;vec4 r=vec4(c*m,m);if(el>.5){float a=s*(1.-m);return vec4(r.rgb,m+a);}vec3 g=c2*(.94+.12*fbm(P/7.));return vec4(mix(g*(1.-s),c,m),1.);}
vec2 off(vec2 u,vec2 d){return u-d*q0/res;}
`;
export const EDGESH = {
  etorn: ED + `float core(float b){return b-14.-NZ(150.,1)*46.-NZ(22.,9)*13.+NZ(60.,4)*30.+NZ(9.,8)*9.;}
vec4 fx(vec2 u){P=(u*res-bx.xy)/q0;float b=sf(u)+q6,d=b-34.-NZ(150.,1)*46.-NZ(22.,9)*13.,k=core(b);float mc=ss(-aa(),aa(),k),mp=ss(-aa()*.8,aa()*1.2,d);vec3 f=vec3(.93+NZ(5.,3)*.16+NZ(2.2,6)*.1)*vec3(1.,.985,.955)*(1.-.17*ss(14.,0.,k));vec3 p=pic(u)*(.93+.14*fbm(P/44.))*(1.-.24*exp(-clamp(d,0.,99.)/5.));float s=.5*ss(-26.,12.,core(sf(off(u,vec2(6.,12.)))+q6))+.2*ss(-6.,2.,core(sf(off(u,vec2(1.,2.)))+q6));if(q6>.5&&el>.5){vec4 z=un(u);p=z.rgb;mp=z.a;}return done(u,mix(f,p,mp),mc,min(s,.8));}`,
  escis: ED + `float cut(vec2 q,float b){return b+(lin(q/235.+seed)-.5)*34.;}
vec4 fx(vec2 u){P=(u*res-bx.xy)/q0;float b=sf(u)+q6,o=cut(P,b)-5.,i=o-15.-(lin(P/310.+seed+40.)-.5)*9.;float mo=ss(-aa()*.7,aa()*.7,o),mi=ss(-aa()*.7,aa()*.7,i);float o2=cut(P-vec2(2.),sf(off(u,vec2(2.)))+q6)-5.;vec3 w=vec3(.965,.955,.93)*(.96+.07*fbm(P/3.))-.09*ss(3.,0.,o);vec3 p=pic(u)*(.94+.11*fbm(P/50.))+.1*clamp((o2-o)*.5,0.,1.)*ss(5.,0.,o);vec2 sh=vec2(6.,11.);float s=.5*ss(-22.,10.,cut(P-sh,sf(off(u,sh))+q6)-5.)+.2*ss(-5.,2.,o2);if(q6>.5&&el>.5){vec4 z=un(u);p=z.rgb;mi=z.a;}return done(u,mix(w,p,mi),mo,min(s,.8));}`,
  eburnt: ED + `vec4 fx(vec2 u){P=(u*res-bx.xy)/q0;float tn=q6>.5&&el>.5?.3:1.,b=sf(u)+q6*.42,d=b-30.*tn-NZ(170.,21)*104.*tn-NZ(30.,25)*20.*mix(1.,tn,.5);float m=ss(-aa(),aa(),d);vec3 old=mix(pic(u),pic(u)*vec3(1.02,.94,.8),.8);float ch=ss(4.,58.*mix(tn,1.,.2),d+NZ(40.,31)*36.*tn),br=ss(0.,22.*mix(tn,1.,.3),d+NZ(16.,33)*12.*tn);vec3 c=mix(old*vec3(.42,.24,.11),old,ch);c=mix(vec3(.045,.032,.026),c,br);float on=ss(.02,.22,NZ(46.,41)+.06+.05*sin(t*1.7+P.x*.02)*q5),gl=exp(-pow((d-2.2)/1.7,2.))*on*(.8+.35*vn(vec2(P.x*.05+P.y*.06,t*3.)));c+=gl*vec3(1.5,.5,.08)*q5;float hz=exp(-abs(d-2.)/8.)*on*q5;c+=hz*vec3(1.,.33,.05)*.5;vec2 z=vec2(6.,11.);float s=.45*ss(-24.,10.,sf(off(u,z))+q6*.42-30.*tn-NZ(170.,21)*104.*tn);vec4 r=done(u,c,m,s);vec3 g=hz*vec3(1.,.33,.05)*.6*(1.-m);r.rgb+=g;r.a=max(r.a,max(g.r,r.a));return r;}`,
  ebrush: ED + `vec4 fx(vec2 u){P=(u*res-bx.xy)/q0;vec2 W=(bx.zw-bx.xy)/q0;float m=0.,st=min(43.,W.y/3.5),R=floor(P.y/st);float br=(fbm(vec2(P.x/220.,P.y/3.2)+seed)-.5)*1.25+(vn(vec2(P.x/420.,P.y/9.)+seed*3.)-.5)*.7;for(int i=-1;i<=2;i++){float j=R+float(i)-1.;if(j<-1.||(j+.4)*st>W.y)continue;float y=(j+.85)*st+(h1(vec2(j,seed))-.5)*st*.3,hh=st*(.68+.32*h1(vec2(j,seed+3.))),x0=10.+70.*h1(vec2(j,seed+5.)),x1=W.x-10.-80.*h1(vec2(j,seed+7.));float bd=(P.y-y)/hh-(fb3(vec2(P.x/260.,j+seed))-.5)*.5,e=ss(-10.,85.,min(P.x-x0,x1-P.x)+br*150.),k=ss(1.02,.8,abs(bd))*ss(.28,.5,e+br*.35);float dry=ss(-.36,-.2,br+.5*ss(W.x-60.,W.x-330.,P.x)+.06);m=max(m,k*dry);}vec4 s=A(u);vec3 c=pic(u);c*=1.+(fbm(vec2(P.x/120.,P.y/3.6))-.5)*.3;m*=s.a;return done(u,c+.015,m,0.);}`,
  ephoto: ED + `vec4 fx(vec2 u){P=(u*res-bx.xy)/q0;vec2 W=(bx.zw-bx.xy)/q0;float b=sf(u)+q6,o=b-NZ(26.,61)*8.-NZ(9.,64)*5.-3.,mo=ss(-aa(),aa(),o),mi=ss(-aa()*.8,aa()*.8,b-34.);if(q6>.5&&el>.5)mi=A(u).a;vec3 wh=vec3(.93,.885,.79)*(.95+.1*fbm(P/5.))*(1.-.2*ss(16.,0.,o));vec3 p0=pic(u);float g=(lum(p0)-.5)*.86+.55;vec3 c=mix(wh,mix(p0*.94+.03,g*vec3(1.,.875,.68)+vec3(.03,.02,0.),q5),mi);vec2 z=P+vec2(NZ(40.,71),NZ(40.,75))*14.;float cr=0.,sd9=0.;for(int i=0;i<3;i++){vec2 a=i==0?vec2(W.x+20.,W.y*.17):i==1?vec2(-20.,W.y*.8):vec2(W.x*.48,-20.),e=i==0?vec2(W.x*.8,-20.):i==1?vec2(W.x*.16,W.y+30.):vec2(W.x*.51,W.y+30.);vec2 n=normalize(vec2(-(e-a).y,(e-a).x));float q=dot(z-a,n),w=i==2?.5:1.;cr=max(cr,w*ss(1.5,.2,abs(q)));sd9=max(sd9,w*ss(4.5,.0,abs(q-3.)));}c=mix(c,vec3(.97,.93,.86),cr*ss(-.14,.1,NZ(12.,77))*.75*q8);c*=1.-sd9*.3*q8;c*=1.-.14*ss(.05,.3,NZ(200.,81));vec2 y=vec2(6.,11.);float s=.5*ss(-22.,10.,sf(off(u,y))+q6)+.2*ss(-5.,3.,sf(off(u,vec2(1.,2.)))+q6);return done(u,c,mo,min(s,.8));}`,
  estamp: ED + `vec4 fx(vec2 u){P=(u*res-bx.xy)/q0;vec2 w=vec2(NZ(9.,91),NZ(9.,95))*7.*q0/res;float m=0.;for(int i=0;i<5;i++){vec2 o=i==0?vec2(0):vec2(i==1?1.:i==2?-1.:0.,i==3?1.:i==4?-1.:0.);m+=A(u+w+o*1.1*q0/res).a;}m=ss(.38,.62,m/5.+NZ(5.,97)*.12);float d=sf(u+w),ink=.92-.34*ss(3.,13.,d)+NZ(180.,99)*.9,hol=ss(-.13,-.045,NZ(7.,101)+NZ(90.,105)*.55+.1-.09*q5),dots=ss(-.27,-.17,vn(P/3.)-.5+.06);if(q8<-.5){vec4 z=un(u+w);m*=.12+.88*ss(.72,.3,lum(z.rgb)+NZ(4.,33)*.25);}float a=clamp(m*clamp(ink,.25,1.)*mix(1.,hol,min(1.,q5*1.4))*mix(1.,dots,min(1.,q5)),0.,1.);vec3 c=q8>.5?pic(u):c0;if(el>.5)return vec4(c*a,a);return vec4(mix(c2,c,a),1.);}`,
};
/** the edges as effects. N: the helpers of the library */
/** what runs one of these shaders on an effect: (name, how far it lies inside, more settings, a second picture) */
export function runner(N) {
  const { fxp, fxClear, shade, rgb3 } = N, keep = new Map();
  /* the same shape again: nothing has to be worked out */
  const field = (c, max) => { const A = alphaOf(c.src, c.w, c.h, max), id = (c.el && c.el.id ? c.el.id : '') + '|' + c.slot, o = keep.get(id); if (o && o.w === A.w && o.h === A.h && o.k === A.k && same(o.a, A.a)) return o; /* a picture that fills everything has its edge at the edge of the frame */ let open9 = 0; for (let i = 0; i < A.a.length; i++) if (A.a[i] < 128) open9++; const D = distance(A.a, A.w, A.h, !!c.full || open9 < A.a.length * 0.002); let top = 0; for (let i = 0; i < D.length; i++) { D[i] *= A.k; if (D[i] > top) top = D[i]; } const F = { ...A, data: D, top }; if (keep.size > 12) keep.clear(); keep.set(id, F); return F; }, same = (a, b) => { for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i] - b[i]) > 1) return false; return true; };
  const size = (c) => { const b = Math.min(c.box.x1 - c.box.x0, c.box.y1 - c.box.y0) / c.K; return 1.49 * c.K * c.f.z * (c.unit || 1) * Math.min(1, Math.max(0.16, b / (420 * (c.unit || 1)))); };
  return (name, inn, u = () => ({}), two) => (c) => { const F = field(c, 460), k9 = size(c), im = shade(name, c.w, c.h, c.src, two ? two(c, F) : null, { el: c.full ? 0 : 1, t: c.t, seed: c.f.sd * 3.7, bx: [c.box.x0, c.box.y0, Math.max(c.box.x0 + 1, c.box.x1), Math.max(c.box.y0 + 1, c.box.y1)], sf: F, q0: k9, /* thin things, such as letters, keep their body: the edge lies around them */ q6: c.full ? -inn : inn ? Math.max(0, Math.min(58, 78 - F.top / k9)) : 0, q7: c.f.sh == null ? 0 : c.f.sh * 2, c2: rgb3(c.f.bk || '#ffffff'), ...u(c) }); if (!im) return c.src; const o = fxp(c.slot, c.w, c.h), q = fxClear(o); q.drawImage(im, 0, 0, c.w, c.h, 0, 0, c.w, c.h); return o; };
}
export function edges9(N) {
  const run = runner(N);
  const Z = ['z', 'Size', 'rng', 0.2, 4, 0.01, 1, '×'], S = ['sh', 'Shadow', 'rng', 0, 1, 0.01, 0.5], D = ['sd', 'Another edge', 'rng', 1, 60, 1, 3], K = (c) => ['bk', 'Behind it (whole picture)', 'col', c], M = (o) => ({ b: 'source-over', replace: true, edge: 1, ...o });
  return {
    etorn: M({ n: 'Torn paper', p: [Z, S, D, K('#c99a5b')], run: run('etorn', 26) }),
    escis: M({ n: 'Cut with scissors', p: [Z, S, D, K('#c99a5b')], run: run('escis', 34) }),
    eburnt: M({ n: 'Burnt', move: 1, p: [Z, ['em', 'Embers', 'rng', 0, 1.5, 0.05, 1], S, D, K('#1a1410')], run: run('eburnt', 14, (c) => ({ q5: c.f.em })) }),
    ebrush: M({ n: 'Brush strokes', p: [Z, D, K('#f4ece0')], run: run('ebrush', 0) }),
    ephoto: M({ n: 'Old photo', p: [Z, ['old', 'Old colours', 'rng', 0, 1, 0.01, 1], ['cr', 'Creases', 'rng', 0, 1, 0.01, 1], S, D, K('#c99a5b')], run: run('ephoto', 30, (c) => ({ q5: c.f.old, q8: c.f.cr })) }),
    estamp: M({ n: 'Rubber stamp', p: [['col', 'Ink', 'col', '#b21217'], ['wn', 'Worn', 'rng', 0, 1.2, 0.01, 1], ['own', 'Colour', 'sel', { i: 'The ink', o: 'Its own colours' }, 'i'], Z, D, K('#f4ece0')], run: run('estamp', 0, (c) => ({ q5: c.f.wn, q8: c.f.own === 'o' ? 1 : c.photo ? -1 : 0, c0: rgb3(c.f.col) })) }),
  };
}
/** how far they reach over the shape, in px */
export const edgeReach = (type, f, K2) => (REACH[type] || 0) * 1.49 * K2 * f.z;
