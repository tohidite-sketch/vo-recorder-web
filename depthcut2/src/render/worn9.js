// Digital look off: seven ways in which ink and paint really lie on paper and walls. On text, shapes, drawings, photos and on the whole picture.
import { ED, REACH, runner } from './edge9.js';
/* S: the place in the finer units of these looks. q1: Edge, q5: Worn, q3: the step of the movement; what is large stays where it is, only the fine things change with a step */
const WD = ED + `vec2 S;
float n(vec2 s,float k){return clamp((fb3(S/s+k*7.31+seed)-.5)*1.5+.5,0.,1.);}
float n(float s,float k){return n(vec2(s),k);}
float w9(float s,float k){return vn(S/s+k*5.77+seed+q3*vec2(13.7,31.1));}
float m9(float s,float k){return clamp((fb3(S/s+k*7.31+seed+q3*vec2(17.3,9.1))-.5)*1.5+.5,0.,1.);}
vec2 T(vec2 v){return v/1.7*q0/res;}
float D9(vec2 u){return texture(SF,u).r/q0*1.7;}
/* how much of the shape lies within r around the point */
float near9(vec2 u,float r){float m=A(u).a*2.,w=2.;for(int i=0;i<8;i++){float a=float(i)*.7854+.3;vec2 e=vec2(cos(a),sin(a));m+=A(u+T(e*r)).a;m+=A(u+T(e*r*.5)).a;w+=2.;}return m/w;}
/* the edge of it, moved outwards by g points and as sharp as the picture is */
float edge9(vec2 u,float r,float g){float f=max(.09,.62*1.7/(q0*r));float m=near9(u,r);return ss(.5-f,.5+f,m+clamp(g/(r*2.),-.42,.42)*ss(0.,.12,m)*ss(1.,.88,m))*step(.004,m);}
vec3 ink9(vec3 c,float k){return clamp(c*k,0.,1.);}
vec4 out9(vec3 c,float a){a=clamp(a,0.,1.);if(el>.5)return vec4(c*a,a);return vec4(mix(c2*(.97+.06*fbm(P/7.)),c,a),1.);}
void at9(vec2 u){P=(u*res-bx.xy)/q0;S=P*1.7;}
`;
const CELL = `vec3 cel(vec2 v){vec2 i=floor(v),f=fract(v);float a=9.,b=9.,d=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),h=h2(i+g+seed);vec2 r=g+h-f;float e=dot(r,r);if(e<a){b=a;a=e;d=h1(i+g+seed+3.7);}else if(e<b)b=e;}return vec3(sqrt(a),sqrt(b),d);}
`;
export const WORNSH = {
  wprint: WD + `vec4 fx(vec2 u){at9(u);float loc=ss(.45,.8,n(190.,1.)),light=ss(.54,.26,n(430.,2.)),gr=.55*m9(8.,3.)+.45*w9(3.4,4.);
vec2 w=(vec2(m9(22.,5.),m9(22.,6.))-.5)*(2.5+9.*loc)*q1;vec2 v=u+T(w);float b=edge9(v,4.,1.5+(w9(5.,7.)-.5)*3.*q1),d=D9(v)+2.;
float rim=exp(-pow((d-3.)/4.,2.)),halo=exp(-pow((d-11.)/4.5,2.)),k=.90+.14*(n(150.,8.)-.5)+.13*rim-.09*halo-.13*light*min(q5,1.5)-.10*(m9(13.,9.)-.5)-.07*q5*ss(.52,.72,gr);
float th=.74-.17*light-.05*(q5-1.),gap=ss(th,th+.09,gr)*ss(3.,14.,d)*min(1.,q5)*(.22+.78*light);
return out9(ink9(pic(v),1.13-.5*clamp(k-.78,0.,.4)),b*clamp(k+.05,0.,1.)*(1.-.95*gap));}`,
  wsoak: WD + `vec4 fx(vec2 u){at9(u);float wet=ss(.3,.8,n(230.,1.))*q5,big=n(90.,2.)-.5,tg=clamp((fbm(S/30.+seed+q3*3.1)-.5)*1.7,-.6,.6);
float b=edge9(u,8.,(tg*(5.+9.*min(wet,1.4))+big*(3.+5.*wet))*q1),d=D9(u)+tg*8.*q1;
float d2=D9(u)+4.*wet+clamp((fbm(S/36.+seed+5.+q3*3.1)-.5)*1.7,-.7,.7)*(9.+26.*wet)*q1+big*10.*wet;
float veil=ss(-8.,6.,d2)*(.10+.22*min(wet,1.6))*(1.-b),line=exp(-pow(d2/3.2,2.))*.14*wet*(1.-b),pool=exp(-pow((d-4.)/7.,2.));
float k=.95+.2*(n(330.,3.)-.5)+.10*pool-.09*(w9(6.,4.)-.5)-.06*ss(.5,.8,n(60.,5.));vec3 c=pic(u);float a=b*clamp(k+.04,0.,1.),z=min(1.,veil+line);
vec3 x=ink9(c,1.16-.42*clamp(k-.66,0.,.6));return out9(mix(c,x,a/max(.001,a+z*(1.-a))),a+z*(1.-a));}`,
  whand: WD + `vec4 fx(vec2 u){at9(u);vec2 w=(vec2(n(210.,1.),n(210.,2.))-.5)*13.*q1+(vec2(m9(70.,3.),m9(70.,4.))-.5)*7.*q1;vec2 v=u+T(w);float d=D9(v);
vec2 X=rot(S,-.62);X+=vec2(n(300.,5.)-.5,n(340.,6.)-.5)*vec2(30.,46.);float Y=X.y/62.,k0=floor(Y),f=Y-k0,lap=exp(-pow(min(f,1.-f)*62./4.5,2.));vec2 sd=vec2(seed+q3*7.,seed);
float hair=.62*vn(X/vec2(380.,2.6)+sd)+.38*vn(X/vec2(230.,6.)+sd+40.);float dry=ss(.60,.92,n(260.,7.)*1.02+.16*exp(-max(d,0.)/16.)+.12*(q5-1.))*min(1.,q5);
float th=.70-.17*dry,sl=ss(th,th+.09,hair*.82+.18*vn(X/vec2(60.,4.)+sd+9.))*ss(0.,.25,dry);
float b=edge9(v,6.,((n(130.,8.)-.45)*9.+(hair-.5)*3.)*q1),rim=exp(-pow((d-3.)/5.,2.))*(.4+.6*n(90.,9.)),k=.86+(h1(vec2(k0,seed))-.5)*.1+.1*lap+.16*(hair-.5)+.13*rim;
return out9(ink9(pic(v),1.15-.46*clamp(k-.68,0.,.6)),b*clamp(k+.1,0.,1.)*(1.-.92*sl));}`,
  wpaint: WD + CELL + `float cov(vec2 u,out float ag){at9(u);vec2 w=vec2(n(40.,1.),n(40.,2.))-.5;ag=n(300.,3.);float d=D9(u),e=exp(-max(d,0.)/26.)*(.6+.4*q1);vec3 a=cel((S+w*34.)/46.),b=cel((S+w*17.)/15.+7.);
float q=(q5-1.)*.13,h=ss(.90,.925,ag*.64+a.z*.34+.20*e+q)+ss(.86,.885,ag*.52+b.z*.36+.30*e+q);h=max(h,ss(.05,.015,a.y-a.x)*ss(.46,.68,ag+q)*.6);
vec2 z=rot(S,.3+.25*(h1(vec2(floor(S.y/260.),seed))-.5));float s=ss(.89,.94,vn(z/vec2(260.,3.2)+seed*2.))*ss(.42,.62,n(24.,4.))*ss(.5,.7,vn(z/vec2(330.,60.)+seed));h=max(h,s*.95*min(q5,1.));
return edge9(u,2.6,(m9(34.,5.)-.5)*4.*q1)*(1.-clamp(h*min(1.,q5*1.6),0.,1.));}
vec4 fx(vec2 u){float ag,x;float c=cov(u,ag),l=cov(u-T(vec2(2.6)),x),s=cov(u-T(vec2(5.,6.)),x);at9(u);float hi=clamp((c-l)*.9,-1.,1.);vec3 p=pic(u);
float tn=.95+.2*(n(420.,6.)-.5)+.09*(w9(5.,7.)-.5)-.06*(n(90.,8.)-.5),fd=.07*ss(.35,.8,n(500.,9.));p=mix(p*tn,vec3(.93,.90,.84),fd)+max(hi,0.)*.26-max(-hi,0.)*.12;
float sh=clamp(s-c,0.,1.)*.34*q7;vec4 r=out9(clamp(p,0.,1.),c);if(el>.5)r.a+=sh*(1.-r.a);else r.rgb*=1.-sh;return r;}`,
  wcopy: WD + `float ln(vec2 u){vec4 s=un(u);return q8<-.5?s.a*ss(.66,.10,lum(s.rgb)):s.a;}
vec4 fx(vec2 u){at9(u);vec2 w=(vec2(m9(9.,1.),m9(9.,2.))-.5)*4.*q1;vec2 v=u+T(w);float d=D9(v),ag=n(260.,3.),fn=(w9(2.6,4.)-.5)*1.5+(w9(1.7,5.)-.5)*1.1;float sf9=0.;if(q8<-.5){sf9=ln(v)*2.;for(int i=0;i<4;i++){float a=float(i)*1.571;sf9+=ln(v+T(vec2(cos(a),sin(a))*3.));}sf9/=6.;}else sf9=near9(v,4.5);
float hol=ss(8.,44.,d)*(.20+.62*ss(.36,.8,ag))*q5+.14*(vn(vec2(S.y/60.,seed+q3))-.5)*2.*ss(4.,20.,d);
float x=q8<-.5?sf9*.94-.02+fn*.46+.05*(ag-.5)*q5-hol*0.:sf9-hol*.62+fn*.24-(m9(9.,6.)-.5)*.34*min(q5,1.5),m=ss(.40,.52,x);
float o=0.;if(q8>-.5){vec2 g=S/52.+q3*vec2(3.7,5.3);for(int i=0;i<2;i++){vec2 c=floor(g),h=h2(c+seed+float(i)*9.);float r=.012+.05*pow(h1(c+seed+4.),5.);vec2 q=fract(g)-.15-h*.7;o=max(o,step(.62,h1(c+seed+1.3))*ss(r+.012,r,length(q*vec2(1.,1.15))));g=g*2.3+11.;}o*=ss(-104.,-30.,d)*(1.-m)*min(q5,1.6);}
vec3 c=q7>.5?pic(v):c0;c*=.97+.10*fn;/* a photo is copied onto paper */if(q8<-.5&&el>.5){float b=edge9(v,3.,0.);return vec4(mix(c2*(.97+.06*fbm(P/7.)),c,m)*b,b);}return out9(c,max(m,o*.92));}`,
  wscreen: WD + `vec3 oth(vec3 c){float a=max(c.r,max(c.g,c.b)),b=min(c.r,min(c.g,c.b)),d=a-b;if(d<.10)return vec3(1.,.69,.22);float h=a==c.r?mod((c.g-c.b)/d,6.):a==c.g?(c.b-c.r)/d+2.:(c.r-c.g)/d+4.;h=h<.7?h+.55:h>5.?h+1.3-6.:h>3.?h-.52:h-.6;h=mod(h,6.);float s=min(.80,d/max(a,.01)*.72+.04),cool=step(1.6,h)*step(h,4.6),v=max(a,mix(1.,.77,cool));s*=mix(1.,.72,cool);vec3 k=clamp(abs(mod(h+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);return v*mix(vec3(1.),k,s);}
vec4 fx(vec2 u){at9(u);vec2 W=(bx.zw-bx.xy)/q0*1.7;float e=(m9(14.,1.)-.5)*5.*q1,g=ss(.2,.8,fb3(S/4.6+seed+q3*vec2(9.1,4.7))),g2=ss(.2,.8,fb3(S/4.6+seed+50.+q3*vec2(3.1,8.7))),y=clamp(S.y/W.y,0.,1.);
vec2 sh=T(vec2(15.,12.)*q2);vec3 c=pic(u),k=q7>.5?c2:q8<-.5?mix(pic(u-sh)*1.1+.06,vec3(1.,.72,.34),.38):oth(pic(u-sh));float a2=edge9(u-sh,2.6,e)*ss(-.1,.1,1.04-.1*n(200.,2.)-g2);
float de=1.08-.78*q5*ss(.30,1.12,y)-.14*(n(240.,3.)-.5)*q5,a1=edge9(u,2.6,e)*ss(-.1,.1,de-g)*.98;
float a=a1+a2*(1.-a1);vec3 r=(c*1.03*a1+k*a2*(1.-a1))/max(a,.001);if(el>.5)return vec4(clamp(r,0.,1.)*a,a);return vec4(mix(vec3(.95,.93,.87),r,a),1.);}`,
  wtype: WD + `vec4 fx(vec2 u){at9(u);vec4 z=texture(TB,u);vec2 q=(z.gb-.5)*vec2(4.,20.)*q1*step(.5,z.a);if(el<.5)q=vec2(0);vec2 v=u+T(q+(vec2(m9(20.,1.),m9(20.,2.))-.5)*4.*q1);
float p=mix(.86,.62+.42*z.r,step(.5,z.a)*step(.5,el))+.30*(n(150.,3.)-.5);p=mix(1.,p,min(q5,1.7));float d=D9(v);float cl=(.5+.5*sin((S.x+S.y*.12)*1.208+3.*vn(S/60.+seed)))*(.5+.5*sin((S.y-S.x*.1)*1.208+3.*vn(S/60.+seed+20.)));
float b=edge9(v,3.6,(p-.7)*8.+(w9(5.,4.)-.5)*3.*q1),k=clamp(.52+.56*p,0.,1.05)+.12*exp(-pow((d-4.)/5.,2.)),gr=.34*(1.-cl)+.95*m9(9.,5.),gp=ss(.54+.42*p,.82+.42*p,gr)*ss(0.,9.,d)*min(1.,q5);
float gh=A(v+T(vec2(-7.,3.))).a*(1.-b)*.10*ss(.72,.86,p);float a=b*clamp(k,0.,1.)*(1.-.88*gp);return out9(ink9(pic(v),1.12-.14*k),a+gh*(1.-a));}`,
};
/* one number for every letter or piece: how hard it was struck and how far it sits from its place */
let lab = null; const was9 = new WeakMap();
function pieces(F, seed) {
  const o = was9.get(F); if (o && o.seed === seed) return o.c; const { w, h, a } = F, L = new Int32Array(w * h), Q = new Int32Array(w * h); let n = 0; const list = [];
  for (let i = 0; i < a.length; i++) { if (L[i] || a[i] < 110) continue; n++; let e = 0, s = 0, x0 = w, x1 = 0; Q[e++] = i; L[i] = n; while (s < e) { const j = Q[s++], x = j % w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (x > 0 && !L[j - 1] && a[j - 1] >= 110) { L[j - 1] = n; Q[e++] = j - 1; } if (x < w - 1 && !L[j + 1] && a[j + 1] >= 110) { L[j + 1] = n; Q[e++] = j + 1; } if (j >= w && !L[j - w] && a[j - w] >= 110) { L[j - w] = n; Q[e++] = j - w; } if (j < w * h - w && !L[j + w] && a[j + w] >= 110) { L[j + w] = n; Q[e++] = j + w; } } list.push([x0, x1, n]); }
  /* a dot or a sign above a letter goes with the letter */ const to = new Int32Array(n + 1).map((_, i) => i); for (const [x0, x1, i] of list) { let best = 0, m = 0; for (const [a0, a1, k] of list) if (k !== i && a1 - a0 > x1 - x0) { const v = Math.min(x1, a1) - Math.max(x0, a0) + 1; if (v > (x1 - x0 + 1) * 0.55 && v > m) { m = v; best = k; } } if (best) to[i] = best; }
  /* the number goes on to the places around it */ let e = 0, s = 0; for (let i = 0; i < L.length; i++) if (L[i]) Q[e++] = i; while (s < e) { const j = Q[s++], x = j % w, v = L[j]; if (x > 0 && !L[j - 1]) { L[j - 1] = v; Q[e++] = j - 1; } if (x < w - 1 && !L[j + 1]) { L[j + 1] = v; Q[e++] = j + 1; } if (j >= w && !L[j - w]) { L[j - w] = v; Q[e++] = j - w; } if (j < w * h - w && !L[j + w]) { L[j + w] = v; Q[e++] = j + w; } }
  const c = lab || (lab = document.createElement('canvas')); c.width = w; c.height = h; const g = c.getContext('2d'), I = g.createImageData(w, h), D = new Uint32Array(I.data.buffer), rnd = (i, k) => { const x = Math.sin(i * 127.1 + seed * 31.7 + k * 74.7) * 43758.5453; return Math.floor((x - Math.floor(x)) * 255); }, C = new Uint32Array(n + 1); for (let i = 1; i <= n; i++) { let r = i; for (let k = 0; k < 5; k++) r = to[r]; const x = list.findIndex((q) => q[2] === r) + 1; C[i] = (255 << 24) | (rnd(x, 3) << 16) | (rnd(x, 2) << 8) | rnd(x, 1); }
  for (let i = 0; i < L.length; i++) D[i] = C[L[i]]; g.putImageData(I, 0, 0); const cp = document.createElement('canvas'); cp.width = w; cp.height = h; cp.getContext('2d').drawImage(c, 0, 0); was9.set(F, { seed, c: cp }); return cp;
}
/** the looks as effects */
export function worn9(N) {
  const run = runner(N), { rgb3 } = N, step = (c) => (c.f.mv > 0 ? Math.floor(c.t * c.f.mv + 1e-4) % 97 : 0), Z = ['z', 'Size', 'rng', 0.3, 3, 0.01, 1, '×'], E = ['ed', 'Edge', 'rng', 0, 2.5, 0.01, 1], W = ['wn', 'Worn', 'rng', 0, 2, 0.01, 1], V = ['mv', 'Movement', 'rng', 0, 12, 1, 0, '/s'], D = ['sd', 'Another pattern', 'rng', 1, 60, 1, 3], B = (c = '#efe7d6') => ['bk', 'Behind it (whole picture)', 'col', c], std = (more = []) => [E, W, Z, ...more, V, D, B()], u9 = (c, o) => ({ q1: c.f.ed, q5: c.f.wn, q3: step(c), ...o });
  const M = (n, sh, p, u) => ({ n, b: 'source-over', replace: true, edge: 1, worn: 1, p, run: run(sh, 0, (c) => u9(c, u && u(c)), sh === 'wtype' ? (c, F) => pieces(F, c.f.sd) : null) });
  return {
    wprint: M('Printed', 'wprint', std()), wpaint: M('Old paint', 'wpaint', std([['sh', 'Shadow', 'rng', 0, 2, 0.01, 1]]), (c) => ({ q7: c.f.sh })),
    wcopy: M('Photocopy', 'wcopy', [['own', 'Colour', 'sel', { i: 'Black, or the ink below', o: 'Its own colours' }, 'i'], ['col', 'Ink', 'col', '#1c1b1d'], ...std()], (c) => ({ c0: rgb3(c.f.col), q7: c.f.own === 'o' ? 1 : 0, q8: c.photo ? -1 : 0 })),
    wscreen: M('Screen print', 'wscreen', [['c2', 'Second colour', 'colopt', null], ['of', 'Out of place', 'rng', 0, 3, 0.01, 1], ...std().slice(0, -1)], (c) => ({ q2: c.f.of, q8: c.photo ? -1 : 0, q7: c.f.c2 ? 1 : 0, c2: rgb3(c.f.c2 || '#ffb038') })),
    whand: M('Inked by hand', 'whand', std()), wtype: M('Typewriter', 'wtype', std()), wsoak: M('Soaked ink', 'wsoak', std()),
  };
}
Object.assign(REACH, { wprint: 6, wsoak: 30, whand: 12, wpaint: 9, wcopy: 64, wscreen: 34, wtype: 14 });
