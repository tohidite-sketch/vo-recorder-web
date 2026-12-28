// The drawing library: transitions, effect layers, highlights, callouts, hand-drawn marks, atmosphere, shapes, characters, lights,
// rough edges and cut-outs. Carried over from Depth Cut 1 so that every project looks the same here. Built by tools/pack.mjs.
/* eslint-disable */
import { MKN, cleanMk, drawMarkup, mkHalf } from './marks.js';
import { plan as moPlan, planOpen as moOpen, mid as moMid } from './morph.js';
import { shade as glShade, rgb3 } from '../render/gl.js';
import { live, need as needLive } from '../render/live9.js';
import { more } from '../render/fxmore.js';
import { draw9, behind9, reach9, HL9 } from '../render/hl9.js';
import { edges9, edgeReach } from '../render/edge9.js';
import { FONTS, FONTMAP, ensureFont, nearW, onFonts, fontsFor } from './fonts.js';
import { P, K, W, H, FW, FH, playhead, playing, exporting, draftQ, liteQ, audio, hasFilter, boxes, focal, isL, isN, isO, elById, kids, starts, homeIdx, elHalf, keySrc, elGeom, elBox, inout, drawEl, paintBody, screenPic, evalCam, evalEl, camMat, assets, EDIT, mark, say, canvasSize, isLit, total, placeOf } from './env.js';
let bA = document.createElement('canvas'), bB = document.createElement('canvas'), tmpC = document.createElement('canvas');
const solo = new Set(), reportErr = (e) => console.warn(e), rigRest = (e) => !playing && !exporting && EDIT === e.id && e.rig && e.rig.mode === 'place';
let $=s=>document.querySelector(s);
let clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let r1=v=>Math.round(v*100)/100;
let r3=v=>Math.round(v*1000)/1000;
let uidN=0;
let uid=p=>p+(++uidN)+Math.random().toString(36).slice(2,5);
let E={io:x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,o3:x=>1-Math.pow(1-x,3),expo:x=>x>=1?1:1-Math.pow(2,-10*x),back:x=>{x=clamp(x,0,1);const c=1.70158;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)}};
let grainC=[0,1,2,3].map(f=>{const c=document.createElement('canvas');c.width=c.height=160;const g=c.getContext('2d'),d=g.createImageData(160,160);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0);return c});
function ease(type,str,u){u=clamp(u,0,1);str=clamp(+str||0,0,1);const p=1+str*5;
 if(type==='linear')return u;if(type==='in')return Math.pow(u,p);if(type==='out')return 1-Math.pow(1-u,p);
 if(type==='back'){const c=.4+str*3;return 1+(c+1)*Math.pow(u-1,3)+c*Math.pow(u-1,2)}
 if(type==='spring'){if(u>=1)return 1;return 1-Math.exp(-(3+6*str)*u)*Math.cos((7+10*str)*u)*(1-u)}
 return u<.5?.5*Math.pow(2*u,p):1-.5*Math.pow(2-2*u,p)}
let mp=(M,x,y)=>[M[0]*x+M[2]*y+M[4],M[1]*x+M[3]*y+M[5]];
function hash(n){const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)}
let keyCache=new Map();
let hex2rgb=h=>{const n=parseInt(String(h).slice(1),16)||0;return[n>>16,n>>8&255,n&255]};
function drawOverlay(g,c,sh,t){const w=W(),h=H();
 if(sh.overlay.rain){g.save();g.fillStyle='rgba(20,30,50,.16)';g.fillRect(0,0,w,h);g.strokeStyle='rgba(215,228,255,.32)';g.lineWidth=2;g.beginPath();
  for(let n=0,nn=draftQ?60:160;n<nn;n++){const sp=.7+hash(n*3.1)*.6,px=(hash(n)*w*1.2+t*120*sp)%(w*1.2)-w*.1,py=(hash(n*7.7)*h+t*1500*sp)%(h+80)-40;g.moveTo(px,py);g.lineTo(px-10*sp,py+48*sp)}g.stroke();g.restore()}
 if(sh.overlay.vignette){const vg=g.createRadialGradient(w/2,h/2,h*.35,w/2,h/2,h*.95);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=vg;g.fillRect(0,0,w,h)}
 if(sh.overlay.grain)grainDraw(g,c,t,.2)}
function lf(it){if(it.font){ensureFont(it.font,FONTMAP[it.font]?FONTMAP[it.font].w.slice(-1)[0]:700,false);return `"${it.font}",Montserrat,Archivo,sans-serif`}return 'Montserrat,Archivo,sans-serif'}
function mkTx(){return{font:'Montserrat',weight:900,italic:false,track:0,lh:1.05,align:'center',tcase:'none',fill:'solid',c2:'#ff8a00',ang:90,stroke:0,strokeC:'#000000',shadow:false,shC:'#000000',shB:14,shX:0,shY:6,ext:0,extC:'#7a5200',extA:45,box:false,boxC:'#111111',boxPad:.35,boxR:.25,boxA:.92,hi:'#ffd21f',curve:0,anim:'none',adur:.5,stag:.06,rgb:0,hud:false,acc:false,accC:'#f2b705',bubble:false,glass:false,boxS:0,boxSC:'#000000'}}
let TXANIM={none:'None',bounce:'Pop / bounce letters',pop:'Pop per word',slide:'Slide in per word',wipe:'Wipe in',blur:'Blur / fade in',track:'Tracking expand',wave:'Wave / wiggle',drop:'Drop letters',slam:'Slam',hilite:'Active word colour (Hormozi)',hlword:'Active word box',karaoke:'Karaoke fill',flicker:'Neon flicker on',glitch:'Glitch in',type:'Typewriter',word:'Word by word',fadeup:'Fade up per line',count:'Number count-up',sweep:'Highlight sweep'};
let bounceOut=x=>{x=clamp(x,0,1);const n=7.5625,d=2.75;if(x<1/d)return n*x*x;if(x<2/d){x-=1.5/d;return n*x*x+.75}if(x<2.5/d){x-=2.25/d;return n*x*x+.9375}x-=2.625/d;return n*x*x+.984375};
let TXCASE={none:'As typed',upper:'UPPERCASE',lower:'lowercase',title:'Title Case'};
let txCache=new Map(),holC=null;
function countText(txt,q){const m=txt.match(/\d[\d,]*(\.\d+)?/);if(!m)return txt;const raw=m[0],dec=m[1]?m[1].length-1:0,n=parseFloat(raw.replace(/,/g,'')),v=n*E.o3(clamp(q,0,1));
 let out;if(raw.includes(',')){out=v.toLocaleString(/\d,\d\d,\d{3}/.test(raw)?'en-IN':'en-US',{minimumFractionDigits:dec,maximumFractionDigits:dec})}else out=v.toFixed(dec);return txt.slice(0,m.index)+out+txt.slice(m.index+raw.length)}
onFonts(()=>{txCache.clear();mark()});
function txFont(el){const x=el.tx||mkTx();return `${x.italic?'italic ':''}${nearW(x.font,x.weight)} ${el.size}px "${x.font}",Montserrat,sans-serif`}
/* *starred* words can have a typeface of their own */
function hiFont(el){const x=el.tx;return x&&x.hiF?`${x.hiI?'italic ':''}${nearW(x.hiF,x.hiW||400)} ${Math.round(el.size*(+x.hiZ||1))}px "${x.hiF}",Montserrat,sans-serif`:''}
function txLayout(el,tt){const x=el.tx||mkTx();let txt=String(el.text||'');if(x.anim==='count')txt=countText(txt,tt/Math.max(.1,(+x.adur||.5)*2.4));
 const font=txFont(el),fontH=hiFont(el),key=[font,fontH,x.ul,x.track,x.lh,x.align,x.tcase,x.curve,x.box?x.boxPad:0,x.ext,x.extA,x.stroke,txt].join('|');if(txCache.has(key))return txCache.get(key);if(txCache.size>300)txCache.clear();
 ensureFont(x.font,nearW(x.font,x.weight),x.italic,txt);if(fontH)ensureFont(x.hiF,nearW(x.hiF,x.hiW||400),x.hiI,txt);const sz=el.size,tr=(+x.track||0)*sz/100,m=measure;m.font=font;
 const lines=[];let wi=0,ci=0,hi=false;
 txt.split('\n').forEach(line=>{let s='';const flags=[];for(const ch of line){if(ch==='*'){hi=!hi;continue}s+=ch;flags.push(hi)}
  if(x.tcase==='upper')s=s.toUpperCase();else if(x.tcase==='lower')s=s.toLowerCase();else if(x.tcase==='title')s=s.replace(/(^|\s)(\S)/g,(a,b,c)=>b+c.toUpperCase());
  const cx=/[\u0900-\u0DFF\u0E00-\u0E7F\u0600-\u06FF]/.test(s),chars=cx?(s.match(/\s+|\S+/g)||[]):[...s],out=[];let pre='',base=0,was=false,prevSp=true,fi=0;if(fontH)m.font=font;chars.forEach((c,i)=>{const f0=fi;fi+=c.length;if(fontH){const now=!!flags[cx?f0:i];if(now!==was){base+=m.measureText(pre).width;pre='';was=now;m.font=now?fontH:font}}const x0=base+m.measureText(pre).width+i*tr;pre+=c;const w=m.measureText(c).width,sp=/\s/.test(c);if(!sp&&prevSp&&out.length)wi++;prevSp=sp;out.push({c,x:x0,w,hi:!!flags[cx?f0:i],wi,sp,ci:sp?ci:ci++})});
  const lw=chars.length?(fontH?base+m.measureText(pre).width:m.measureText(chars.join('')).width)+(chars.length-1)*tr:0;if(fontH)m.font=font;lines.push({ch:out,w:lw});if(out.length)wi++});
 const lh=sz*(+x.lh||1.1),n=lines.length,bw=Math.max(1,...lines.map(l=>l.w)),bh=n*lh;
 lines.forEach((l,j)=>{l.y=-bh/2+lh*(j+.5);l.x0=x.align==='left'?-bw/2:x.align==='right'?bw/2-l.w:-l.w/2;l.j=j});
 const A=(+x.curve||0)/100*Math.PI,cu=Math.abs(A)>.01?bw/2/Math.max(.01,Math.abs(A))*(1-Math.cos(Math.min(Math.PI,Math.abs(A)))):0,pad=x.box?(+x.boxPad||0)*sz:0,ex=(+x.ext||0);
 const words={};lines.forEach(l=>l.ch.forEach(c=>{if(c.sp)return;const w=words[c.wi]||(words[c.wi]={x0:1e9,x1:-1e9,y:l.y});w.x0=Math.min(w.x0,l.x0+c.x);w.x1=Math.max(w.x1,l.x0+c.x+c.w)}));
 const under=+x.ul>0?sz*(.16+ +x.ul)*2:0,L={lines,bw,bh,lh,font,fontH,tr,words,nw:wi,nc:ci,cu,hw:bw/2+pad+ex*.8+(+x.stroke||0)+sz*.08,hh:bh/2+Math.max(pad,under/2)+ex*.8+cu/2+(+x.stroke||0),A,R:Math.abs(A)>.01?bw/2/Math.abs(A):0,txt};txCache.set(key,L);return L}
function txShadow(g,x,dK,on){if(on){g.shadowColor=x.shC;g.shadowBlur=(+x.shB||0)*dK;g.shadowOffsetX=(+x.shX||0)*dK;g.shadowOffsetY=(+x.shY||0)*dK}else{g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetX=0;g.shadowOffsetY=0}}
function drawTx(g,el,tt,sc){const x=el.tx||mkTx(),L=txLayout(el,tt);if(!L)return;const sz=el.size,an=x.anim,ad=Math.max(.05,+x.adur||.5),st=Math.max(0,+x.stag||0),qb=an==='none'?1:clamp(tt/ad,0,1),dK=K*(sc||1);
 g.save();g.font=L.font;g.textAlign='left';g.textBaseline='middle';
 const anyHi=L.lines.some(l=>l.ch.some(c=>c.hi)),whole=an==='none'||an==='wipe'||an==='blur'||an==='count'||an==='slam'||an==='track'||an==='wave'||an==='hlword'||an==='karaoke'||an==='flicker'||an==='glitch'||an==='hilite';
 const cw=el.capw,wAt=(i,s)=>cw?(cw[Math.min(i,cw.length-1)]||[0])[0]:i*s,act=an==='hilite'||an==='hlword'?(cw?capWord(cw,tt,L.nw):Math.min(L.nw-1,Math.floor(tt/ad))):-1,aw=cw?wAt(Math.max(0,act),0):act*ad,kc=an==='karaoke'?(cw?capChars(L,cw,tt):tt/(ad*Math.max(1,L.nw))*L.nc):-1,gf=Math.floor(tt*30);
 if(an==='flicker'&&tt<ad)g.globalAlpha*=rnd(gf+3)>.42?1:.12;
 if(an==='glitch'&&tt<ad){g.globalAlpha*=Math.min(1,tt/ad*4);g.translate((rnd(gf)-.5)*sz*.14,(rnd(gf+7)-.5)*sz*.05)}
 const rgbD=an==='glitch'&&tt<ad?sz*(.05+rnd(gf+2)*.1):(+x.rgb||0);
 if(an==='slam'){const q=clamp(tt/ad,0,1),k=2.6-1.6*q*q;g.globalAlpha*=Math.min(1,q*3);if(tt>ad&&tt<ad+.3){const f=1-(tt-ad)/.3;g.translate(Math.sin(tt*90)*sz*.05*f,Math.cos(tt*77)*sz*.035*f)}g.scale(k,k)}
 if(an==='track'||an==='wave')g.globalAlpha*=E.o3(qb);
 if(an==='blur'){g.globalAlpha*=E.o3(qb);if(hasFilter&&qb<1)g.filter=`blur(${((1-E.o3(qb))*sz*.22*dK).toFixed(1)}px)`}
 if(an==='wipe'){const p=E.io(qb),x0=-L.hw-4;g.beginPath();g.rect(x0,-L.hh-sz,(2*L.hw+8)*p,2*L.hh+2*sz);g.clip()}
 if(x.box){const pad=(+x.boxPad||0)*sz,bwid=L.bw+2*pad,bhei=L.bh+2*pad*.8,r=Math.min(bhei/2,(+x.boxR||0)*bhei),ba=whole?1:E.o3(clamp(tt/(ad*.6),0,1));
  const shp=()=>{if(x.boxL&&!x.bubble&&L.lines.length>1){const lp=pad*.62,h2=L.lh/2+lp;L.lines.forEach(l=>{if(l.w>0)rrA(g,l.x0-pad,l.y-h2,l.w+2*pad,2*h2,Math.min(h2,(+x.boxR||0)*2*h2))});return}rr(g,-bwid/2,-bhei/2,bwid,bhei,r);if(x.bubble){g.moveTo(-bwid*.22,bhei/2-1);g.lineTo(-bwid*.34,bhei/2+sz*.7);g.lineTo(-bwid*.04,bhei/2-1);g.closePath()}};
  g.save();if(!whole)g.scale(.85+.15*ba,1);
  if(x.glass&&hasFilter){const cv2=g.canvas,tp=fxTmp(15,cv2.width,cv2.height);tp.getContext('2d').drawImage(cv2,0,0);g.save();g.beginPath();shp();g.clip();g.setTransform(1,0,0,1,0,0);g.filter=`blur(${Math.max(2,sz*.3*dK).toFixed(1)}px)`;g.globalAlpha*=ba;g.drawImage(tp,0,0);g.restore()}
  const ga0=g.globalAlpha;g.globalAlpha*=clamp(+x.boxA,0,1)*ba;g.fillStyle=x.boxC;g.beginPath();shp();g.fill();
  if(+x.boxS>0){g.globalAlpha=Math.min(1,ga0*ba*(x.glass?.45:1));g.lineWidth=+x.boxS*2;g.lineJoin='round';g.strokeStyle=x.boxSC;g.beginPath();shp();g.stroke();if(x.bubble&&!x.glass){g.globalAlpha=1*ba;g.fillStyle=x.boxC;g.beginPath();shp();g.fill()}}
  if(x.acc){g.globalAlpha=ba;g.fillStyle=x.accC;g.fillRect(-bwid/2,-bhei/2,Math.max(4,sz*.14),bhei)}
  g.restore()}
 if(x.hud){const pd=sz*.45,hx=L.bw/2+pd,hy=L.bh/2+pd*.7,cl=Math.min(hx,hy)*.5,lw=Math.max(2,sz*.05);g.save();g.strokeStyle=x.hi;g.lineWidth=lw;g.lineCap='square';g.globalAlpha*=whole?1:E.o3(qb);
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b])=>{g.beginPath();g.moveTo(a*hx,b*hy+(-b)*cl);g.lineTo(a*hx,b*hy);g.lineTo(a*hx+(-a)*cl,b*hy);g.stroke()});
  g.globalAlpha*=.35;g.lineWidth=Math.max(1,lw*.3);g.beginPath();g.moveTo(-hx,hy+lw*3);g.lineTo(hx*.2,hy+lw*3);g.stroke();g.restore()}
 if(an==='hlword'&&act>=0){const w=L.words[act];if(w){const q=clamp((tt-aw)/Math.min(.14,ad),0,1),pw=sz*.18;g.save();g.fillStyle=x.hi;g.globalAlpha*=.95;const cx=(w.x0+w.x1)/2,ww=(w.x1-w.x0+2*pw)*(.85+.15*E.o3(q));rr(g,cx-ww/2,w.y-sz*.58,ww,sz*1.16,sz*.18);g.fill();g.restore()}}
 if(+x.ul>0){const q=an==='none'?1:E.io(clamp((tt-.08)/Math.max(.35,ad),0,1)),uw=(x.ulS?.26:1)*L.bw*q,ux=x.align==='left'?-L.bw/2:x.align==='right'?L.bw/2-uw:-uw/2;if(q>0){g.save();g.fillStyle=x.ulC||x.accC;g.fillRect(ux,L.bh/2+sz*.12,uw,sz*x.ul);g.restore()}}
 let fillS=el.color;if(x.fill==='grad'){const a=(+x.ang||0)*Math.PI/180,dx=Math.cos(a),dy=Math.sin(a),hl=Math.abs(L.bw/2*dx)+Math.abs(L.bh/2*dy)+1,gr=g.createLinearGradient(-dx*hl,-dy*hl,dx*hl,dy*hl);gr.addColorStop(0,el.color);gr.addColorStop(1,x.c2);fillS=gr}
 const place=(l,c)=>{let px=l.x0+c.x+c.w/2,py=l.y,rot=0;if(L.R){const th=px/L.R,s=L.A>0?1:-1;py=l.y+s*(L.R*(1-Math.cos(th))-L.cu/2);px=L.R*Math.sin(th);rot=s*th}
  let al=1,k=1,dy=0,kx=null,dx=0,rr=0;
  if(an==='track'){const f=.55+.45*E.o3(qb);px*=f}
  else if(an==='bounce'){const q=clamp((tt-c.ci*Math.max(.02,st))/ad,0,1);k=q<=0?0:1-Math.cos(q*Math.PI*2.5)*Math.exp(-4*q);al=q>0?1:0;dy=-Math.abs(Math.sin(q*Math.PI*2))*(1-q)*sz*.22;kx=[px,py]}
  else if(an==='slide'){const q=clamp((tt-wAt(c.wi,Math.max(.04,st*3)))/ad,0,1);al=E.o3(q);dx=(1-E.o3(q))*sz*1.6}
  else if(an==='drop'){const q=clamp((tt-c.ci*Math.max(.02,st))/ad,0,1);al=q>0?Math.min(1,q*5):0;dy=-(1-bounceOut(q))*sz*1.6}
  else if(an==='wave'){const ph=tt*5-c.ci*.55;dy=Math.sin(ph)*sz*.09;rr=Math.sin(ph+1.2)*.07}
  else if(an==='hilite'){al=c.wi<=act?1:0;if(c.wi===act){const w=L.words[c.wi],q=clamp((tt-aw)/Math.min(.16,ad),0,1);k=1+.14*E.back(q);if(w)kx=[(w.x0+w.x1)/2,l.y]}}
  else if(an==='type')al=tt>=c.ci*Math.max(.02,st)?1:0;
  else if(an==='word'){const q=clamp((tt-wAt(c.wi,Math.max(.04,st*3)))/ad,0,1);al=E.o3(q);dy=(1-E.o3(q))*sz*.35}
  else if(an==='pop'){const q=clamp((tt-wAt(c.wi,Math.max(.04,st*2.5)))/ad,0,1);k=q>0?E.back(q):0;al=q>0?1:0;const w=L.words[c.wi];if(w)kx=[(w.x0+w.x1)/2,l.y]}
  else if(an==='fadeup'){const q=clamp((tt-l.j*Math.max(.05,st*4))/ad,0,1);al=E.o3(q);dy=(1-E.o3(q))*sz*.6}
  return{px:px+dx,py:py+dy,rot:rot+rr,al,k,kx}};
 const each=fn=>L.lines.forEach(l=>l.ch.forEach(c=>{if(c.sp)return;const p=place(l,c);if(p.al<=0||p.k<=0)return;g.save();g.globalAlpha*=p.al;if(p.kx&&p.k!==1){g.translate(p.kx[0],p.kx[1]);g.scale(p.k,p.k);g.translate(-p.kx[0],-p.kx[1])}g.translate(p.px,p.py);if(p.rot)g.rotate(p.rot);if(c.hi&&L.fontH)g.font=L.fontH;fn(c,p);g.restore()}));
 if(an==='sweep'){let ri=0;L.lines.forEach(l=>{let run=null;const runs=[];l.ch.forEach(c=>{const on=anyHi?c.hi:true;if(on&&(!c.sp||run)){if(!run){run={x0:l.x0+c.x,x1:l.x0+c.x+c.w};runs.push(run)}else run.x1=l.x0+c.x+c.w}else run=null});
  runs.forEach(r=>{const q=E.io(clamp((tt-(ri++)*Math.max(.05,st*4))/ad,0,1));if(q<=0)return;g.save();g.fillStyle=x.hi;g.globalAlpha*=.92;const pd=sz*.08;rr(g,r.x0-pd,l.y-sz*.5,(r.x1-r.x0+2*pd)*q,sz*1.0,sz*.08);g.fill();g.restore()})})}
 const ext=+x.ext||0;
 if(ext>0){const a=(+x.extA||45)*Math.PI/180,n=Math.min(40,Math.max(2,Math.ceil(ext/2))),dx=Math.cos(a),dy=Math.sin(a);txShadow(g,x,dK,x.shadow);
  each(c=>{g.fillStyle=x.extC;g.fillText(c.c,-c.w/2+dx*ext,dy*ext)});txShadow(g,x,dK,false);each(c=>{for(let i=n-1;i>=1;i--){const d=ext*i/n;g.fillStyle=x.extC;g.fillText(c.c,-c.w/2+dx*d,dy*d)}})}
 if(x.fill==='none'){const M=g.getTransform(),cw2=g.canvas.width,ch2=g.canvas.height,al=g.globalAlpha;if(!holC)holC=document.createElement('canvas');if(holC.width<cw2||holC.height<ch2){holC.width=Math.max(cw2,holC.width);holC.height=Math.max(ch2,holC.height)}const G0=g,q=holC.getContext('2d');q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,holC.width,holC.height);q.setTransform(M);q.font=L.font;q.textAlign='left';q.textBaseline='middle';q.lineJoin='round';q.lineWidth=Math.max(.5,+x.stroke||sz*.02)*2;q.strokeStyle=el.color;q.globalAlpha=1;g=q;each(c=>{if(!(c.hi&&an!=='sweep'))q.strokeText(c.c,-c.w/2,0)});q.globalCompositeOperation='destination-out';each(c=>{q.globalAlpha=1;if(!(c.hi&&an!=='sweep'))q.fillText(c.c,-c.w/2,0)});q.globalCompositeOperation='source-over';q.setTransform(1,0,0,1,0,0);g=G0;g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=al;g.drawImage(holC,0,0);g.restore()}
 else if(+x.stroke>0){g.lineJoin='round';g.lineWidth=(+x.stroke)*2;g.strokeStyle=x.strokeC;txShadow(g,x,dK,x.shadow&&!ext);each(c=>g.strokeText(c.c,-c.w/2,0));txShadow(g,x,dK,false)}
 txShadow(g,x,dK,x.shadow&&!ext&&!(+x.stroke>0));
 let gA=null;if(x.fill==='grad'){const a=(+x.ang||0)*Math.PI/180,dx=Math.cos(a),dy=Math.sin(a),hl=Math.abs(L.bw/2*dx)+Math.abs(L.bh/2*dy)+1;gA=[-dx*hl,-dy*hl,dx*hl,dy*hl]}
 if(rgbD>.3){txShadow(g,x,dK,false);each(c=>{g.fillStyle='#ff1f4b';g.fillText(c.c,-c.w/2-rgbD,0);g.fillStyle='#19f0ff';g.fillText(c.c,-c.w/2+rgbD,0)})}
 /* on a marked or boxed word the letters take black or white, whichever can be read */const inkOn=(an==='hlword'||an==='sweep')&&/^#[0-9a-f]{6}/i.test(x.hi)&&/^#[0-9a-f]{6}/i.test(el.color)?(()=>{const lu=h=>{const[a,b,c]=hex2rgb(h.slice(0,7)).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*a+.7152*b+.0722*c},ra=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05),H=lu(x.hi);return ra(H,lu(el.color))>=3?null:ra(H,1)>ra(H,.006)?'#ffffff':'#14110a'})():null,swept=inkOn&&an==='sweep'?(()=>{const M9=new Map();let ri=0;L.lines.forEach(l=>{let run=null;const runs=[];l.ch.forEach(c=>{const on=anyHi?c.hi:true;if(on&&(!c.sp||run)){if(!run){run={x0:l.x0+c.x,x1:0,cs:[]};runs.push(run)}run.x1=l.x0+c.x+c.w;run.cs.push([c,l.x0+c.x+c.w/2])}else run=null});runs.forEach(r=>{const q=E.io(clamp((tt-(ri++)*Math.max(.05,st*4))/ad,0,1)),X9=r.x0+(r.x1-r.x0)*q;r.cs.forEach(([c,m])=>{if(q>0&&m<=X9)M9.set(c,1)})})});return M9})():null;
 if(an==='flicker'&&x.fill!=='none'){const lit=!(tt<ad)||rnd(gf+3)>.42;if(lit){const g0=g.globalAlpha;for(const[b,a]of[[.95,.55],[.4,.7],[.14,.8]]){g.shadowColor=el.color;g.shadowBlur=sz*b*dK;g.globalAlpha=g0*a;each(c=>{g.fillStyle=el.color;g.fillText(c.c,-c.w/2,0)})}g.globalAlpha=g0;g.shadowColor='transparent';g.shadowBlur=0}}
 each((c,p)=>{const hiC=(c.hi&&an!=='sweep'&&an!=='karaoke')||(an==='hilite'&&c.wi===act)||(an==='karaoke'&&c.ci<kc);if(x.fill==='none'&&!hiC)return;const dark=inkOn&&(an==='hlword'?c.wi===act:swept&&swept.has(c));if(dark)g.fillStyle=inkOn;else if(hiC||!gA){g.fillStyle=hiC?x.hi:fillS}else{const co=Math.cos(-p.rot),si=Math.sin(-p.rot),tf=(X,Y)=>{const u=X-p.px,v=Y-p.py;return[u*co-v*si,u*si+v*co]},a0=tf(gA[0],gA[1]),a1=tf(gA[2],gA[3]),gr=g.createLinearGradient(a0[0],a0[1],a1[0],a1[1]);gr.addColorStop(0,el.color);gr.addColorStop(1,x.c2);g.fillStyle=gr}
  if(+x.fat>0){g.lineJoin='round';g.lineWidth=x.fat*sz*.11;g.strokeStyle=g.fillStyle;g.strokeText(c.c,-c.w/2,0)}
  g.fillText(c.c,-c.w/2,0)});
 txShadow(g,x,dK,false);g.restore()}
function drawItem(g,it,tt,X,Y,sc){
 const sz=it.size,alpha=tt>it.dur?clamp(1-(tt-it.dur)/.2,0,1):1;if(alpha<=0)return;
 g.save();g.globalAlpha*=alpha;g.translate(X,Y);g.textBaseline='middle';
 const chars=[...it.text];
 if(it.style==='pop'){
  g.font=`900 ${sz}px ${lf(it)}`;const ws=chars.map(c=>g.measureText(c).width),tw=ws.reduce((a,b)=>a+b,0);let x=-tw/2;
  chars.forEach((c,i)=>{const q=(tt-i*.13)/.25;const xc=x+ws[i]/2;x+=ws[i];if(q<=0)return;const k=E.back(q),n=xc/(tw/2);
   g.save();g.translate(xc,-sz*.35*(1-n*n));g.rotate(-n*.18);g.scale(k,k);g.textAlign='center';
   for(let d=7;d>=1;d--){g.fillStyle='#7a5200';g.fillText(c,d*1.3,d*1.3)}
   shadowOn(g,'rgba(255,200,0,.65)',22);g.fillStyle=it.color;g.fillText(c,0,0);shadowOff(g);g.restore()});
 }else if(it.style==='neon'||it.style==='settle'){
  const neon=it.style==='neon',per=neon?.04:.07;g.font=`800 ${sz}px ${lf(it)}`;
  const tw=g.measureText(it.text).width;let x=-tw/2;g.textAlign='left';
  chars.forEach((c,i)=>{const w=g.measureText(c).width,q=(tt-i*per)/.18;if(q>0){
   const k=neon?1:1+.8*(1-E.o3(Math.min(1,q)));g.save();g.translate(x+w/2,0);g.scale(k,k);g.textAlign='center';
   if(neon){shadowOn(g,it.color,34);g.fillStyle=it.color;g.fillText(c,0,0);g.fillText(c,0,0);shadowOn(g,it.color,8);g.fillStyle='#d8fbff';g.fillText(c,0,0)}
   else{shadowOn(g,'rgba(255,255,255,.9)',26);g.fillStyle=it.color;g.fillText(c,0,0);shadowOn(g,'rgba(0,0,0,.6)',6);g.fillText(c,0,0)}
   shadowOff(g);g.restore()}x+=w});
 }else if(it.style==='date'){
  g.font=`800 ${sz}px ${lf(it)}`;const track=sz*.25*(1-E.o3(clamp(tt/1,0,1)));
  const ws=chars.map(c=>g.measureText(c).width+track),tw=ws.reduce((a,b)=>a+b,0);let x=-tw/2;g.textAlign='center';
  chars.forEach((c,i)=>{const q=clamp((tt-i*.05)/.5,0,1);if(q>0){g.save();g.globalAlpha*=q;shadowOn(g,`rgba(230,240,255,${.9*(1-q)+.25})`,60*(1-q)+8);
   g.fillStyle=it.color;g.fillText(c,x+ws[i]/2,(1-q)*sz*.2);shadowOff(g);g.restore()}x+=ws[i]});
 }else if(it.style==='name'){
  const q=E.o3(clamp(tt/.4,0,1));g.font=`800 ${sz}px ${lf(it)}`;const tw=g.measureText(it.text).width,ph=sz*1.7,pw=tw+sz*1.4;
  g.translate((1-q)*W()*.5/sc,0);g.fillStyle='rgba(12,12,12,.92)';rr(g,-pw/2,-ph/2,pw,ph,ph/2);g.fill();g.fillStyle=it.color;g.textAlign='center';g.fillText(it.text,0,1);
 }else if(it.style==='labels'){
  const parts=it.text.split('|').map(s=>s.trim()).filter(Boolean);g.font=`800 ${sz}px ${lf(it)}`;
  parts.forEach((p,j)=>{const q=(tt-j*.45)/.3;if(q<=0)return;const e=E.o3(Math.min(1,q)),tw=g.measureText(p).width,ph=sz*1.6,full=tw+sz*1.2,pw=ph+(full-ph)*e;
   const cx=(j-(parts.length-1)/2)*W()*.27;g.save();g.translate(cx,0);g.fillStyle='rgba(16,16,16,.92)';rr(g,-pw/2,-ph/2,pw,ph,ph/2);g.fill();
   g.beginPath();g.rect(-pw/2,-ph/2,pw,ph);g.clip();g.globalAlpha*=clamp((q-.4)/.6,0,1);g.fillStyle=it.color;g.textAlign='center';g.fillText(p,0,1);g.restore()});
 }else if(it.style==='badge'){
  const q=clamp(tt/.5,0,1),k=E.back(q),R=sz;g.save();g.translate(0,-80*E.o3(q));g.scale(k,k);
  g.beginPath();g.arc(0,0,R,0,7);g.save();g.clip();const a=it.img&&assets[it.img];
  if(a&&a.el&&a.type==='image'&&a.el.naturalWidth){const iw=a.el.naturalWidth,ih=a.el.naturalHeight,s2=Math.max(2*R/iw,2*R/ih);g.drawImage(a.el,-iw*s2/2,-ih*s2/2,iw*s2,ih*s2)}
  else{const gr=g.createLinearGradient(0,-R,0,R);gr.addColorStop(0,'#9aa7b8');gr.addColorStop(1,'#5a4634');g.fillStyle=gr;g.fillRect(-R,-R,2*R,2*R)}
  g.restore();g.lineWidth=7;g.strokeStyle='#fff';g.stroke();g.restore();
  g.font=`800 ${Math.round(sz*.32)}px ${lf(it)}`;g.textAlign='center';shadowOn(g,'rgba(0,0,0,.7)',8);g.fillStyle=it.color;
  const n=Math.floor(clamp((tt-.45)/.04,0,chars.length));g.fillText(it.text.slice(0,n),0,-80*E.o3(q)+R*k+sz*.35);shadowOff(g);
 }
 if(it.style==='custom')drawTx(g,it,tt,sc);
 g.restore();
}
function rrA(g,x,y,w,h,r){r=Math.min(r,w/2,h/2);g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function shade(hex,f){const n=parseInt(String(hex).slice(1),16)||0;let r=n>>16,g=n>>8&255,b=n&255;const m=f<0?0:255,a=Math.abs(f);r=Math.round(r+(m-r)*a);g=Math.round(g+(m-g)*a);b=Math.round(b+(m-b)*a);return`rgb(${r},${g},${b})`}
function drawTree(g,el){const[hw,hh]=elHalf(el),c=el.color;
 const tr=g.createLinearGradient(-hw*.1,0,hw*.1,0);tr.addColorStop(0,'#2a1d14');tr.addColorStop(.5,'#5a4130');tr.addColorStop(1,'#22170f');g.fillStyle=tr;
 g.beginPath();g.moveTo(-hw*.1,hh);g.bezierCurveTo(-hw*.06,hh*.3,-hw*.05,-hh*.1,-hw*.02,-hh*.35);g.lineTo(hw*.03,-hh*.35);g.bezierCurveTo(hw*.06,-hh*.1,hw*.07,hh*.3,hw*.12,hh);g.fill();
 g.strokeStyle='#3b2a1d';g.lineWidth=hw*.04;g.lineCap='round';[[-.45,-.45],[.42,-.5],[-.2,-.7],[.25,-.72]].forEach(([x,y])=>{g.beginPath();g.moveTo(0,-hh*.25);g.quadraticCurveTo(x*hw*.4,y*hh*.8,x*hw,y*hh);g.stroke()});
 for(let n=0;n<70;n++){const a=hash(n*1.7)*Math.PI*2,rd=Math.sqrt(hash(n*3.3)),x=Math.cos(a)*rd*hw*.82,y=-hh*.62+Math.sin(a)*rd*hh*.36,r=hw*(.14+hash(n*5.9)*.16),l=(hash(n*7.1)-.5)*.5+(y<-hh*.7?.15:-.05);
  const gr=g.createRadialGradient(x-r*.35,y-r*.35,r*.1,x,y,r);gr.addColorStop(0,shade(c,clamp(l+.2,-.9,.9)));gr.addColorStop(1,shade(c,clamp(l-.25,-.9,.9)));g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill()}}
function drawShape(g,el){if(el.shape==='tree'){drawTree(g,el);return}const[hw,hh]=elHalf(el);
 if(el.shape==='pillar'){const gr=g.createLinearGradient(-hw,0,hw,0);gr.addColorStop(0,shade(el.color,-.55));gr.addColorStop(.3,shade(el.color,.22));gr.addColorStop(.55,el.color);gr.addColorStop(1,shade(el.color,-.65));
  g.fillStyle=gr;g.fillRect(-hw,-hh,2*hw,2*hh);g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=6;
  for(let i=1;i<5;i++){const x=-hw+2*hw*i/5;g.beginPath();g.moveTo(x,-hh);g.lineTo(x,hh);g.stroke()}
  g.fillStyle=shade(el.color,.1);g.fillRect(-hw-18,-hh*.62,2*hw+36,40);g.fillRect(-hw-18,hh*.62-40,2*hw+36,40)}
 else if(el.shape==='circle'){g.fillStyle=el.color;g.beginPath();g.arc(0,0,hw,0,7);g.fill()}
 else{g.fillStyle=el.color;rr(g,-hw,-hh,2*hw,2*hh,Math.min(hh,28));g.fill()}}
function shadowOn(g,c,b){g.shadowColor=c;g.shadowBlur=b*K}
function shadowOff(g){g.shadowColor='transparent';g.shadowBlur=0}
let TRANS={cut:'Cut',dissolve:'Dissolve',object:'Object reveal',matchzoom:'Match zoom',zoomcut:'Zoom cut',zoomarea:'Transition into area',zoom:'Zoom-through',edge:'Edge pass',wipe:'Dark wipe'};
let TSHORT={cut:'Cut',dissolve:'Dissolve',object:'Reveal',matchzoom:'Match zoom',zoomcut:'Zoom cut',zoomarea:'Into area',zoom:'Zoom',edge:'Edge',wipe:'Wipe'};
let FXINFO={
 jumpcut:['Jump cut','Jump','A hard cut with a small punch-in on the next scene, like trimming out a pause.',.3],
 matchcut:['Match cut','Match','A straight cut. Line up a shape or movement on both scenes so the eye carries across.',0],
 fadeblack:['Fade to black','To black','Fades out to black, then up into the next scene.',.8],
 fadewhite:['Fade to white','To white','Fades out to white, then into the next scene.',.8],
 lumafade:['Luma fade','Luma','The next scene appears through its brightest parts first.',1],
 lumaflash:['Luma flash','Flash','A bright overexposed flash hides the cut.',.5],
 whip:['Whip pan','Whip','A fast swish with heavy motion blur, like whipping the camera.',.4],
 crosszoom:['Cross zoom','X-zoom','Zooms through with zoom blur into the next scene, in or out.',.6],
 crashzoom:['Crash zoom','Crash','A violent rush into the frame that slams into the next scene.',.45],
 punchzoom:['Punch zoom','Punch','A sudden punch-in on the cut, no blur.',.3],
 spin:['Spin','Spin','The frame spins with rotation blur and lands on the next scene.',.6],
 slide:['Slide','Slide','The next scene slides in over this one.',.6],
 push:['Push','Push','The next scene pushes this one out of the frame.',.6],
 shake:['Camera shake','Shake','A hard cut with a camera shake around it.',.6],
 speedramp:['Speed ramp','Ramp','This scene slows, then rushes into the cut; the next one lands fast and slows down.',1],
 passby:['Pass-by','Pass-by','A dark foreground object sweeps past the lens and hides the cut.',.6],
 cleanwipe:['Clean wipe','Wipe','A straight wipe with a soft edge.',.6],
 iris:['Iris wipe','Iris','A circle opens on the next scene, or closes to black and opens again.',.8],
 diagwipe:['Diagonal wipe','Diagonal','A wipe across the diagonal.',.6],
 blinds:['Blinds','Blinds','Slats open one after another to reveal the next scene.',.8],
 pageturn:['Page turn','Page','The frame peels away like a page to reveal the next scene.',.9],
 collage:['Split screen','Split','The next scene arrives in panels that slide into place.',.9],
 shapes:['Shape reveal','Shapes','The next scene appears through growing diamond shapes.',.9],
 glitch:['Glitch','Glitch','RGB split and torn scan lines glitch between the scenes.',.5],
 filmburn:['Film burn','Burn','Orange film burn flares over the cut.',.9],
 lightleak:['Light leak','Leak','A warm light leak and lens flare wash across the cut.',1],
 blurfade:['Blur dissolve','Blur','This scene blurs away as the next one comes into focus.',.7],
 pixelate:['Pixelate','Pixels','Breaks into big pixels and rebuilds as the next scene.',.6],
 halftone:['Halftone','Halftone','Turns into printed dots and back.',.8],
 papertear:['Paper tear','Tear','The frame tears away with a ragged paper edge.',.8],
 smoke:['Smoke','Smoke','The next scene drifts in through smoke.',1.1],
 liquid:['Liquid','Liquid','The next scene floods in with a liquid edge.',1],
 grunge:['Grunge','Grunge','A rough, inky reveal with a grainy edge.',.8],
 flicker:['Flicker','Flicker','The scenes flicker back and forth like an old projector.',.6],
 morph:['Morph','Morph','A dissolve that warps and rescales one scene into the next.',.8],
 papercut:['Paper cutout','Cutout','The next scene drops in as a torn paper cutout, documentary style.',.9]};
Object.assign(FXINFO,{
 dipcolor:['Dip to colour','Dip','Fades out to a colour of your choice, then into the next scene.',.8],
 filmdissolve:['Film dissolve','Film','A filmic dissolve with a soft lift in the middle, like stock crossing over.',.8],
 additive:['Additive dissolve','Additive','The two scenes add together and glow at the crossover.',.7],
 chromadissolve:['Colour split dissolve','RGB','Red, green and blue cross over one after another with a slight shift.',.8],
 noisedissolve:['Noise dissolve','Noise','The next scene appears grain by grain.',.8],
 strobe:['Strobe','Strobe','The two scenes strobe back and forth with flashes.',.6],
 bounce:['Bounce in','Bounce','The next scene drops in and bounces to a stop.',.9],
 elastic:['Elastic push','Elastic','Pushes through with a springy overshoot.',.8],
 rotatezoom:['Rotate zoom','Rot-zoom','Spins and zooms through with blur, then unwinds on the next scene.',.7],
 stretch:['Stretch','Stretch','The picture stretches out with a smear and snaps back on the next scene.',.5],
 warp:['Warp speed','Warp','Hyperspace streaks rush out of the centre into the next scene.',.8],
 tumble:['Tumble','Tumble','The frame spins away into the centre; the next one spins out.',.8],
 splitslide:['Split open','Split','The frame splits down the middle and both halves slide away.',.7],
 slices:['Slices','Slices','Strips slide out left and right one after another.',.8],
 cube:['Cube spin','Cube','The scenes sit on two sides of a 3D cube that turns.',1],
 flip:['Card flip','Flip','The frame flips over like a card; the next scene is on the back.',.8],
 doors:['Doors open','Doors','The frame opens like two doors towards you.',1],
 swing:['Swing in','Swing','The next scene swings in on a hinge like a door closing.',.9],
 fall:['Fall back','Fall','The frame tips over backwards and falls flat.',.9],
 tiles:['Flipping tiles','Tiles','A grid of tiles flips over, one wave after another.',1],
 filmstrip:['Film strip','Strip','The frame shrinks onto a film strip that slides to the next frame.',1.2],
 clock:['Clock wipe','Clock','A hand sweeps round like a clock.',.8],
 barn:['Barn doors','Barn','The next scene opens out from the middle.',.6],
 checker:['Checkerboard','Checker','Squares appear in a checkerboard, then fill in.',.8],
 zigzag:['Zigzag wipe','Zigzag','A wipe with a saw-tooth edge.',.6],
 stripes:['Diagonal stripes','Stripes','Diagonal bands sweep across one after another.',.8],
 circles:['Bubbles','Bubbles','Circles grow across the frame from a corner.',.9],
 heartwipe:['Heart','Heart','The next scene opens in a growing heart.',.8],
 starwipe:['Star','Star','The next scene opens in a growing star.',.8],
 lightsweep:['Light sweep','Sweep','A bright beam sweeps across and changes the scene under it.',.7],
 tvoff:['TV switch-off','TV off','The picture collapses to a line and a dot like an old TV, then comes back.',.8],
 rewind:['VHS rewind','Rewind','Tape-rewind jitter, rolling lines and noise.',.7],
 rgbzoom:['RGB zoom','RGB zoom','A zoom with the colour channels pulling apart.',.5],
 burnpaper:['Burning paper','Burn','The frame burns away with a glowing edge and sparks.',1.3],
 inkbleed:['Ink bleed','Ink','The next scene bleeds in like ink spreading on paper.',1.1],
 brush:['Brush strokes','Brush','Broad paint strokes paint the next scene in.',1.1],
 shatter:['Glass shatter','Shatter','The frame cracks and breaks into flying shards.',1.1],
 disintegrate:['Disintegrate','Dust','The frame breaks into particles that blow away.',1.2],
 wave:['Wave','Wave','The picture ripples like water as it changes.',.8],
 kaleido:['Kaleidoscope','Kaleido','A mirrored kaleidoscope blooms over the cut.',.9]});
FXINFO.pageturn=['Page turn','Page','The page curls over a roll, shows its back and lifts away with a shadow, like After Effects’ page turn.',1.2];
FXINFO.flashback=['Flashback','Flashback','The picture waves, turns pale and glows, as when somebody remembers.',1.4];Object.entries({smoke:1.4,liquid:1.3,inkbleed:1.5,burnpaper:1.7,papertear:1.1,brush:1.4,disintegrate:1.5,morph:1.1,lightleak:1.3,whip:.5,spin:.7,shake:.7,elastic:.9,flicker:.8,glitch:.6}).forEach(([k,v])=>{if(FXINFO[k])FXINFO[k][3]=v});
let FXI2={pageturn:1};
['dipcolor','filmdissolve','additive','chromadissolve','noisedissolve','strobe','bounce','elastic','rotatezoom','stretch','warp','tumble','splitslide','slices','cube','flip','doors','swing','fall','tiles','filmstrip','clock','barn','checker','zigzag','stripes','circles','heartwipe','starwipe','lightsweep','tvoff','rewind','rgbzoom','burnpaper','inkbleed','brush','shatter','disintegrate','wave','kaleido'].forEach(k=>FXI2[k]=1);
let FXT={};
Object.keys(FXINFO).forEach(k=>{FXT[k]=1;TRANS[k]=FXINFO[k][0];TSHORT[k]=FXINFO[k][1]});
Object.assign(TRANS,{cut:'Hard cut',dissolve:'Cross dissolve',wipe:'Dark wipe',object:'Masking / object reveal'});
let FXEL={};
let FXHALF={jumpcut:1,lumaflash:1,crosszoom:1,crashzoom:1,punchzoom:1,spin:1,shake:1,glitch:1,pixelate:1,halftone:1,tumble:1,flip:1,rotatezoom:1,stretch:1,rgbzoom:1};
Object.keys(FXINFO).forEach(k=>{if(!['matchcut','fadeblack','fadewhite','passby','pageturn','speedramp'].includes(k)&&(!FXI2[k]||['bounce','elastic','rotatezoom','stretch','tumble','strobe','clock','barn','checker','zigzag','stripes','circles','heartwipe','starwipe','brush','inkbleed','shatter','disintegrate','wave','burnpaper','rgbzoom','noisedissolve','flip','swing','tiles'].includes(k)))FXEL[k]=1});
let TGROUPS=[['Cuts & fades',['cut','jumpcut','matchcut','dissolve','filmdissolve','additive','fadeblack','fadewhite','dipcolor','lumafade','lumaflash','chromadissolve','noisedissolve','blurfade','strobe']],
 ['Motion & camera',['whip','slide','push','elastic','bounce','crosszoom','crashzoom','punchzoom','rotatezoom','spin','tumble','stretch','warp','splitslide','slices','edge','shake','speedramp','passby','zoom','zoomarea','matchzoom','zoomcut']],
 ['3D & paper',['pageturn','cube','flip','doors','swing','fall','tiles','filmstrip','papercut','papertear','collage']],
 ['Wipes & shapes',['object','cleanwipe','wipe','iris','diagwipe','clock','barn','blinds','checker','zigzag','stripes','circles','shapes','heartwipe','starwipe']],
 ['Light & film',['lightleak','filmburn','lightsweep','flicker','tvoff','rewind','glitch','rgbzoom','halftone','pixelate']],
 ['Ink, fire & break',['burnpaper','inkbleed','brush','smoke','liquid','grunge','shatter','disintegrate','wave','flashback','kaleido','morph']]];
let FXCLR=false;
let FXC=[];
function qbox(x0,y0,x1,y1,cw,ch){const Q=48;x0=Math.floor(x0/Q)*Q;y0=Math.floor(y0/Q)*Q;const w=Math.min(cw,Math.ceil((x1-x0)/Q)*Q),h=Math.min(ch,Math.ceil((y1-y0)/Q)*Q);if(x0+w>cw)x0=Math.max(0,cw-w);if(y0+h>ch)y0=Math.max(0,ch-h);return[x0,y0,x0+w,y0+h]}
function fxTmp(i,w,h){let c=FXC[i];if(!c)c=FXC[i]=mkC();if(c.width!==w||c.height!==h){c.width=w;c.height=h}const q=c.getContext('2d',{willReadFrequently:i===4});q.setTransform(1,0,0,1,0,0);q.globalAlpha=1;q.globalCompositeOperation='source-over';if(hasFilter)q.filter='none';q.imageSmoothingEnabled=true;return c}
function rnd(s){const x=Math.sin(s*12.9898+78.233)*43758.5453;return x-Math.floor(x)}
function smear(img,w,h,n,fn,slot){const c=fxTmp(slot||3,w,h),q=c.getContext('2d');if(FXCLR)q.clearRect(0,0,w,h);else{q.fillStyle='#000';q.fillRect(0,0,w,h)}for(let k=0;k<n;k++){const f=n>1?k/(n-1)-.5:0;q.save();q.globalAlpha=1/(k+1);fn(q,f);q.drawImage(img,0,0);q.restore()}return c}
function maskReveal(g,A,B,w,h,mk,soft){const c=fxTmp(5,w,h),q=c.getContext('2d');q.clearRect(0,0,w,h);if(hasFilter&&soft>.3)q.filter=`blur(${soft.toFixed(1)}px)`;q.fillStyle='#fff';mk(q);if(hasFilter)q.filter='none';q.globalCompositeOperation='source-in';q.drawImage(B,0,0);q.globalCompositeOperation='source-over';g.drawImage(A,0,0);g.drawImage(c,0,0)}
let NZ={};
function noiseField(kind){if(NZ[kind])return NZ[kind];const W2=192,H2=108,f=new Float32Array(W2*H2),lat=(gx,gy,s)=>rnd(gx*57.3+gy*131.7+s*7.1);
 const vn=(x,y,s)=>{const x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy),a=lat(x0,y0,s),b=lat(x0+1,y0,s),c=lat(x0,y0+1,s),d=lat(x0+1,y0+1,s);return a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy};
 let mn=1e9,mx=-1e9;for(let y=0;y<H2;y++)for(let x=0;x<W2;x++){let v=0;
  if(kind==='smoke'){v=vn(x/38,y/38,1)*.55+vn(x/17,y/17,2)*.28+vn(x/8,y/8,3)*.17;v=v*.75+(x/W2)*.25}
  else if(kind==='liquid'){v=vn(x/30,0,4)*.32+vn(x/13,y/34,5)*.14+(y/H2)*1.0}
  else{v=vn(x/14,y/14,6)*.4+vn(x/5,y/5,7)*.35+rnd(x*3.1+y*7.7)*.25}
  f[y*W2+x]=v;mn=Math.min(mn,v);mx=Math.max(mx,v)}
 for(let i=0;i<f.length;i++)f[i]=(f[i]-mn)/(mx-mn||1);return NZ[kind]={f,W2,H2}}
function noiseReveal(g,A,B,w,h,kind,io){const N=noiseField(kind),band=kind==='smoke'?.16:kind==='liquid'?.035:.03,th=io*(1+2*band)-band,c=fxTmp(4,N.W2,N.H2),q=c.getContext('2d'),id=q.createImageData(N.W2,N.H2),D=id.data,edge=kind!=='grunge';
 const hz=edge?fxTmp(6,N.W2,N.H2):null,hq=hz&&hz.getContext('2d'),hd=hz?hq.createImageData(N.W2,N.H2):null;
 for(let i=0;i<N.f.length;i++){const v=N.f[i],a=clamp((th-v)/band*.5+.5,0,1);D[i*4]=D[i*4+1]=D[i*4+2]=255;D[i*4+3]=a*255;if(hd){const e=clamp(1-Math.abs(th-v)/(band*(kind==='smoke'?1.6:2.5)),0,1);hd.data[i*4]=hd.data[i*4+1]=hd.data[i*4+2]=kind==='smoke'?225:255;hd.data[i*4+3]=e*(kind==='smoke'?150:110)}}
 q.putImageData(id,0,0);const m=fxTmp(5,w,h),mq=m.getContext('2d');mq.clearRect(0,0,w,h);mq.drawImage(c,0,0,w,h);mq.globalCompositeOperation='source-in';mq.drawImage(B,0,0);mq.globalCompositeOperation='source-over';g.drawImage(A,0,0);g.drawImage(m,0,0);
 if(hd){hq.putImageData(hd,0,0);g.save();g.globalCompositeOperation=FXCLR?'source-atop':'screen';if(hasFilter&&kind==='smoke')g.filter=`blur(${(Math.min(w,h)*.012).toFixed(1)}px)`;g.drawImage(hz,0,0,w,h);g.restore()}}
function rgbSplit(g,src,w,h,dx){const ch=['#f00','#0f0','#00f'];if(FXCLR)g.clearRect(0,0,w,h);else{g.fillStyle='#000';g.fillRect(0,0,w,h)}g.save();g.globalCompositeOperation='lighter';
 ch.forEach((col,k)=>{const c=fxTmp(7+k,w,h),q=c.getContext('2d');q.clearRect(0,0,w,h);q.drawImage(src,0,0);q.globalCompositeOperation='multiply';q.fillStyle=col;q.fillRect(0,0,w,h);q.globalCompositeOperation='destination-in';q.drawImage(src,0,0);g.drawImage(c,(k-1)*dx,0)});g.restore()}
function tornEdge(n,seed,amp){const pts=[];for(let i=0;i<=n;i++)pts.push((rnd(seed+i*3.7)-.5)*amp+(rnd(seed+i*11.3)-.5)*amp*.35);return pts}
function fxComp(g,A,B,w,h,ty,o,p,seed){const io=E.io(p),pre=p<.5,d=o.tdir||'left',v=DV[d]||[-1,0],u=Math.min(w,h),env=1-Math.abs(2*p-1),fi=Math.floor(p*Math.max(.1,o.dur||.6)*24);
 g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';if(hasFilter)g.filter='none';
 const draw=(img,a)=>{g.globalAlpha=a==null?1:a;g.drawImage(img,0,0);g.globalAlpha=1};
 const scaled=(img,k,rot,dx,dy,a)=>{g.save();g.globalAlpha=a==null?1:a;g.translate(w/2+(dx||0),h/2+(dy||0));if(rot)g.rotate(rot);g.scale(k,k);g.translate(-w/2,-h/2);g.drawImage(img,0,0);g.restore()};
 switch(ty){
 case 'jumpcut':{if(pre)draw(A);else scaled(B,1+.07*(1-E.o3(clamp((p-.5)*3,0,1))));break}
 case 'matchcut':draw(pre?A:B);break;
 case 'fadeblack':case 'fadewhite':draw(pre?A:B);g.fillStyle=ty==='fadeblack'?'#000':'#fff';g.globalAlpha=E.io(env);g.fillRect(0,0,w,h);g.globalAlpha=1;break;
 case 'lumaflash':{const f=Math.pow(env,1.6);if(hasFilter)g.filter=`brightness(${(1+2.6*f).toFixed(2)})`;draw(pre?A:B);if(hasFilter)g.filter='none';g.globalCompositeOperation=FXCLR?'source-atop':'screen';g.fillStyle='#fff';g.globalAlpha=f*(FXCLR?.6:.92);g.fillRect(0,0,w,h);g.globalAlpha=1;g.globalCompositeOperation='source-over';break}
 case 'lumafade':{const sw=Math.min(w,320),sh=Math.max(1,Math.round(h*sw/w)),s1=fxTmp(4,sw,sh),q1=s1.getContext('2d');q1.drawImage(B,0,0,sw,sh);const id=q1.getImageData(0,0,sw,sh),D=id.data,th=1.14-1.28*io;
  for(let i=0;i<D.length;i+=4){const l=(.299*D[i]+.587*D[i+1]+.114*D[i+2])/255;D[i+3]=clamp((l-th)/.14+.5,0,1)*255}q1.putImageData(id,0,0);
  const c=fxTmp(5,w,h),q=c.getContext('2d');q.drawImage(B,0,0);q.globalCompositeOperation='destination-in';q.drawImage(s1,0,0,w,h);draw(A);g.drawImage(c,0,0);break}
 case 'whip':case 'push':case 'slide':{const L=ty==='whip'?w*.16*Math.pow(Math.sin(Math.PI*p),1.5):0,tr=o.trv||1,ax=v[0]*w*io*tr,ay=v[1]*h*io*tr,bx=-v[0]*w*(1-io)*tr,by=-v[1]*h*(1-io)*tr;
  const c=fxTmp(2,w,h),q=c.getContext('2d');if(FXCLR)q.clearRect(0,0,w,h);else{q.fillStyle='#000';q.fillRect(0,0,w,h)}
  if(ty==='slide'){q.drawImage(A,0,0);if(!FXCLR){q.fillStyle='rgba(0,0,0,'+(.45*io).toFixed(3)+')';q.fillRect(0,0,w,h);q.save();q.shadowColor='rgba(0,0,0,.55)';q.shadowBlur=u*.05;q.fillStyle='#000';q.fillRect(bx,by,w,h);q.restore()}q.drawImage(B,bx,by)}
  else{q.drawImage(A,ax,ay);q.drawImage(B,bx,by)}
  if(L>2){const n=ty==='whip'?12:1;g.drawImage(smear(c,w,h,n,(qq,f)=>qq.translate(v[0]*L*f*2,v[1]*L*f*2)),0,0)}else g.drawImage(c,0,0);break}
 case 'crosszoom':case 'crashzoom':case 'punchzoom':{const out=ty==='crosszoom'&&o.zio==='out',big=ty==='crashzoom'?4:ty==='punchzoom'?1.3:3;
  let img,k,amt;if(pre){const q=p*2,e=ty==='punchzoom'?(q>.75?1:0):ty==='crashzoom'?Math.pow(q,3):q*q;img=A;k=out?1/(1+2*e):1+(big-1)*e;amt=ty==='punchzoom'?0:(ty==='crashzoom'?.35:.22)*e}
  else{const r=(p-.5)*2,e=ty==='punchzoom'?1-E.o3(Math.min(1,r*2.5)):Math.pow(1-r,2);img=B;k=ty==='punchzoom'?1+.12*e:1+(big-1)*e*(out?.6:1);amt=ty==='punchzoom'?0:(ty==='crashzoom'?.35:.22)*e}
  if(k<1&&!FXCLR){if(hasFilter)g.filter=`blur(${(u*.03).toFixed(1)}px)`;scaled(img,1.3);if(hasFilter)g.filter='none'}
  if(amt>.01){const c=smear(img,w,h,10,(q,f)=>{const kk=k*(1+amt*f);q.translate(w/2,h/2);q.scale(kk,kk);q.translate(-w/2,-h/2)});if(k<1){const m=fxTmp(5,w,h),mq=m.getContext('2d');mq.clearRect(0,0,w,h);mq.save();mq.translate(w/2,h/2);mq.scale(k,k);mq.fillStyle='#fff';mq.fillRect(-w/2,-h/2,w,h);mq.restore();mq.globalCompositeOperation='source-in';mq.drawImage(c,0,0);g.drawImage(m,0,0)}else g.drawImage(c,0,0)}else scaled(img,k);
  if(ty==='crashzoom'&&!FXCLR){const s=env*u*.02;g.drawImage(g.canvas,0,0,w,h,(rnd(fi)-.5)*s,(rnd(fi+9)-.5)*s,w,h)}break}
 case 'spin':{const img=pre?A:B,ang=pre?Math.PI*E.io(p)*1.0:-Math.PI*(1-E.io(p)),k=1+.25*env,spd=env*.5;
  const c=smear(img,w,h,spd>.02?12:1,(q,f)=>{q.translate(w/2,h/2);q.rotate(ang+spd*f);q.scale(k,k);q.translate(-w/2,-h/2)});if(!FXCLR){g.fillStyle='#000';g.fillRect(0,0,w,h)}g.drawImage(c,0,0);break}
 case 'shake':{const a=env*env*u*.05,dx=(rnd(fi+seed)-.5)*a*2,dy=(rnd(fi*1.7+seed+3)-.5)*a*2,r=(rnd(fi*2.3+seed)-.5)*env*.05;if(!FXCLR){g.fillStyle='#000';g.fillRect(0,0,w,h)}if(hasFilter&&env>.3)g.filter=`blur(${(env*u*.006).toFixed(1)}px)`;scaled(pre?A:B,1.06,r,dx,dy);if(hasFilter)g.filter='none';break}
 case 'speedramp':{const L=w*.12*Math.pow(env,3),img=pre?A:B;if(L>2)g.drawImage(smear(img,w,h,10,(q,f)=>{q.translate(v[0]*L*f*2,v[1]*L*f*2)}),0,0);else draw(img);
  if(env>.7){g.fillStyle='#fff';g.globalAlpha=(env-.7)/.3*.35;g.fillRect(0,0,w,h);g.globalAlpha=1}break}
 case 'passby':{draw(pre?A:B);const s=io,hor=v[0]!==0,cx=w/2+(hor?v[0]*(s-.5)*2.9*w:0),cy=h/2+(hor?0:v[1]*(s-.5)*2.9*h);g.save();if(hasFilter)g.filter=`blur(${(u*.05).toFixed(1)}px)`;g.fillStyle=o.col||'#0c0c0c';g.beginPath();
  if(hor)g.ellipse(cx,cy,w*.85,h*1.1,0,0,7);else g.ellipse(cx,cy,w*1.1,h*.85,0,0,7);g.fill();g.restore();break}
 case 'cleanwipe':{const hor=v[0]!==0,L=hor?w:h,soft=(o.soft==null?20:o.soft)*K,e=(d==='left'||d==='up')?L*(1-io)-soft:L*io+soft;maskReveal(g,A,B,w,h,q=>{if(d==='left')q.fillRect(e,-10,w-e+20,h+20);else if(d==='right')q.fillRect(-10,-10,e+10,h+20);else if(d==='up')q.fillRect(-10,e,w+20,h-e+20);else q.fillRect(-10,-10,w+20,e+10)},soft);break}
 case 'diagwipe':{const dv={left:[-1,-1],right:[1,1],up:[1,-1],down:[-1,1]}[d],th=Math.atan2(dv[1],dv[0]),R=Math.hypot(w,h)/2,soft=(o.soft==null?20:o.soft)*K,xb=-R-soft+(2*R+2*soft)*io;
  maskReveal(g,A,B,w,h,q=>{q.save();q.translate(w/2,h/2);q.rotate(th);q.fillRect(-R*1.5,-R*1.5,R*1.5+xb,R*3);q.restore()},soft);break}
 case 'iris':{const R=Math.hypot(w,h)/2*1.02,cx=w*(o.cx==null?.5:o.cx),cy=h*(o.cy==null?.5:o.cy);
  if(o.zio==='out'){if(!FXCLR){g.fillStyle='#000';g.fillRect(0,0,w,h)}const r=pre?R*(1-E.io(p*2)):R*E.io((p-.5)*2);if(r>.5){g.save();g.beginPath();g.arc(cx,cy,r,0,7);g.clip();g.drawImage(pre?A:B,0,0);g.restore()}}
  else maskReveal(g,A,B,w,h,q=>{q.beginPath();q.arc(cx,cy,Math.max(.1,R*io),0,7);q.fill()},0);break}
 case 'blinds':{const n=clamp(Math.round(o.n||8),2,24),hor=v[1]!==0,bw=(hor?h:w)/n;maskReveal(g,A,B,w,h,q=>{for(let i=0;i<n;i++){const pi=clamp(io*1.6-i/n*.6,0,1),s=bw*pi;if(s<=0)continue;if(hor)q.fillRect(-1,i*bw,w+2,s+.5);else q.fillRect(i*bw,-1,s+.5,h+2)}},0);break}
 case 'pageturn':{const f=w*(1.02-1.1*io),fl=Math.max(0,Math.min(w-f,f+w*.08));draw(B);
  const sg=g.createLinearGradient(f,0,f+u*.12,0);sg.addColorStop(0,'rgba(0,0,0,.5)');sg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=sg;g.fillRect(f,0,u*.12,h);
  g.save();g.beginPath();g.rect(0,0,Math.max(0,f),h);g.clip();g.drawImage(A,0,0);g.restore();
  if(f>-w*.05&&f<w){const x0=f-fl,pg=g.createLinearGradient(x0,0,f,0);pg.addColorStop(0,'#cfc9bb');pg.addColorStop(.75,'#f3efe6');pg.addColorStop(1,'#bdb6a6');g.save();g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=u*.04;g.shadowOffsetX=-u*.01;g.fillStyle=pg;g.fillRect(x0,0,fl,h);g.restore()}break}
 case 'collage':{const n=3,pw=w/n,gut=u*.012*(1-E.io(clamp((p-.45)/.5,0,1)));draw(A);for(let i=0;i<n;i++){const pi=E.o3(clamp(io*1.5-i*.22,0,1)),dy=(i%2?-1:1)*h*(1-pi);if(pi<=0)continue;
   g.save();g.beginPath();g.rect(i*pw+gut/2,dy,pw-gut,h);g.clip();g.drawImage(B,0,dy);g.restore();if(gut>.6&&!FXCLR){g.strokeStyle='#fff';g.lineWidth=gut;g.strokeRect(i*pw+gut/2,dy,pw-gut,h)}}break}
 case 'shapes':{const cell=u/5,cols=Math.ceil(w/cell)+1,rows=Math.ceil(h/cell)+1,md=Math.hypot(w,h)/2;maskReveal(g,A,B,w,h,q=>{q.beginPath();for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const x=c*cell,y=r*cell,dl=Math.hypot(x-w/2,y-h/2)/md*.5,s=clamp((io-dl)/.5,0,1)*cell*1.02;if(s<=0)continue;q.moveTo(x,y-s);q.lineTo(x+s,y);q.lineTo(x,y+s);q.lineTo(x-s,y);q.closePath()}q.fill()},0);break}
 case 'glitch':{const flip=p>.25&&p<.75?rnd(fi*3.3+seed)<io:!pre,img=flip?B:A,c=fxTmp(2,w,h),q=c.getContext('2d'),dx=env*u*.035*(.4+rnd(fi+seed));rgbSplit(q,img,w,h,dx);
  g.drawImage(c,0,0);const n=Math.round(3+env*7);for(let k=0;k<n;k++){const y=rnd(fi*7.1+k*3.3+seed)*h,hh=(.01+rnd(fi+k*5.5)*.07)*h,ox=(rnd(fi*2.9+k)-.5)*env*u*.25;g.drawImage(c,0,y,w,hh,ox,y,w,hh)}
  if(!FXCLR&&env>.6&&rnd(fi*1.9+seed)>.6){g.fillStyle='rgba(255,255,255,.08)';g.fillRect(0,0,w,h)}break}
 case 'filmburn':case 'lightleak':{draw(A);draw(B,io);const e=Math.pow(env,.8);g.save();g.globalCompositeOperation=FXCLR?'source-atop':'screen';
  if(ty==='filmburn'){[[.2+.5*p,.35,'#ff5a00'],[.75-.3*p,.7,'#ffae00'],[.5,.5,'#fff1c4']].forEach(([x,y,col],k)=>{const r=u*(.5+.4*e+k*.1),gr=g.createRadialGradient(x*w,y*h,0,x*w,y*h,r);gr.addColorStop(0,col);gr.addColorStop(1,'rgba(0,0,0,0)');g.globalAlpha=e*(k===2?.9:1);g.fillStyle=gr;g.fillRect(0,0,w,h)})}
  else{const x=w*(-.3+1.6*p),gr=g.createLinearGradient(x-w*.5,0,x+w*.5,h*.3);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.4,'#ff7a2f');gr.addColorStop(.55,'#ffd27a');gr.addColorStop(.7,'#ff5f8a');gr.addColorStop(1,'rgba(0,0,0,0)');g.globalAlpha=e*.85;g.fillStyle=gr;g.fillRect(0,0,w,h);
   g.globalCompositeOperation=FXCLR?'source-atop':'lighter';[.0,.18,.33,.5].forEach((t,k)=>{const fx=x+(w/2-x)*t*2,fy=h*.25+(h*.5)*t*2,r=u*(.03+.03*k);g.globalAlpha=e*.25;g.fillStyle=['#ffe6b0','#9fd6ff','#ffb38a','#ffffff'][k];g.beginPath();g.arc(fx,fy,r,0,7);g.fill()})}
  g.restore();break}
 case 'blurfade':{const b=env*u*.045;if(hasFilter&&b>.3)g.filter=`blur(${b.toFixed(1)}px)`;draw(A);draw(B,io);if(hasFilter)g.filter='none';break}
 case 'pixelate':{const bs=Math.max(1,1+(u/14)*Math.pow(env,1.4)),sw=Math.max(1,Math.round(w/bs)),sh=Math.max(1,Math.round(h/bs)),c=fxTmp(4,sw,sh),q=c.getContext('2d');q.drawImage(pre?A:B,0,0,sw,sh);g.save();g.imageSmoothingEnabled=false;g.drawImage(c,0,0,w,h);g.restore();break}
 case 'halftone':{const img=pre?A:B,cell=Math.max(3,u/60+env*u/22),cols=Math.ceil(w/cell),rows=Math.ceil(h/cell),c=fxTmp(4,cols,rows),q=c.getContext('2d');q.drawImage(img,0,0,cols,rows);const D=q.getImageData(0,0,cols,rows).data;
  draw(img,1-env);if(!FXCLR){g.fillStyle='#0d0d0d';g.globalAlpha=env;g.fillRect(0,0,w,h)}g.globalAlpha=Math.min(1,env*1.4);
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const i=(y*cols+x)*4;if(D[i+3]<40)continue;const l=(.299*D[i]+.587*D[i+1]+.114*D[i+2])/255,r=cell*.55*Math.sqrt(l);if(r<.4)continue;g.fillStyle=`rgb(${D[i]},${D[i+1]},${D[i+2]})`;g.beginPath();g.arc(x*cell+cell/2,y*cell+cell/2,r,0,7);g.fill()}g.globalAlpha=1;break}
 case 'papertear':{const n=28,J=tornEdge(n,seed+5,u*.05),base=w*(1.08-1.25*io),X=x=>d==='right'?w-x:x;if(!FXCLR)draw(B);
  if(FXCLR){g.save();g.beginPath();g.moveTo(X(w*1.1),-10);for(let i=0;i<=n;i++)g.lineTo(X(base+J[i]),i*h/n);g.lineTo(X(w*1.1),h+10);g.closePath();g.clip();g.drawImage(B,0,0);g.restore();break}
  const path=q=>{q.beginPath();q.moveTo(X(-w*.1),-10);for(let i=0;i<=n;i++)q.lineTo(X(base+J[i]),i*h/n);q.lineTo(X(-w*.1),h+10);q.closePath()};
  g.save();g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=u*.03;g.fillStyle='#ece6d8';path(g);g.fill();g.restore();
  g.save();g.beginPath();g.moveTo(X(-w*.1),-10);for(let i=0;i<=n;i++)g.lineTo(X(base+J[i]-u*.012-Math.abs(J[(i+3)%(n+1)])*.25),i*h/n);g.lineTo(X(-w*.1),h+10);g.closePath();g.clip();g.drawImage(A,0,0);g.restore();break}
 case 'smoke':case 'liquid':case 'grunge':noiseReveal(g,A,B,w,h,ty,io);break;
 case 'flicker':{const st=p<.15?0:p>.85?1:(rnd(fi*4.1+seed)<io?1:0);draw(st?B:A);g.globalAlpha=(p>.15&&p<.85)?rnd(fi*2.7+seed)*.45:0;g.drawImage(st?A:B,0,0);g.globalAlpha=1;if(env>.2&&!FXCLR){g.fillStyle='#000';g.globalAlpha=rnd(fi*5.3)*.25*env;g.fillRect(0,0,w,h);g.globalAlpha=1}break}
 case 'morph':{const warp=(img,k,a)=>{const c=fxTmp(2,w,h),q=c.getContext('2d');if(FXCLR)q.clearRect(0,0,w,h);else{q.fillStyle='#000';q.fillRect(0,0,w,h)}const n=36,sh=h/n;for(let i=0;i<n;i++){const ox=Math.sin(i*.55+p*7)*env*u*.03;q.drawImage(img,0,i*sh,w,sh+1,ox,i*sh,w,sh+1)}if(hasFilter&&env>.1)g.filter=`blur(${(env*u*.008).toFixed(1)}px)`;scaled(c,k,0,0,0,a);if(hasFilter)g.filter='none'};
  warp(A,1+.07*io,1);warp(B,.93+.07*io,io);break}
 case 'papercut':{if(FXCLR){const q=E.o3(p),k=.55+.45*q,rot=(1-q)*-.12*(d==='right'?-1:1),off=(1-q)*(v[1]!==0?h*-v[1]*.6:w*-v[0]*.6),bd=Math.max(3,u*.035)*(1-E.io(clamp((p-.72)/.27,0,1))),tn=fxTmp(9,w,h),tq=tn.getContext('2d');tq.clearRect(0,0,w,h);tq.drawImage(B,0,0);tq.globalCompositeOperation='source-in';tq.fillStyle='#f4efe3';tq.fillRect(0,0,w,h);
   g.save();g.translate(w/2+(v[0]!==0?off:0),h/2+(v[1]!==0?off:0));g.rotate(rot);g.scale(k,k);g.translate(-w/2,-h/2);g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=u*.04;g.shadowOffsetY=u*.015;for(let i=0;i<16;i++){const a=i/16*Math.PI*2,jr=bd*(.8+.4*rnd(seed+i));g.drawImage(tn,Math.cos(a)*jr,Math.sin(a)*jr)}g.restore();g.drawImage(B,0,0);g.restore();break}
  draw(A);if(!FXCLR){g.fillStyle='rgba(0,0,0,'+(.35*io).toFixed(3)+')';g.fillRect(0,0,w,h)}const q=E.o3(p),k=.55+.5*q,rot=(1-q)*-.12*(d==='right'?-1:1),off=(1-q)*(v[1]!==0?h*-v[1]*.9:w*-v[0]*.9),cx=w/2+(v[0]!==0?off:0),cy=h/2+(v[1]!==0?off:0),bd=u*.03,n=40,J=tornEdge(n,seed+11,bd*.6);
  g.save();g.translate(cx,cy);g.rotate(rot);g.scale(k,k);const rect=(m,jj)=>{g.beginPath();for(let i=0;i<n;i++){const t=i/n,per=2*(w+h),s=t*per;let x,y;if(s<w){x=-w/2+s;y=-h/2}else if(s<w+h){x=w/2;y=-h/2+s-w}else if(s<2*w+h){x=w/2-(s-w-h);y=h/2}else{x=-w/2;y=h/2-(s-2*w-h)}const nx=Math.sign(x)*(Math.abs(x)>=w/2-1e-6?1:0),ny=Math.sign(y)*(Math.abs(y)>=h/2-1e-6?1:0),e2=m+(jj?J[i]:0);i?g.lineTo(x+nx*e2,y+ny*e2):g.moveTo(x+nx*e2,y+ny*e2)}g.closePath()};
  g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=u*.05;g.shadowOffsetY=u*.02;g.fillStyle='#f4efe3';rect(bd,true);g.fill();g.shadowColor='transparent';rect(0,false);g.clip();g.drawImage(B,-w/2,-h/2);g.restore();break}
 default:draw(A);draw(B,io)}
 g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';if(hasFilter)g.filter='none'}
function rampT(t,T,o){const half=o.dur/2,a=.6,f=u=>u*(1-a)+a*u*u*u;if(t<T){const u=clamp((t-(T-half))/half,0,1);return T-half+half*f(u)}const u=clamp((t-T)/half,0,1);return T+half*(1-f(1-u))}
let SHAPELIB=[['rect','Rectangle'],['rrect','Rounded rectangle'],['ellipse','Ellipse'],['triangle','Triangle'],['rtri','Right triangle'],['diamond','Diamond'],['para','Parallelogram'],['trap','Trapezoid'],['poly','Polygon'],['star','Star'],['burst','Burst'],['ring','Ring'],['heart','Heart'],['cloud','Cloud'],['moon','Crescent'],['bubble','Speech bubble'],['arrow','Arrow'],['darrow','Double arrow'],['chevron','Chevron'],['cross','Plus'],['bolt','Lightning'],['pin','Map pin'],['shield','Shield'],['check','Tick'],['line','Line']];
let SHDEF={rect:{asp:.62},rrect:{asp:.62,rad:.3},ellipse:{asp:1},triangle:{asp:.9},rtri:{asp:1},diamond:{asp:1.2},para:{asp:.55,skew:.3},trap:{asp:.55,skew:.25},poly:{asp:1,sides:6},star:{asp:1,pts:5,inner:.45},burst:{asp:1,pts:14,inner:.76},ring:{asp:1,inner:.62},heart:{asp:.92},cloud:{asp:.66,pts:9},moon:{asp:1},bubble:{asp:.72,rad:.28},
 arrow:{asp:.5,thick:.42,headL:.38},darrow:{asp:.4,thick:.42,headL:.3},chevron:{asp:.8,headL:.45},cross:{asp:1,thick:.34},bolt:{asp:1.5},pin:{asp:1.35},shield:{asp:1.15},check:{asp:.75,fill:'none',sw:26},line:{asp:.04,fill:'none',sw:10},pen:{fill:'none',sw:10}};
let OPENSH=['line','check'];
function mkSh(kind,o){const d=SHDEF[kind]||{};return Object.assign({text:'',tfont:'Montserrat',tw:800,tsize:64,tcol:'#111111',asp:1,fill:'solid',c2:'#ff6a00',ang:90,img:null,iz:1,ix:0,iy:0,sw:0,sc:'#ffffff',cap:'round',dash:'solid',tip:'none',rad:0,smo:0,sides:6,pts:5,inner:.45,thick:.4,headL:.4,skew:.3,closed:true,nodes:null,rings:null,rid:'',open:false},d,o||{},{draw:Object.assign({on:false,at:0,dur:1.2,ease:'inout',out:false,outDur:.6},(o&&o.draw)||{})})}
function cleanSh(o,kind){const d=mkSh(kind);if(!o||typeof o!=='object')return d;
 Object.keys(d).forEach(k=>{if(k==='draw'||k==='nodes'||k==='img'||k==='rings')return;if(typeof o[k]===typeof d[k]&&(typeof o[k]!=='number'||isFinite(o[k])))d[k]=o[k]});
 d.img=o.img?String(o.img):null;if(Array.isArray(o.rings)){d.rings=o.rings.filter(Array.isArray).map(r=>r.filter(v=>Array.isArray(v)&&isFinite(v[0])&&isFinite(v[1])).map(v=>[+v[0],+v[1]])).filter(r=>r.length>1);d.rid=String(o.rid||uid('ln'))}if(o.draw&&typeof o.draw==='object')Object.keys(d.draw).forEach(k=>{if(typeof o.draw[k]===typeof d.draw[k])d.draw[k]=o.draw[k]});
 if(Array.isArray(o.nodes))d.nodes=o.nodes.filter(n=>n&&isFinite(n.x)&&isFinite(n.y)).map(n=>({x:+n.x,y:+n.y,ix:+n.ix||0,iy:+n.iy||0,ox:+n.ox||0,oy:+n.oy||0,...(isFinite(n.s)&&n.s!=null?{s:+n.s}:{})}));return d}
/** the corners of a path made round: q for all of them, n.s for one point. The points themselves stay where they are */
function softN(N,q,closed){if(!q&&!N.some(n=>n.s))return N;const n=N.length;return N.map((p,i)=>{const k=p.s!=null?p.s:q||0;if(!k||p.ix||p.iy||p.ox||p.oy||(!closed&&(i===0||i===n-1))||n<3)return p;const a=N[(i+n-1)%n],b=N[(i+1)%n],lu=Math.hypot(p.x-a.x,p.y-a.y)||1,lv=Math.hypot(b.x-p.x,b.y-p.y)||1;let tx=(p.x-a.x)/lu+(b.x-p.x)/lv,ty=(p.y-a.y)/lu+(b.y-p.y)/lv,l=Math.hypot(tx,ty);if(l<1e-3)return p;tx/=l;ty/=l;const h=.42*k;return{...p,ix:-tx*lu*h,iy:-ty*lu*h,ox:tx*lv*h,oy:ty*lv*h}})}
let isOpenSh=el=>OPENSH.includes(el.shape)||(el.shape==='land'&&!!el.sh.open)||(el.shape==='pen'&&!el.sh.closed);
let shCache=new Map();
function cubTo(o,p0,p1,p2,p3,n){for(let i=1;i<=n;i++){const t=i/n,u=1-t;o.push([u*u*u*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t*t*t*p3[0],u*u*u*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t*t*t*p3[1]])}}
function roundPoly(pts,r){const rs=Array.isArray(r)?r:pts.map(()=>r);if(!rs.some(v=>v>.5))return pts;const n=pts.length,o=[];
 for(let i=0;i<n;i++){const p=pts[i],a=pts[(i+n-1)%n],b=pts[(i+1)%n],la=Math.hypot(a[0]-p[0],a[1]-p[1]),lb=Math.hypot(b[0]-p[0],b[1]-p[1]),q=Math.min(rs[i],la/2,lb/2);
  if(!(q>.5)){o.push(p);continue}const A=[p[0]+(a[0]-p[0])*q/la,p[1]+(a[1]-p[1])*q/la],B=[p[0]+(b[0]-p[0])*q/lb,p[1]+(b[1]-p[1])*q/lb];o.push(A);
  for(let j=1;j<=8;j++){const t=j/8,u=1-t;o.push([u*u*A[0]+2*u*t*p[0]+t*t*B[0],u*u*A[1]+2*u*t*p[1]+t*t*B[1]])}}return o}
function ellP(cx,cy,rx,ry,t0,t1,n,incl){const o=[];for(let i=0;i<(incl?n+1:n);i++){const t=t0+(t1-t0)*i/n;o.push([cx+Math.cos(t)*rx,cy+Math.sin(t)*ry])}return o}
function shHalfRaw(el){const s=el.sh;return[Math.max(1,el.size/2),Math.max(1,el.size*s.asp/2)]}
/* one outline that turns into another: corners go to corners, straight sides stay straight (morph.js) */
let moCache=new Map();
/** two outlines, closed or with two ends, q of the way from a to b */
function between(a,b,closed,q,key){let M=moCache.get(key);if(!M){M=closed?moPlan(a,b):moOpen(a,b);if(moCache.size>60)moCache.clear();moCache.set(key,M)}return moMid(M,q).p}
function sizeUp(cs){let L=0,bx=0,by=0;cs.forEach(c=>{const p=c.p,cl=[0];for(let i=1;i<p.length;i++)cl.push(cl[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));if(c.c&&p.length>1)cl.push(cl[cl.length-1]+Math.hypot(p[0][0]-p[p.length-1][0],p[0][1]-p[p.length-1][1]));c.cl=cl;c.L=cl[cl.length-1];L+=c.L;p.forEach(([x,y])=>{bx=Math.max(bx,Math.abs(x));by=Math.max(by,Math.abs(y))})});return{L,bx,by}}
const shId=s=>s.rid?{...s,rings:s.rid}:s;
function morphCS(el){const m=el.mo,q=clamp(m.v,0,1),A=shapeCS(Object.assign({},el,{mo:null})),to={shape:m.to.shape,size:el.size*(m.to.k||1),sh:mkSh(m.to.shape,m.to.sh)},B=shapeCS(to);if(!A.cs.length||!B.cs.length)return A;if(q>=1&&(A.cs[0].c||B.cs[0].c))return B;/* a line keeps its two ends where they arrived */
 const shut=A.cs[0].c&&B.cs[0].c,key=JSON.stringify([el.shape,el.size,shId(el.sh),m.to.shape,m.to.k,shId(m.to.sh)]),cs=[{p:between(A.cs[0].p,B.cs[0].p,shut,q,key),c:q>.02?B.cs[0].c:A.cs[0].c}],hole=(L,k)=>L.slice(1).forEach(c=>{const m=c.p.reduce((s,v)=>[s[0]+v[0]/c.p.length,s[1]+v[1]/c.p.length],[0,0]);if(k>.02)cs.push({p:c.p.map(v=>[m[0]+(v[0]-m[0])*k,m[1]+(v[1]-m[1])*k]),c:c.c})});hole(A.cs,1-q*2);hole(B.cs,q*2-1);
 return{cs,eo:q<.5?A.eo:B.eo,...sizeUp(cs)}}
function shapeCS(el){if(el.mo&&el.mo.to&&el.mo.v>0)return morphCS(el);const s=el.sh,k=el.shape,[a,b]=shHalfRaw(el),key=k+'|'+a.toFixed(2)+'|'+b.toFixed(2)+'|'+JSON.stringify([s.rad,s.sides,s.pts,s.inner,s.thick,s.headL,s.skew,s.closed,k==='pen'?[s.nodes,s.smo||0]:k==='land'?[s.rid,s.open]:0]);
 let r=shCache.get(key);if(r)return r;if(shCache.size>400)shCache.clear();
 const C=[],R=clamp(s.rad,0,1)*Math.min(a,b),add=(p,c)=>C.push({p,c:c!==false}),U=q=>q.map(([x,y])=>[x*a,y*b]),RP=(q,rr)=>add(roundPoly(U(q),rr==null?R:rr));let eo=false;
 switch(k){
  case 'rect':case 'rrect':RP([[-1,-1],[1,-1],[1,1],[-1,1]]);break;
  case 'ellipse':add(ellP(0,0,a,b,0,Math.PI*2,120));break;
  case 'triangle':RP([[0,-1],[1,1],[-1,1]]);break;
  case 'rtri':RP([[-1,-1],[1,1],[-1,1]]);break;
  case 'diamond':RP([[0,-1],[1,0],[0,1],[-1,0]]);break;
  case 'para':{const d=clamp(s.skew,0,.95)*2;RP([[-1+d,-1],[1,-1],[1-d,1],[-1,1]]);break}
  case 'trap':{const d=clamp(s.skew,0,.95);RP([[-1+d,-1],[1-d,-1],[1,1],[-1,1]]);break}
  case 'poly':{const n=clamp(Math.round(s.sides),3,16),q=[];for(let i=0;i<n;i++){const t=-Math.PI/2+i*2*Math.PI/n;q.push([Math.cos(t),Math.sin(t)])}RP(q);break}
  case 'star':case 'burst':{const n=clamp(Math.round(s.pts),3,40),q=[];for(let i=0;i<2*n;i++){const t=-Math.PI/2+i*Math.PI/n,rr=i%2?clamp(s.inner,.05,.98):1;q.push([Math.cos(t)*rr,Math.sin(t)*rr])}RP(q);break}
  case 'ring':{eo=true;const i2=clamp(s.inner,.05,.95);add(ellP(0,0,a,b,0,Math.PI*2,120));add(ellP(0,0,a*i2,b*i2,0,Math.PI*2,120).reverse());break}
  case 'heart':{const q=[[0,-.42]];cubTo(q,[0,-.42],[0,-.95],[-.98,-1.05],[-.98,-.3],18);cubTo(q,[-.98,-.3],[-.98,.25],[-.45,.55],[0,1],18);cubTo(q,[0,1],[.45,.55],[.98,.25],[.98,-.3],18);cubTo(q,[.98,-.3],[.98,-1.05],[0,-.95],[0,-.42],18);q.pop();add(U(q));break}
  case 'cloud':{const n=clamp(Math.round(s.pts),5,16),q=[];for(let i=0;i<360;i++){const t=i/360*Math.PI*2,rr=.76+.24*Math.abs(Math.sin(n*t/2));q.push([Math.cos(t)*rr/.98,Math.sin(t)*rr/.98])}add(U(q));break}
  case 'moon':{const d=.55,r2=.85,x=(d*d+1-r2*r2)/(2*d),y=Math.sqrt(Math.max(0,1-x*x)),f1=Math.atan2(y,x),ps=Math.atan2(y,x-d),q=[];
   for(let i=0;i<=64;i++){const t=f1+(2*Math.PI-2*f1)*i/64;q.push([Math.cos(t),Math.sin(t)])}for(let i=1;i<64;i++){const t=(2*Math.PI-ps)-(2*Math.PI-2*ps)*i/64;q.push([d+r2*Math.cos(t),r2*Math.sin(t)])}add(U(q));break}
  case 'bubble':{const yb=.45;RP([[-1,-1],[1,-1],[1,yb],[-.05,yb],[-.45,1],[-.4,yb],[-1,yb]],[R,R,R,0,0,0,R]);break}
  case 'arrow':{const t=clamp(s.thick,.05,1),h=clamp(s.headL,.05,.95)*2;RP([[-1,-t],[1-h,-t],[1-h,-1],[1,0],[1-h,1],[1-h,t],[-1,t]]);break}
  case 'darrow':{const t=clamp(s.thick,.05,1),h=clamp(s.headL,.05,.48)*2;RP([[-1+h,-t],[1-h,-t],[1-h,-1],[1,0],[1-h,1],[1-h,t],[-1+h,t],[-1+h,1],[-1,0],[-1+h,-1]]);break}
  case 'chevron':{const h=clamp(s.headL,.05,.95)*2;RP([[-1,-1],[1-h,-1],[1,0],[1-h,1],[-1,1],[-1+h,0]]);break}
  case 'cross':{const t=clamp(s.thick,.05,.95);RP([[-t,-1],[t,-1],[t,-t],[1,-t],[1,t],[t,t],[t,1],[-t,1],[-t,t],[-1,t],[-1,-t],[-t,-t]]);break}
  case 'bolt':RP([[.28,-1],[-.62,.12],[-.04,.12],[-.3,1],[.66,-.22],[.06,-.22],[.46,-1]]);break;
  case 'pin':{eo=true;const cy=-.3,rr=.7,al=Math.acos(rr/(1-cy)),t0=Math.PI/2+al,t1=Math.PI/2-al+Math.PI*2,q=ellP(0,cy,rr,rr,t0,t1,72,true);q.push([0,1]);add(U(q));add(U(ellP(0,cy,.27,.27,0,Math.PI*2,48)).reverse());break}
  case 'shield':{const q=[[-1,-.72],[0,-1],[1,-.72]];cubTo(q,[1,-.72],[1,.35],[.55,.78],[0,1],22);cubTo(q,[0,1],[-.55,.78],[-1,.35],[-1,-.72],22);q.pop();add(U(q));break}
  case 'check':add(U([[-.85,.02],[-.28,.62],[.88,-.62]]),false);break;
  case 'line':add([[-a,0],[a,0]],false);break;
  case 'land':(s.rings||[]).forEach(r=>add(U(r),!s.open));break;
  case 'pen':{const N=softN(s.nodes||[],s.smo,s.closed);if(N.length>1){const q=[[N[0].x,N[0].y]],seg=(A,B)=>{const st=!A.ox&&!A.oy&&!B.ix&&!B.iy;cubTo(q,[A.x,A.y],[A.x+A.ox,A.y+A.oy],[B.x+B.ix,B.y+B.iy],[B.x,B.y],st?1:24)};
   for(let i=0;i+1<N.length;i++)seg(N[i],N[i+1]);if(s.closed&&N.length>2){seg(N[N.length-1],N[0]);q.pop()}add(q,s.closed&&N.length>2)}break}
 }
 let L=0;C.forEach(c=>{const p=c.p,cl=[0];for(let i=1;i<p.length;i++)cl.push(cl[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));if(c.c&&p.length>1)cl.push(cl[cl.length-1]+Math.hypot(p[0][0]-p[p.length-1][0],p[0][1]-p[p.length-1][1]));c.cl=cl;c.L=cl[cl.length-1];L+=c.L});
 let bx=0,by=0;C.forEach(c=>c.p.forEach(([x,y])=>{bx=Math.max(bx,Math.abs(x));by=Math.max(by,Math.abs(y))}));
 r={cs:C,eo,L,bx,by};shCache.set(key,r);return r}
function shHalf(el){if(el.shape!=='pen')return shHalfRaw(el);const G=shapeCS(el),p=(el.sh.sw||0)/2;return[Math.max(12,G.bx+p),Math.max(12,G.by+p)]}
function drawRange(el,tt){const l=el.ln,q=drawRange0(el,tt);return l?[Math.max(q[0],Math.min(l.a??0,l.b??1)),Math.min(q[1],Math.max(l.a??0,l.b??1))]:q}
function drawRange0(el,tt){const d=el.sh.draw;if(!d||!d.on)return[0,1];const e=ease(d.ease,.5,(tt-d.at)/Math.max(.05,d.dur));let s0=0;
 if(d.out){const te=(el.end-el.start+(el.toff||0))-tt;s0=1-ease('inout',.5,te/Math.max(.05,d.outDur))}return[clamp(s0,0,1),clamp(e,0,1)]}
function shPath(g,G,closedOnly){g.beginPath();G.cs.forEach(c=>{if(closedOnly&&!c.c)return;c.p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(c.c)g.closePath()})}
function strokePart(g,G,a,b){const A=a*G.L,B=b*G.L;let acc=0,head=null,tail=null;g.beginPath();
 G.cs.forEach(c=>{const p=c.c?c.p.concat([c.p[0]]):c.p,cl=c.cl,c0=acc,c1=acc+c.L;acc=c1;if(B<=c0||A>=c1||c.L<=0)return;const u0=Math.max(A,c0)-c0,u1=Math.min(B,c1)-c0;
  const at=u=>{let i=1;while(i<cl.length-1&&cl[i]<u)i++;const s=cl[i]-cl[i-1]||1,f=clamp((u-cl[i-1])/s,0,1),P0=p[i-1],P1=p[i];return{i,pt:[P0[0]+(P1[0]-P0[0])*f,P0[1]+(P1[1]-P0[1])*f],dir:Math.atan2(P1[1]-P0[1],P1[0]-P0[0])}};
  const s=at(u0),e=at(u1);g.moveTo(s.pt[0],s.pt[1]);for(let i=s.i;i<e.i;i++)g.lineTo(p[i][0],p[i][1]);g.lineTo(e.pt[0],e.pt[1]);
  if(!tail)tail={pt:s.pt,dir:s.dir+Math.PI};head={pt:e.pt,dir:e.dir}});return{head,tail}}
function arrowTip(g,q,w,col){if(!q)return;const L=w*3.2+10,H=w*2.4+8;g.save();g.translate(q.pt[0],q.pt[1]);g.rotate(q.dir);g.fillStyle=col;g.beginPath();g.moveTo(L*.55,0);g.lineTo(-L*.45,-H/2);g.lineTo(-L*.2,0);g.lineTo(-L*.45,H/2);g.closePath();g.fill();g.restore()}
function drawVShape(g,el,tt){const s=el.sh,G=shapeCS(el),[a,b]=shHalfRaw(el),[r0,r1]=drawRange(el,tt),dOn=s.draw&&s.draw.on,open=isOpenSh(el);
 if(r1<=r0+1e-4&&dOn)return;
 const hasFill=s.fill!=='none'&&G.cs.some(c=>c.c);
 if(hasFill){const fa=dOn?(s.sw>0?clamp((r1-.55)/.45,0,1):r1)*(s.draw.out?clamp(1-r0*2.2,0,1):1):1;
  if(fa>.002){g.save();g.globalAlpha*=fa;shPath(g,G,true);const rule=G.eo?'evenodd':'nonzero';
   if(s.fill==='photo'){const A=s.img&&assets[s.img],ok=A&&A.el&&(A.type==='image'?A.el.naturalWidth:A.el.readyState>=2);
    if(ok){const iw=A.type==='image'?A.el.naturalWidth:A.el.videoWidth,ih=A.type==='image'?A.el.naturalHeight:A.el.videoHeight,bw=el.shape==='pen'?G.bx:a,bh=el.shape==='pen'?G.by:b,sc=Math.max(2*bw/iw,2*bh/ih)*Math.max(.1,s.iz),dw=iw*sc,dh=ih*sc;
     g.clip(rule);g.drawImage(A.el,-dw/2+s.ix*bw,-dh/2+s.iy*bh,dw,dh)}else{g.fillStyle='#3a4250';g.fill(rule);g.fillStyle='#c9d2de';g.font=`600 ${Math.max(14,Math.min(a,b)*.16)}px Archivo,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(s.img?'Missing photo':'Choose a photo',0,0)}}
   else{if(s.fill==='grad'){const r=s.ang*Math.PI/180,dx=Math.cos(r)*a,dy=Math.sin(r)*b,gr=g.createLinearGradient(-dx,-dy,dx,dy);gr.addColorStop(0,el.color);gr.addColorStop(1,s.c2);g.fillStyle=gr}else g.fillStyle=el.color;g.fill(rule)}
   g.restore()}}
 if((s.sw>0||(open&&!hasFill))&&r1>r0+1e-4){const w=Math.max(.5,s.sw||6),col=s.sw>0?s.sc:el.color;g.save();g.lineWidth=w;g.strokeStyle=col;g.lineJoin='round';g.lineCap=s.dash==='dot'?'round':s.cap==='square'?'square':s.cap==='butt'?'butt':'round';
  if(s.dash==='dash')g.setLineDash([w*2.6,w*1.9]);else if(s.dash==='dot')g.setLineDash([.01,w*2.1]);if(el.ln&&(el.ln.off||el.ln.flow))g.lineDashOffset=-((el.ln.off||0)+(el.ln.flow||0)*tt);
  let ends;if(r0<=0&&r1>=1){shPath(g,G,false);ends=null}else ends=strokePart(g,G,r0,r1);g.stroke();g.setLineDash([]);
  if(open&&s.tip!=='none'){const E=ends||strokeEnds(G);arrowTip(g,E.head,w,col);if(s.tip==='both')arrowTip(g,E.tail,w,col)}g.restore()}
 if(s.text&&String(s.text).trim())shapeLabel(g,el,dOn?clamp((r1-.6)/.4,0,1):1)}
function shapeLabel(g,el,al){if(al<=.002)return;const s=el.sh,[a,b]=el.shape==='pen'?shHalf(el):shHalfRaw(el),fs=Math.max(6,+s.tsize||64);ensureFont(s.tfont,nearW(s.tfont,s.tw),false,s.text);
 g.save();g.globalAlpha*=al;g.font=`${s.tw} ${fs}px "${s.tfont}",Montserrat,sans-serif`;g.fillStyle=s.tcol;g.textAlign='center';g.textBaseline='middle';
 const maxW=a*2*(el.shape==='ellipse'||el.shape==='ring'?.72:.86),lines=[];String(s.text).split('\n').forEach(par=>{let cur='';par.split(/\s+/).forEach(wd=>{const t=cur?cur+' '+wd:wd;if(cur&&g.measureText(t).width>maxW){lines.push(cur);cur=wd}else cur=t});lines.push(cur)});
 const lh=fs*1.15,y0=-(lines.length-1)*lh/2;lines.forEach((l,i)=>g.fillText(l,0,y0+i*lh));g.restore()}
function strokeEnds(G){const c=G.cs[0],d=G.cs[G.cs.length-1],p=c.p,q=d.p;if(!p.length||q.length<2)return{};return{tail:{pt:p[0],dir:Math.atan2(p[0][1]-p[1][1],p[0][0]-p[1][0])},head:{pt:q[q.length-1],dir:Math.atan2(q[q.length-1][1]-q[q.length-2][1],q[q.length-1][0]-q[q.length-2][0])}}}
let HLEDGE={none:'None',solid:'Solid outline',trace:'Trace around',trace2:'Trace on, then erase',glow:'Glowing edge',ants:'Marching ants',sticker:'Sticker border',neon:'Neon edge'};
let HLOV={none:'None',shine:'Shine sweep',flicker:'Flicker',pulse:'Glow pulse',tint:'Colour tint',fill:'Solid colour fill',scan:'Scan lines',sparkle:'Sparkle'};
let HLSPOT={none:'None',dim:'Dim the rest',blur:'Blur the rest',pop:'Pop the part out'};
function hlWin(el,h){const len=el.end-el.start,a=clamp(+h.at||0,0,len),d=+h.dur>0?Math.min(+h.dur,len-a):len-a;return[el.start+a,el.start+a+d]}
function hlLive(h){return !!h.k9||h.edge!=='none'||h.ov!=='none'||(h.region&&h.spot!=='none')}
function hlActive(el,t){return !isL(el)&&!isN(el)&&el.fx&&el.fx.some(h=>{const[a,b]=hlWin(el,h);return hlLive(h)&&t>=a&&t<=b})}
function rleEnc(bits){const out=[];let v=bits[0],n=0;for(let i=0;i<bits.length;i++){if(bits[i]===v)n++;else{out.push(n);v=bits[i];n=1}}out.push(n);return (bits[0]?'1':'0')+':'+out.join(',')}
function rleDec(str,len){const k=str.indexOf(':'),a=new Uint8Array(len);let v=str[0]==='1',p=0;str.slice(k+1).split(',').forEach(n=>{n=+n;if(v)a.fill(1,p,p+n);p+=n;v=!v});return a}
let maskCache=new Map();
function regionCanvas(r){let c=maskCache.get(r.rle);if(c)return c;c=mkC();c.width=r.mw;c.height=r.mh;const q=c.getContext('2d'),id=q.createImageData(r.mw,r.mh),a=rleDec(r.rle,r.mw*r.mh);for(let i=0;i<a.length;i++){if(a[i]){id.data[i*4]=id.data[i*4+1]=id.data[i*4+2]=255;id.data[i*4+3]=255}}q.putImageData(id,0,0);if(maskCache.size>60)maskCache.clear();maskCache.set(r.rle,c);return c}
/** a region of a highlight as one outline of points, or null for a painted one */
function regionPts(r){if(r.kind==='shape'){const G=shapeCS({shape:r.k,size:Math.max(2,r.w),sh:mkSh(r.k,{asp:Math.max(.02,r.h/Math.max(2,r.w))})});return G.cs.length?G.cs[0].p.map(([x,y])=>[x+r.x+r.w/2,y+r.y+r.h/2]):null}if(r.kind==='path'&&r.nodes.length>2){const N=r.nodes,q=[[N[0].x,N[0].y]];for(let i=1;i<=N.length;i++){const A=N[i-1],B=N[i%N.length],st=!A.ox&&!A.oy&&!B.ix&&!B.iy;cubTo(q,[A.x,A.y],[A.x+A.ox,A.y+A.oy],[B.x+B.ix,B.y+B.iy],[B.x,B.y],st?1:12)}q.pop();return q}return null}
/** a highlight that goes over from one part to another: as it is at u seconds after its start */
function hlAt(h,u){const T=h.to;if(!T||!h.region||!T.region)return h;const q=E.io(clamp((u-(T.at||0))/Math.max(.03,T.d||.8),0,1));if(q<=0)return h;if(q>=1)return{...h,region:T.region};const a=regionPts(h.region),b=regionPts(T.region);if(!a||!b)return q<.5?h:{...h,region:T.region};
 const c=p=>{let x0=1/0,x1=-1/0,y0=1/0,y1=-1/0;for(const v of p){x0=Math.min(x0,v[0]);x1=Math.max(x1,v[0]);y0=Math.min(y0,v[1]);y1=Math.max(y1,v[1])}return[(x0+x1)/2,(y0+y1)/2]},ca=c(a),cb=c(b),p=between(a.map(v=>[v[0]-ca[0],v[1]-ca[1]]),b.map(v=>[v[0]-cb[0],v[1]-cb[1]]),true,q,'hl'+JSON.stringify([h.region,T.region])),x=ca[0]+(cb[0]-ca[0])*q,y=ca[1]+(cb[1]-ca[1])*q;return{...h,region:{kind:'pts',pts:p.map(v=>[v[0]+x,v[1]+y])}}}
function regionPath(q,r){q.beginPath();if(r.kind==='pts'){r.pts.forEach(([x,y],i)=>i?q.lineTo(x,y):q.moveTo(x,y));q.closePath();return false}if(r.kind==='shape'){const tmp={shape:r.k,size:Math.max(2,r.w),sh:mkSh(r.k,{asp:Math.max(.02,r.h/Math.max(2,r.w))})},G=shapeCS(tmp);G.cs.forEach(c=>{c.p.forEach(([x,y],i)=>i?q.lineTo(x+r.x+r.w/2,y+r.y+r.h/2):q.moveTo(x+r.x+r.w/2,y+r.y+r.h/2));q.closePath()});return G.eo}
 if(r.kind==='path'){const N=r.nodes;if(N.length<2)return false;q.moveTo(N[0].x,N[0].y);for(let i=1;i<=N.length;i++){const A=N[i-1],B=N[i%N.length];q.bezierCurveTo(A.x+A.ox,A.y+A.oy,B.x+B.ix,B.y+B.iy,B.x,B.y)}q.closePath()}return false}
function drawRegion(q,r){q.fillStyle='#fff';if(r.kind==='mask'){q.imageSmoothingEnabled=true;q.drawImage(regionCanvas(r),r.x,r.y,r.w,r.h)}else{const eo=regionPath(q,r);q.fill(eo?'evenodd':'nonzero')}}
function regionCenter(r){if(r.kind==='pts'){const N=r.pts;return[N.reduce((a,n)=>a+n[0],0)/N.length,N.reduce((a,n)=>a+n[1],0)/N.length]}if(r.kind==='path'){const N=r.nodes;return[N.reduce((a,n)=>a+n.x,0)/N.length,N.reduce((a,n)=>a+n.y,0)/N.length]}return[r.x+r.w/2,r.y+r.h/2]}
function elLocal(el,t,o){const G=elGeom(el,t),f=inout(el,t,o&&o.noExit),k=G.sc*f.k;return new DOMMatrix().translate(G.X+f.dx,G.Y+f.dy).rotate(G.rot+(f.rot||0)).scale(k*(f.sx||1),k)}
function devBox(g,el,t,extra){const cv2=g.canvas,M=g.getTransform(),b=elBox(el,t),pad=Math.max(b.x1-b.x0,b.y1-b.y0)*.1+extra,P4=[[b.x0-pad,b.y0-pad],[b.x1+pad,b.y0-pad],[b.x0-pad,b.y1+pad],[b.x1+pad,b.y1+pad]].map(([x,y])=>[M.a*x+M.c*y+M.e,M.b*x+M.d*y+M.f]);
 const[x0,y0,x1,y1]=qbox(Math.floor(Math.max(0,Math.min(...P4.map(p=>p[0])))),Math.floor(Math.max(0,Math.min(...P4.map(p=>p[1])))),Math.ceil(Math.min(cv2.width,Math.max(...P4.map(p=>p[0])))),Math.ceil(Math.min(cv2.height,Math.max(...P4.map(p=>p[1])))),cv2.width,cv2.height);return{x0,y0,w:x1-x0,h:y1-y0,M}}
/** the place a part takes up, in the thing's own px */
function regionBox(r){const p=r.kind==='pts'?r.pts:regionPts(r);if(!p)return{x:r.x,y:r.y,w:r.w,h:r.h};let x0=1/0,x1=-1/0,y0=1/0,y1=-1/0;for(const v of p){x0=Math.min(x0,v[0]);x1=Math.max(x1,v[0]);y0=Math.min(y0,v[1]);y1=Math.max(y1,v[1])}return{x:x0,y:y0,w:Math.max(1,x1-x0),h:Math.max(1,y1-y0)}}
/** how far a new highlight has come in (0 … 1): softly in and softly out, but not where the thing itself comes or goes with it */
function hlEnv(el,h,t){const[a,b]=hlWin(el,h),pen=/^(line|chalk|marker|ring|under)$/.test(h.k9),din=pen?.12:+h.din>0?+h.din:.45,end=Math.abs(b-el.end)<1e-3&&!(+h.dout>0),fo=+h.dout>0?+h.dout:.35;return clamp(Math.min((t-a)/din+(h.at>0||!end?0:.02),end?1:(b-t)/fo),0,1)}
/** what is behind a highlighted thing steps back. Called before the thing is drawn */
function hlBehind(g,el,t){for(const h of el.fx){if(!h.k9||h.region)continue;const[a,b]=hlWin(el,h);if(t<a||t>b)continue;const M=g.getTransform();behind9(g,h,hlEnv(el,h,t),Math.hypot(M.a,M.b)*Math.min(P.size[0],P.size[1])/1080)}}
let antsPat=null;
function drawHL(g,el,t,o){const list=el.fx.filter(h=>{const[a,b]=hlWin(el,h);return hlLive(h)&&t>=a&&t<=b}),u9=Math.min(P.size[0],P.size[1])/1080;
 const ext=Math.max(0,...list.map(h=>h.k9?reach9(h)*u9:h.edge==='none'?0:(+h.edgeW||6)*(h.edge==='sticker'?2.4:h.edge==='glow'||h.edge==='neon'?3.2:1.6)));
 if(o.record){const G=elGeom(el,t);boxes.push({id:el.id,x0:G.X-G.bw,x1:G.X+G.bw,y0:G.Y-G.bh,y1:G.Y+G.bh})}
 const{x0,y0,w,h,M}=devBox(g,el,t,30+ext);if(w<2||h<2)return;
 const Ms=new DOMMatrix([M.a,M.b,M.c,M.d,M.e-x0,M.f-y0]),fK=Math.hypot(M.a,M.b),sub=Object.assign({},o,{hlIn:true,record:false});
 const base=fxTmp(16,w,h),bq=base.getContext('2d');bq.clearRect(0,0,w,h);if(o.from)bq.drawImage(o.from,-x0,-y0);else{bq.setTransform(Ms);drawEl(bq,el,t,sub);bq.setTransform(1,0,0,1,0,0)}
 const sil=fxTmp(17,w,h),sq=sil.getContext('2d');sq.clearRect(0,0,w,h);if(o.from){sq.fillStyle='#fff';sq.fillRect(0,0,w,h)}else{sq.setTransform(Ms);drawEl(sq,el,t,Object.assign({},sub,{plain:true}));sq.setTransform(1,0,0,1,0,0)}
 const L=Ms.multiply(elLocal(el,t,o)),out=fxTmp(18,w,h),oq=out.getContext('2d');oq.clearRect(0,0,w,h);oq.drawImage(base,0,0);
 const G0=elGeom(el,t),f0=inout(el,t,o.noExit),tilt=Math.abs(G0.rx||0)>.05||Math.abs(G0.ry||0)>.05;
 /* a part highlighted on a tilted (3D) element is drawn through the same 3D projection as the element itself */
 const regionAt=(q,r)=>{if(tilt){q.setTransform(Ms);draw3D(q,el,G0,f0,G0.sc*f0.k,t-el.start+(el.toff||0),{paintOverride:qq=>drawRegion(qq,r)},'')}else{q.setTransform(L);drawRegion(q,r)}};
 const ptAt=(x,y)=>{if(!tilt)return L.transformPoint(new DOMPoint(x,y));const k0=G0.sc*f0.k,p=proj3(x*k0,y*k0,G0.rx,G0.ry,G0.rot);return Ms.transformPoint(new DOMPoint(G0.X+f0.dx+p[0],G0.Y+f0.dy+p[1]))};
 const mkMask=(hh,slot)=>{const m=fxTmp(slot,w,h),q=m.getContext('2d');q.clearRect(0,0,w,h);if(hh.region){regionAt(q,hh.region);q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='destination-in';q.drawImage(sil,0,0);q.globalCompositeOperation='source-over'}else q.drawImage(sil,0,0);return m};
 list.forEach((hh,hi)=>{const[a,b]=hlWin(el,hh);hh=hlAt(hh,t-a);const whole=Math.abs(a-el.start)<1e-3&&Math.abs(b-el.end)<1e-3,fo=+hh.dout>0?+hh.dout:.2,env=(+hh.din>0&&!/^trace/.test(hh.edge))?Math.max(0,Math.min(1,(t-a)/hh.din,whole&&!(+hh.dout>0)?1:(b-t)/fo)):whole&&!(+hh.dout>0)?1:Math.min(1,(t-a)/.2,(b-t)/fo),tt=(t-a)*Math.max(.1,+hh.speed||1),seed=hashId(hh.id),mk=mkMask(hh,19);if(env<=0)return;
  if(hh.k9){const[hw,hh2]=elHalf(el),b9=hh.region?regionBox(hh.region):{x:-hw,y:-hh2,w:2*hw,h:2*hh2},lk9=Math.hypot(L.a,L.b),part=HL9[hh.k9]&&HL9[hh.k9][1];draw9({g,x0,y0,w,h,oq,base,sil,mk,whole:!hh.region&&!o.from,L,box:b9,fK,hh,env:hlEnv(el,hh,t),u:t-a,left:b-t,seed:seed%97,sz:u9*(part?1:clamp(Math.min(b9.w,b9.h)*lk9/(fK*u9*420),.3,1))},glShade,rgb3);return}
  /* spotlight on a part */
  if(hh.region&&hh.spot!=='none'){const c=fxTmp(20,w,h),q=c.getContext('2d');q.clearRect(0,0,w,h);
   if(hh.spot==='dim'){q.drawImage(sil,0,0);q.globalCompositeOperation='source-in';q.fillStyle='#000';q.fillRect(0,0,w,h);q.globalCompositeOperation='destination-out';q.drawImage(mk,0,0);oq.globalAlpha=.62*env;oq.drawImage(c,0,0);oq.globalAlpha=1}
   else if(hh.spot==='blur'){if(hasFilter)q.filter=`blur(${Math.max(3,10*fK).toFixed(1)}px)`;q.drawImage(base,0,0);q.filter='none';q.globalCompositeOperation='destination-in';q.drawImage(sil,0,0);q.globalCompositeOperation='destination-out';q.drawImage(mk,0,0);oq.globalAlpha=env;oq.drawImage(c,0,0);oq.globalAlpha=1}
   else if(hh.spot==='pop'){q.drawImage(base,0,0);q.globalCompositeOperation='destination-in';q.drawImage(mk,0,0);const cc=ptAt(...regionCenter(hh.region)),k=1+.09*env;oq.save();oq.shadowColor='rgba(0,0,0,.55)';oq.shadowBlur=Math.max(4,22*fK);oq.shadowOffsetY=Math.max(2,8*fK);oq.translate(cc.x,cc.y);oq.scale(k,k);oq.translate(-cc.x,-cc.y);oq.drawImage(c,0,0);oq.restore()}}
  /* overlay inside the shape */
  if(hh.ov!=='none'){const c=fxTmp(20,w,h),q=c.getContext('2d');q.clearRect(0,0,w,h);const col=hh.ovC||'#ffffff';let op='source-over';
   if(hh.ov==='shine'){const P=1.7,ph=(tt%P)/P,s=clamp(ph/.6,0,1),D=Math.hypot(w,h),band=D*.14,x=-D/2-band+s*(D+2*band);if(s<1){q.save();q.translate(w/2,h/2);q.rotate(-.45);const gr=q.createLinearGradient(x-band,0,x+band,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,col);gr.addColorStop(1,'rgba(255,255,255,0)');q.globalAlpha=.85;q.fillStyle=gr;q.fillRect(-D,-D,2*D,2*D);q.restore()}op='screen'}
   else if(hh.ov==='flicker'){q.fillStyle=col;q.globalAlpha=rnd(Math.floor(tt*18)+seed)>.5?.38:0;q.fillRect(0,0,w,h);op='screen'}
   else if(hh.ov==='pulse'){q.fillStyle=col;q.globalAlpha=.4*(.5-.5*Math.cos(tt*Math.PI*2/1.2));q.fillRect(0,0,w,h);op='screen'}
   else if(hh.ov==='tint'){q.fillStyle=col;q.globalAlpha=.45;q.fillRect(0,0,w,h)}
    else if(hh.ov==='fill'){/* the whole shape in one flat colour: fully opaque, no blending */q.globalAlpha=1;q.fillStyle=col;q.fillRect(0,0,w,h)}
   else if(hh.ov==='scan'){const sp=Math.max(3,7*fK),off=(tt*40*fK)%sp;q.fillStyle=col;q.globalAlpha=.28;for(let y=-sp+off;y<h;y+=sp)q.fillRect(0,y,w,Math.max(1,sp*.35));const by=((tt*.6)%1)*(h+60)-30;const gr=q.createLinearGradient(0,by-30*fK,0,by+30*fK);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,col);gr.addColorStop(1,'rgba(255,255,255,0)');q.globalAlpha=.5;q.fillStyle=gr;q.fillRect(0,by-30*fK,w,60*fK);op='screen'}
   else if(hh.ov==='sparkle'){const cyc=Math.floor(tt/.9);q.fillStyle=col;for(let s2=0;s2<2;s2++){const cy=cyc-s2;for(let i=0;i<7;i++){const ph=(tt-cy*.9)/.9-s2*0;const life=clamp(((tt-cy*.9)-i*.08)/.6,0,1),sz=Math.sin(Math.PI*life)*Math.max(4,14*fK)*(.6+rnd(cy*31+i+seed)*.8);if(sz<=.3)continue;const x=rnd(cy*13.7+i*3.1+seed)*w,y=rnd(cy*7.3+i*5.9+seed+1)*h;q.beginPath();q.moveTo(x,y-sz);q.quadraticCurveTo(x,y,x+sz,y);q.quadraticCurveTo(x,y,x,y+sz);q.quadraticCurveTo(x,y,x-sz,y);q.quadraticCurveTo(x,y,x,y-sz);q.fill()}}op='screen'}
   q.globalAlpha=1;q.globalCompositeOperation='destination-in';q.drawImage(mk,0,0);oq.save();oq.globalAlpha=hh.ov==='fill'?(env>.001?1:0):env;oq.globalCompositeOperation=op;oq.drawImage(c,0,0);oq.restore()}
  /* outline along the (keyed) edge */
  if(hh.edge!=='none'){const r=Math.max(1,(+hh.edgeW||6)*fK*(hh.edge==='sticker'?2:1)),c=fxTmp(21,w,h),q=c.getContext('2d');q.clearRect(0,0,w,h);
   const n=r>6?24:16;for(let i=0;i<n;i++){const an=i/n*Math.PI*2;q.drawImage(mk,Math.cos(an)*r,Math.sin(an)*r);if(r>3)q.drawImage(mk,Math.cos(an)*r*.5,Math.sin(an)*r*.5)}
   q.globalCompositeOperation='destination-out';q.drawImage(mk,0,0);q.globalCompositeOperation='source-in';
   const col=hh.edgeC||'#ffd21f';
   if(hh.edge==='ants'){if(!antsPat){antsPat=mkC();antsPat.width=antsPat.height=16;const pq=antsPat.getContext('2d');pq.fillStyle='#000';pq.fillRect(0,0,16,16);pq.fillStyle='#fff';pq.beginPath();pq.moveTo(0,0);pq.lineTo(8,0);pq.lineTo(0,8);pq.closePath();pq.fill();pq.beginPath();pq.moveTo(16,0);pq.lineTo(16,8);pq.lineTo(8,16);pq.lineTo(0,16);pq.closePath();pq.fill()}
    q.fillStyle=col;q.fillRect(0,0,w,h);q.globalCompositeOperation='source-atop';const pat=q.createPattern(antsPat,'repeat'),o2=(tt*24)%16;if(pat.setTransform)pat.setTransform(new DOMMatrix().translate(o2,0));q.globalAlpha=.55;q.fillStyle=pat;q.fillRect(0,0,w,h);q.globalAlpha=1}
   else{q.fillStyle=col;q.fillRect(0,0,w,h)}
   if(hh.edge==='trace'){const pr=clamp(+hh.din>0?(t-a)/hh.din:tt/1.1,0,1);if(pr<1){q.globalCompositeOperation='destination-in';q.beginPath();q.moveTo(w/2,h/2);q.arc(w/2,h/2,Math.hypot(w,h),-Math.PI/2,-Math.PI/2+Math.PI*2*pr);q.closePath();q.fillStyle='#fff';q.fill()}}
   if(hh.edge==='trace2'){/* draws itself on, holds, then the tail chases the head and wipes it away (like trim paths) */const sp=Math.max(.1,+hh.speed||1),dd=+hh.din>0?hh.din*sp:Math.max(.15,Math.min(1.1,(b-a)*sp/2)),te=(b-t)*sp,ease=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2,pOn=ease(clamp(tt/dd,0,1)),pOff=ease(1-clamp(te/dd,0,1));
    q.globalCompositeOperation='destination-in';q.beginPath();if(pOn-pOff<=.0005){q.rect(0,0,0,0)}else if(pOn<1||pOff>0){q.moveTo(w/2,h/2);q.arc(w/2,h/2,Math.hypot(w,h),-Math.PI/2+Math.PI*2*pOff,-Math.PI/2+Math.PI*2*pOn);q.closePath()}else q.rect(0,0,w,h);q.fillStyle='#fff';q.fill()}
   q.globalCompositeOperation='source-over';
   let al=env;if(hh.edge==='glow')al*=.55+.45*Math.sin(tt*Math.PI*2/1.4);if(hh.edge==='neon')al*=rnd(Math.floor(tt*24)+seed)>.07?1:.25;
   oq.save();oq.globalAlpha=al;
   if((hh.edge==='glow'||hh.edge==='neon')&&hasFilter){oq.filter=`blur(${(r*1.3).toFixed(1)}px)`;oq.drawImage(c,0,0);if(hh.edge==='neon')oq.drawImage(c,0,0);oq.filter='none'}
   if(hh.edge==='sticker'){oq.shadowColor='rgba(0,0,0,.45)';oq.shadowBlur=Math.max(3,12*fK);oq.shadowOffsetY=Math.max(1,4*fK)}
   oq.drawImage(c,0,0);oq.restore();
   if(hh.edge==='sticker'){oq.save();oq.globalCompositeOperation='source-over';const pc=fxTmp(20,w,h),pq=pc.getContext('2d');pq.clearRect(0,0,w,h);pq.drawImage(base,0,0);pq.globalCompositeOperation='destination-in';pq.drawImage(mk,0,0);oq.drawImage(pc,0,0);oq.restore()}}});
 g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';if(hasFilter)g.filter='none';g.drawImage(out,x0,y0);g.restore()}
function hashId(s){let h=7;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))%9973;return h}
let fxN=0;
function fxElDraw(g,el,t,o){fxN++;try{return fxElDraw0(g,el,t,o,fxN>1?fxN+'_':'')}finally{fxN--}}
/* taken apart instead of put on: coming in runs backwards */const FXREV={burnpaper:1,papertear:1,shatter:1,disintegrate:1};
/* these stay inside the thing itself, so their edge starts at its edge */const FXTIGHT={};['cleanwipe','iris','diagwipe','blinds','shapes','clock','barn','checker','zigzag','stripes','circles','heartwipe','starwipe','smoke','liquid','grunge','inkbleed','brush','noisedissolve','tiles','lumafade','halftone','pixelate','filmburn','lightleak','strobe','flicker','papertear'].forEach(k=>FXTIGHT[k]=1);
const FXTRV={slide:1,push:1,whip:1,bounce:1,elastic:1},FXP0={smoke:.13,inkbleed:.12,grunge:.12,liquid:.1,lumafade:.2,disintegrate:0,collage:.3,papercut:.2,papertear:.19,shatter:.3},invIO=y=>y<.5?Math.cbrt(y/4):1-Math.cbrt(2*(1-y))/2;
function fxElDraw0(g,el,t,o,Z){const tt=t-el.start,ed=Math.max(.05,el.enterD||.35),te=el.end-t,xd=Math.max(.05,el.exitD||.3);let ty=null,q=0,dur=ed;
 if(FXEL[el.enterT]&&tt>=0&&tt<ed){ty=el.enterT;q=tt/ed}else if(FXEL[el.exitT]&&!o.noExit&&te>=0&&te<xd){ty=el.exitT;q=te/xd;dur=xd}
 if(!ty)return false;
 const cv2=g.canvas,cw=cv2.width,ch=cv2.height,M=g.getTransform(),b=elBox(el,t),P4=[[b.x0,b.y0],[b.x1,b.y0],[b.x0,b.y1],[b.x1,b.y1]].map(([x,y])=>[M.a*x+M.c*y+M.e,M.b*x+M.d*y+M.f]),X0=Math.min(...P4.map(p=>p[0])),X1=Math.max(...P4.map(p=>p[0])),Y0=Math.min(...P4.map(p=>p[1])),Y1=Math.max(...P4.map(p=>p[1])),cx=(X0+X1)/2,cy=(Y0+Y1)/2,tight=FXTIGHT[ty];
 if(X1<0||Y1<0||X0>cw||Y0>ch){if(tight)return true}
 /* the middle of the region is the middle of the thing, and the region covers the whole picture: nothing is cut off on the way */
 let HX=tight?(X1-X0)/2+6:Math.max(Math.abs(cx),Math.abs(cw-cx),(X1-X0)/2),HY=tight?(Y1-Y0)/2+6:Math.max(Math.abs(cy),Math.abs(ch-cy),(Y1-Y0)/2);HX=Math.min(HX,cw*1.1);HY=Math.min(HY,ch*1.1);
 const Q=tight?16:32,w=Math.max(2,Math.ceil(2*HX/Q)*Q),h=Math.max(2,Math.ceil(2*HY/Q)*Q),x0=Math.round(cx-w/2),y0=Math.round(cy-h/2);
 const c=fxTmp(Z+12,w,h),cq=c.getContext('2d');cq.clearRect(0,0,w,h);cq.setTransform(M.a,M.b,M.c,M.d,M.e-x0,M.f-y0);drawEl(cq,el,t,Object.assign({},o,{fxIn:true,record:false}));cq.setTransform(1,0,0,1,0,0);
 const e0=fxTmp(Z+13,w,h);e0.getContext('2d').clearRect(0,0,w,h);const out=fxTmp(Z+14,w,h),oq=out.getContext('2d');oq.clearRect(0,0,w,h);
 const dir=el.fxDir||'left',v=DV[dir]||[-1,0];let trv=1;if(FXTRV[ty])trv=clamp(v[0]<0?(cw-X0)/w:v[0]>0?X1/w:v[1]<0?(ch-Y0)/h:Y1/h,.05,1)*1.02;
 let p;if(FXREV[ty])p=1-q;else if(FXHALF[ty])p=.5+.5*q;else{const y=.55*q+.45*sineIO(q);p=['bounce','elastic','flicker','strobe','brush','checker','noisedissolve'].includes(ty)?q:invIO(y);if(FXP0[ty])p=FXP0[ty]+(1-FXP0[ty])*q}
 FXCLR=true;try{const rev=FXREV[ty];fxComp(oq,rev?c:e0,rev?e0:c,w,h,ty,{dur,tdir:dir,zio:'in',n:6,trv,bx:[X0-x0,Y0-y0,X1-x0,Y1-y0]},clamp(p,0,1),hashId(el.id))}finally{FXCLR=false}
 g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';if(hasFilter)g.filter='none';g.drawImage(out,x0,y0);g.restore();return true}
let BLENDS={'source-over':'Normal',multiply:'Multiply',screen:'Screen',overlay:'Overlay','soft-light':'Soft light','hard-light':'Hard light',darken:'Darken',lighten:'Lighten','color-burn':'Colour burn','color-dodge':'Colour dodge',lighter:'Add (light)',difference:'Difference',exclusion:'Exclusion',luminosity:'Luminosity',color:'Colour',saturation:'Saturation',hue:'Hue'};
let cv=$('#cv');
let mkC=()=>document.createElement('canvas');
let mskC=mkC();
let mctx=mskC.getContext('2d',{willReadFrequently:true});
let measure=mkC().getContext('2d');
function proj3(x,y,rx,ry,rot){const a=ry*Math.PI/180,b=rx*Math.PI/180,x1=x*Math.cos(a),z1=x*Math.sin(a),y2=y*Math.cos(b)+z1*Math.sin(b),z2=-y*Math.sin(b)+z1*Math.cos(b),F=focal(),f=F/Math.max(F*.05,F+z2);let X=x1*f,Y=y2*f;
 if(rot){const r=rot*Math.PI/180,c=Math.cos(r),s=Math.sin(r);return[X*c-Y*s,X*s+Y*c,z2]}return[X,Y,z2]}
let tiltC=document.createElement('canvas');
let tiltF=document.createElement('canvas');
function draw3D(g,el,G,f,k,tt,o,flt){const[hw,hh]=elHalf(el),lk=el.look,pad=40+(lk.glow?lk.glowSize*1.6:0)+(lk.blur||0)*2+(G.blur||0)*2+(el.border?20:0)+(el.type==='text'?el.size*.6:0);
 const tm=g.getTransform(),dev=Math.hypot(tm.a,tm.b)||1;let res=dev*k;const lw=2*(hw+pad),lh=2*(hh+pad),cap=3000/Math.max(lw*res,lh*res);if(cap<1)res*=cap;
 const ow=Math.max(2,Math.ceil(lw*res)),oh=Math.max(2,Math.ceil(lh*res));if(tiltC.width!==ow||tiltC.height!==oh){tiltC.width=ow;tiltC.height=oh}const c=tiltC.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,ow,oh);c.globalAlpha=1;c.filter='none';
 c.setTransform(res,0,0,res,ow/2,oh/2);if(o&&o.paintOverride)o.paintOverride(c);else paintBody(c,el,tt,k,o);let src3=tiltC;
 /* filters once on the finished picture, not on each draw call */
 if(flt){if(tiltF.width!==ow||tiltF.height!==oh){tiltF.width=ow;tiltF.height=oh}const c2=tiltF.getContext('2d');c2.setTransform(1,0,0,1,0,0);c2.clearRect(0,0,ow,oh);c2.filter=flt;c2.drawImage(tiltC,0,0);c2.filter='none';src3=tiltF}
 const N=Math.max(3,Math.min(12,Math.ceil(Math.max(Math.abs(G.rx),Math.abs(G.ry))/7)+2)),cx=G.X+f.dx,cy=G.Y+f.dy,pt=(i,j)=>{const px=i/N*ow,py=j/N*oh,u=(px-ow/2)/res*k,v=(py-oh/2)/res*k,p=proj3(u,v,G.rx,G.ry,G.rot);return[px,py,cx+p[0],cy+p[1]]};
 if(gpuWarp(g,src3,ow,oh,res,k,G,cx,cy))return;
 const grid=[];for(let j=0;j<=N;j++){const r=[];for(let i=0;i<=N;i++)r.push(pt(i,j));grid.push(r)}
 const grow=.6/dev;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=grid[j][i],b=grid[j][i+1],cc=grid[j+1][i+1],d=grid[j+1][i];tri(g,src3,a,b,cc,grow);tri(g,src3,a,cc,d,grow)}}
function tri(g,img,p0,p1,p2,grow){const[s0x,s0y,d0x,d0y]=p0,[s1x,s1y,d1x,d1y]=p1,[s2x,s2y,d2x,d2y]=p2,den=(s1x-s0x)*(s2y-s0y)-(s2x-s0x)*(s1y-s0y);if(!den)return;
 const a=((d1x-d0x)*(s2y-s0y)-(d2x-d0x)*(s1y-s0y))/den,c=((d2x-d0x)*(s1x-s0x)-(d1x-d0x)*(s2x-s0x))/den,b=((d1y-d0y)*(s2y-s0y)-(d2y-d0y)*(s1y-s0y))/den,d=((d2y-d0y)*(s1x-s0x)-(d1y-d0y)*(s2x-s0x))/den,e=d0x-a*s0x-c*s0y,f2=d0y-b*s0x-d*s0y;
 const mx=(d0x+d1x+d2x)/3,my=(d0y+d1y+d2y)/3,ex=(x,y)=>{const dx=x-mx,dy=y-my,l=Math.hypot(dx,dy)||1;return[x+dx/l*grow,y+dy/l*grow]};
 g.save();g.beginPath();let q=ex(d0x,d0y);g.moveTo(q[0],q[1]);q=ex(d1x,d1y);g.lineTo(q[0],q[1]);q=ex(d2x,d2y);g.lineTo(q[0],q[1]);g.closePath();g.clip();g.transform(a,b,c,d,e,f2);const x0=Math.max(0,Math.floor(Math.min(s0x,s1x,s2x))-2),y0=Math.max(0,Math.floor(Math.min(s0y,s1y,s2y))-2),x1=Math.min(img.width,Math.ceil(Math.max(s0x,s1x,s2x))+2),y1=Math.min(img.height,Math.ceil(Math.max(s0y,s1y,s2y))+2);if(x1>x0&&y1>y0)g.drawImage(img,x0,y0,x1-x0,y1-y0,x0,y0,x1-x0,y1-y0);g.restore()}
function objBox(obj,side,T){if(!obj)return null;
 if(obj.box)return{x0:obj.box.x*W(),y0:obj.box.y*H(),x1:(obj.box.x+obj.box.w)*W(),y1:(obj.box.y+obj.box.h)*H()};
 const el=obj.el&&elById(obj.el);if(!el)return null;const tt=side==='A'?Math.min(T-.002,el.end):Math.max(T+.002,el.start);return elBox(el,clamp(tt,el.start,el.end))}
let bc=b=>[(b.x0+b.x1)/2,(b.y0+b.y1)/2];
let bw=b=>Math.max(4,b.x1-b.x0);
let bh=b=>Math.max(4,b.y1-b.y0);
function centredBox(b,f){const k=f*Math.min(W()/bw(b),H()/bh(b)),w=bw(b)*k,h=bh(b)*k;return{x0:W()/2-w/2,x1:W()/2+w/2,y0:H()/2-h/2,y1:H()/2+h/2}}
function drawXf(g,buf,c,s,from,blur,alpha){g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=alpha==null?1:alpha;if(hasFilter&&blur>.3)g.filter=`blur(${blur.toFixed(1)}px)`;
 g.translate(c[0]*K,c[1]*K);g.scale(s,s);g.translate(-from[0]*K,-from[1]*K);g.drawImage(buf,0,0);g.restore()}
function twin(o,T){return o.type==='zoomarea'?[T-o.dur,T]:[T-o.dur/2,T+o.dur/2]}
let DV={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
function tdirOf(o){return o.tdir||(o.type==='edge'?'up':'left')}
function zoomComp(A,p,t,a,g){const o=P.shots[A].out,T=a[A+1],d=o.dur,half=d/2,before=t<T,q=clamp((t-(T-half))/half,0,1),r=clamp((t-T)/half,0,1);
 g.fillStyle='#000';g.fillRect(0,0,FW,FH);
 
 if(o.type==='zoom'){const io=E.io(p);if(before||p<.65){screenPic(bA,A,t,a,T,'A');const zi=o.zio!=='out',sA=1+1.6*p*p;drawXf(g,bA,[W()/2,H()/2],zi?sA:1/sA,[W()/2,H()/2],18*p*K)}
  if(!before||p>.35){screenPic(bB,A+1,t,a,T,'B');const zi=o.zio!=='out',sB=1.6-.6*E.o3(p);drawXf(g,bB,[W()/2,H()/2],zi?sB:1/sB,[W()/2,H()/2],18*(1-p)*K,clamp((p-.35)/.3,0,1))}return}
 let BA,BB;const C=[W()/2,H()/2];
 if(o.type==='matchzoom'){BA=objBox(o.objA,'A',T)||{x0:W()*.4,x1:W()*.6,y0:H()*.4,y1:H()*.6};BB=objBox(o.objB,'B',T)||{x0:0,y0:0,x1:W(),y1:H()}}
 else if(o.zdir==='in'){BA=objBox(o.objA,'A',T)||{x0:W()*.4,x1:W()*.6,y0:H()*.4,y1:H()*.6};BB=centredBox(BA,o.fill||1)}
 else{BB=objBox(o.objB,'B',T)||{x0:W()*.4,x1:W()*.6,y0:H()*.4,y1:H()*.6}}
 const sw=o.swap==='dissolve'?.09:0,mb=o.mblur?1:0;
 const drawA=(al)=>{screenPic(bA,A,t,a,T,'A');if(o.type==='zoomcut'&&o.zdir==='out'){const e=ease(o.ease,o.str,q);drawXf(g,bA,C,1+.15*e,C,(mb*8*e+(o.swap==='blur'?10*q:0))*K,al);return}
  const k=Math.sqrt(bw(BB)*bh(BB)/(bw(BA)*bh(BA))),e=ease(o.ease,o.str,q),s=Math.pow(k,e),cA=bc(BA),cB=bc(BB),c=[cA[0]+(cB[0]-cA[0])*e,cA[1]+(cB[1]-cA[1])*e];
  drawXf(g,bA,c,s,cA,(mb*Math.min(16,Math.abs(Math.log(k))*7)*Math.sin(Math.PI*clamp(q,0,1))*.9+(o.swap==='blur'?10*q:0))*K,al)};
 const drawB=(al)=>{screenPic(bB,A+1,t,a,T,'B');if(o.type==='zoomcut'&&o.zdir==='out'){const fb2=centredBox(BB,o.fill||1),k=bw(fb2)/bw(BB),e=ease(o.ease,o.str,r),s=Math.pow(k,1-e),cB=bc(BB),c=[C[0]+(cB[0]-C[0])*e,C[1]+(cB[1]-C[1])*e];drawXf(g,bB,c,s,cB,(mb*8*(1-e)+(o.swap==='blur'?10*(1-r):0))*K,al);return}
  const k=bw(BB)/bw(BA),e=E.o3(r),s=k>=1?1+.07*(1-e):1-.05*(1-e),cB=bc(BB);drawXf(g,bB,cB,s,cB,(o.swap==='blur'?10*(1-r):0)*K,al)};
 if(sw&&Math.abs(t-T)<sw){drawA(1);drawB(clamp((t-(T-sw))/(2*sw),0,1))}else if(before)drawA(1);else drawB(1)}
function revealMask(el,o,t,T){const m=mctx;m.setTransform(1,0,0,1,0,0);m.clearRect(0,0,FW,FH);
 let dir=o.dir;if(!dir||dir==='auto'){const b0=elBox(el,clamp(T-o.dur/2,el.start,el.end)),b1=elBox(el,clamp(T+o.dur/2,el.start,el.end)),c0=bc(b0),c1=bc(b1),dx=c1[0]-c0[0],dy=c1[1]-c0[1];
  if(Math.max(Math.abs(dx),Math.abs(dy))<20)return null;dir=Math.abs(dx)>=Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down')}
 const B=elBox(el,t),cx=bc(B)[0]*K,cy=bc(B)[1]*K,hor=dir==='left'||dir==='right';let edges=null;
 if(o.edge==='outline'){m.setTransform(K,0,0,K,0,0);(isN(el)?kids(el):[el]).forEach(k=>drawEl(m,k,t,{plain:true}));m.setTransform(1,0,0,1,0,0);
  let id;try{id=m.getImageData(0,0,FW,FH).data}catch(err){id=null}const N=hor?FH:FW,M=hor?FW:FH;if(!id){m.clearRect(0,0,FW,FH);edges=null}else{edges=new Array(N).fill(null);
  for(let i=0;i<N;i+=2){let v=null;if(dir==='left'){for(let x=M-1;x>=0;x-=2)if(id[(i*FW+x)*4+3]>40){v=x;break}}else if(dir==='right'){for(let x=0;x<M;x+=2)if(id[(i*FW+x)*4+3]>40){v=x;break}}
   else if(dir==='up'){for(let y=M-1;y>=0;y-=2)if(id[(y*FW+i)*4+3]>40){v=y;break}}else{for(let y=0;y<M;y+=2)if(id[(y*FW+i)*4+3]>40){v=y;break}}edges[i]=v;if(i+1<N)edges[i+1]=v}
  let last=null;for(let i=0;i<N;i++){if(edges[i]!=null)last=edges[i];else edges[i]=last}last=null;for(let i=N-1;i>=0;i--){if(edges[i]!=null)last=edges[i];else edges[i]=last}
  if(edges[0]==null)edges=null;m.clearRect(0,0,FW,FH)}}
 m.fillStyle='#fff';const N=hor?FH:FW;let sl=hor?cx:cy;if(!edges){const X=opaqueExt(el,t),bb={x0:B.x0*K,x1:B.x1*K,y0:B.y0*K,y1:B.y1*K},q=X||bb;sl=dir==='left'?q.x1:dir==='right'?q.x0:dir==='up'?q.y1:q.y0}
 for(let i=0;i<N;i++){const e=edges?edges[i]:sl;if(dir==='left')m.fillRect(e,i,FW-e,1);else if(dir==='right')m.fillRect(0,i,e,1);else if(dir==='up')m.fillRect(i,e,1,FH-e);else m.fillRect(i,0,1,e)}
 return true}
function comp(A,p,t,a,g){const o=P.shots[A].out,type=o.type,w=FW,h=FH,io=E.io(p),T=a[A+1],picAB=()=>{screenPic(bA,A,t,a,T,'A');screenPic(bB,A+1,t,a,T,'B')};g.setTransform(1,0,0,1,0,0);
 if(FXT[type]){if(type==='speedramp'){const tw=rampT(t,T,o);if(t<T)screenPic(bA,A,tw,a,T,'A');else screenPic(bB,A+1,tw,a,T,'B')}else picAB();fxComp(g,bA,bB,w,h,type,o,p,A*7.31+1.7);return}
 if(type==='dissolve'){picAB();g.drawImage(bA,0,0);g.globalAlpha=io;g.drawImage(bB,0,0);g.globalAlpha=1}
 else if(type==='object'){picAB();g.drawImage(bA,0,0);const e2=o.el2&&elById(o.el2),el=t>=T&&e2?e2:o.el&&elById(o.el);let done=false;
  if(el&&t>=el.start&&t<=el.end&&revealMask(el,o,t,T)){const tc=tmpC.getContext('2d');tc.setTransform(1,0,0,1,0,0);tc.globalCompositeOperation='source-over';tc.clearRect(0,0,w,h);
   if(hasFilter&&o.soft>0)tc.filter=`blur(${(o.soft*K).toFixed(1)}px)`;tc.drawImage(mskC,0,0);if(hasFilter)tc.filter='none';tc.globalCompositeOperation='source-in';tc.drawImage(bB,0,0);tc.globalCompositeOperation='source-over';g.drawImage(tmpC,0,0);done=true}
  if(!done&&t>=T)g.drawImage(bB,0,0);else if(done&&p>.75){g.globalAlpha=E.io((p-.75)/.25);g.drawImage(bB,0,0);g.globalAlpha=1}}
 else if(type==='wipe'){picAB();const d=tdirOf(o),hor=d==='left'||d==='right',L=hor?w:h,e=d==='left'||d==='up'?L*(1.2-1.4*io):L*(-.2+1.4*io),ec=clamp(e,0,L);
  g.drawImage(bA,0,0);g.save();g.beginPath();if(d==='left')g.rect(ec,0,w-ec,h);else if(d==='right')g.rect(0,0,ec,h);else if(d==='up')g.rect(0,ec,w,h-ec);else g.rect(0,0,w,ec);g.clip();g.drawImage(bB,0,0);g.restore();
  const bw2=L*.2,gr=hor?g.createLinearGradient(e-bw2/2,0,e+bw2/2,0):g.createLinearGradient(0,e-bw2/2,0,e+bw2/2);gr.addColorStop(0,'rgba(8,8,8,0)');gr.addColorStop(.3,'rgba(8,8,8,.97)');gr.addColorStop(.7,'rgba(8,8,8,.97)');gr.addColorStop(1,'rgba(8,8,8,0)');g.fillStyle=gr;if(hor)g.fillRect(e-bw2/2,0,bw2,h);else g.fillRect(0,e-bw2/2,w,bw2)}
 else if(type==='edge'){picAB();const d=tdirOf(o),v=DV[d],bl=14*Math.sin(Math.PI*p)*K,ax=v[0]*w*io,ay=v[1]*h*io,bx=-v[0]*w*(1-io),by=-v[1]*h*(1-io);
  if(hasFilter&&bl>.3)g.filter=`blur(${bl.toFixed(1)}px)`;g.drawImage(bA,ax,ay);g.drawImage(bB,bx,by);if(hasFilter)g.filter='none';
  g.fillStyle='#2a1a10';if(v[0])g.fillRect((v[0]>0?bx+w:bx)-w*.035,0,w*.07,h);else g.fillRect(0,(v[1]>0?by+h:by)-h*.06,w,h*.12)}
 g.setTransform(1,0,0,1,0,0)}
let TDESC0={cut:'Straight cut to the next scene.',dissolve:'The next scene fades in over this one.',edge:'Both scenes slide together past a dark edge.',wipe:'A dark band wipes the next scene in.',zoom:'Push through this scene into the next.',object:'An element slides away and uncovers the next scene behind it.',zoomarea:'The camera moves into an area, or pulls back to one, and the next scene starts there.',matchzoom:'Zoom into an object until it matches one on the next scene.',zoomcut:'Rush into an object, then land on the next scene.'};
let TDESC=Object.assign({},TDESC0,Object.fromEntries(Object.keys(FXINFO).map(k=>[k,FXINFO[k][2]])),{cut:'A straight hard cut to the next scene.',dissolve:'The next scene fades in over this one.',object:'Masking: an element slides away and uncovers the next scene behind its outline (rotoscope-style reveal).'});
let OVN={rain:'Rain',grain:'Film grain',vignette:'Vignette',paper:'Paper texture',texture:'Texture overlay',dust:'Film dust',scratch:'Film scratches',flicker:'Film flicker',leak:'Light leak',scan:'TV scanlines',vhs:'VHS noise',lines:'Straight lines',grid:'Grid lines',clip:'Film clip overlay'};
function cleanOv(o){o=o&&typeof o==='object'?o:{};const own9=FXO[o.kind]?FXO[o.kind].blend:o.kind==='clip'?'screen':'multiply';/* projects from before were given Multiply by mistake, which hid light things */if(!o.v&&o.blend==='multiply'&&own9!=='multiply')o={...o,blend:''};return{v:2,kind:OVN[o.kind]?o.kind:'grain',amt:clamp(num(o.amt,1),0,3),ang:clamp(num(o.ang,12),-60,60),spd:clamp(num(o.spd,1),.1,4),fin:clamp(num(o.fin,.4),0,10),fout:clamp(num(o.fout,.4),0,10),tex:typeof o.tex==='string'&&o.tex?o.tex:'b:crumple',blend:BLENDS[o.blend]?o.blend:FXO[o.kind]||o.kind==='clip'?'':'multiply',sc:clamp(num(o.sc,1),.1,10),fit:o.fit==='cover'?'cover':'tile',boil:clamp(num(o.boil,2),0,24),dx:clamp(num(o.dx,0),-400,400),dy:clamp(num(o.dy,0),-400,400),flick:clamp(num(o.flick,0),0,1),p:cleanFxp(o.kind,o.p),clip:CLIPS[o.clip]?o.clip:'grunge_dust',cspd:clamp(num(o.cspd,1),.1,4),coff:clamp(num(o.coff,0),0,600),cflip:!!o.cflip}}
function drawOvEls(g,t,ok){const ov=P.els.filter(e=>isO(e)&&!e.hidden&&(!ok||ok(e))&&t>=e.start-1e-6&&t<=e.end+1e-6);if(!ov.length)return;const w=W(),h=H(),c=g.canvas;
 g.save();g.setTransform(K,0,0,K,0,0);g.globalCompositeOperation='source-over';if(hasFilter)g.filter='none';
 for(const el of ov){const o=el.ov||cleanOv(),st=evalEl(el,t),fi=o.fin>0?clamp((t-el.start)/o.fin,0,1):1,fo=o.fout>0?clamp((el.end-t)/o.fout,0,1):1,al=clamp(st.op,0,1)*fi*fo*(solo.size&&!solo.has(el.id)?0:1);if(al<=.003)continue;
  g.save();g.setTransform(K,0,0,K,0,0);g.globalAlpha=al;
  if(o.kind==='rain'){const an=o.ang*Math.PI/180;g.fillStyle=`rgba(16,24,40,${(.16*Math.min(1.5,o.amt)).toFixed(3)})`;g.fillRect(0,0,w,h);const cw=Math.round(c.width*(liteQ?.5:1)),ch=Math.round(c.height*(liteQ?.5:1)),G=glShade('rain',cw,ch,null,null,{t:t-el.start+2,q0:o.amt,q1:an,q2:o.spd,q3:.95});
   if(G){g.setTransform(1,0,0,1,0,0);g.drawImage(G,0,0,cw,ch,0,0,c.width,c.height)}
   else{/* near drops are long, fast and soft, far ones short and thin */const u=h/1080;g.lineCap='round';for(const[share,len0,wid,sp1,a0]of[[.6,46,1.1,1300,.3],[.3,90,2,1900,.42],[.1,210,4.2,2700,.3]]){g.strokeStyle=`rgba(218,230,255,${a0})`;g.lineWidth=wid*u;g.beginPath();const nn=Math.round((draftQ?120:330)*share*o.amt);for(let n=0;n<nn;n++){const id=n+share*999,sp=(.8+hash(id*3.1)*.4)*o.spd,len=len0*u*(.6+hash(id*5.3)*.8),py=(hash(id*7.7)*(h+2*len)+t*sp1*u*sp)%(h+2*len)-len,px=((hash(id)*w*1.4+py*Math.tan(an))%(w*1.4)+w*1.4)%(w*1.4)-w*.2;g.moveTo(px,py);g.lineTo(px-Math.sin(an)*len,py+Math.cos(an)*len)}g.stroke()}}}
  else if(o.kind==='vignette'){const vg=g.createRadialGradient(w/2,h/2,h*.35,w/2,h/2,h*.95);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(.5,`rgba(0,0,0,${clamp(.24*o.amt,0,1).toFixed(3)})`);vg.addColorStop(1,`rgba(0,0,0,${clamp(.72*o.amt,0,1).toFixed(3)})`);g.fillStyle=vg;g.fillRect(0,0,w,h)}
  else if(o.kind==='paper')drawPaper(g,c,t,o,al);
  else if(o.kind==='texture')drawTexOv(g,c,t,o,al);
  else if(FXO[o.kind])drawFxo(g,c,t,o,al);
  else if(o.kind==='clip')drawClipOv(g,c,t,el,al);
  else{for(let a=.4*o.amt;a>.004;a-=1)grainDraw(g,c,t,al*Math.min(1,a),1.5*(o.sc||1))}
  g.restore()}
 g.restore()}
let SHPF=['rad','inner','thick','headL','skew','sides','pts'];
let SHPSTEP={sides:1,pts:1};
function shpBase(el){const s=el.sh,r={};SHPF.forEach(f=>r[f]=s[f]);return r}
function shpAt(el,t){let cur=shpBase(el);if(el.segs.length<2||!el.segs.some(g=>g.shp))return null;
 for(let k=1;k<el.segs.length;k++){const sg=el.segs[k];if(t<sg.t)break;if(!sg.shp)continue;const tgt=Object.assign({},cur,sg.shp||{}),nb=shpNb(el,k),dur=Math.max(.05,Math.min(sg.dur,nb-sg.t)),u=(t-sg.t)/dur;
  if(u>=1)cur=tgt;else{const e=ease(sg.ease,sg.str,u),o={};SHPF.forEach(f=>{const p=cur[f],q=tgt[f];o[f]=p==null||q==null?(q==null?p:q):SHPSTEP[f]?(e<.5?p:q):p+(q-p)*e});cur=o}}
 return cur}
function shpEl(el,t){const v=shpAt(el,t);if(!v)return el;const s=Object.assign({},el.sh);SHPF.forEach(f=>{if(v[f]!=null)s[f]=v[f]});return Object.assign({},el,{sh:s})}
let num=(v,d)=>{v=parseFloat(v);return isNaN(v)?d:v};
let str=(v,d)=>v==null?d:String(v);
let LTYPES={point:'Point (bulb)',spot:'Spot',sun:'Sun (soft, all depths)',rim:'Rim (edge light)'};
function mkLight(type,o){const d={point:{x:.3,y:.3,z:0,c:'#ffd9a0',i:1.2,r:.45,soft:.6},spot:{x:.5,y:.05,z:-.2,c:'#ffffff',i:1.6,r:.75,ang:90,cone:40,soft:.5},sun:{x:.1,y:.1,z:0,c:'#ffc27a',i:.8,r:1,ang:30,soft:.8},rim:{x:.85,y:.25,z:.5,c:'#9fd2ff',i:1.4,r:.6,soft:.5,w:10}}[type]||{};
 return Object.assign({id:uid('lt'),type,name:LTYPES[type].split(' ')[0],reach:1.5,flick:0,pulse:0,anim:false,x2:null,y2:null,z2:null,i2:null,ang:0,cone:40,w:10},d,o||{})}
function mkLights(o){return Object.assign({on:false,amb:.55,ambC:'#ffffff',list:[]},o||{})}
function cleanLights(L){L=L&&typeof L==='object'?L:{};const o=mkLights({on:!!L.on,amb:clamp(num(L.amb,.55),0,1.5),ambC:/^#[0-9a-f]{6}$/i.test(L.ambC)?L.ambC:'#ffffff'});
 o.list=(Array.isArray(L.list)?L.list:[]).filter(x=>x&&LTYPES[x.type]).map(x=>{const b=mkLight(x.type);for(const k of Object.keys(b)){if(k==='id'||k==='type')continue;if(typeof b[k]==='number'&&x[k]!=null)b[k]=num(x[k],b[k]);else if(typeof b[k]==='string'&&typeof x[k]==='string')b[k]=x[k];else if(typeof b[k]==='boolean')b[k]=!!x[k];else if(b[k]===null&&x[k]!=null)b[k]=num(x[k],null)}b.id=str(x.id,b.id);if(!/^#[0-9a-f]{6}$/i.test(b.c))b.c='#ffffff';return b});return o}
let LPRE={night:['Moody night',{amb:.32,ambC:'#8fa6d8'},[['point',{name:'Street lamp',x:.72,y:.28,z:.3,c:'#ffb35c',i:1.6,r:.4}],['rim',{name:'Moon rim',x:.15,y:.1,z:.6,c:'#a9c8ff',i:.8,w:7}]]],
 golden:['Golden hour',{amb:.7,ambC:'#ffe3c4'},[['sun',{name:'Low sun',x:.05,y:.35,c:'#ffb066',i:.9,ang:15}],['rim',{name:'Sun rim',x:.05,y:.35,z:.4,c:'#ffcf8a',i:1.2}]]],
 studio:['Studio 3-point',{amb:.45,ambC:'#ffffff'},[['point',{name:'Key',x:.25,y:.3,z:-.3,c:'#fff3e0',i:1.4,r:.6}],['point',{name:'Fill',x:.8,y:.45,z:-.3,c:'#dfe9ff',i:.6,r:.6}],['rim',{name:'Back',x:.7,y:.1,z:.6,c:'#ffffff',i:1.4}]]],
 neon:['Neon',{amb:.28,ambC:'#6b6f9a'},[['point',{name:'Magenta',x:.18,y:.4,z:.1,c:'#ff3fd0',i:1.6,r:.45}],['point',{name:'Cyan',x:.85,y:.55,z:.1,c:'#2fe6ff',i:1.6,r:.45}]]],
 spot:['Spotlight',{amb:.18,ambC:'#ffffff'},[['spot',{name:'Spot',x:.5,y:0,z:-.2,c:'#fff6e6',i:1.9,r:.9,ang:90,cone:34}]]],
 fire:['Firelight',{amb:.3,ambC:'#a0806a'},[['point',{name:'Fire',x:.5,y:.85,z:0,c:'#ff8a3a',i:1.7,r:.55,flick:.45}]]]};
function lightAt(Lt,sh,u){const q=Lt.anim&&sh.dur>0?E.io(clamp(u/sh.dur,0,1)):0,lp=(a,b)=>b==null?a:a+(b-a)*q;let i=lp(Lt.i,Lt.i2);
 if(Lt.flick)i*=1-Lt.flick*.55*(hash(Math.floor(u*14)+Lt.x*97)*.7+hash(Math.floor(u*31)+3.3)*.3);if(Lt.pulse)i*=1-Lt.pulse*.5*(1+Math.sin(u*Math.PI*2/1.4));
 return{x:lp(Lt.x,Lt.x2),y:lp(Lt.y,Lt.y2),z:lp(Lt.z,Lt.z2),i:Math.max(0,i)}}
function lightScr(sh,u,x,y,z){const c=evalCam(sh,u),d=1-1/c.s,den=Math.max(.05,1+z-d),sl=(1+z)/den,w=W(),h=H();let X=w/2-(c.cx-.5)*w/den+sl*(x*w-w/2),Y=h/2-(c.cy-.5)*h/den+sl*(y*h-h/2);const CM=camMat(c);let zm=1;if(CM){[X,Y]=mp(CM,X,Y);zm=c.k.zoom/50}return{X,Y,s:sl*zm,gone:1+z-d<.06}}
let hexA=(c,a)=>{const[r,g,b]=hex2rgb(c);return`rgba(${r},${g},${b},${clamp(a,0,1).toFixed(3)})`};
let lmFrame=0;
let lmCache=new Map();
let lmPool=[];
function lmCanvas(j,w,h){const c=lmPool[j]||(lmPool[j]=document.createElement('canvas'));if(c.width!==w||c.height!==h){c.width=w;c.height=h}const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.filter='none';g.clearRect(0,0,w,h);return[c,g]}
function lightMaps(sh,u,z){const key=`${lmFrame}|${sh.id}|${r3(u)}|${r3(z)}`;if(lmCache.has(key))return lmCache.get(key);if(lmCache.size>48)lmCache.clear();
 const LS=sh.lights,q=4,w=Math.max(2,Math.ceil(FW/q)),h=Math.max(2,Math.ceil(FH/q)),j=lmCache.size*2,[m,g]=lmCanvas(j,w,h),[hl,g2]=lmCanvas(j+1,w,h),s=K/q;
 const[ar,ag,ab]=hex2rgb(LS.ambC);g.fillStyle=`rgb(${Math.round(ar*Math.min(1,LS.amb))},${Math.round(ag*Math.min(1,LS.amb))},${Math.round(ab*Math.min(1,LS.amb))})`;g.fillRect(0,0,w,h);g.globalCompositeOperation='lighter';g2.globalCompositeOperation='lighter';
 let anyH=false;const rims=[];
 for(const Lt of LS.list){const L=lightAt(Lt,sh,u);if(L.i<=0)continue;if(Lt.type==='rim'){rims.push([Lt,L]);continue}
  const f=Lt.type==='sun'?1:Math.exp(-Math.pow((z-L.z)/Math.max(.1,Lt.reach),2));if(f<.02)continue;const P2=lightScr(sh,u,L.x,L.y,L.z);if(P2.gone)continue;const X=P2.X*s,Y=P2.Y*s,R=Math.max(4,Lt.r*W()*P2.s*s),I=L.i*f,hi=clamp(I-.75,0,2)*.38;if(hi>.01)anyH=true;
  const paint=(gg,a)=>{if(Lt.type==='sun'){const an=Lt.ang*Math.PI/180,dx=Math.cos(an)*Math.hypot(w,h),dy=Math.sin(an)*Math.hypot(w,h),gr=gg.createLinearGradient(X,Y,X+dx,Y+dy);gr.addColorStop(0,hexA(Lt.c,a));gr.addColorStop(1,hexA(Lt.c,a*(1-Lt.soft*.85)));gg.fillStyle=gr;gg.fillRect(0,0,w,h);return}
   const gr=gg.createRadialGradient(X,Y,0,X,Y,R),mid=clamp(1-Lt.soft,.05,.95);gr.addColorStop(0,hexA(Lt.c,a));gr.addColorStop(mid*.6,hexA(Lt.c,a*.8));gr.addColorStop(Math.min(.97,mid*.6+.4),hexA(Lt.c,a*.25));gr.addColorStop(1,hexA(Lt.c,0));
   if(Lt.type==='spot'&&gg.createConicGradient){const[tc,tq]=lmCanvas(200,w,h);tq.fillStyle=gr;tq.fillRect(0,0,w,h);const an=Lt.ang*Math.PI/180,hc=clamp(Lt.cone,4,170)*Math.PI/360,fe=hc*clamp(Lt.soft,.05,1),cg=tq.createConicGradient(an-hc-fe,X,Y),span=2*(hc+fe)/(Math.PI*2);
    cg.addColorStop(0,'rgba(0,0,0,0)');cg.addColorStop(fe/(Math.PI*2),'#000');cg.addColorStop(Math.max(fe/(Math.PI*2),span-fe/(Math.PI*2)),'#000');cg.addColorStop(Math.min(1,span),'rgba(0,0,0,0)');cg.addColorStop(1,'rgba(0,0,0,0)');tq.globalCompositeOperation='destination-in';tq.fillStyle=cg;tq.fillRect(0,0,w,h);gg.drawImage(tc,0,0);return}
   gg.fillStyle=gr;gg.fillRect(0,0,w,h)};
  paint(g,Math.min(1.5,I)*.85);if(hi>.01)paint(g2,hi)}
 const out={m,hl:anyH?hl:null,rims};lmCache.set(key,out);return out}
function lightCanvas(c,x0,y0,sh,u,z){const LM=lightMaps(sh,u,z),q=c.getContext('2d'),w=c.width,h=c.height,s=FW/LM.m.width,[orig,oq]=lmCanvas(201,w,h);
 oq.drawImage(c,0,0);q.save();q.setTransform(1,0,0,1,0,0);q.globalAlpha=1;q.filter='none';
 q.globalCompositeOperation='multiply';q.drawImage(LM.m,x0/s,y0/s,w/s,h/s,0,0,w,h);
 if(LM.hl){q.globalCompositeOperation='screen';q.drawImage(LM.hl,x0/s,y0/s,w/s,h/s,0,0,w,h)}
 for(const[Lt,L]of LM.rims){const f=Math.exp(-Math.pow((z-L.z)/Math.max(.1,Lt.reach),2));if(f<.05)continue;const P2=lightScr(sh,u,L.x,L.y,L.z),cx=P2.X*K-x0,cy=P2.Y*K-y0,mx=w/2,my=h/2,dl=Math.hypot(cx-mx,cy-my)||1,ww=Math.max(1.5,(Lt.w||10)*K),dx=(cx-mx)/dl*ww,dy=(cy-my)/dl*ww;
  const[rc,rq]=lmCanvas(202,w,h);rq.drawImage(orig,0,0);rq.globalCompositeOperation='source-in';rq.fillStyle=Lt.c;rq.fillRect(0,0,w,h);rq.globalCompositeOperation='destination-out';rq.drawImage(orig,-dx,-dy);
  q.globalCompositeOperation='lighter';q.globalAlpha=clamp(L.i*f*.55,0,1);q.drawImage(rc,0,0);q.globalAlpha=clamp(L.i*f*.3,0,1);q.drawImage(rc,dx*.35,dy*.35);q.globalAlpha=1}
 q.globalCompositeOperation='destination-in';q.drawImage(orig,0,0);q.restore()}
function shpNb(el,k){const S=el.segs;for(let j=k+1;j<S.length;j++)if(S[j].shp&&Object.keys(S[j].shp).length)return S[j].t;return el.end}
function r2(v){return Math.round(v*100)/100}
let flushAt=0;
function flushCaches(why){const now=performance.now();if(now-flushAt<300)return;flushAt=now;[keyCache,txCache,shCache,maskCache,lmCache].forEach(m=>{try{m.clear()}catch(e){}});
 try{grainC.forEach(c=>{const g=c.getContext('2d'),d=g.createImageData(c.width,c.height);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0)})}catch(e){}
 mark();if(why)console.info('preview caches rebuilt:',why)}
let GPU={ok:null,gl:null,c:null,v2:false,name:'',off:false,prog:null,loc:null,tex:null,used:0};
function gpuInit(){if(GPU.ok!==null)return GPU.ok;GPU.ok=false;if(GPU.off)return false;
 try{const c=document.createElement('canvas');c.width=c.height=16;const opt={alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'high-performance'};
  let gl=c.getContext('webgl2',opt),v2=!!gl;if(!gl){gl=c.getContext('webgl',opt)||c.getContext('experimental-webgl',opt);if(gl&&!gl.getExtension('OES_standard_derivatives'))gl=null}if(!gl)return false;
  const vs=v2?'#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}':'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const body='vec2 px=vec2(gl_FragCoord.x,S.y-gl_FragCoord.y);vec3 q=H*vec3(px,1.);if(q.z<=0.)discard;vec2 uv=q.xy/q.z;vec2 fw=max(fwidth(uv),vec2(1e-6));float e=min(min(uv.x,1.-uv.x)/fw.x,min(uv.y,1.-uv.y)/fw.y);float a=clamp(e+.5,0.,1.);if(a<=0.)discard;';
  const fs=v2?'#version 300 es\nprecision highp float;uniform mat3 H;uniform vec2 S;uniform sampler2D T;out vec4 o;void main(){'+body+'o=texture(T,clamp(uv,0.,1.))*a;}'
   :'#extension GL_OES_standard_derivatives : enable\nprecision highp float;uniform mat3 H;uniform vec2 S;uniform sampler2D T;void main(){'+body+'gl_FragColor=texture2D(T,clamp(uv,0.,1.))*a;}';
  const sh=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s};
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.bindAttribLocation(pr,0,'p');gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(([k,v])=>gl.texParameteri(gl.TEXTURE_2D,k,v));
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.disable(gl.BLEND);gl.clearColor(0,0,0,0);
  GPU.loc={H:gl.getUniformLocation(pr,'H'),S:gl.getUniformLocation(pr,'S'),T:gl.getUniformLocation(pr,'T')};gl.uniform1i(GPU.loc.T,0);
  try{const di=gl.getExtension('WEBGL_debug_renderer_info');GPU.name=String(di?gl.getParameter(di.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)).replace(/^ANGLE \(|\)$/g,'')}catch(e){}
  c.addEventListener('webglcontextlost',e=>{e.preventDefault();GPU.ok=false});c.addEventListener('webglcontextrestored',()=>{GPU.ok=null;GPU.gl=null;flushCaches('graphics chip restored')});
  Object.assign(GPU,{gl,c,v2,prog:pr,tex});GPU.ok=true}catch(e){console.warn('GPU drawing not available:',e);GPU.ok=false}return GPU.ok}
function sqToQuad(P4){const[[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=P4,dx1=x1-x2,dx2=x3-x2,dy1=y1-y2,dy2=y3-y2,sx=x0-x1+x2-x3,sy=y0-y1+y2-y3,den=dx1*dy2-dx2*dy1;if(Math.abs(den)<1e-9)return null;
 const gg=(sx*dy2-dx2*sy)/den,hh=(dx1*sy-sx*dy1)/den;return[[x1-x0+gg*x1,x3-x0+hh*x3,x0],[y1-y0+gg*y1,y3-y0+hh*y3,y0],[gg,hh,1]]}
function inv3(m){const[[a,b,c],[d,e,f],[g,h,i]]=m,A=e*i-f*h,B=-(d*i-f*g),C=d*h-e*g,det=a*A+b*B+c*C;if(Math.abs(det)<1e-12)return null;const s=1/det;
 return[[A*s,-(b*i-c*h)*s,(b*f-c*e)*s],[B*s,(a*i-c*g)*s,-(a*f-c*d)*s],[C*s,-(a*h-b*g)*s,(a*e-b*d)*s]]}
function gpuWarp(g,src,ow,oh,res,k,G,cx,cy){if(!GPU.pick||!gpuInit())return false;
 try{const F=focal(),C=[[0,0],[ow,0],[ow,oh],[0,oh]].map(([px,py])=>proj3((px-ow/2)/res*k,(py-oh/2)/res*k,G.rx,G.ry,G.rot));if(C.some(p=>F+p[2]<F*.08))return false;
  const m=g.getTransform(),D=C.map(p=>{const x=cx+p[0],y=cy+p[1];return[m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f]}),cw=g.canvas.width,ch=g.canvas.height,xs=D.map(d=>d[0]),ys=D.map(d=>d[1]);
  const x0=Math.floor(Math.max(0,Math.min(...xs)-1)),y0=Math.floor(Math.max(0,Math.min(...ys)-1)),x1=Math.ceil(Math.min(cw,Math.max(...xs)+1)),y1=Math.ceil(Math.min(ch,Math.max(...ys)+1)),w=x1-x0,h=y1-y0;
  if(w<=0||h<=0)return true;if(w>4096||h>4096)return false;
  const M=sqToQuad(D.map(([x,y])=>[x-x0,y-y0])),Hm=M&&inv3(M);if(!Hm)return false;
  const gl=GPU.gl,c=GPU.c;if(c.width<w||c.height<h){c.width=Math.max(c.width,Math.min(4096,Math.ceil(w*1.15)));c.height=Math.max(c.height,Math.min(4096,Math.ceil(h*1.15)))}
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT);gl.bindTexture(gl.TEXTURE_2D,GPU.tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
  gl.uniformMatrix3fv(GPU.loc.H,false,[Hm[0][0],Hm[1][0],Hm[2][0],Hm[0][1],Hm[1][1],Hm[2][1],Hm[0][2],Hm[1][2],Hm[2][2]]);gl.uniform2f(GPU.loc.S,w,h);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(c,0,c.height-h,w,h,x0,y0,w,h);g.restore();GPU.used++;return true}
 catch(e){console.warn('GPU drawing switched off:',e);GPU.ok=false;return false}}
let extC=document.createElement('canvas');
let extG=extC.getContext('2d',{willReadFrequently:true});
function opaqueExt(el,t){const s=.25,w=Math.max(8,Math.round(FW*3*s)),h=Math.max(8,Math.round(FH*3*s));if(extC.width!==w||extC.height!==h){extC.width=w;extC.height=h}
 const g=extG;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.setTransform(K*s,0,0,K*s,FW*s,FH*s);try{(isN(el)?kids(el):[el]).forEach(k=>drawEl(g,k,t,{plain:true}))}catch(e){}g.setTransform(1,0,0,1,0,0);
 let d;try{d=g.getImageData(0,0,w,h).data}catch(e){return null}let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
 for(let y=0;y<h;y++){const r=y*w*4;for(let x=0;x<w;x++)if(d[r+x*4+3]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
 if(x1<x0)return null;return{x0:x0/s-FW,x1:(x1+1)/s-FW,y0:y0/s-FH,y1:(y1+1)/s-FH}}
let easeIO=u=>u<.5?2*u*u:1-2*(1-u)*(1-u);
function smoothPts(P,closed){if(P.length<3)return P.slice();const out=[],n=P.length,g=i=>P[closed?(i+n)%n:clamp(i,0,n-1)];const segs=closed?n:n-1;for(let i=0;i<segs;i++){const p0=g(i-1),p1=g(i),p2=g(i+1),p3=g(i+2);for(let s=0;s<6;s++){const t=s/6,t2=t*t,t3=t2*t;out.push([.5*(2*p1[0]+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),.5*(2*p1[1]+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)])}}out.push(closed?P[0]:P[n-1]);return out}
function resample(P,step){const out=[[P[0][0],P[0][1],0]];let acc=0,L=0;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<1e-6)continue;let u=step-acc;while(u<=d){L+=0;out.push([a[0]+(b[0]-a[0])*u/d,a[1]+(b[1]-a[1])*u/d,0]);u+=step}acc=(acc+d)%step}const last=P[P.length-1];out.push([last[0],last[1],0]);for(let i=1;i<out.length;i++)out[i][2]=out[i-1][2]+Math.hypot(out[i][0]-out[i-1][0],out[i][1]-out[i-1][1]);return out}
function ribbon(q,S,i0,i1,w,rough,seed,hl){if(i1-i0<1)return;const L=[],R=[];for(let i=i0;i<=i1;i++){const a=S[Math.max(i0,i-1)],b=S[Math.min(i1,i+1)];let nx=-(b[1]-a[1]),ny=b[0]-a[0];const d=Math.hypot(nx,ny)||1;nx/=d;ny/=d;
  const k=hl?(Math.sin(i*.09+seed)*.07+Math.sin(i*.31+seed*2)*.03):0,hw=w/2*(1+(hl?k:(rnd(seed*17+i*.37)-.5)*rough*.05)),jl=(rnd(seed*31+i)-.5)*rough*(hl?.35:.5),jr=(rnd(seed*47+i)-.5)*rough*(hl?.35:.5),dr=hl?Math.sin(i*.05+seed)*w*.05:0,p=S[i];
  L.push([p[0]+nx*(hw+jl+dr),p[1]+ny*(hw+jl+dr)]);R.push([p[0]-nx*(hw+jr-dr),p[1]-ny*(hw+jr-dr)])}
 q.beginPath();L.forEach((p,i)=>i?q.lineTo(p[0],p[1]):q.moveTo(p[0],p[1]));for(let i=R.length-1;i>=0;i--)q.lineTo(R[i][0],R[i][1]);q.closePath();q.fill();
 if(!hl){const e0=S[i0],e1=S[i1];q.beginPath();q.arc(e0[0],e0[1],w/2,0,7);q.arc(e1[0],e1[1],w/2,0,7);q.fill()}}
let CON={contrast:'Contrast callout',focus:'Focus callout',text:'Text callout',rings:'Signal rings',tape:'Tape label',label:'Pointer label'};
let COFAM={serif:'Georgia,"Times New Roman",serif',type:'"Courier Prime","Courier New",Courier,monospace',sans:'Archivo,Inter,sans-serif',bold:'Anton,Archivo,sans-serif'};
let COFN={serif:'Serif (newspaper)',type:'Typewriter',sans:'Sans',bold:'Bold condensed'};
let HEX=v=>/^#[0-9a-f]{6}$/i.test(v);
function cleanCo(c){c=c&&typeof c==='object'?c:{};const kind=CON[c.kind]?c.kind:'contrast',P2=a=>Array.isArray(a)?a.filter(p=>Array.isArray(p)&&p.length>=2).map(p=>[+p[0]||0,+p[1]||0]):[],txt=typeof c.text==='string'?c.text.slice(0,2000):'';
 return{kind,pts:P2(c.pts),boxes:Array.isArray(c.boxes)?c.boxes.map(b=>({x:+b.x||0,y:+b.y||0,w:Math.max(2,+b.w||2),h:Math.max(2,+b.h||2)})):[],amt:clamp(num(c.amt,kind==='text'?.8:.55),0,1),feather:clamp(num(c.feather,kind==='text'?(txt?10:30):45),0,300),
  color:HEX(c.color)?c.color:(kind==='text'?'#f3efe6':'#ffffff'),hard:c.hard==null?kind==='contrast':!!c.hard,fade:clamp(num(c.fade,kind==='text'?.6:.25),0,5),
  hold:clamp(num(c.hold,1),0,20),travel:clamp(num(c.travel,1.4),.1,20),rad:clamp(num(c.rad,320),20,2000),blur:clamp(num(c.blur,12),0,60),
  wipeAt:clamp(num(c.wipeAt,.7),0,20),wipeD:clamp(num(c.wipeD,.6),.05,10),dimAt:clamp(num(c.dimAt,0),0,60),
  n:clamp(Math.round(num(c.n,3)),1,8),period:clamp(num(c.period,1.6),.3,10),r1:clamp(num(c.r1,280),20,3000),lw:clamp(num(c.lw,kind==='label'?4:8),.5,60),flat:!!c.flat,fringe:!!c.fringe,
  text:kind==='text'||kind==='tape'||kind==='label'?txt:'',font:COFAM[c.font]?c.font:(kind==='tape'?'type':kind==='label'?'sans':'serif'),fs:clamp(num(c.fs,kind==='tape'?38:kind==='label'?34:44),8,400),tw:clamp(num(c.tw,1000),100,4000),
  paper:c.paper==null?true:!!c.paper,paperC:HEX(c.paperC)?c.paperC:'#f5f0e3',ink:HEX(c.ink)?c.ink:(kind==='label'?'#111111':'#1b1b1b'),mark:c.mark==null?true:!!c.mark,markC:HEX(c.markC)?c.markC:'#ffd21f',auto:c.auto==null?true:!!c.auto,
  tapeC:HEX(c.tapeC)?c.tapeC:'#efe3bf',tilt:clamp(num(c.tilt,kind==='tape'?-3:0),-45,45),box:HEX(c.box)?c.box:'#ffffff',lineC:HEX(c.lineC)?c.lineC:'#ffffff',tx:num(c.tx,-200),ty:num(c.ty,160)}}
let coMeas=document.createElement('canvas').getContext('2d');
let coLC=new WeakMap();
let coFont=c=>`${c.font==='sans'?700:400} ${c.fs}px ${COFAM[c.font]}`;
function coLayout(c){const sig=[c.text,c.font,c.fs,c.tw].join('|');const hit=coLC.get(c);if(hit&&hit.sig===sig)return hit;coMeas.font=coFont(c);const sp=coMeas.measureText(' ').width,lh=c.fs*1.4,pad=c.fs*.9;let inK=false;const rows=[];
 c.text.split('\n').forEach(par=>{let row=[],x=0;par.split(/\s+/).filter(Boolean).forEach(w0=>{let w=w0,k=inK;if(w[0]==='*'){k=true;inK=true;w=w.slice(1)}const m=w.match(/^(.*?)\*([.,;:!?'"’”)\]]*)$/);if(m){w=m[1]+m[2];inK=false}else if(w.includes('*')){w=w.replace(/\*/g,'');inK=!inK}if(!w)return;
   const ww=coMeas.measureText(w).width;if(row.length&&x+ww>c.tw){rows.push(row);row=[];x=0}row.push({t:w,k,x,w:ww});x+=ww+sp});rows.push(row)});
 const W2=Math.max(c.fs*2,...rows.map(r=>r.length?r[r.length-1].x+r[r.length-1].w:0))+2*pad,H2=rows.length*lh+2*pad,x0=-W2/2,y0=-H2/2,words=[],keys=[];
 rows.forEach((r,li)=>{const top=y0+pad+li*lh;let cur=null;r.forEach(w=>{const X=x0+pad+w.x;words.push({t:w.t,k:w.k,x:X,y:top+lh/2});if(w.k){if(cur&&cur.li===li)cur.x1=X+w.w;else{cur={li,x0:X,x1:X+w.w,top};keys.push(cur)}}else cur=null})});
 const out={sig,x0,y0,W:W2,H:H2,lh,words,keys:keys.map(b=>({x:r1(b.x0-c.fs*.14),y:r1(b.top+lh*.06),w:r1(b.x1-b.x0+c.fs*.28),h:r1(lh*.88)}))};coLC.set(c,out);return out}
function coBoxes(c){return c.kind==='text'&&c.text&&c.auto?coLayout(c).keys:c.boxes}
function tapeGeo(c){coMeas.font=coFont(c);const tw=coMeas.measureText(c.text||' ').width;return{w:tw+c.fs*1.8,h:c.fs*1.8}}
function lblGeo(c){coMeas.font=coFont(c);const tw=coMeas.measureText(c.text||' ').width;return{w:tw+c.fs*1.1,h:c.fs*1.65}}
function coHalf(el){const c=el.co;if(!c)return[40,40];let x=40,y=40;const B=(bx,by)=>{x=Math.max(x,Math.abs(bx));y=Math.max(y,Math.abs(by))};c.pts.forEach(p=>B(p[0],p[1]));coBoxes(c).forEach(b=>{B(b.x,b.y);B(b.x+b.w,b.y+b.h)});
 if(c.kind==='text'&&c.text){const L=coLayout(c);B(L.W/2,L.H/2)}if(c.kind==='rings'){x=y=c.r1}if(c.kind==='focus'){x+=c.rad;y+=c.rad}
 if(c.kind==='tape'){const g=tapeGeo(c),r=Math.hypot(g.w,g.h)/2;B(r,r*.5+g.h/2)}if(c.kind==='label'){const g=lblGeo(c);B(g.w/2,g.h/2);B(c.tx+12,c.ty+12);B(c.tx-12,c.ty-12)}return[x,y]}
function focusAt(c,tt){const P=c.pts;if(!P.length)return[0,0];if(P.length===1)return P[0];let t=tt-c.hold*.5;for(let i=0;i<P.length-1;i++){if(t<c.hold)return P[i];t-=c.hold;if(t<c.travel){const u=easeIO(clamp(t/c.travel,0,1));return[P[i][0]+(P[i+1][0]-P[i][0])*u,P[i][1]+(P[i+1][1]-P[i][1])*u]}t-=c.travel}return P[P.length-1]}
function hlBar(q,x,y,w,h,col,seed){const n=Math.max(2,Math.round(w/5)),S=[];for(let i=0;i<=n;i++){const X=x+w*i/n;S.push([X,y,0])}for(let i=1;i<S.length;i++)S[i][2]=S[i-1][2]+Math.hypot(S[i][0]-S[i-1][0],S[i][1]-S[i-1][1]);q.save();q.fillStyle=col;q.globalAlpha*=.9;ribbon(q,S,0,S.length-1,h,2,seed,true);q.restore()}
function drawCallout(q,el,tt,o){const c=el.co,cv2=q.canvas,M=q.getTransform(),W2=cv2.width,H2=cv2.height,sc=Math.hypot(M.a,M.b)||1,live=tt>=99;
 if(c.kind==='contrast'||c.kind==='text'){const L=c.kind==='text'&&c.text?coLayout(c):null,boxes=coBoxes(c),t2=live?99:tt-c.dimAt;
   if(L){if(c.paper){q.save();q.shadowColor='rgba(0,0,0,.35)';q.shadowBlur=26*sc;q.shadowOffsetY=8*sc;q.fillStyle=c.paperC;q.fillRect(L.x0,L.y0,L.W,L.H);q.restore()}
    if(c.mark){const mp=live?1:easeIO(clamp((t2-c.wipeAt)/c.wipeD,0,1));if(mp>0)boxes.forEach((b,bi)=>hlBar(q,b.x,b.y+b.h/2,b.w*mp,b.h*.82,c.markC,hashId(el.id)%97+bi*13))}
    q.save();q.fillStyle=c.ink;q.font=coFont(c);q.textBaseline='middle';q.textAlign='left';L.words.forEach(w=>q.fillText(w.t,w.x,w.y));q.restore()}
   if(t2<0)return;const env=c.hard||c.fade<=0?1:clamp(t2/c.fade,0,1);
   const m=fxTmp(40,W2,H2),mq=m.getContext('2d');mq.setTransform(1,0,0,1,0,0);mq.globalAlpha=1;mq.globalCompositeOperation='source-over';mq.clearRect(0,0,W2,H2);mq.fillStyle=c.color;mq.fillRect(0,0,W2,H2);
   mq.setTransform(M);mq.globalCompositeOperation='destination-out';if(hasFilter&&c.feather>0)mq.filter=`blur(${(c.feather*sc*.5).toFixed(1)}px)`;mq.fillStyle='#000';
   if(c.kind==='contrast'){if(c.pts.length>2){mq.beginPath();smoothPts(c.pts,true).forEach((p,i)=>i?mq.lineTo(p[0],p[1]):mq.moveTo(p[0],p[1]));mq.closePath();mq.fill()}}
   else{const we=easeIO(clamp((t2-c.wipeAt)/c.wipeD,0,1));if(we>0)boxes.forEach(b=>{mq.fillRect(b.x-b.w*.04,b.y-b.h*.1,(b.w*1.08)*we,b.h*1.2)})}
   mq.filter='none';mq.globalCompositeOperation='source-over';mq.setTransform(1,0,0,1,0,0);q.save();q.setTransform(1,0,0,1,0,0);q.globalAlpha*=c.amt*(c.kind==='text'?easeIO(env):env);q.drawImage(m,0,0);q.restore();return}
 const env=c.hard||c.fade<=0?1:clamp(tt/c.fade,0,1);
 if(c.kind==='focus'){const p=focusAt(c,tt),d=M.transformPoint(new DOMPoint(p[0],p[1])),r=c.rad*sc,s=.25,w=Math.max(8,Math.round(W2*s)),h=Math.max(8,Math.round(H2*s)),b=fxTmp(41,w,h),bq=b.getContext('2d');
   bq.setTransform(1,0,0,1,0,0);bq.globalAlpha=1;bq.clearRect(0,0,w,h);if(hasFilter)bq.filter=`blur(${Math.max(.5,c.blur*sc*s).toFixed(2)}px)`;bq.drawImage(cv2,0,0,w,h);bq.filter='none';
   bq.globalCompositeOperation='destination-out';const gr=bq.createRadialGradient(d.x*s,d.y*s,r*s*.75,d.x*s,d.y*s,r*s*1.5);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(1,'rgba(0,0,0,0)');bq.fillStyle=gr;bq.fillRect(0,0,w,h);bq.globalCompositeOperation='source-over';
   q.save();q.setTransform(1,0,0,1,0,0);q.globalAlpha*=env;q.imageSmoothingEnabled=true;q.drawImage(b,0,0,W2,H2);q.restore();return}
 if(c.kind==='rings'){const at=el.start+tt;q.save();q.lineCap='round';for(let k=0;k<c.n;k++){const ph=((at/c.period)+k/c.n)%1,r=c.r1*ph,a=(1-ph)*env;if(r<2||a<=.01)continue;q.globalAlpha=(o&&o.alpha!=null?o.alpha:1)*a;q.lineWidth=Math.max(.5,c.lw*(1-ph));
   const ring=(dx,col)=>{q.strokeStyle=col;q.beginPath();q.ellipse(dx,0,r,r*(c.flat?.42:1),0,0,Math.PI*2);q.stroke()};if(c.fringe){q.globalCompositeOperation='screen';ring(-3,'#ff4040');ring(3,'#40a0ff');q.globalCompositeOperation='source-over'}ring(0,c.color)}q.restore();return}
 if(c.kind==='tape'){const g=tapeGeo(c),p=live?1:clamp(tt/.16,0,1);if(p<=0)return;const s=1+.14*(1-p)*(1-p),sd=hashId(el.id)%991,n=7;q.save();q.rotate(c.tilt*Math.PI/180);q.scale(s,s);q.globalAlpha*=p;
   q.beginPath();const hw=g.w/2,hh=g.h/2;q.moveTo(-hw,-hh);q.lineTo(hw,-hh);for(let i=1;i<=n;i++)q.lineTo(hw+(i%2?1:-1)*c.fs*.13+(rnd(sd+i)-.5)*c.fs*.08,-hh+g.h*i/n);q.lineTo(-hw,hh);for(let i=n-1;i>=0;i--)q.lineTo(-hw+(i%2?-1:1)*c.fs*.13+(rnd(sd+40+i)-.5)*c.fs*.08,-hh+g.h*i/n);q.closePath();
   q.shadowColor='rgba(0,0,0,.3)';q.shadowBlur=10*sc;q.shadowOffsetY=3*sc;q.fillStyle=hexA(c.tapeC,.93);q.fill();q.shadowColor='transparent';q.fillStyle=c.ink;q.font=coFont(c);q.textAlign='center';q.textBaseline='middle';q.fillText(c.text,0,c.fs*.04);q.restore();return}
 if(c.kind==='label'){const g=lblGeo(c),hw=g.w/2,hh=g.h/2,T=[c.tx,c.ty],E=[clamp(T[0],-hw,hw),clamp(T[1],-hh,hh)],dot=live?1:clamp(tt/.15,0,1),ln=live?1:easeIO(clamp((tt-.1)/.35,0,1)),bx=live?1:easeIO(clamp((tt-.4)/.25,0,1));
   q.save();q.lineCap='round';q.fillStyle=c.lineC;q.strokeStyle=c.lineC;q.lineWidth=c.lw;if(dot>0){q.beginPath();q.arc(T[0],T[1],Math.max(4,c.lw*2.2)*dot,0,7);q.fill()}
   if(ln>0){q.beginPath();q.moveTo(T[0],T[1]);q.lineTo(T[0]+(E[0]-T[0])*ln,T[1]+(E[1]-T[1])*ln);q.stroke()}
   if(bx>0){const fromL=E[0]<=-hw+1,fromR=E[0]>=hw-1;q.beginPath();if(fromR)q.rect(hw-g.w*bx,-hh,g.w*bx,g.h);else if(fromL)q.rect(-hw,-hh,g.w*bx,g.h);else q.rect(-hw,-hh,g.w,g.h*bx);q.clip();q.fillStyle=c.box;q.fillRect(-hw,-hh,g.w,g.h);q.fillStyle=c.ink;q.font=coFont(c);q.textAlign='center';q.textBaseline='middle';q.fillText(c.text,0,c.fs*.04)}
   q.restore()}}
let paperTex=null;
function mkPaperTex(){const N=512,c=document.createElement('canvas');c.width=c.height=N;const q=c.getContext('2d');
 const s=document.createElement('canvas');s.width=s.height=24;const sq=s.getContext('2d'),sd=sq.createImageData(24,24);for(let i=0;i<sd.data.length;i+=4){const v=222+Math.random()*33;sd.data[i]=v;sd.data[i+1]=v;sd.data[i+2]=v;sd.data[i+3]=255}sq.putImageData(sd,0,0);
 q.fillStyle='#f1e9d6';q.fillRect(0,0,N,N);q.globalCompositeOperation='multiply';q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';const bs=document.createElement('canvas');bs.width=bs.height=N;const bq=bs.getContext('2d');bq.imageSmoothingQuality='high';for(const dx of [-N,0,N])for(const dy of [-N,0,N])bq.drawImage(s,dx-N/48,dy-N/48,N+N/24,N+N/24);const b2=document.createElement('canvas');b2.width=b2.height=N;const b2q=b2.getContext('2d');b2q.filter='blur(14px)';for(const dx of [-N,0,N])for(const dy of [-N,0,N])b2q.drawImage(bs,dx,dy);q.drawImage(b2,0,0);
 q.globalCompositeOperation='source-over';q.lineCap='round';for(let i=0;i<420;i++){const x=Math.random()*N,y=Math.random()*N,l=6+Math.random()*26,a=Math.random()*Math.PI;q.strokeStyle=`rgba(${90+Math.random()*60|0},${70+Math.random()*50|0},40,${(.04+Math.random()*.08).toFixed(3)})`;q.lineWidth=.6+Math.random()*.9;q.beginPath();q.moveTo(x,y);q.quadraticCurveTo(x+Math.cos(a)*l*.5+(Math.random()-.5)*6,y+Math.sin(a)*l*.5+(Math.random()-.5)*6,x+Math.cos(a)*l,y+Math.sin(a)*l);q.stroke()}
 const im=q.getImageData(0,0,N,N),d=im.data;for(let i=0;i<d.length;i+=4){const n=(Math.random()-.5)*16;d[i]+=n;d[i+1]+=n;d[i+2]+=n*.9}q.putImageData(im,0,0);
 for(let k=0;k<2;k++){const t=document.createElement('canvas');t.width=t.height=N;const tq=t.getContext('2d');tq.drawImage(c,N/2,N/2);tq.drawImage(c,-N/2,N/2);tq.drawImage(c,N/2,-N/2);tq.drawImage(c,-N/2,-N/2);tq.globalAlpha=.5;tq.drawImage(c,0,0);q.globalAlpha=1;q.drawImage(t,0,0)}
 return c}
function drawPaper(g,c,t,o,al,s0){if(!paperTex)paperTex=mkPaperTex();const s=(s0||c.width/1920)*1.4,step=o.spd>0?Math.floor(t*4*o.spd):0,ox=(step*197)%512,oy=(step*331)%512,pat=g.createPattern(paperTex,'repeat');
 try{pat.setTransform(new DOMMatrix().scale(s).translate(-ox,-oy))}catch(e){}g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='multiply';g.globalAlpha=al*clamp(.85*o.amt,0,1);g.fillStyle=pat;g.fillRect(0,0,c.width,c.height);
 g.globalCompositeOperation='soft-light';g.globalAlpha=al*clamp(.35*o.amt,0,1);g.fillRect(0,0,c.width,c.height);g.restore()}
let texCache={};
let RTX={paper:['Paper','multiply','tile'],crumpled:['Crumpled paper','multiply','tile'],oldpaper:['Old paper','multiply','tile'],kraft:['Kraft paper','multiply','tile'],cardboard:['Cardboard','multiply','tile'],corrugated:['Corrugated card','multiply','tile'],grunge:['Dirty stains','multiply','cover'],dust_dark:['Film dust (dark specks)','multiply','cover'],dust_light:['Film dust (light specks)','screen','cover']};
let rtxImg={};
function rtxSrc(k){if(!RTX[k])return null;let im=rtxImg[k];if(!im){im=rtxImg[k]=new Image();im.decoding='async';im.onload=()=>{mark()};im.onerror=()=>{im._bad=true};im.src='tex/'+k+'.jpg'}return im.complete&&im.naturalWidth?im:null}
function txCanvas(N){const c=document.createElement('canvas');c.width=c.height=N;return c}
function txNoise(N,cells,lo,hi){const s=txCanvas(cells),sq=s.getContext('2d'),d=sq.createImageData(cells,cells);for(let i=0;i<d.data.length;i+=4){const v=lo+Math.random()*(hi-lo);d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}sq.putImageData(d,0,0);
 const c=txCanvas(N),q=c.getContext('2d');q.imageSmoothingQuality='high';q.filter=`blur(${(N/cells*.45).toFixed(1)}px)`;for(const dx of[-N,0,N])for(const dy of[-N,0,N])q.drawImage(s,dx-N/cells/2,dy-N/cells/2,N+N/cells,N+N/cells);q.filter='none';return c}
function txGrainPx(c,amt,warm){const q=c.getContext('2d'),N=c.width,im=q.getImageData(0,0,N,N),d=im.data;for(let i=0;i<d.length;i+=4){const n=(Math.random()-.5)*amt;d[i]+=n;d[i+1]+=n;d[i+2]+=n*(warm?.85:1)}q.putImageData(im,0,0)}
function txFibres(q,N,n,rgb,a0,a1,l0,l1){q.lineCap='round';for(let i=0;i<n;i++){const x=Math.random()*N,y=Math.random()*N,l=l0+Math.random()*(l1-l0),an=Math.random()*Math.PI,cx=(Math.random()-.5)*8,cy=(Math.random()-.5)*8;q.strokeStyle=`rgba(${rgb},${(a0+Math.random()*(a1-a0)).toFixed(3)})`;q.lineWidth=.5+Math.random()*.9;
  for(const dx of[-N,0,N])for(const dy of[-N,0,N]){const X=x+dx,Y=y+dy;if(X<-l||X>N+l||Y<-l||Y>N+l)continue;q.beginPath();q.moveTo(X,Y);q.quadraticCurveTo(X+Math.cos(an)*l*.5+cx,Y+Math.sin(an)*l*.5+cy,X+Math.cos(an)*l,Y+Math.sin(an)*l);q.stroke()}}}
function txWrapDraw(q,N,f){for(const dx of[-N,0,N])for(const dy of[-N,0,N]){q.save();q.translate(dx,dy);f(q);q.restore()}}
let TXGEN={
 paper:()=>mkPaperTex(),
 crumple:()=>{const N=768,c=txCanvas(N),q=c.getContext('2d'),im=q.createImageData(N,N),d=im.data,pts=[];for(let i=0;i<120;i++)pts.push([Math.random()*N,Math.random()*N,228+Math.random()*16,(Math.random()-.5)*.34,(Math.random()-.5)*.34]);
  const td=(a,b)=>{let v=a-b;if(v>N/2)v-=N;else if(v<-N/2)v+=N;return v};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let b1=1e9,b2=1e9,bi=0;for(let k=0;k<pts.length;k++){const p=pts[k],dx=td(x,p[0]),dy=td(y,p[1]),dd=dx*dx+dy*dy;if(dd<b1){b2=b1;b1=dd;bi=k}else if(dd<b2)b2=dd}
   const p=pts[bi],v=p[2]+p[3]*td(x,p[0])+p[4]*td(y,p[1])-15*Math.exp(-(Math.sqrt(b2)-Math.sqrt(b1))/1.6),i=(y*N+x)*4;d[i]=v;d[i+1]=v*.988;d[i+2]=v*.955;d[i+3]=255}
  q.putImageData(im,0,0);const b=txCanvas(N),bq=b.getContext('2d');bq.filter='blur(.7px)';txWrapDraw(bq,N,g=>g.drawImage(c,0,0));q.drawImage(b,0,0);q.globalCompositeOperation='multiply';q.drawImage(txNoise(N,6,228,255),0,0);q.globalCompositeOperation='source-over';txFibres(q,N,500,'110,90,60',.03,.09,5,24);txGrainPx(c,12,1);return c},
 cardboard:()=>{const N=512,c=txCanvas(N),q=c.getContext('2d');q.fillStyle='#c9a26e';q.fillRect(0,0,N,N);q.globalCompositeOperation='multiply';q.drawImage(txNoise(N,8,210,255),0,0);q.globalCompositeOperation='source-over';txFibres(q,N,1400,'90,60,25',.06,.2,4,20);txFibres(q,N,300,'235,215,180',.08,.2,4,14);
  const im=q.getImageData(0,0,N,N),d=im.data;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4,s=1-.05*Math.pow(Math.sin(x/N*Math.PI*2*18),2)+(Math.random()-.5)*.06;d[i]*=s;d[i+1]*=s;d[i+2]*=s}q.putImageData(im,0,0);return c},
 newsprint:()=>{const N=512,c=txCanvas(N),q=c.getContext('2d');q.fillStyle='#e6e1d5';q.fillRect(0,0,N,N);q.globalCompositeOperation='multiply';q.drawImage(txNoise(N,10,241,255),0,0);q.globalCompositeOperation='source-over';txFibres(q,N,900,'80,80,80',.04,.12,3,14);
  q.fillStyle='rgba(40,40,40,.35)';for(let i=0;i<260;i++){const x=Math.random()*N,y=Math.random()*N,r=.3+Math.random()*1.1;q.beginPath();q.arc(x,y,r,0,7);q.fill()}txGrainPx(c,16,0);return c},
 grunge:()=>{const N=768,c=txCanvas(N),q=c.getContext('2d'),a=txNoise(N,6,0,255).getContext('2d').getImageData(0,0,N,N).data,b=txNoise(N,24,0,255).getContext('2d').getImageData(0,0,N,N).data,im=q.createImageData(N,N),d=im.data;
  for(let i=0;i<d.length;i+=4){const v=(a[i]*.62+b[i]*.38)/255,s=clamp((v-.5)/.22,0,1),k=255-s*s*(3-2*s)*105-(Math.random()*14);d[i]=k;d[i+1]=k*.975;d[i+2]=k*.93;d[i+3]=255}q.putImageData(im,0,0);
  q.fillStyle='rgba(30,25,20,.5)';for(let i=0;i<700;i++){const x=Math.random()*N,y=Math.random()*N,r=Math.random()<.9?.4+Math.random()*1.2:2+Math.random()*3;q.globalAlpha=.25+Math.random()*.6;q.beginPath();q.arc(x,y,r,0,7);q.fill()}q.globalAlpha=1;txFibres(q,N,60,'40,30,20',.1,.3,20,90);return c},
 canvas:()=>{const N=256,t=8,c=txCanvas(N),q=c.getContext('2d'),im=q.createImageData(N,N),d=im.data;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=(x%t)/t,w=(y%t)/t,ov=((x/t|0)+(y/t|0))&1,v=(ov?222+26*Math.sin(Math.PI*u):222+26*Math.sin(Math.PI*w))+(Math.random()-.5)*14,i=(y*N+x)*4;d[i]=v;d[i+1]=v*.985;d[i+2]=v*.95;d[i+3]=255}q.putImageData(im,0,0);return c},
 dust:()=>{const N=1024,c=txCanvas(N),q=c.getContext('2d');q.fillStyle='#fff';q.fillRect(0,0,N,N);for(let i=0;i<320;i++){const x=Math.random()*N,y=Math.random()*N,r=.4+Math.pow(Math.random(),3)*3.2;q.fillStyle=`rgba(20,18,15,${(.25+Math.random()*.6).toFixed(2)})`;q.beginPath();q.ellipse(x,y,r,r*(.5+Math.random()*.6),Math.random()*3,0,7);q.fill()}
  txFibres(q,N,30,'25,20,15',.35,.7,12,60);q.lineCap='butt';for(let i=0;i<7;i++){const x=Math.random()*N;q.strokeStyle=`rgba(30,30,30,${(.12+Math.random()*.2).toFixed(2)})`;q.lineWidth=.6+Math.random();q.beginPath();q.moveTo(x,0);q.bezierCurveTo(x+(Math.random()-.5)*20,N*.33,x+(Math.random()-.5)*20,N*.66,x,N);q.stroke()}return c},
 dots:()=>{const N=512,s=16,c=txCanvas(N),q=c.getContext('2d');q.fillStyle='#fff';q.fillRect(0,0,N,N);q.fillStyle='#d9d6cf';for(let y=0;y<N/s;y++)for(let x=0;x<N/s;x++){q.beginPath();q.arc(x*s+(y&1?s/2:0)+s/4,y*s+s/2,3.1,0,7);q.fill()}return c},
 grain:()=>{const N=256,c=txCanvas(N),q=c.getContext('2d'),im=q.createImageData(N,N),d=im.data;for(let i=0;i<d.length;i+=4){const v=128+(Math.random()-.5)*90;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255}q.putImageData(im,0,0);return c}};
function texSrc(id){if(!id||typeof id!=='string')return null;if(id.startsWith('r:')){const im=rtxSrc(id.slice(2));if(!im)mark();return im}if(id.startsWith('b:')){const k=id.slice(2);if(!TXGEN[k])return null;if(!texCache[k]){try{texCache[k]=TXGEN[k]()}catch(e){reportErr&&reportErr(e);return null}}return texCache[k]}
 if(id.startsWith('a:')){const a=assets[id.slice(2)];if(a&&a.type==='image'&&a.el&&a.el.complete&&a.el.naturalWidth)return a.el}return null}
function texEl(lq,Lc,el,lw,lh,local,t){const lk=el.look,src=texSrc(lk.tex);if(!src)return;const iw=src.naturalWidth||src.width,ih=src.naturalHeight||src.height,T=fxTmp(42,lw,lh),tq=T.getContext('2d');
 tq.setTransform(1,0,0,1,0,0);tq.globalAlpha=1;tq.globalCompositeOperation='source-over';tq.filter='none';tq.clearRect(0,0,lw,lh);local(tq);
 const[hw,hh]=elHalf(el),step=lk.texBoil>0?Math.floor(t*lk.texBoil):0,r=k=>rnd(step*5.17+k+hashId(el.id)%101),sc=lk.texSc||1,fx=step&&r(1)>.5?-1:1,fy=step&&r(2)>.5?-1:1;
 if(!lk.tex.startsWith('a:')){const pat=tq.createPattern(src,'repeat');try{pat.setTransform(new DOMMatrix().translate(r(3)*iw*sc,r(4)*ih*sc).scale(sc*fx,sc*fy))}catch(e){}tq.fillStyle=pat;tq.fillRect(-hw-80,-hh-80,2*hw+160,2*hh+160)}
 else{const s=Math.max(2*hw/iw,2*hh/ih)*sc*1.08;tq.translate((r(3)-.5)*hw*.08,(r(4)-.5)*hh*.08);tq.scale(fx,fy);tq.drawImage(src,-iw*s/2,-ih*s/2,iw*s,ih*s)}
 tq.setTransform(1,0,0,1,0,0);tq.globalCompositeOperation='destination-in';tq.drawImage(Lc,0,0);tq.globalCompositeOperation='source-over';
 lq.save();lq.setTransform(1,0,0,1,0,0);lq.globalCompositeOperation=lk.texBlend||'multiply';lq.globalAlpha=clamp(lk.texAmt==null?.8:lk.texAmt,0,1);lq.drawImage(T,0,0);lq.restore()}
function drawTexOv(g,c,t,o,al,s0){const src=texSrc(o.tex);if(!src){if(o.tex&&o.tex.startsWith('a:'))mark();return}const iw=src.naturalWidth||src.width,ih=src.naturalHeight||src.height,step=o.boil>0?Math.floor(t*o.boil):0,r=k=>rnd(step*7.31+k),fx=step&&r(1)>.5?-1:1,fy=step&&r(2)>.5?-1:1;
 g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation=o.blend||'multiply';const A9=al*clamp(o.amt,0,3)*(o.flick>0?1-o.flick*rnd(Math.floor(t*12)*3.7):1),[mx,my]=texOvMove(o,t,s0||c.width/1920);g.globalAlpha=Math.min(1,A9);if(A9>1.004)drawTexOv(g,c,t,{...o,amt:o.amt*(1-1/A9),flick:0},al,s0);
 if(o.fit==='cover'){const s=Math.max(c.width/iw,c.height/ih)*o.sc*(o.boil>0?1.08:1),w=iw*s,h=ih*s,ox=o.boil>0?(r(3)-.5)*(w-c.width):0,oy=o.boil>0?(r(4)-.5)*(h-c.height):0;g.translate(c.width/2+ox,c.height/2+oy);g.scale(fx,fy);g.drawImage(src,-w/2,-h/2,w,h)}
 else{const s=(s0||c.width/1920)*o.sc,pat=g.createPattern(src,'repeat');try{pat.setTransform(new DOMMatrix().translate(r(3)*iw*s+mx,r(4)*ih*s+my).scale(s*fx,s*fy))}catch(e){}g.fillStyle=pat;g.fillRect(0,0,c.width,c.height)}
 g.restore()}
let FXO={
 dust:{name:'Film dust',blend:'multiply',amt:.8,p:[['src','Source','sel',{real:'Real dust scan',gen:'Generated'},'real'],['ink','Specks','sel',{dark:'Dark (Multiply)',light:'Light (Screen)'},'dark'],['n','Specks per frame','n',0,400,5,'',70],['size','Speck size','n',.2,5,.1,'×',1],['hair','Hairs','n',0,40,1,'',5],['fps','Changes','n',1,30,1,'/s',12]],
  draw(g,c,t,o,p,s){const fi=Math.floor(t*p.fps),W2=c.width,H2=c.height,col=p.ink==='light'?'245,241,230':'22,18,14';
   const img=p.src==='real'?rtxSrc(p.ink==='light'?'dust_light':'dust_dark'):null;if(p.src==='real'&&!img)mark();
   if(img){const iw=img.naturalWidth,ih=img.naturalHeight,a0=g.globalAlpha,passes=p.n>70?2:1;for(let k=0;k<passes;k++){const sd=fi*17.3+k*5.1,sc=Math.max(W2/iw,H2/ih)*(1.05+rnd(sd)*.5)/Math.max(.2,p.size),w=iw*sc,h=ih*sc,ox=-rnd(sd+.3)*(w-W2),oy=-rnd(sd+.6)*(h-H2);
     g.globalAlpha=a0*(k?clamp((p.n-70)/70,0,1):clamp(p.n/70,0,1));g.save();g.translate(W2/2,H2/2);g.scale(rnd(sd+.8)>.5?-1:1,rnd(sd+.9)>.5?-1:1);g.translate(-W2/2,-H2/2);g.drawImage(img,ox,oy,w,h);g.restore()}g.globalAlpha=a0}
   else for(let i=0;i<p.n;i++){const sd=fi*131.7+i*1.37,x=rnd(sd)*W2,y=rnd(sd+.51)*H2,r=(.5+Math.pow(rnd(sd+.93),4)*5)*p.size*s*1.6;g.fillStyle=`rgba(${col},${(.35+rnd(sd+.27)*.6).toFixed(2)})`;g.beginPath();g.ellipse(x,y,r,r*(.45+rnd(sd+.71)*.6),rnd(sd+.33)*3,0,7);g.fill()}
   g.lineCap='round';for(let i=0;i<p.hair;i++){const sd=fi*77.3+i*9.1,x=rnd(sd)*W2,y=rnd(sd+.4)*H2,l=(20+rnd(sd+.8)*90)*s,a=rnd(sd+.2)*6.28;g.strokeStyle=`rgba(${col},${(.3+rnd(sd+.6)*.5).toFixed(2)})`;g.lineWidth=Math.max(.6,1.3*s);g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+Math.cos(a)*l*.4+(rnd(sd+1)-.5)*l*.6,y+Math.sin(a)*l*.4+(rnd(sd+2)-.5)*l*.6,x+Math.cos(a+1)*l*.7,y+Math.sin(a+1)*l*.7,x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}}},
 scratch:{name:'Film scratches',blend:'screen',amt:.9,p:[['ink','Scratches','sel',{light:'Light (Screen)',dark:'Dark (Multiply)'},'light'],['n','How many','n',0,20,1,'',7],['w','Thickness','n',.3,8,.1,'px',2],['life','Each lasts','n',1,60,1,' frames',8],['wander','Wander','n',0,20,.5,'px',3],['fps','Frame rate','n',1,30,1,'/s',24]],
  draw(g,c,t,o,p,s){const fi=Math.floor(t*p.fps),W2=c.width,H2=c.height,col=p.ink==='dark'?'20,18,15':'250,248,240';g.lineCap='butt';for(let k=0;k<p.n;k++){const off=k*7.3,seg=Math.floor((fi+off)/p.life),sd=seg*13.17+k*3.1;if(rnd(sd+.9)<.22)continue;
   const x=rnd(sd)*W2+(rnd(fi*3.1+k)-.5)*p.wander*s*2,y0=rnd(sd+.3)<.5?0:rnd(sd+.4)*H2*.5,y1=rnd(sd+.6)<.5?H2:H2*(.5+rnd(sd+.7)*.5),bend=(rnd(sd+.8)-.5)*30*s;const lw=Math.max(.8,p.w*s*(.5+rnd(sd+.2)*1.1)),ln=()=>{g.beginPath();g.moveTo(x,y0);g.quadraticCurveTo(x+bend,(y0+y1)/2,x+bend*.3,y1);g.stroke()};g.strokeStyle=`rgba(${col},${(.16+rnd(fi*1.7+k)*.14).toFixed(2)})`;g.lineWidth=lw*3.2;ln();g.strokeStyle=`rgba(${col},${(.6+rnd(fi*1.7+k)*.4).toFixed(2)})`;g.lineWidth=lw;ln();/* short nicks beside it */for(let i=0;i<3;i++){const q=fi*3.7+k*11+i*1.9,yy=rnd(q)*H2,l=(6+rnd(q+.4)*50)*s,xx=x+(rnd(q+.7)-.5)*90*s;g.lineWidth=lw*.8;g.beginPath();g.moveTo(xx,yy);g.lineTo(xx+(rnd(q+.9)-.5)*8*s,yy+l);g.stroke()}}}},
 flicker:{name:'Film flicker',blend:'',amt:1,p:[['str','Strength','n',0,1,.01,'',.3],['fps','Changes','n',1,30,1,'/s',18],['col','Tint','col',0,0,0,'','#ffffff']],
  draw(g,c,t,o,p,s){const f0=t*p.fps,fi=Math.floor(f0),R1=k=>rnd(k*5.3)*.65+rnd(Math.floor(k/3)*2.9)*.35,v=(R1(fi)-.5)*2*p.str,[r,gg,b]=hex2rgb(p.col),W2=c.width,H2=c.height,own=g.globalCompositeOperation==='source-over';if(v>=0){if(own)g.globalCompositeOperation='overlay';g.fillStyle=`rgba(${r},${gg},${b},${Math.min(1,v*1.1).toFixed(3)})`;g.fillRect(0,0,W2,H2);if(own)g.globalCompositeOperation='screen';g.fillStyle=`rgba(${r},${gg},${b},${Math.min(1,v*.22).toFixed(3)})`;g.fillRect(0,0,W2,H2)}else{g.fillStyle=`rgba(0,0,0,${Math.min(1,-v*.85).toFixed(3)})`;g.fillRect(0,0,W2,H2)}/* one side of the picture a little darker than the other */const sd=rnd(fi*3.1),gr=g.createLinearGradient(0,0,W2,H2*(sd-.5));if(own)g.globalCompositeOperation='source-over';gr.addColorStop(sd>.5?0:1,`rgba(0,0,0,${(p.str*.45*rnd(fi*7.7)).toFixed(3)})`);gr.addColorStop(sd>.5?1:0,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,W2,H2)}},
 leak:{name:'Light leak',blend:'screen',amt:1,p:[['c1','Colour 1','col',0,0,0,'','#ff6a1f'],['c2','Colour 2','col',0,0,0,'','#ffc65a'],['size','Size','n',.2,3,.05,'×',1],['sp','Drift speed','n',0,3,.05,'×',.4],['pulse','Pulse','n',0,1,.05,'',.35],['side','From','sel',{left:'Left edge',right:'Right edge',top:'Top',both:'Both sides'},'left']],
  draw(g,c,t,o,p,s){let W2=Math.round(c.width*(liteQ?.4:1)),H2=Math.round(c.height*(liteQ?.4:1)),G=glShade('leakon',W2,H2,null,null,{t:t+3,q0:.62*p.size,q1:.35+p.sp,q2:p.pulse,q3:{left:0,right:1,top:2,both:3}[p.side]||0,c0:rgb3(p.c1),c1:rgb3(p.c2)});if(G){g.drawImage(G,0,0,W2,H2,0,0,c.width,c.height);return}W2=c.width;H2=c.height;const R=Math.max(W2,H2)*.7*p.size,blob=(x,y,col,a)=>{const[r,gg,b]=hex2rgb(col),gr=g.createRadialGradient(x,y,0,x,y,R);gr.addColorStop(0,`rgba(${r},${gg},${b},${a.toFixed(3)})`);gr.addColorStop(.45,`rgba(${r},${gg},${b},${(a*.45).toFixed(3)})`);gr.addColorStop(1,`rgba(${r},${gg},${b},0)`);g.fillStyle=gr;g.fillRect(0,0,W2,H2)};
   const T=t*p.sp,pu=1-p.pulse*.5*(1+Math.sin(t*2.3+Math.sin(t*.7)*2)),sides=p.side==='both'?['left','right']:[p.side];sides.forEach((sd,j)=>{const ex=sd==='left'?0:sd==='right'?W2:W2*(.3+.4*(.5+.5*Math.sin(T*.9+j))),ey=sd==='top'?0:H2*(.35+.3*Math.sin(T*.8+j*2));blob(ex+(sd==='left'?1:-1)*W2*.05*Math.sin(T+j),ey,p.c1,.9*pu);blob(ex+(sd==='right'?-1:1)*W2*.12,ey+H2*.25*Math.sin(T*1.3+1+j),p.c2,.7*pu)})}},
 scan:{name:'TV scanlines',blend:'multiply',amt:.42,p:[['gap','Line spacing','n',2,40,1,'px',5],['thick','Line thickness','n',.1,.9,.05,'',.4],['dark','Line colour','col',0,0,0,'','#000000'],['roll','Rolling bar speed','n',0,3,.05,'/s',.25],['bar','Rolling bar strength','n',0,1,.05,'',.25],['jit','Jitter','n',0,10,.5,'px',0],['fps','Jitter rate','n',1,30,1,'/s',24]],
  draw(g,c,t,o,p,s){const gap=Math.max(2,p.gap*s),h=Math.max(1,Math.round(gap)),pc=fxTmp(43,1,h),pq=pc.getContext('2d');pq.setTransform(1,0,0,1,0,0);pq.clearRect(0,0,1,h);pq.fillStyle=p.dark;{const n=h*p.thick,k=Math.max(1,Math.round(n));pq.globalAlpha=Math.min(1,n/k);pq.fillRect(0,0,1,k);pq.globalAlpha=1}const pat=g.createPattern(pc,'repeat'),fi=Math.floor(t*p.fps);
   try{pat.setTransform(new DOMMatrix().translate(p.jit?(rnd(fi*1.9)-.5)*p.jit*s*2:0,0))}catch(e){}g.fillStyle=pat;g.fillRect(0,0,c.width,c.height);
   if(p.roll>0&&p.bar>0){const H2=c.height,y=((t*p.roll)%1.3-.15)*H2,bh=H2*.18,gr=g.createLinearGradient(0,y-bh,0,y+bh);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,`rgba(255,255,255,${p.bar.toFixed(3)})`);gr.addColorStop(1,'rgba(255,255,255,0)');g.globalCompositeOperation='screen';g.fillStyle=gr;g.fillRect(0,y-bh,c.width,2*bh)}}},
 vhs:{name:'VHS noise',blend:'screen',amt:.9,p:[['streaks','Noise streaks','n',0,40,1,'',8],['band','Tracking band','n',0,1,.05,'',.5],['fringe','Colour fringe','n',0,1,.05,'',.4],['sp','Band speed','n',0,3,.05,'/s',.35],['fps','Frame rate','n',1,30,1,'/s',24]],
  draw(g,c,t,o,p,s){const fi=Math.floor(t*p.fps),W2=c.width,H2=c.height,a0=g.globalAlpha;for(let i=0;i<p.streaks*2;i++){const sd=fi*31.7+i*5.3,y=rnd(sd)*H2,x=rnd(sd+.2)*W2,l=(60+rnd(sd+.4)*620)*s,hh=Math.max(1,(1.2+rnd(sd+.8)*2.4)*s),gr=g.createLinearGradient(x,0,x+l,0),v=(.35+rnd(sd+.6)*.6).toFixed(2);gr.addColorStop(0,`rgba(255,255,255,${v})`);gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(x,y,l,hh)}
   const snow=(y,bh,n,str)=>{for(let k=0;k<n;k++){const sd=fi*9.1+k*1.13+y*.001,x=rnd(sd)*W2,v=rnd(sd+.3)+rnd(sd+.33)-1;g.fillStyle=`rgba(255,255,255,${(str*(.35+rnd(sd+.5)*.65)).toFixed(2)})`;g.fillRect(x,y+v*bh,(6+rnd(sd+.7)*90)*s,Math.max(1,s*(1+rnd(sd+.9)*2)))}};
   if(p.band>0){const by=((t*p.sp)%1.25-.12)*H2;const gr=g.createLinearGradient(0,by-52*s,0,by+52*s);gr.addColorStop(0,'rgba(200,215,255,0)');gr.addColorStop(.5,`rgba(200,215,255,${(p.band*.3).toFixed(2)})`);gr.addColorStop(1,'rgba(200,215,255,0)');g.fillStyle=gr;g.fillRect(0,by-52*s,W2,104*s);snow(by,46*s,150,p.band*1.2);/* the torn strip at the bottom of a worn tape */snow(H2-14*s,16*s,70,p.band*1.3)}
   if(p.fringe>0){for(let k=0;k<4;k++){const sd=fi*3.3+k,y=rnd(sd)*H2,hh=(5+rnd(sd+.4)*22)*s;g.fillStyle=`rgba(255,40,80,${(p.fringe*.42).toFixed(2)})`;g.fillRect(0,y,W2,hh);g.fillStyle=`rgba(30,210,255,${(p.fringe*.42).toFixed(2)})`;g.fillRect(0,y+hh,W2,hh*.7)}/* tape hum */g.fillStyle=`rgba(120,140,190,${(p.fringe*.12).toFixed(2)})`;g.fillRect(0,0,W2,H2)}g.globalAlpha=a0}},
 lines:{name:'Straight lines',blend:'multiply',amt:.5,p:[['ang','Angle','n',-90,90,1,'°',0],['gap','Spacing','n',4,400,1,'px',28],['w','Thickness','n',.3,60,.1,'px',2],['col','Colour','col',0,0,0,'','#3a3a3a'],['sp','Scroll speed','n',-400,400,1,'px/s',0],['jit','Stop-motion jitter','n',0,20,.5,'px',0],['fps','Jitter rate','n',1,30,1,'/s',8]],
  draw(g,c,t,o,p,s){const gp=Math.max(2,Math.round(p.gap*s)),pc=fxTmp(44,4,gp),pq=pc.getContext('2d');pq.setTransform(1,0,0,1,0,0);pq.clearRect(0,0,4,gp);pq.fillStyle=p.col;pq.fillRect(0,0,4,Math.max(1,p.w*s));const pat=g.createPattern(pc,'repeat'),fi=Math.floor(t*p.fps);
   try{pat.setTransform(new DOMMatrix().translate(c.width/2,c.height/2).rotate(p.ang).translate(0,t*p.sp*s+(p.jit?(rnd(fi*2.3)-.5)*p.jit*s*2:0)))}catch(e){}g.fillStyle=pat;g.fillRect(0,0,c.width,c.height)}},
 grid:{name:'Grid lines',blend:'multiply',amt:.45,p:[['gap','Square size','n',6,400,1,'px',48],['w','Line thickness','n',.3,20,.1,'px',1.4],['major','Bold line every','n',0,20,1,' squares',5],['col','Colour','col',0,0,0,'','#2f6db5'],['sx','Scroll X','n',-400,400,1,'px/s',0],['sy','Scroll Y','n',-400,400,1,'px/s',0],['jit','Stop-motion jitter','n',0,20,.5,'px',0],['fps','Jitter rate','n',1,30,1,'/s',8]],
  draw(g,c,t,o,p,s){const gp=Math.max(3,p.gap*s),m=Math.max(1,p.major|0),N=Math.max(4,Math.round(gp*m)),pc=fxTmp(45,N,N),pq=pc.getContext('2d');pq.setTransform(1,0,0,1,0,0);pq.clearRect(0,0,N,N);pq.fillStyle=p.col;const lw=Math.max(1,p.w*s);
   for(let i=0;i<m;i++){const x=Math.round(i*N/m),bw=p.major&&i===0?lw*2.2:lw;pq.fillRect(x,0,bw,N);pq.fillRect(0,x,N,bw)}const pat=g.createPattern(pc,'repeat'),fi=Math.floor(t*p.fps),j=k=>p.jit?(rnd(fi*2.7+k)-.5)*p.jit*s*2:0;
   try{pat.setTransform(new DOMMatrix().translate(t*p.sx*s+j(1),t*p.sy*s+j(2)))}catch(e){}g.fillStyle=pat;g.fillRect(0,0,c.width,c.height)}}};
function cleanFxp(kind,q){const d=FXO[kind],out={};q=q&&typeof q==='object'?q:{};if(!d)return out;d.p.forEach(([k,,ty,a,b,,,def])=>{const v=q[k];if(ty==='sel')out[k]=a[v]?v:b;else if(ty==='col')out[k]=/^#[0-9a-f]{6}$/i.test(v)?v:def;else out[k]=clamp(num(v,def),a,b)});return out}
function drawFxo(g,c,t,o,al,s0){const d=FXO[o.kind];if(!d)return;const p=o.p||(o.p=cleanFxp(o.kind,{})),s=s0||c.width/1920;let a=al*clamp(o.amt,0,3);if(o.flick>0)a*=1-o.flick*rnd(Math.floor(t*12)*3.7);
 for(;a>.004;a-=1){g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation=o.blend||d.blend||'source-over';g.globalAlpha=Math.min(1,a);d.draw(g,c,t,o,p,s);g.restore()}}
function texOvMove(o,t,s){return[(o.dx||0)*t*s,(o.dy||0)*t*s]}
let FXP=[
 ['paper','Paper','texture',{tex:'r:paper',blend:'multiply',amt:1.2,boil:2}],['crumple','Crumpled paper','texture',{tex:'r:crumpled',blend:'multiply',amt:1.15,boil:3}],['oldpaper','Old paper','texture',{tex:'r:oldpaper',blend:'multiply',amt:.95,boil:2}],['kraft','Kraft paper','texture',{tex:'r:kraft',blend:'multiply',amt:.85,boil:2}],['cardboard','Cardboard','texture',{tex:'r:cardboard',blend:'multiply',amt:.85,boil:2}],['corrugated','Corrugated card','texture',{tex:'r:corrugated',blend:'multiply',amt:.85,boil:2}],
 ['newsprint','Newsprint','texture',{tex:'b:newsprint',blend:'multiply',amt:.8,boil:3}],['canvas','Canvas weave','texture',{tex:'b:canvas',blend:'multiply',amt:1,boil:0,dx:6,dy:3}],['grunge','Dirty stains','texture',{tex:'r:grunge',blend:'multiply',amt:.8,boil:4,flick:.25,fit:'cover'}],
 ['dots','Dot pattern','texture',{tex:'b:dots',blend:'multiply',amt:.7,boil:0,dx:12,dy:-6}],['fgrain','Fine soft grain','grain',{amt:.8,sc:.45}],
 ['dust','Dust specks and hairs','dust',{}],['scratch','Film scratches','scratch',{}],['flicker','Film flicker','flicker',{}],['leak','Light leak','leak',{}],
 ['scan','TV scanlines','scan',{}],['vhs','VHS noise','vhs',{}],['lines','Straight lines','lines',{}],['grid','Grid lines','grid',{}]];
let CLIPS={grunge_dust:['Film dust & scratches','screen',2.2],scratch_loop:['Film scratches loop','screen',1.6],film_burn:['Old film burn','screen',1.2],vhs_lines:['VHS noise lines','screen',2],vhs_static:['VHS static','screen',4.5],leak_warm:['Warm light leak','screen',1.6],leak_burst:['Light leak bursts','screen',1.5],leak_orb:['Soft colour light leak','screen',2]};
let fxVid={};
let fxBlob={};
function clipBlobUrl(k){if(!fxBlob[k])fxBlob[k]=fetch('fx/'+k+'.mp4').then(r=>{if(!r.ok)throw new Error(r.status);return r.blob()}).then(b=>URL.createObjectURL(b)).catch(e=>{delete fxBlob[k];throw e});return fxBlob[k]}
function clipVidFor(el){const k=el.ov&&el.ov.clip;if(!CLIPS[k])return null;const id=el.id+'|'+k;let v=fxVid[id];if(!v){v=fxVid[id]=document.createElement('video');v.muted=true;v.loop=true;v.playsInline=true;v.preload='auto';clipBlobUrl(k).then(u=>{v.src=u}).catch(()=>{say('Could not load the '+CLIPS[k][0]+' footage. Check your connection and try again.')});v.addEventListener('loadeddata',()=>{mark()});v.addEventListener('seeked',()=>{mark()})}return v}
function clipU(el,t){const o=el.ov,v=clipVidFor(el),d=v&&v.duration;if(!d||!isFinite(d))return 0;let u=(t-el.start)*(o.cspd||1)+(o.coff||0);u=((u%d)+d)%d;return Math.min(u,d-.04)}
function clipSync(el,t){const v=clipVidFor(el);if(!v||exporting)return;const want=clipU(el,t),act=t>=el.start&&t<=el.end&&!el.hidden;
 if(playing&&act){v.playbackRate=clamp(el.ov.cspd||1,.1,4);if(v.paused){v.currentTime=want;v.play().catch(()=>{})}else{const dd=Math.abs(v.currentTime-want);if(dd>.35&&dd<(v.duration||99)-.35)v.currentTime=want}}
 else{if(!v.paused)v.pause();if(act&&Math.abs(v.currentTime-want)>.04)v.currentTime=want}}
function drawClipOv(g,c,t,el,al){const o=el.ov,v=clipVidFor(el);if(!v)return;clipSync(el,t);if(v.readyState<2){mark();return}const iw=v.videoWidth,ih=v.videoHeight;if(!iw)return;
 const s=Math.max(c.width/iw,c.height/ih)*Math.max(1,o.sc||1),w=iw*s,h=ih*s;let a=al*clamp(o.amt,0,3)*(CLIPS[o.clip]&&CLIPS[o.clip][2]||1);if(o.flick>0)a*=1-o.flick*rnd(Math.floor(t*12)*3.7);
 g.save();g.setTransform(1,0,0,1,0,0);g.translate(c.width/2,c.height/2);if(o.cflip)g.scale(-1,1);if(a>1&&(o.blend||'screen')==='screen'){/* its light is multiplied first, then laid on */const sw=Math.min(iw,Math.round(w)),sh2=Math.round(sw*ih/iw),q=fxTmp(17,sw,sh2),z=q.getContext('2d');z.clearRect(0,0,sw,sh2);z.globalCompositeOperation='lighter';for(let b=a;b>.01;b-=1){z.globalAlpha=Math.min(1,b);z.drawImage(v,0,0,sw,sh2)}z.globalAlpha=1;z.globalCompositeOperation='source-over';g.globalCompositeOperation='screen';g.drawImage(q,-w/2,-h/2,w,h)}else{g.globalCompositeOperation=o.blend||'screen';g.globalAlpha=Math.min(1,a);g.drawImage(v,-w/2,-h/2,w,h)}g.restore();if(playing)mark()}
let RIGR={head:'Head',neck:'Neck',chest:'Chest',hips:'Hips',shL:'Left shoulder',elL:'Left elbow',haL:'Left hand',shR:'Right shoulder',elR:'Right elbow',haR:'Right hand',knL:'Left knee',ftL:'Left foot',knR:'Right knee',ftR:'Right foot'};
let RIGP={head:'neck',neck:'chest',chest:'hips',hips:null,shL:'chest',elL:'shL',haL:'elL',shR:'chest',elR:'shR',haR:'elR',knL:'hips',ftL:'knL',knR:'hips',ftR:'knR'};
let RIGORD=['hips','chest','neck','head','shL','elL','haL','shR','elR','haR','knL','ftL','knR','ftR'];
let RIGT={
 full:{l:'Full body',p:{head:[.5,.07],neck:[.5,.16],chest:[.5,.29],hips:[.5,.5],shL:[.36,.2],elL:[.28,.35],haL:[.24,.49],shR:[.64,.2],elR:[.72,.35],haR:[.76,.49],knL:[.43,.73],ftL:[.42,.95],knR:[.57,.73],ftR:[.58,.95]}},
 half:{l:'Waist up',p:{head:[.5,.16],neck:[.5,.33],chest:[.5,.55],hips:[.5,.94],shL:[.3,.42],elL:[.2,.68],haL:[.22,.92],shR:[.7,.42],elR:[.8,.68],haR:[.78,.92]}},
 bust:{l:'Head & shoulders',p:{head:[.5,.3],neck:[.5,.62],chest:[.5,.92],shL:[.2,.84],shR:[.8,.84]}}};
let S2=x=>Math.sin(x*Math.PI*2);
let RIGM={
 wave:{l:'Wave',g:'hand',sd:1,d:2.4,f:(u,c)=>c.arm('L',205,262+22*S2(u*2.1))},
 raise:{l:'Raise hand',g:'hand',sd:1,d:2,f:(u,c)=>c.arm('L',235,262)},
 point:{l:'Point to the side',g:'hand',sd:1,d:2,f:(u,c)=>c.arm('L',182,178)},
 pointup:{l:'Point up',g:'hand',sd:1,d:2,f:(u,c)=>c.arm('L',228,250)},
 fist:{l:'Fist pump',g:'hand',sd:1,d:1.6,f:(u,c)=>c.arm('L',218+8*S2(u*1.8),262-14*S2(u*1.8))},
 handsup:{l:'Hands up',g:'hand',d:2,f:(u,c)=>c.arms(200,264)},
 cheer:{l:'Cheer (both arms)',g:'hand',d:2,f:(u,c)=>c.arms(214+7*S2(u*2),256)},
 shrug:{l:'Shrug',g:'hand',d:1.5,f:(u,c)=>{c.off('shL',0,-.18);c.off('shR',0,-.18);c.arms(112,165);c.off('head',0,.06)}},
 clap:{l:'Clap',g:'hand',d:2,f:(u,c)=>c.arms(82,350+22*Math.cos(u*Math.PI*2*2.4))},
 explain:{l:'Talking hands',g:'hand',d:3,f:(u,c)=>{c.arm('L',100+5*S2(u*.7),326+15*S2(u*1.1));c.arm('R',100+5*S2(u*.6+.2),326+15*S2(u*.9+.4))}},
 nod:{l:'Nod yes',g:'head',d:1.4,f:(u,c)=>c.off('head',0,.24*Math.max(0,S2(u*1.5)))},
 shake:{l:'Shake no',g:'head',d:1.4,f:(u,c)=>{c.off('head',.26*S2(u*1.8),0);c.rot('head',2.5*S2(u*1.8))}},
 tilt:{l:'Tilt head',g:'head',sd:1,d:2,f:(u,c)=>c.rot('head',-10)},
 look:{l:'Look around',g:'head',d:3,f:(u,c)=>{c.off('head',.32*S2(u/2.6),0);c.rot('head',2*S2(u/2.6))}},
 lean:{l:'Lean',g:'body',sd:1,d:2,f:(u,c)=>c.rot('spine',-7)},
 laugh:{l:'Laugh',g:'body',d:1.6,f:(u,c)=>{c.off('chest',0,-.09*Math.abs(S2(u*2.3)));c.rot('head',-4*Math.abs(S2(u*1.15)))}},
 jump:{l:'Jump',g:'body',d:1.6,f:(u,c)=>{const ph=(u%.8)/.8;c.off('ROOT',0,-1.1*Math.sin(Math.PI*ph));c.arms(118,150)}},
 walk:{l:'Walk in place',g:'body',d:3,f:(u,c)=>{const s=S2(u*.9);c.off('ROOT',0,-.07*Math.abs(s));c.rot('shL',11*s);c.rot('shR',11*s);c.off('knL',0,-.22*Math.max(0,s));c.off('knR',0,-.22*Math.max(0,-s))}},
 bounce:{l:'Happy bounce',g:'body',d:2,f:(u,c)=>{c.off('ROOT',0,-.22*Math.abs(S2(u*1.6)));c.rot('head',3*S2(u*1.6))}},
 shiver:{l:'Shiver',g:'body',d:1.5,f:(u,c)=>{c.off('ROOT',.035*S2(u*19),0);c.off('chest',.025*S2(u*23+.3),0)}}};
let RIGG={hand:'Hands & arms',head:'Head',body:'Body'};
function cleanRig(r){r=r&&typeof r==='object'?r:{};const pins={};if(r.pins&&typeof r.pins==='object')for(const k in RIGR){const p=r.pins[k];if(Array.isArray(p)&&p.length>=2&&isFinite(+p[0])&&isFinite(+p[1]))pins[k]=[clamp(+p[0],-20,20),clamp(+p[1],-20,20)]}
 const keys={};if(r.keys&&typeof r.keys==='object')for(const k in pins){const a=r.keys[k];if(Array.isArray(a)){const b=a.filter(q=>Array.isArray(q)&&q.length>=3&&q.slice(0,3).every(v=>isFinite(+v))).map(q=>[Math.max(0,+q[0]),clamp(+q[1],-20,20),clamp(+q[2],-20,20)]).sort((x,y)=>x[0]-y[0]).slice(0,400);if(b.length)keys[k]=b}}
 const moves=Array.isArray(r.moves)?r.moves.filter(m=>m&&RIGM[m.k]).slice(0,300).map(m=>({k:m.k,side:['L','R','B'].includes(m.side)?m.side:'L',t:Math.max(0,num(m.t,0)),d:clamp(num(m.d,RIGM[m.k].d),.2,600),amt:clamp(num(m.amt,1),0,3),sp:clamp(num(m.sp,1),.1,5)})):[];
 const tk=r.talk&&typeof r.talk==='object'?r.talk:{},box=Array.isArray(tk.box)&&tk.box.length===4&&tk.box.every(v=>isFinite(+v))?tk.box.map(v=>clamp(+v,-20,20)):null;
 return{tpl:RIGT[r.tpl]?r.tpl:'half',pins,keys,moves,show:r.show!==false,mode:r.mode==='pose'?'pose':'place',breathe:clamp(num(r.breathe,0),0,3),sway:clamp(num(r.sway,0),0,3),stiff:clamp(num(r.stiff,1.6),.6,3),gap:r.gap==='keep'?'keep':'fill',fill:clamp(num(r.fill,.5),0,1),
  talk:{on:!!tk.on&&!!box,box,amt:clamp(num(tk.amt,.5),0,2),smooth:clamp(num(tk.smooth,.45),0,1),gate:clamp(num(tk.gate,.12),0,.9),delay:clamp(num(tk.delay,0),-.5,.5),dark:/^#[0-9a-f]{6}$/i.test(tk.dark)?tk.dark:'#2b0e0e',teeth:tk.teeth!==false,fea:clamp(num(tk.fea,.05),0,.4),nod:clamp(num(tk.nod,.5),0,3),hands:clamp(num(tk.hands,0),0,2)}}}
let RENV={src:null,env:null,sm:{}};
function rigEnvRaw(){if(typeof audio==='undefined'||!audio||!audio.buf)return null;if(RENV.src===audio.buf)return RENV.env;const b=audio.buf,c0=b.getChannelData(0),c1=b.numberOfChannels>1?b.getChannelData(1):null,hop=Math.max(1,Math.round(b.sampleRate/100)),n=Math.ceil(c0.length/hop),e=new Float32Array(n);
 for(let i=0;i<n;i++){let s=0,c=0;const a=i*hop,z=Math.min(c0.length,a+hop*2);for(let k=a;k<z;k+=2){const v=c1?(c0[k]+c1[k])*.5:c0[k];s+=v*v;c++}e[i]=Math.sqrt(s/Math.max(1,c))}
 const so=Array.from(e).filter(v=>v>1e-4).sort((x,y)=>x-y),ref=so.length?so[Math.floor(so.length*.95)]:1;for(let i=0;i<n;i++)e[i]=Math.min(1.25,e[i]/(ref||1));RENV.src=b;RENV.env=e;RENV.sm={};return e}
function rigEnvS(gate,smooth){const e=rigEnvRaw();if(!e)return null;const key=gate.toFixed(3)+'|'+smooth.toFixed(3);if(RENV.sm[key])return RENV.sm[key];
 const n=e.length,o=new Float32Array(n),att=.75-.35*smooth,rel=.5-.42*smooth;let y=0;for(let i=0;i<n;i++){const x=Math.pow(clamp((e[i]-gate)/Math.max(.05,1-gate),0,1.2),.8);y+=(x-y)*(x>y?att:rel);o[i]=y}RENV.sm[key]=o;return o}
function rigTalkV(tk,tAbs,slow){const a=rigEnvS(tk.gate,slow?.95:tk.smooth);if(!a)return 0;const f=(tAbs-tk.delay)*100,i=Math.floor(f);if(i<0||i>=a.length-1)return 0;const q=f-i;return a[i]*(1-q)+a[i+1]*q}
function rigPar(pins,r){let p=RIGP[r];while(p&&!pins[p])p=RIGP[p];return p||null}
function rigHeadLen(pins){return pins.head&&pins.neck?Math.max(.03,Math.hypot(pins.head[0]-pins.neck[0],pins.head[1]-pins.neck[1])):.18}
function rigMoveW(u,d){const r=Math.min(.35,d/3),s=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};return s(u/r)*s((d-u)/r)}
function rigCtx(rig,tt,tAbs){const c={R:{},O:{},ARM:{L:{up:[],fo:[]},R:{up:[],fo:[]}},spine:0,root:[0,0]},U=rigHeadLen(rig.pins);
 const mj=(j,m)=>m&&/[LR]$/.test(j)&&j.length===3?j.slice(0,2)+(j[2]==='L'?'R':'L'):j;
 const api=(mir,w)=>{const arm=(s,up,fo)=>{const S=mir?(s==='L'?'R':'L'):s,m2=S==='R';c.ARM[S].up.push([m2?180-up:up,w]);c.ARM[S].fo.push([m2?180-fo:fo,w])};
  return{rot:(j,d)=>{j=mj(j,mir);const v=w*(mir?-d:d);if(j==='spine')c.spine+=v;else c.R[j]=(c.R[j]||0)+v},
   off:(j,dx,dy)=>{j=mj(j,mir);const o=j==='ROOT'?c.root:(c.O[j]||(c.O[j]=[0,0]));o[0]+=w*U*(mir?-dx:dx);o[1]+=w*U*dy},arm,arms:(up,fo)=>{arm('L',up,fo);arm('R',up,fo)}}};
 for(const m of rig.moves){const u=tt-m.t,D=RIGM[m.k];if(!D||u<0||u>m.d)continue;const w=rigMoveW(u,m.d)*m.amt;if(w<=1e-4)continue;const uu=u*m.sp;
  if(D.sd)(m.side==='B'?['L','R']:[m.side]).forEach(s=>D.f(uu,api(s==='R',w)));else D.f(uu,api(false,w))}
 if(rig.breathe>0){const a=api(false,rig.breathe);a.off('chest',0,-.07*(.5-.5*Math.cos(tAbs*Math.PI*2/3.6)))}
 if(rig.sway>0){const a=api(false,rig.sway);a.rot('spine',1.4*S2(tAbs/5.3));a.rot('head',-1*S2(tAbs/5.3+.15))}
 const tk=rig.talk;if(tk&&tk.on&&(tk.nod>0||tk.hands>0)){const v=rigTalkV(tk,tAbs),vs=rigTalkV(tk,tAbs,1);
  if(tk.nod>0){const a=api(false,tk.nod);a.off('head',0,.12*vs);a.rot('head',3*(v-vs))}
  if(tk.hands>0){const w=tk.hands*clamp(vs*1.8,0,1);if(w>.01)RIGM.explain.f(tAbs,api(false,w))}}
 return c}
function rigPD(t,c,s){let d=((t-c)%360+540)%360-180;if(s==='L'&&d<-150)d+=360;if(s==='R'&&d>150)d-=360;return d}
function rigFK(rig,c){const pins=rig.pins,pos={};for(const r in pins)pos[r]=[pins[r][0],pins[r][1]];const roles=RIGORD.filter(r=>pins[r]),kids={};roles.forEach(r=>kids[r]=[]);roles.forEach(r=>{const p=rigPar(pins,r);if(p)kids[p].push(r)});
 const sub=r=>{const o=[],st=[r];while(st.length){const x=st.pop();o.push(x);kids[x].forEach(y=>st.push(y))}return o};
 const rotA=(list,cc,deg)=>{const a=deg*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a),cx=cc[0],cy=cc[1];list.forEach(r=>{const p=pos[r],dx=p[0]-cx,dy=p[1]-cy;p[0]=cx+dx*cs-dy*sn;p[1]=cy+dx*sn+dy*cs})};
 const mv=(list,d)=>list.forEach(r=>{pos[r][0]+=d[0];pos[r][1]+=d[1]}),acc={};
 if(c.root[0]||c.root[1])mv(roles,c.root);
 for(const r of roles){const p=rigPar(pins,r);acc[r]=p?acc[p]:0;
  if(r==='chest'&&c.spine){const piv=pos.hips||pos.chest;rotA(sub('chest'),[piv[0],piv[1]],c.spine);acc.chest+=c.spine}
  if(c.O[r])mv(sub(r),c.O[r]);
  let rr=c.R[r]||0;const sd=r[2],ch=r.startsWith('sh')?'el'+sd:r.startsWith('el')?'ha'+sd:null,lst=r.startsWith('sh')?'up':'fo';
  if(ch&&pos[ch]&&(sd==='L'||sd==='R')){const T=c.ARM[sd][lst];if(T.length){const cur=Math.atan2(pos[ch][1]-pos[r][1],pos[ch][0]-pos[r][0])*180/Math.PI;let s=0,ws=0;const ta=acc[rigPar(pins,'sh'+sd)]||0;T.forEach(([a,w])=>{s+=w*rigPD(a+ta,cur,sd);ws+=w});rr+=s/Math.max(1,ws)}}
  if(rr){rotA(sub(r).filter(x=>x!==r),pos[r],rr);acc[r]+=rr}}
 return pos}
function rigKeyAt(a,t){if(!a||!a.length)return null;if(t<=a[0][0])return[a[0][1],a[0][2]];const z=a[a.length-1];if(t>=z[0])return[z[1],z[2]];let i=0;while(a[i+1][0]<t)i++;const A=a[i],B=a[i+1],q=clamp((t-A[0])/Math.max(1e-6,B[0]-A[0]),0,1),s=q*q*(3-2*q);return[A[1]+(B[1]-A[1])*s,A[2]+(B[2]-A[2])*s]}
function rigPose(rig,tt,tAbs,rest){if(rest){const p={};for(const r in rig.pins)p[r]=rig.pins[r].slice();return{pos:p,base:p}}
 const base=rigFK(rig,rigCtx(rig,tt,tAbs)),pos={};for(const r in base){const k=rigKeyAt(rig.keys[r],tt);pos[r]=k?[base[r][0]+k[0],base[r][1]+k[1]]:base[r].slice()}return{pos,base}}
let RTK=new Map();
function rigTalkCanvas(el,src,hw,hh,open01){const tk=el.rig.talk,iw=src.naturalWidth||src.width,ih=src.naturalHeight||src.height;if(!iw||!ih)return src;
 const sc=Math.min(1,1600/Math.max(iw,ih)),cw=Math.max(2,Math.round(iw*sc)),ch=Math.max(2,Math.round(ih*sc)),px=x=>(x*hh+hw)/(2*hw)*cw,py=y=>(y*hh+hh)/(2*hh)*ch;
 const b=tk.box,x0=px(Math.min(b[0],b[2])),x1=px(Math.max(b[0],b[2])),y0=py(Math.min(b[1],b[3])),y1=py(Math.max(b[1],b[3])),bw=x1-x0,bh=y1-y0;if(bw<3||bh<3)return src;
 let st=RTK.get(el.id);const key=[cw,ch,x0,y0,x1,y1,tk.fea].map(v=>(+v).toFixed(1)).join('|');
 if(!st||st.src!==src||st.key!==key){st={src,key,out:document.createElement('canvas'),jaw:document.createElement('canvas')};const J=st.jaw;J.width=cw;J.height=ch;const q=J.getContext('2d'),f=tk.fea*bh;
  q.fillStyle='#fff';if(f>.5&&hasFilter)q.filter=`blur(${f.toFixed(1)}px)`;q.beginPath();q.moveTo(x0,y0);q.lineTo(x1,y0);q.ellipse((x0+x1)/2,y0,bw/2,bh,0,0,Math.PI,false);q.closePath();q.fill();q.filter='none';q.globalCompositeOperation='source-in';q.drawImage(src,0,0,cw,ch);q.globalCompositeOperation='source-over';
  st.out.width=cw;st.out.height=ch;RTK.set(el.id,st)}
 const d=open01*tk.amt*bh;if(d<.6)return src;const o=st.out,q=o.getContext('2d');q.setTransform(1,0,0,1,0,0);q.globalAlpha=1;q.clearRect(0,0,cw,ch);q.drawImage(src,0,0,cw,ch);
 const mx=(x0+x1)/2,rx=bw*.34,ry=d*.62+bh*.02,cy=y0+d*.45;q.save();q.beginPath();q.ellipse(mx,cy,rx,ry,0,0,Math.PI*2);q.fillStyle=tk.dark;q.fill();
 if(tk.teeth&&d>bh*.05){q.clip();q.fillStyle='rgba(236,229,216,.88)';q.fillRect(mx-rx,cy-ry,2*rx,Math.min(ry*.5,bh*.09))}q.restore();
 q.drawImage(st.jaw,0,d);o._rigv=(o._rigv||0)+1;return o}
let RWC=new Map();
function rigBones(pins){const out=[];for(const r of RIGORD){if(!pins[r])continue;const p=rigPar(pins,r);if(p)out.push([p,r])}return out}
function rigRad(pins,pr,ch){const D=(a,b)=>pins[a]&&pins[b]?Math.hypot(pins[a][0]-pins[b][0],pins[a][1]-pins[b][1]):0,L=D(pr,ch),sw=(D('chest','shL')+D('chest','shR'))/((pins.shL?1:0)+(pins.shR?1:0)||1);
 if(ch==='head')return .8*L;if(ch==='chest'||ch==='neck')return sw?.66*sw:.25*L;if(ch==='shL'||ch==='shR')return sw?.4*sw:.2*L;
 if(ch[0]==='e'||ch[0]==='h'){const ua=D('sh'+ch[2],'el'+ch[2])||L;return .15*ua}if(ch[0]==='k')return .2*L;if(ch[0]==='f')return .15*L;return .2*L}
function rigMesh(el,src,hw,hh){const rig=el.rig,key=JSON.stringify(rig.pins)+'|'+hw.toFixed(2)+'|'+hh.toFixed(2)+'|'+rig.stiff+'|'+el.img+'|'+(src.width||0)+'x'+(src.height||0)+'|'+JSON.stringify(el.look&&el.look.key||0);let m=RWC.get(el.id);if(m&&m.key===key)return m;
 const aw=hw/hh,cs=Math.max(aw,1)*2/56,nx=Math.max(4,Math.ceil(2*aw/cs)),ny=Math.max(4,Math.ceil(2/cs)),nv=(nx+1)*(ny+1),vx=new Float32Array(nv),vy=new Float32Array(nv);
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const v=j*(nx+1)+i;vx[v]=-aw+2*aw*i/nx;vy[v]=-1+2*j/ny}
 /* a finer grid for measuring distances through the picture, so a thin gap between an arm and the body keeps them apart */
 const F=4,fx=nx*F,fy=ny*F,fw=fx+1,fn=fw*(fy+1),cv2=document.createElement('canvas');cv2.width=fw;cv2.height=fy+1;const q=cv2.getContext('2d',{willReadFrequently:true});q.drawImage(src,-.5,-.5,fw,fy+1);let d=null;try{d=q.getImageData(0,0,fw,fy+1).data}catch(e){}
 const fs=new Uint8Array(fn);for(let k=0;k<fn;k++)fs[k]=!d||d[k*4+3]>24?1:0;const FX=k=>-aw+2*aw*(k%fw)/fx,FY=k=>-1+2*((k/fw)|0)/fy;
 const solid=new Uint8Array(nx*ny);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let on=0;for(let b=-1;b<=F+1&&!on;b++)for(let a=-1;a<=F+1;a++){const I=i*F+a,J=j*F+b;if(I>=0&&J>=0&&I<=fx&&J<=fy&&fs[J*fw+I]){on=1;break}}solid[j*nx+i]=on}
 const bones=rigBones(rig.pins),nb=bones.length,Wt=new Float32Array(nv*Math.max(1,nb)),Ed=new Float32Array(nv*Math.max(1,nb)),dist=new Float32Array(fn),done=new Uint8Array(fn),pw=2+2.2*rig.stiff,segD=(x,y,A,B)=>{const ux=B[0]-A[0],uy=B[1]-A[1],L2=ux*ux+uy*uy||1e-9,t=clamp(((x-A[0])*ux+(y-A[1])*uy)/L2,0,1);return Math.hypot(x-A[0]-t*ux,y-A[1]-t*uy)};
 const H=[],push=(x)=>{H.push(x);let k=H.length-1;while(k){const p=(k-1)>>1;if(H[p][0]<=H[k][0])break;[H[p],H[k]]=[H[k],H[p]];k=p}},pop=()=>{const top=H[0],z=H.pop();if(H.length){H[0]=z;let k=0;for(;;){const l=2*k+1,rr=l+1;let m2=k;if(l<H.length&&H[l][0]<H[m2][0])m2=l;if(rr<H.length&&H[rr][0]<H[m2][0])m2=rr;if(m2===k)break;[H[m2],H[k]]=[H[k],H[m2]];k=m2}}return top};
 const step=[];for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++)if(a||b)step.push([a,b,Math.hypot(a*2*aw/fx,b*2/fy)]);
 bones.forEach(([pr,ch],bi)=>{const A=rig.pins[pr],B=rig.pins[ch],Rb=rigRad(rig.pins,pr,ch);dist.fill(1e9);done.fill(0);H.length=0;const n=Math.max(2,Math.ceil(Math.hypot(B[0]-A[0],B[1]-A[1])/(1/fy))*2);
  for(let k=0;k<=n;k++){const x=A[0]+(B[0]-A[0])*k/n,y=A[1]+(B[1]-A[1])*k/n,I=clamp(Math.round((x+aw)/(2*aw)*fx),0,fx),J=clamp(Math.round((y+1)/2*fy),0,fy),s0=J*fw+I,d0=segD(FX(s0),FY(s0),A,B);if(d0<dist[s0]){dist[s0]=d0;push([d0,s0])}}
  while(H.length){const[dv,v]=pop();if(done[v])continue;done[v]=1;const i=v%fw,j=(v/fw)|0;for(const[a,b,L]of step){const I=i+a,J=j+b;if(I<0||J<0||I>fx||J>fy)continue;const u=J*fw+I;if(done[u])continue;const nd=dv+L*(fs[u]&&fs[v]?1:20);if(nd<dist[u]){dist[u]=nd;push([nd,u])}}}
  for(let J=0;J<=ny;J++)for(let I=0;I<=nx;I++){const v=J*(nx+1)+I,k=J*F*fw+I*F,e=Math.max(0,Math.max(dist[k],segD(vx[v],vy[v],A,B))-Rb);Ed[v*nb+bi]=e;Wt[v*nb+bi]=Math.pow(1/(e+.012),pw)}});
 const Wraw=new Float32Array(Wt.length);if(nb)for(let v=0;v<nv;v++){let s=0;for(let b=0;b<nb;b++)s+=Wt[v*nb+b];for(let b=0;b<nb;b++){const w=Wt[v*nb+b]/(s||1);Wraw[v*nb+b]=w;Wt[v*nb+b]=w<.002?0:w}}
 /* each cell of the mesh belongs to one body part; it may only blend with the parts joined to it, so an arm never drags the torso (and the torso never thins the arm) */
 const adj=bones.map(([a,b])=>bones.reduce((mk,[c,d],j)=>mk|((a===c||a===d||b===c||b===d)?1<<j:0),0)),cmask=new Int32Array(nx*ny),cbest=new Int16Array(nx*ny).fill(-1),trunk=bones.map(([a,b])=>!/^(el|ha|kn|ft)/.test(b));
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){if(!solid[j*nx+i]||!nb)continue;const vv=[j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i,(j+1)*(nx+1)+i+1];let best=0,bw=-1;for(let b=0;b<nb;b++){let w=0;vv.forEach(v=>w+=Wt[v*nb+b]);if(w>bw){bw=w;best=b}}cmask[j*nx+i]=adj[best];cbest[j*nx+i]=best}
 const tdist=new Float32Array(nv).fill(9);for(let v=0;v<nv;v++)for(let b=0;b<nb;b++)if(trunk[b])tdist[v]=Math.min(tdist[v],Ed[v*nb+b]);
 m={key,nx,ny,vx,vy,solid,bones,Wt,Wraw,cmask,cbest,trunk,tdist};RWC.set(el.id,m);return m}
function rigWarp(g,el,C,src,hw,hh,pos){if(el.rig.cuts&&el.rig.cuts.length&&rigWarpCuts(g,el,C,src,hw,hh,pos))return;const m=rigMesh(el,src,hw,hh),{nx,ny,vx,vy,bones,Wt}=m,nb=bones.length,nv=vx.length,pins=el.rig.pins;
 if(!nb){let ox=0,oy=0,n=0;for(const r in pos){ox+=pos[r][0]-pins[r][0];oy+=pos[r][1]-pins[r][1];n++}g.drawImage(C,-hw+ox/Math.max(1,n)*hh,-hh+oy/Math.max(1,n)*hh,2*hw,2*hh);return}
 /* each bone: rest segment A→B maps onto posed A'→B' (turns, and stretches only along its length) */
 const T=bones.map(([pr,ch])=>{const A=pins[pr],B=pins[ch],A2=pos[pr],B2=pos[ch],L=Math.hypot(B[0]-A[0],B[1]-A[1])||1e-6,L2=Math.hypot(B2[0]-A2[0],B2[1]-A2[1])||1e-6,ux=(B[0]-A[0])/L,uy=(B[1]-A[1])/L,wx=(B2[0]-A2[0])/L2,wy=(B2[1]-A2[1])/L2;return[A[0],A[1],ux,uy,A2[0],A2[1],wx,wy,L2/L]});
 const iw=C.naturalWidth||C.width,ih=C.naturalHeight||C.height,M0=g.getTransform(),dev=Math.hypot(M0.a,M0.b)||1,grow=.7/dev,sx=x=>(x*hh+hw)/(2*hw)*iw,sy=y=>(y*hh+hh)/(2*hh)*ih;
 const V=(v,mk)=>{let X=0,Y=0,S=0;for(let b=0;b<nb;b++){if(!(mk>>b&1))continue;const w=Wt[v*nb+b];if(!w)continue;const t=T[b],px=vx[v]-t[0],py=vy[v]-t[1],a=(px*t[2]+py*t[3])*t[8],c=-px*t[3]+py*t[2];X+=w*(t[4]+a*t[6]-c*t[7]);Y+=w*(t[5]+a*t[7]+c*t[6]);S+=w}
  if(S<1e-9){for(let b=0;b<nb;b++){const w=Wt[v*nb+b];if(!w)continue;const t=T[b],px=vx[v]-t[0],py=vy[v]-t[1],a=(px*t[2]+py*t[3])*t[8],c=-px*t[3]+py*t[2];X+=w*(t[4]+a*t[6]-c*t[7]);Y+=w*(t[5]+a*t[7]+c*t[6]);S+=w}}
  S=S||1;return[sx(vx[v]),sy(vy[v]),X/S*hh,Y/S*hh]};
 const layers=[];
 if(el.rig.gap!=='keep'){/* stretch like a mesh: every point blends between the bones near it, so where parts meet the picture itself stretches (no cut, no fill) */
  const P2=new Array(nv);for(let v=0;v<nv;v++){let X=0,Y=0,S=0;for(let b=0;b<nb;b++){const w=Wt[v*nb+b];if(!w)continue;const t=T[b],px=vx[v]-t[0],py=vy[v]-t[1],a=(px*t[2]+py*t[3])*t[8],c=-px*t[3]+py*t[2];X+=w*(t[4]+a*t[6]-c*t[7]);Y+=w*(t[5]+a*t[7]+c*t[6]);S+=w}S=S||1;P2[v]=[sx(vx[v]),sy(vy[v]),X/S*hh,Y/S*hh]}
  const t2=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){if(!m.solid[j*nx+i])continue;const a=j*(nx+1)+i,b=a+1,c=a+nx+2,d=a+nx+1;t2.push(P2[a],P2[b],P2[c],P2[a],P2[c],P2[d])}layers.push({img:C,iw,ih,tris:t2})}
 else{const tris=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){if(!m.solid[j*nx+i])continue;const mk=m.cmask[j*nx+i],a=j*(nx+1)+i,b=a+1,c=a+nx+2,d=a+nx+1,A=V(a,mk),B=V(b,mk),Cc=V(c,mk),D=V(d,mk);tris.push(A,B,Cc,A,Cc,D)}layers.push({img:C,iw,ih,tris})}
 if(rigGL(g,layers))return;
 for(const L of layers)for(let k=0;k<L.tris.length;k+=3){const A=L.tris[k],B=L.tris[k+1],D=L.tris[k+2];if(A.length>4&&Math.min(A[4],B[4],D[4])<.5)continue;rigTri(g,L.img,L.iw,L.ih,A,B,D,grow)}}
let RGL={tried:false,gl:null};
function rigGLInit(){if(RGL.tried)return RGL.gl;RGL.tried=true;try{const c=document.createElement('canvas');c.width=c.height=16;let gl=c.getContext('webgl2',{premultipliedAlpha:true,preserveDrawingBuffer:true,antialias:true,alpha:true,powerPreference:'high-performance'}),v2=!!gl;if(!gl)gl=c.getContext('webgl',{premultipliedAlpha:true,preserveDrawingBuffer:true,antialias:true,alpha:true,powerPreference:'high-performance'});if(!gl)return null;
 const sh=(t,src)=>{const o=gl.createShader(t);gl.shaderSource(o,src);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
 const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 p;attribute vec2 t;attribute float a;uniform vec2 S;varying vec2 v;varying float va;void main(){v=t;va=a;gl_Position=vec4(p.x/S.x*2.0-1.0,1.0-p.y/S.y*2.0,0.0,1.0);}'));
 gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D T;varying vec2 v;varying float va;void main(){gl_FragColor=texture2D(T,v)*va;}'));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return null;
 const tex=gl.createTexture(),buf=gl.createBuffer();RGL.gl=gl;RGL.c=c;RGL.v2=v2;RGL.pr=pr;RGL.tex=tex;RGL.buf=buf;RGL.aP=gl.getAttribLocation(pr,'p');RGL.aT=gl.getAttribLocation(pr,'t');RGL.aA=gl.getAttribLocation(pr,'a');RGL.uS=gl.getUniformLocation(pr,'S');RGL.max=gl.getParameter(gl.MAX_TEXTURE_SIZE);
 c.addEventListener('webglcontextlost',e=>{e.preventDefault();RGL.gl=null;RGL.tried=true;RGL.texs=null});return gl}catch(e){console.warn('rig gl',e);RGL.gl=null;return null}}
function rigTex(gl,img){RGL.texs=RGL.texs||new Map();let t=RGL.texs.get(img);const v=img._rigv||0;if(t&&t.v===v){gl.bindTexture(gl.TEXTURE_2D,t.t);return}
 if(!t){if(RGL.texs.size>=10){const[k0,t0]=RGL.texs.entries().next().value;gl.deleteTexture(t0.t);RGL.texs.delete(k0)}t={t:gl.createTexture(),v:-1};RGL.texs.set(img,t)}
 gl.bindTexture(gl.TEXTURE_2D,t.t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
 if(RGL.v2){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);t.v=v}
function rigGL(g,layers){const gl=rigGLInit();if(!gl)return false;if(layers.some(L=>L.iw>RGL.max||L.ih>RGL.max))return false;
 const M=g.getTransform();let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const bufs=layers.map(L=>{const n=L.tris.length,P=new Float32Array(n*5);for(let k=0;k<n;k++){const q=L.tris[k],X=M.a*q[2]+M.c*q[3]+M.e,Y=M.b*q[2]+M.d*q[3]+M.f;P[k*5]=X;P[k*5+1]=Y;P[k*5+2]=q[0]/L.iw;P[k*5+3]=q[1]/L.ih;P[k*5+4]=q.length>4?q[4]:1;if(X<x0)x0=X;if(X>x1)x1=X;if(Y<y0)y0=Y;if(Y>y1)y1=Y}return P});
 if(x1<x0)return true;const cw=g.canvas.width,ch=g.canvas.height;x0=Math.max(0,Math.floor(x0)-2);y0=Math.max(0,Math.floor(y0)-2);x1=Math.min(cw,Math.ceil(x1)+2);y1=Math.min(ch,Math.ceil(y1)+2);const w=x1-x0,h=y1-y0;if(w<=0||h<=0)return true;if(w>8192||h>8192)return false;
 const c=RGL.c;if(c.width<w||c.height<h){c.width=Math.max(c.width,Math.ceil(w/64)*64);c.height=Math.max(c.height,Math.ceil(h/64)*64)}
 try{gl.viewport(0,0,c.width,c.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(RGL.pr);gl.activeTexture(gl.TEXTURE0);gl.uniform2f(RGL.uS,c.width,c.height);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindBuffer(gl.ARRAY_BUFFER,RGL.buf);
  layers.forEach((L,i)=>{const P=bufs[i];if(!P.length)return;for(let k=0;k<P.length;k+=5){P[k]-=x0;P[k+1]-=y0}rigTex(gl,L.img);gl.bufferData(gl.ARRAY_BUFFER,P,gl.STREAM_DRAW);gl.enableVertexAttribArray(RGL.aP);gl.vertexAttribPointer(RGL.aP,2,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(RGL.aT);gl.vertexAttribPointer(RGL.aT,2,gl.FLOAT,false,20,8);gl.enableVertexAttribArray(RGL.aA);gl.vertexAttribPointer(RGL.aA,1,gl.FLOAT,false,20,16);gl.drawArrays(gl.TRIANGLES,0,P.length/5)});
  g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(c,0,0,w,h,x0,y0,w,h);g.restore();return true}catch(e){console.warn('rig gl draw',e);return false}}
function rigTri(g,img,iw,ih,p0,p1,p2,grow){const[s0x,s0y,d0x,d0y]=p0,[s1x,s1y,d1x,d1y]=p1,[s2x,s2y,d2x,d2y]=p2,den=(s1x-s0x)*(s2y-s0y)-(s2x-s0x)*(s1y-s0y);if(!den)return;
 const a=((d1x-d0x)*(s2y-s0y)-(d2x-d0x)*(s1y-s0y))/den,c=((d2x-d0x)*(s1x-s0x)-(d1x-d0x)*(s2x-s0x))/den,b=((d1y-d0y)*(s2y-s0y)-(d2y-d0y)*(s1y-s0y))/den,d=((d2y-d0y)*(s1x-s0x)-(d1y-d0y)*(s2x-s0x))/den,e=d0x-a*s0x-c*s0y,f2=d0y-b*s0x-d*s0y;
 const mx=(d0x+d1x+d2x)/3,my=(d0y+d1y+d2y)/3,ex=(x,y)=>{const ddx=x-mx,ddy=y-my,l=Math.hypot(ddx,ddy)||1;return[x+ddx/l*grow,y+ddy/l*grow]};
 g.save();g.beginPath();let q=ex(d0x,d0y);g.moveTo(q[0],q[1]);q=ex(d1x,d1y);g.lineTo(q[0],q[1]);q=ex(d2x,d2y);g.lineTo(q[0],q[1]);g.closePath();g.clip();g.transform(a,b,c,d,e,f2);
 const x0=Math.max(0,Math.floor(Math.min(s0x,s1x,s2x))-2),y0=Math.max(0,Math.floor(Math.min(s0y,s1y,s2y))-2),x1=Math.min(iw,Math.ceil(Math.max(s0x,s1x,s2x))+2),y1=Math.min(ih,Math.ceil(Math.max(s0y,s1y,s2y))+2);if(x1>x0&&y1>y0)g.drawImage(img,x0,y0,x1-x0,y1-y0,x0,y0,x1-x0,y1-y0);g.restore()}
function rigPaint(g,el,tt,o){const rig=el.rig,a2=assets[el.img];if(!a2||a2.type!=='image'||!a2.el||!a2.el.naturalWidth)return false;
 const src=keySrc(el,a2)||a2.el,[hw,hh]=elHalf(el),tAbs=el.start+tt-(el.toff||0),rest=rigRest(el);let C=src;
 if(rig.talk.on&&rig.talk.box&&!rest&&audio)C=rigTalkCanvas(el,src,hw,hh,rigTalkV(rig.talk,tAbs));
 if(Object.keys(rig.pins).length&&!rest){const{pos}=rigPose(rig,tt,tAbs);let mv=0;for(const r in pos)mv=Math.max(mv,Math.abs(pos[r][0]-rig.pins[r][0])+Math.abs(pos[r][1]-rig.pins[r][1]));if(mv>2e-4){rigWarp(g,el,C,src,hw,hh,pos);return true}}
 g.drawImage(C,-hw,-hh,2*hw,2*hh);return true}
function rigBBox(src){const w=96,h=Math.max(8,Math.round(96*(src.naturalHeight||src.height)/(src.naturalWidth||src.width))),c=document.createElement('canvas');c.width=w;c.height=h;const q=c.getContext('2d',{willReadFrequently:true});q.drawImage(src,0,0,w,h);let d;try{d=q.getImageData(0,0,w,h).data}catch(e){return[0,0,1,1]}
 let x0=w,y0=h,x1=-1,y1=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}if(x1<0)return[0,0,1,1];return[x0/w,y0/h,(x1+1)/w,(y1+1)/h]}
function rigPlace(el,tpl){const a2=assets[el.img],src=keySrc(el,a2)||a2.el,[hw,hh]=elHalf(el),bb=rigBBox(src),T=RIGT[tpl].p,pins={};
 for(const r in T){const fx=bb[0]+(bb[2]-bb[0])*T[r][0],fy=bb[1]+(bb[3]-bb[1])*T[r][1];pins[r]=[r3((fx*2*hw-hw)/hh),r3(fy*2-1)]}return pins}
function rigMake(el,tpl){const a2=assets[el.img],src=a2&&(keySrc(el,a2)||a2.el);let t=tpl;if(!t){const bb=src?rigBBox(src):[0,0,1,1],[hw,hh]=elHalf(el),asp=(bb[3]-bb[1])*hh/Math.max(1e-6,(bb[2]-bb[0])*hw);t=asp>2.1?'full':asp>1.05?'half':'bust'}
 const old=el.rig;el.rig=cleanRig(Object.assign({breathe:.6,sway:.5},old||{},{tpl:t,mode:'place',show:true}));el.rig.pins=rigPlace(el,t);el.rig.keys={};return el.rig}
let PMV={rotate:{l:'Turn & hold',amt:30,d:2,u:'°'},swing:{l:'Swing',amt:20,d:2,u:'°'},wave:{l:'Wave',amt:30,d:2.4,u:'°'},nod:{l:'Nod',amt:12,d:1.4,u:'°'},shake:{l:'Shake',amt:6,d:1.2,u:'°'},sway:{l:'Slow sway',amt:6,d:4,u:'°'},bounce:{l:'Bounce',amt:20,d:1.6,u:'%'},keys:{l:'Pose',amt:1,d:1}};
let _cleanRigP=cleanRig;
cleanRig=function(r){const o=_cleanRigP(r);r=r&&typeof r==='object'?r:{};o.kind=r.kind==='parts'?'parts':'pins';
 const ids=new Set();o.parts=Array.isArray(r.parts)?r.parts.filter(p=>p&&Array.isArray(p.poly)&&p.poly.length>=3).slice(0,40).map((p,i)=>{let id=String(p.id||'p'+i).slice(0,24);while(ids.has(id))id+='x';ids.add(id);
  return{id,name:String(p.name||'Part '+(i+1)).slice(0,40),poly:p.poly.slice(0,400).filter(q=>Array.isArray(q)&&isFinite(+q[0])&&isFinite(+q[1])).map(q=>[clamp(+q[0],-20,20),clamp(+q[1],-20,20)]),anchor:Array.isArray(p.anchor)&&isFinite(+p.anchor[0])&&isFinite(+p.anchor[1])?[clamp(+p.anchor[0],-20,20),clamp(+p.anchor[1],-20,20)]:null,parent:p.parent?String(p.parent):null}}).filter(p=>p.poly.length>=3):[];
 o.parts.forEach(p=>{if(!p.anchor)p.anchor=partCentroid(p.poly);if(p.parent&&(!ids.has(p.parent)||p.parent===p.id))p.parent=null});
 /* no loops in the parent chain */
 o.parts.forEach(p=>{let q=p,n=0;while(q&&q.parent&&n<50){q=o.parts.find(x=>x.id===q.parent);n++;if(q===p){p.parent=null;break}}});
 o.clips=Array.isArray(r.clips)?r.clips.filter(c=>c&&PMV[c.k]&&(c.tg==='body'||ids.has(String(c.tg)))).slice(0,500).map(c=>({tg:String(c.tg),k:c.k,t:Math.max(0,num(c.t,0)),d:clamp(num(c.d,PMV[c.k].d),.1,600),amt:clamp(num(c.amt,PMV[c.k].amt),-360,360),sp:clamp(num(c.sp,1),.1,5),
  keys:c.k==='keys'&&Array.isArray(c.keys)?c.keys.filter(q=>Array.isArray(q)&&q.length>=2&&q.every(v=>isFinite(+v))).map(q=>[Math.max(0,+q[0]),clamp(+q[1],-720,720),clamp(+(q[2]||0),-20,20),clamp(+(q[3]||0),-20,20)]).sort((a,b)=>a[0]-b[0]).slice(0,300):undefined})).filter(c=>c.k!=='keys'||c.keys&&c.keys.length):[];
 o.soft=clamp(num(r.soft,.05),.005,.5);return o};
function partCentroid(poly){let x=0,y=0;poly.forEach(q=>{x+=q[0];y+=q[1]});return[r3(x/poly.length),r3(y/poly.length)]}
function partDepth(rig,p){let d=0,q=p;while(q&&q.parent&&d<50){q=rig.parts.find(x=>x.id===q.parent);d++}return d}
function partIn(poly,x,y){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1]+1e-12)+a[0])c=!c}return c}
function partSD(poly,x,y){let m=1e9;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[j],b=poly[i],ux=b[0]-a[0],uy=b[1]-a[1],L=ux*ux+uy*uy||1e-12,t=clamp(((x-a[0])*ux+(y-a[1])*uy)/L,0,1),d=Math.hypot(x-a[0]-t*ux,y-a[1]-t*uy);if(d<m)m=d}return partIn(poly,x,y)?m:-m}
function rigBodyAnchor(el){const a=assets[el.img],[hw,hh]=elHalf(el);return[0,.95]}
function clipVal(c,u){const D=PMV[c.k];if(c.k==='keys'){const K=c.keys;if(!K||!K.length)return[0,0,0];if(u<=K[0][0])return K[0].slice(1);const z=K[K.length-1];if(u>=z[0])return z.slice(1);let i=0;while(K[i+1][0]<u)i++;const A=K[i],B=K[i+1],q=clamp((u-A[0])/Math.max(1e-6,B[0]-A[0]),0,1),s=q*q*(3-2*q);return[A[1]+(B[1]-A[1])*s,A[2]+(B[2]-A[2])*s,A[3]+(B[3]-A[3])*s]}
 const w=rigMoveW(u,c.d),uu=u*c.sp,a=c.amt;switch(c.k){case'rotate':return[a*w,0,0];case'swing':return[a*Math.sin(uu*Math.PI*2*.9)*w,0,0];case'wave':return[a*Math.sin(uu*Math.PI*2*2.2)*w,0,0];case'nod':return[a*Math.max(0,Math.sin(uu*Math.PI*2*1.5))*w,0,0];
  case'shake':return[a*Math.sin(uu*Math.PI*2*3.5)*w,0,0];case'sway':return[a*Math.sin(uu*Math.PI*2*.45)*w,0,0];case'bounce':return[0,0,-a/100*.4*Math.abs(Math.sin(uu*Math.PI*2*1.6))*w]}return[0,0,0]}
function partPose(rig,tg,tt){let r=0,x=0,y=0,kc=null;for(const c of rig.clips){if(c.tg!==tg)continue;const u=tt-c.t;if(c.k==='keys'){if(u>=0&&(!kc||c.t>=kc.t))kc=c;continue}if(u<0||u>c.d)continue;const v=clipVal(c,u);r+=v[0];x+=v[1];y+=v[2]}
 if(kc){const v=clipVal(kc,Math.min(tt-kc.t,kc.d));r+=v[0];x+=v[1];y+=v[2]}return[r,x,y]}
let MX={mul:(A,B)=>[A[0]*B[0]+A[2]*B[1],A[1]*B[0]+A[3]*B[1],A[0]*B[2]+A[2]*B[3],A[1]*B[2]+A[3]*B[3],A[0]*B[4]+A[2]*B[5]+A[4],A[1]*B[4]+A[3]*B[5]+A[5]],ap:(M,x,y)=>[M[0]*x+M[2]*y+M[4],M[1]*x+M[3]*y+M[5]],
 rotAbout:(ax,ay,deg,dx,dy)=>{const t=deg*Math.PI/180,c=Math.cos(t),s=Math.sin(t);return[c,s,-s,c,ax-c*ax+s*ay+dx,ay-s*ax-c*ay+dy]}};
function partXfs(el,tt,rest){const rig=el.rig,out={},bp=rest?[0,0,0]:partPose(rig,'body',tt),ba=rigBodyAnchor(el);out.body=MX.rotAbout(ba[0],ba[1],bp[0],bp[1],bp[2]);
 const done=new Set(),go=p=>{if(done.has(p.id))return out[p.id];done.add(p.id);const par=p.parent&&rig.parts.find(q=>q.id===p.parent),M0=par?go(par):out.body,v=rest?[0,0,0]:partPose(rig,p.id,tt);out[p.id]=MX.mul(M0,MX.rotAbout(p.anchor[0],p.anchor[1],v[0],v[1],v[2]));return out[p.id]};
 rig.parts.forEach(go);return out}
let PMC=new Map();
function partsMesh(el,src,hw,hh){const rig=el.rig,key=JSON.stringify(rig.parts)+'|'+rig.soft+'|'+hw.toFixed(2)+'|'+hh.toFixed(2)+'|'+el.img+'|'+(src.width||0)+'x'+(src.height||0)+'|'+JSON.stringify(el.look&&el.look.key||0);let m=PMC.get(el.id);if(m&&m.key===key)return m;
 const aw=hw/hh,cs=Math.max(aw,1)*2/90,nx=Math.max(4,Math.ceil(2*aw/cs)),ny=Math.max(4,Math.ceil(2/cs)),nv=(nx+1)*(ny+1),vx=new Float32Array(nv),vy=new Float32Array(nv);
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const v=j*(nx+1)+i;vx[v]=-aw+2*aw*i/nx;vy[v]=-1+2*j/ny}
 const sw=nx*2,sh=ny*2,c2=document.createElement('canvas');c2.width=sw;c2.height=sh;const q=c2.getContext('2d',{willReadFrequently:true});q.drawImage(src,0,0,sw,sh);let d=null;try{d=q.getImageData(0,0,sw,sh).data}catch(e){}
 const solid=new Uint8Array(nx*ny);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let on=!d;if(d)for(let b=-1;b<=2&&!on;b++)for(let a=-1;a<=2;a++){const X=i*2+a,Y=j*2+b;if(X>=0&&Y>=0&&X<sw&&Y<sh&&d[(Y*sw+X)*4+3]>8){on=true;break}}solid[j*nx+i]=on?1:0}
 /* how much each corner of the mesh belongs to each part: 1 deep inside, 0 outside, a soft ramp across the seam */
 const order=rig.parts.map((p,i)=>[i,partDepth(rig,p)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]),np=rig.parts.length,W=new Float32Array(nv*(np+1)),B=rig.soft;
 /* the stretch band never takes more than ~40% of a part's thickness, so the middle of a thin arm always moves as one piece */
 const SD=new Float32Array(nv*np),Bp=new Float32Array(np);for(let i=0;i<np;i++){let mx=0;for(let v=0;v<nv;v++){const sd=partSD(rig.parts[i].poly,vx[v],vy[v]);SD[v*np+i]=sd;if(sd>mx)mx=sd}Bp[i]=Math.max(.004,Math.min(B,mx*.4))}
 for(let v=0;v<nv;v++){let rem=1;for(const i of order){const x=clamp(SD[v*np+i]/Bp[i],0,1),s=x*x*(3-2*x),w=rem*s;W[v*(np+1)+i]=w;rem-=w;if(rem<=1e-6)break}W[v*(np+1)+np]=Math.max(0,rem)}
 /* draw order: body first, then the stretching seams, then each part (children on top) */
 const dep=rig.parts.map(p=>partDepth(rig,p)+1),cells=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){if(!solid[j*nx+i])continue;let k=0;for(const v of [j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i,(j+1)*(nx+1)+i+1])for(let q=0;q<np;q++)k+=W[v*(np+1)+q]*dep[q];
  let full=0;for(const v of [j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i,(j+1)*(nx+1)+i+1]){let mxw=0;for(let q=0;q<=np;q++)mxw=Math.max(mxw,W[v*(np+1)+q]);full+=mxw>.999?1:0}cells.push([j*nx+i,full===4?k/4+.5:k/4])}
 cells.sort((a,b)=>a[1]-b[1]);
 m={key,nx,ny,vx,vy,solid,W,np,order:Int32Array.from(cells.map(c=>c[0]))};PMC.set(el.id,m);return m}
let PCC=new Map();
function partsPieces(el,C,hw,hh){const rig=el.rig,iw=C.naturalWidth||C.width,ih=C.naturalHeight||C.height,key=JSON.stringify(rig.parts)+'|'+iw+'x'+ih+'|'+(C._rigv||0);let st=PCC.get(el.id);if(st&&st.C===C&&st.key===key)return st;
 const px=x=>(x*hh+hw)/(2*hw)*iw,py=y=>(y*hh+hh)/(2*hh)*ih,path=(g,poly)=>{g.beginPath();poly.forEach((q,i)=>i?g.lineTo(px(q[0]),py(q[1])):g.moveTo(px(q[0]),py(q[1])));g.closePath()};
 const dep=rig.parts.map(p=>partDepth(rig,p)),pieces=[];
 const body=document.createElement('canvas');body.width=iw;body.height=ih;const bg=body.getContext('2d');bg.drawImage(C,0,0);bg.globalCompositeOperation='destination-out';rig.parts.forEach(p=>{path(bg,p.poly);bg.fill()});
 rig.parts.forEach((p,i)=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;p.poly.forEach(q=>{x0=Math.min(x0,px(q[0]));x1=Math.max(x1,px(q[0]));y0=Math.min(y0,py(q[1]));y1=Math.max(y1,py(q[1]))});x0=Math.max(0,Math.floor(x0)-1);y0=Math.max(0,Math.floor(y0)-1);x1=Math.min(iw,Math.ceil(x1)+1);y1=Math.min(ih,Math.ceil(y1)+1);if(x1<=x0||y1<=y0)return;
  const c=document.createElement('canvas');c.width=x1-x0;c.height=y1-y0;const g=c.getContext('2d');g.translate(-x0,-y0);path(g,p.poly);g.save();g.clip();g.drawImage(C,0,0);g.restore();
  g.globalCompositeOperation='destination-out';rig.parts.forEach((o,j)=>{if(j!==i&&dep[j]>dep[i]){path(g,o.poly);g.fill()}});pieces.push({i,c,x0,y0,dep:dep[i]})});
 pieces.sort((a,b)=>a.dep-b.dep);st={C,key,body,pieces,iw,ih};PCC.set(el.id,st);return st}
function partsPaint(g,el,C,src,hw,hh,tt,rest){const rig=el.rig;if(!rig.parts.length){g.drawImage(C,-hw,-hh,2*hw,2*hh);return true}
 const X=partXfs(el,tt,rest),ids=rig.parts.map(p=>p.id);let moved=false;for(const k in X){const M=X[k];if(Math.abs(M[0]-1)>1e-6||Math.abs(M[1])>1e-6||Math.abs(M[4])>1e-6||Math.abs(M[5])>1e-6){moved=true;break}}
 if(!moved){g.drawImage(C,-hw,-hh,2*hw,2*hh);return true}
 const iw=C.naturalWidth||C.width,ih=C.naturalHeight||C.height;
 if(rig.gap==='keep'){const st=partsPieces(el,C,hw,hh),sc=2*hw/iw,draw=(img,M,x0,y0)=>{g.save();g.transform(M[0],M[1],M[2],M[3],M[4]*hh,M[5]*hh);g.drawImage(img,-hw+x0*sc,-hh+y0*(2*hh/ih),img.width*sc,img.height*(2*hh/ih));g.restore()};
  draw(st.body,X.body,0,0);st.pieces.forEach(pc=>draw(pc.c,X[ids[pc.i]],pc.x0,pc.y0));return true}
 const m=partsMesh(el,src,hw,hh),{nx,ny,vx,vy,W,np}=m,nv=vx.length,Ms=rig.parts.map(p=>X[p.id]).concat([X.body]),P2=new Array(nv);
 for(let v=0;v<nv;v++){let x=0,y=0;for(let i=0;i<=np;i++){const w=W[v*(np+1)+i];if(w<1e-5)continue;const M=Ms[i];x+=w*(M[0]*vx[v]+M[2]*vy[v]+M[4]);y+=w*(M[1]*vx[v]+M[3]*vy[v]+M[5])}P2[v]=[(vx[v]*hh+hw)/(2*hw)*iw,(vy[v]*hh+hh)/(2*hh)*ih,x*hh,y*hh]}
 const tris=[];for(const ci of m.order){const j=(ci/nx)|0,i=ci%nx,a=j*(nx+1)+i,b=a+1,c=a+nx+2,d=a+nx+1;tris.push(P2[a],P2[b],P2[c],P2[a],P2[c],P2[d])}
 if(rigGL(g,[{img:C,iw,ih,tris}]))return true;const M0=g.getTransform(),grow=.7/(Math.hypot(M0.a,M0.b)||1);for(let k=0;k<tris.length;k+=3)rigTri(g,C,iw,ih,tris[k],tris[k+1],tris[k+2],grow);return true}
let _rigPaintP=rigPaint;
rigPaint=function(g,el,tt,o){if(el.rig.kind!=='parts')return _rigPaintP(g,el,tt,o);const rig=el.rig,a2=assets[el.img];if(!a2||a2.type!=='image'||!a2.el||!a2.el.naturalWidth)return false;
 const src=keySrc(el,a2)||a2.el,[hw,hh]=elHalf(el),tAbs=el.start+tt-(el.toff||0),rest=rigRest(el)&&!PG.preview;let C=src;
 if(rig.talk.on&&rig.talk.box&&!rest&&audio)C=rigTalkCanvas(el,src,hw,hh,rigTalkV(rig.talk,tAbs));return partsPaint(g,el,C,src,hw,hh,tt,rest)};
let PG={drag:null,arm:null,pts:[],part:null,mouse:null,hover:null,preview:false,tg:'body'};
let LIMB={armL:{l:'left arm',ch:['elL','haL']},armR:{l:'right arm',ch:['elR','haR']},head:{l:'head',ch:['head']},legL:{l:'left leg',ch:['knL','ftL']},legR:{l:'right leg',ch:['knR','ftR']}};
let _cleanRigC=cleanRig;
cleanRig=function(r){const o=_cleanRigC(r);r=r&&typeof r==='object'?r:{};const seen=new Set();
 o.cuts=Array.isArray(r.cuts)?r.cuts.filter(c=>c&&LIMB[c.limb]&&Array.isArray(c.poly)&&c.poly.length>=3&&!seen.has(c.limb)&&seen.add(c.limb)).map(c=>({limb:c.limb,poly:c.poly.slice(0,400).filter(q=>Array.isArray(q)&&isFinite(+q[0])&&isFinite(+q[1])).map(q=>[clamp(+q[0],-20,20),clamp(+q[1],-20,20)])})).filter(c=>c.poly.length>=3):[];return o};
let RCT=new Map();
function rigCutTex(el,C){const rig=el.rig,iw=C.naturalWidth||C.width,ih=C.naturalHeight||C.height,[hw,hh]=elHalf(el),key=JSON.stringify(rig.cuts)+'|'+iw+'x'+ih+'|'+(C._rigv||0)+'|'+hw.toFixed(2);let st=RCT.get(el.id);if(st&&st.C===C&&st.key===key)return st;
 const px=x=>(x*hh+hw)/(2*hw)*iw,py=y=>(y*hh+hh)/(2*hh)*ih,path=(g,poly)=>{g.beginPath();poly.forEach((q,i)=>i?g.lineTo(px(q[0]),py(q[1])):g.moveTo(px(q[0]),py(q[1])));g.closePath()};
 const body=document.createElement('canvas');body.width=iw;body.height=ih;const bg=body.getContext('2d');bg.drawImage(C,0,0);bg.globalCompositeOperation='destination-out';rig.cuts.forEach(c=>{path(bg,c.poly);bg.fill()});
 const parts=rig.cuts.map(c=>{const t=document.createElement('canvas');t.width=iw;t.height=ih;const g=t.getContext('2d');path(g,c.poly);g.clip();g.drawImage(C,0,0);return t});
 body._rigv=(st&&st.body._rigv||0)+1;parts.forEach(t=>t._rigv=body._rigv);st={C,key,body,parts};RCT.set(el.id,st);return st}
function rigWarpCuts(g,el,C,src,hw,hh,pos){const rig=el.rig,m=rigMesh(el,src,hw,hh),{nx,ny,vx,vy,bones,Wraw}=m,nb=bones.length,nv=vx.length,pins=rig.pins;if(!nb)return false;
 /* your pivot: the cut's first bone turns around the point you chose instead of the joint pin; the rest of the limb follows */
 const posX={};for(const r in pos)posX[r]=pos[r].slice();const Aov={};
 rig.cuts.forEach(c=>{if(!c.pivot)return;const L=LIMB[c.limb],first=L.ch[0],root=rigPar(pins,first);if(!root||!pins[first]||!pos[first])return;const pv=c.pivot,pv2=[pv[0]+pos[root][0]-pins[root][0],pv[1]+pos[root][1]-pins[root][1]];
  const a0=Math.atan2(pins[first][1]-pins[root][1],pins[first][0]-pins[root][0]),a1=Math.atan2(pos[first][1]-pos[root][1],pos[first][0]-pos[root][0]),d=a1-a0,cs=Math.cos(d),sn=Math.sin(d),qx=pins[first][0]-pv[0],qy=pins[first][1]-pv[1],nf=[pv2[0]+qx*cs-qy*sn,pv2[1]+qx*sn+qy*cs],sh=[nf[0]-pos[first][0],nf[1]-pos[first][1]];
  L.ch.forEach(r=>{if(posX[r])posX[r]=[pos[r][0]+sh[0],pos[r][1]+sh[1]]});Aov[root+'>'+first]=[pv,pv2]});
 const T=bones.map(([pr,ch])=>{const ov=Aov[pr+'>'+ch],A=ov?ov[0]:pins[pr],B=pins[ch],A2=ov?ov[1]:posX[pr],B2=posX[ch],L=Math.hypot(B[0]-A[0],B[1]-A[1])||1e-6,L2=Math.hypot(B2[0]-A2[0],B2[1]-A2[1])||1e-6,ux=(B[0]-A[0])/L,uy=(B[1]-A[1])/L,wx=(B2[0]-A2[0])/L2,wy=(B2[1]-A2[1])/L2;return[A[0],A[1],ux,uy,A2[0],A2[1],wx,wy,L2/L]});
 const st=rigCutTex(el,C),iw=C.naturalWidth||C.width,ih=C.naturalHeight||C.height,sx=x=>(x*hh+hw)/(2*hw)*iw,sy=y=>(y*hh+hh)/(2*hh)*ih;
 const limbMask=lb=>bones.reduce((mk,[a,b],j)=>mk|(LIMB[lb].ch.includes(b)?1<<j:0),0);let cutMask=0;rig.cuts.forEach(c=>cutMask|=limbMask(c.limb));const bodyMask=((1<<nb)-1)&~cutMask;
 const pose=(v,mk)=>{let X=0,Y=0,S=0;for(let b=0;b<nb;b++){if(!(mk>>b&1))continue;const w=Wraw[v*nb+b];if(!(w>0))continue;const t=T[b],px=vx[v]-t[0],py=vy[v]-t[1],a=(px*t[2]+py*t[3])*t[8],c=-px*t[3]+py*t[2];X+=w*(t[4]+a*t[6]-c*t[7]);Y+=w*(t[5]+a*t[7]+c*t[6]);S+=w}
  if(!(S>1e-30)){let bb=-1;for(let b=0;b<nb;b++)if(mk>>b&1){bb=b;break}if(bb<0)return[sx(vx[v]),sy(vy[v]),vx[v]*hh,vy[v]*hh];const t=T[bb],px=vx[v]-t[0],py=vy[v]-t[1],a=(px*t[2]+py*t[3])*t[8],c=-px*t[3]+py*t[2];X=t[4]+a*t[6]-c*t[7];Y=t[5]+a*t[7]+c*t[6];S=1}
  return[sx(vx[v]),sy(vy[v]),X/S*hh,Y/S*hh]};
 const cellCut=rig.gap==='keep';const layer=(img,mk0,box)=>{const P=new Map(),tris=[];
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){if(!m.solid[j*nx+i])continue;if(box){const x0=-hw/hh+2*hw/hh*i/nx,x1=-hw/hh+2*hw/hh*(i+1)/nx,y0=-1+2*j/ny,y1=-1+2*(j+1)/ny;if(x1<box[0]||x0>box[2]||y1<box[1]||y0>box[3])continue}
   let mk=mk0;if(cellCut&&!box){const cm=m.cmask[j*nx+i]&mk0;if(cm)mk=cm}const get=v=>{const key=v*64+(mk%64);let q=P.get(key+':'+mk);if(!q){q=pose(v,mk);P.set(key+':'+mk,q)}return q};
   const a=j*(nx+1)+i,b=a+1,c=a+nx+2,d=a+nx+1,A=get(a),B=get(b),Cc=get(c),D=get(d);tris.push(A,B,Cc,A,Cc,D)}return{img,iw,ih,tris}};
 const layers=[layer(st.body,bodyMask,null)];
 rig.cuts.forEach((c,i)=>{let x0=9,y0=9,x1=-9,y1=-9;c.poly.forEach(q=>{x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])});const pad=4/ny;const mk=limbMask(c.limb);layers.push(layer(st.parts[i],mk||bodyMask,[x0-pad,y0-pad,x1+pad,y1+pad]))});
 if(rigGL(g,layers))return true;const M0=g.getTransform(),grow=.7/(Math.hypot(M0.a,M0.b)||1);for(const L of layers)for(let k=0;k<L.tris.length;k+=3)rigTri(g,L.img,L.iw,L.ih,L.tris[k],L.tris[k+1],L.tris[k+2],grow);return true}
function bzPt(p0,p1,p2,p3,t){const u=1-t;return[u*u*u*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t*t*t*p3[0],u*u*u*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t*t*t*p3[1]]}
function bzFlat(nodes,closed){const out=[],n=nodes.length;if(!n)return out;out.push([nodes[0].x,nodes[0].y]);for(let i=0;i<(closed?n:n-1);i++){const a=nodes[i],b=nodes[(i+1)%n],p0=[a.x,a.y],p1=[a.ox!=null?a.ox:a.x,a.oy!=null?a.oy:a.y],p2=[b.ix!=null?b.ix:b.x,b.iy!=null?b.iy:b.y],p3=[b.x,b.y];
 const curved=a.ox!=null||b.ix!=null,N=curved?16:1;for(let k=1;k<=N;k++){if(closed&&i===n-1&&k===N)break;out.push(bzPt(p0,p1,p2,p3,k/N).map(r3))}}return out}
function cleanPath(p){if(!Array.isArray(p))return null;const o=p.slice(0,200).filter(q=>q&&isFinite(+q.x)&&isFinite(+q.y)).map(q=>{const r={x:clamp(+q.x,-20,20),y:clamp(+q.y,-20,20)};if(isFinite(+q.ix)&&isFinite(+q.iy)&&q.ix!=null){r.ix=clamp(+q.ix,-20,20);r.iy=clamp(+q.iy,-20,20)}if(isFinite(+q.ox)&&isFinite(+q.oy)&&q.ox!=null){r.ox=clamp(+q.ox,-20,20);r.oy=clamp(+q.oy,-20,20)}return r});return o.length>=3?o:null}
let _cleanRigPen=cleanRig;
cleanRig=function(r){const o=_cleanRigPen(r);r=r&&typeof r==='object'?r:{};
 (o.cuts||[]).forEach(c=>{const s=(r.cuts||[]).find(x=>x&&x.limb===c.limb);if(!s)return;const p=cleanPath(s.path);if(p){c.path=p;c.poly=bzFlat(p,true)}if(Array.isArray(s.pivot)&&isFinite(+s.pivot[0])&&isFinite(+s.pivot[1]))c.pivot=[clamp(+s.pivot[0],-20,20),clamp(+s.pivot[1],-20,20)]});
 (o.parts||[]).forEach(q=>{const s=(r.parts||[]).find(x=>x&&String(x.id)===q.id);if(!s)return;const p=cleanPath(s.path);if(p){q.path=p;q.poly=bzFlat(p,true)}});return o};
let CSLOT={
 torso:{l:'Torso',g:'Head & body',par:null,pos:[0,-.12],h:.62,piv:[.5,.9],z:5},
 head:{l:'Head',g:'Head & body',par:'torso',pos:[0,-.66],h:.42,piv:[.5,.92],z:7},
 mouth:{l:'Mouth (open)',g:'Head & body',par:'head',pos:[0,-.56],h:.08,piv:[.5,.5],z:8,tip:'optional · pops open while the voiceover is loud'},
 armL:{l:'Left arm',g:'Arms',par:'torso',pos:[-.25,-.07],h:.66,piv:[.5,.08],z:9,tip:'whole arm · shoulder to palm'},
 armR:{l:'Right arm',g:'Arms',par:'torso',pos:[.25,-.07],h:.66,piv:[.5,.08],z:9,tip:'whole arm · shoulder to palm'},
 legL:{l:'Left leg',g:'Legs',par:'torso',pos:[-.09,.54],h:.84,piv:[.5,.06],z:2,tip:'whole leg · hip to foot'},
 legR:{l:'Right leg',g:'Legs',par:'torso',pos:[.09,.54],h:.84,piv:[.5,.06],z:2,tip:'whole leg · hip to foot'},
 armUL:{l:'Upper arm',g:'Left arm in pieces',par:'torso',pos:[-.25,-.28],h:.36,piv:[.5,.08],z:9,j:1},
 armLL:{l:'Forearm',g:'Left arm in pieces',par:'armUL',pos:[-.27,.03],h:.32,piv:[.5,.08],z:10,j:1},
 handL:{l:'Hand',g:'Left arm in pieces',par:'armLL',pos:[-.28,.26],h:.14,piv:[.5,.12],z:11,j:1},
 armUR:{l:'Upper arm',g:'Right arm in pieces',par:'torso',pos:[.25,-.28],h:.36,piv:[.5,.08],z:9,j:1},
 armLR:{l:'Forearm',g:'Right arm in pieces',par:'armUR',pos:[.27,.03],h:.32,piv:[.5,.08],z:10,j:1},
 handR:{l:'Hand',g:'Right arm in pieces',par:'armLR',pos:[.28,.26],h:.14,piv:[.5,.12],z:11,j:1},
 thighL:{l:'Thigh',g:'Left leg in pieces',par:'torso',pos:[-.09,.38],h:.36,piv:[.5,.08],z:2,j:1},
 shinL:{l:'Shin',g:'Left leg in pieces',par:'thighL',pos:[-.09,.7],h:.34,piv:[.5,.08],z:3,j:1},
 footL:{l:'Foot',g:'Left leg in pieces',par:'shinL',pos:[-.12,.93],h:.1,piv:[.6,.25],z:4,j:1},
 thighR:{l:'Thigh',g:'Right leg in pieces',par:'torso',pos:[.09,.38],h:.36,piv:[.5,.08],z:2,j:1},
 shinR:{l:'Shin',g:'Right leg in pieces',par:'thighR',pos:[.09,.7],h:.34,piv:[.5,.08],z:3,j:1},
 footR:{l:'Foot',g:'Right leg in pieces',par:'shinR',pos:[.12,.93],h:.1,piv:[.4,.25],z:4,j:1}};
let CGRP=['Head & body','Arms','Legs'];
let CGRPJ=['Left arm in pieces','Right arm in pieces','Left leg in pieces','Right leg in pieces'];
function cslotName(p){if(p.slot==='extra')return p.name||'Extra';const s=CSLOT[p.slot];if(!s.j)return s.l;return(s.g.startsWith('Left')?'Left ':s.g.startsWith('Right')?'Right ':'')+s.l.toLowerCase().replace(/^./,c=>c.toUpperCase())}
function cleanCb(c){c=c&&typeof c==='object'?c:{};const ids=new Set();const parts=Array.isArray(c.parts)?c.parts.filter(p=>p&&(CSLOT[p.slot]||p.slot==='extra')).slice(0,60).map((p,i)=>{let id=p.slot==='extra'?String(p.id||'x'+i).slice(0,20):p.slot;if(ids.has(id))return null;ids.add(id);const S=CSLOT[p.slot]||{pos:[0,0],h:.3,piv:[.5,.5],z:12};
  return{id,slot:p.slot,name:p.slot==='extra'?String(p.name||'Extra').slice(0,30):undefined,img:p.img?String(p.img):null,cx:clamp(num(p.cx,S.pos[0]),-5,5),cy:clamp(num(p.cy,S.pos[1]),-5,5),h:clamp(num(p.h,S.h),.01,5),rot:clamp(num(p.rot,0),-360,360),flip:!!p.flip,
   piv:Array.isArray(p.piv)&&isFinite(+p.piv[0])&&isFinite(+p.piv[1])?[clamp(+p.piv[0],-1,2),clamp(+p.piv[1],-1,2)]:S.piv.slice(),z:clamp(num(p.z,S.z),-50,50),par:p.par?String(p.par):null,joints:Array.isArray(p.joints)?p.joints.filter(j=>j&&isFinite(+j.u)&&isFinite(+j.v)).slice(0,4).map(j=>({u:clamp(+j.u,-1,2),v:clamp(+j.v,-1,2)})):[]}}).filter(Boolean):[];
 const k=c.key&&typeof c.key==='object'?c.key:{};return{parts,talk:!!c.talk,mouthGate:clamp(num(c.mouthGate,.25),0,1),joints:!!c.joints,bend:c.bend==='cut'?'cut':'smooth',lib:c.lib?String(c.lib).slice(0,24):undefined,key:{on:!!k.on,str:clamp(num(k.str,.5),0,1),edge:clamp(num(k.edge,1),0,4),spill:clamp(num(k.spill,.85),0,1)}}}
function charAsp(p){if(p._ar)return p._ar;const a=p.img&&assets[p.img];const w=a&&a.el&&(a.el.naturalWidth||a.el.videoWidth),h=a&&a.el&&(a.el.naturalHeight||a.el.videoHeight);return w&&h?w/h:1}
function charGeo(p){const ar=charAsp(p),h=p.h,w=h*ar,r=p.rot*Math.PI/180,c=Math.cos(r),s=Math.sin(r),L=(u,v)=>{const x=(u-.5)*w,y=(v-.5)*h;return[p.cx+x*c-y*s,p.cy+x*s+y*c]};const pu=p.flip?1-p.piv[0]:p.piv[0];
 return{w,h,ar,piv:L(pu,p.piv[1]),poly:[L(0,0),L(1,0),L(1,1),L(0,1)],L,toImg:(x,y)=>{const dx=x-p.cx,dy=y-p.cy,u=(dx*c+dy*s)/w+.5,v=(-dx*s+dy*c)/h+.5;return[p.flip?1-u:u,v]}}}
function charParent(el,p){const has=id=>el.cb.parts.some(q=>q.id===id&&q.img);if(p.slot==='extra')return p.par&&has(p.par)?p.par:null;let q=CSLOT[p.slot].par;while(q&&!has(q))q=CSLOT[q]?CSLOT[q].par:null;return q}
function charSync(el){const rig=el.rig||(el.rig=cleanRig({kind:'parts'}));rig.kind='parts';const ps=el.cb.parts.filter(p=>p.img);
 rig.parts=ps.map(p=>{const T=charTex(el,p);p._ar=T?T.width/T.height:0;const G=charGeo(p);return{id:p.id,name:cslotName(p),poly:G.poly.map(q=>q.map(r3)),anchor:G.piv.map(r3),parent:charParent(el,p)}});
 const ok=new Set(['body',...rig.parts.map(p=>p.id)]);rig.clips=rig.clips.filter(c=>ok.has(c.tg));if(!rig.mode)rig.mode='place'}
let CTX=new Map();
function charSrc(el,p){return charTex(el,p)}
function charTex(el,p){const a=p.img&&assets[p.img];if(!a||a.type!=='image'||!a.el||!a.el.naturalWidth||a.el.complete===false)return null;const k=el.cb.key||{},sig=p.img+'|'+(k.on?[k.str,k.edge,k.spill].join(','):'off');let t=CTX.get(sig);if(t&&t._src===a.el)return t;
 try{t=cbProcess(a.el,k.on?k:null)}catch(e){console.warn('char key',e);return a.el}t._src=a.el;if(CTX.size>90)CTX.clear();CTX.set(sig,t);return t}
function cbBorder(d,w,h){const S=[];const add=(x,y)=>{const i=(y*w+x)*4;if(d[i+3]>200)S.push(i)};const st=Math.max(1,Math.round((w+h)/400));for(let x=0;x<w;x+=st){add(x,0);add(x,1);add(x,h-1);add(x,h-2)}for(let y=0;y<h;y+=st){add(0,y);add(1,y);add(w-1,y);add(w-2,y)}return S}
function cbDetect(d,w,h){const S=cbBorder(d,w,h);if(S.length<20)return null;const gm=[],bm=[];for(const i of S){const r=d[i],g=d[i+1],b=d[i+2];gm.push((g-Math.max(r,b))/Math.max(g,60));bm.push((b-Math.max(r,g))/Math.max(b,60))}
 const med=a=>{a.sort((x,y)=>x-y);return a[a.length>>1]},share=(a,v)=>a.filter(x=>x>v).length/a.length,G=med(gm.slice()),B=med(bm.slice());
 if(G>.18&&share(gm,G*.5)>.55)return{ch:1,D:G};if(B>.18&&share(bm,B*.5)>.55)return{ch:2,D:B};return null}
function cbProcess(img,k){const iw=img.naturalWidth,ih=img.naturalHeight,sc=Math.min(1,1400/Math.max(iw,ih)),w=Math.max(1,Math.round(iw*sc)),h=Math.max(1,Math.round(ih*sc));
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,w,h);let im;try{im=g.getImageData(0,0,w,h)}catch(e){return img}const d=im.data,n=w*h;
 const det=k?cbDetect(d,w,h):null;c._keyed=!!det;
 if(det){const ch=det.ch,o1=ch===1?0:0,o2=ch===1?2:1,lo=det.D*(.32-.2*k.str),hi=Math.max(lo+.05,det.D*(.72-.3*k.str)),sp=k.spill,A=new Float32Array(n);
  for(let p=0,i=0;p<n;p++,i+=4){const r=d[i],gg=d[i+1],b=d[i+2],key=ch===1?gg:b,other=ch===1?Math.max(r,b):Math.max(r,gg),m=(key-other)/Math.max(key,60);let al=m<=lo?1:m>=hi?0:1-(m-lo)/(hi-lo);A[p]=al*d[i+3]/255;
   if(sp>0&&key>other){const nv=key-(key-other)*sp*(al<1?1:.85);if(ch===1)d[i+1]=nv;else d[i+2]=nv}}
  /* clean the edge: shrink the cut-out by `edge` px, then soften by one */
  let e=Math.round(k.edge*Math.max(1,sc*1.5));let cur=A;while(e-->0){const nx=new Float32Array(n);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const q=y*w+x;let m=cur[q];if(x>0&&cur[q-1]<m)m=cur[q-1];if(x<w-1&&cur[q+1]<m)m=cur[q+1];if(y>0&&cur[q-w]<m)m=cur[q-w];if(y<h-1&&cur[q+w]<m)m=cur[q+w];nx[q]=m}cur=nx}
  const sm=new Float32Array(n);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let s2=0,c2=0;for(let dy=-1;dy<=1;dy++){const yy=y+dy;if(yy<0||yy>=h)continue;for(let dx=-1;dx<=1;dx++){const xx=x+dx;if(xx<0||xx>=w)continue;s2+=cur[yy*w+xx]*(dx||dy?1:2);c2+=dx||dy?1:2}}sm[y*w+x]=s2/c2}
  for(let p=0;p<n;p++){const v=Math.min(sm[p],cur[p]*.5+sm[p]*.5);d[p*4+3]=Math.round(v*255)}
  /* drop little specks of leftover screen: tiny islands of solid pixels far from the main shape are rare; keep it simple and clear near-transparent dust */
  for(let p=0;p<n;p++)if(d[p*4+3]<14)d[p*4+3]=0;
  g.putImageData(im,0,0)}
 /* trim empty margins so the part's size and pivot are about the picture itself */
 let x0=w,y0=h,x1=-1,y1=-1;for(let y=0;y<h;y++){const row=y*w*4;for(let x=0;x<w;x++)if(d[row+x*4+3]>16){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
 if(x1<0)return c;const pad=2;x0=Math.max(0,x0-pad);y0=Math.max(0,y0-pad);x1=Math.min(w-1,x1+pad);y1=Math.min(h-1,y1+pad);if(x0===0&&y0===0&&x1===w-1&&y1===h-1)return c;
 const t=document.createElement('canvas');t.width=x1-x0+1;t.height=y1-y0+1;t.getContext('2d').drawImage(c,x0,y0,t.width,t.height,0,0,t.width,t.height);t._keyed=c._keyed;return t}
function charPaint(g,el,tt){const cb=el.cb;if(!cb)return;const hh=el.size/2,rig=el.rig;let resync=false;cb.parts.forEach(p=>{if(!p.img)return;const T=charTex(el,p);if(T&&Math.abs((p._ar||0)-T.width/T.height)>1e-6)resync=true});if(resync)charSync(el);
 const rest=rigRest(el)&&!PG.preview,X=partXfs(el,tt,rest),tAbs=el.start+tt-(el.toff||0),build=rest;let talkOpen=false;
 if(cb.talk&&!build){const v=rigTalkV({gate:rig.talk.gate,smooth:rig.talk.smooth,delay:rig.talk.delay},tAbs);talkOpen=v>cb.mouthGate}
 const list=cb.parts.filter(p=>p.img).sort((a,b)=>a.z-b.z);
 if(!list.length){g.save();g.setLineDash([10,8]);g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=3;g.strokeRect(-hh*.6,-hh,hh*1.2,hh*2);g.setLineDash([]);g.fillStyle='rgba(255,255,255,.8)';g.font=`600 ${Math.round(hh*.07)}px Inter,sans-serif`;g.textAlign='center';g.fillText('Character: pick pictures',0,-hh*.05);g.fillText('for each part in the panel',0,hh*.06);g.restore();return}
 for(const p of list){if(p.slot==='mouth'&&!build&&!talkOpen&&cb.talk)continue;if(p.slot==='mouth'&&!cb.talk&&!build)continue;const src=charSrc(el,p);if(!src)continue;const M=X[p.id]||[1,0,0,1,0,0],G=charGeo(p);if(p.joints&&p.joints.length&&typeof charPaintSplit==='function'&&charPaintSplit(g,el,p,X,src,hh))continue;
  g.save();g.transform(M[0],M[1],M[2],M[3],M[4]*hh,M[5]*hh);g.translate(p.cx*hh,p.cy*hh);g.rotate(p.rot*Math.PI/180);if(p.flip)g.scale(-1,1);g.drawImage(src,-G.w*hh/2,-G.h*hh/2,G.w*hh,G.h*hh);g.restore()}}
let CAL=new WeakMap();
function charAlpha(src,uv){let m=CAL.get(src);if(!m){const c=document.createElement('canvas'),w=64,h=64;c.width=w;c.height=h;const q=c.getContext('2d',{willReadFrequently:true});try{q.drawImage(src,0,0,w,h);m={w,h,d:q.getImageData(0,0,w,h).data}}catch(e){m={w:1,h:1,d:[0,0,0,255]}}CAL.set(src,m)}const i=Math.min(m.w-1,Math.max(0,Math.floor(uv[0]*m.w))),j=Math.min(m.h-1,Math.max(0,Math.floor(uv[1]*m.h)));return m.d[(j*m.w+i)*4+3]}
let CJN={armL:['upper arm','forearm','hand'],armR:['upper arm','forearm','hand'],legL:['thigh','shin','foot'],legR:['thigh','shin','foot'],torso:['hips','chest','neck'],head:['head','top','top 2']};
let CJA={armL:[.46,.83],armR:[.46,.83],legL:[.48,.88],legR:[.48,.88],torso:[.5]};
function cjNames(p){return CJN[p.slot]||['part 1','part 2','part 3','part 4','part 5']}
function cjPieceName(p,k){const n=cjNames(p)[k]||('part '+(k+1));return `${cslotName(p)} · ${n}`}
function cjDisp(p,j){return[p.flip?1-j.u:j.u,j.v]}
function cjGeo(el,p){const G=charGeo(p),js=(p.joints||[]).map(j=>{const d=cjDisp(p,j);return G.L(d[0],d[1])});const cuts=[];let prev=G.piv;
 js.forEach((J,k)=>{let dx=J[0]-prev[0],dy=J[1]-prev[1],l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;cuts.push({J,d:[dx,dy],r:cjRadius(el,p,G,J,[dx,dy])});prev=J});return{G,cuts}}
function cjSide(c,P){return(P[0]-c.J[0])*c.d[0]+(P[1]-c.J[1])*c.d[1]}
function cjRegion(cuts,P){let k=0;for(const c of cuts){if(cjSide(c,P)>0)k++;else break}return k}
function cjRadius(el,p,G,J,d){const T=charTex(el,p);if(!T)return .05;const nx=-d[1],ny=d[0],a=(s)=>{const P=[J[0]+nx*s,J[1]+ny*s],uv=G.toImg(P[0],P[1]);if(uv[0]<0||uv[0]>1||uv[1]<0||uv[1]>1)return 0;return charAlpha(T,uv)};
 const st=.004;let s1=0,s2=0;for(let s=st;s<1;s+=st){if(a(s)<40)break;s1=s}for(let s=st;s<1;s+=st){if(a(-s)<40)break;s2=s}return Math.max(.012,(s1+s2)/2*1.06)}
function cjClip(poly,c,keepNeg){const out=[];for(let i=0;i<poly.length;i++){const A=poly[i],B=poly[(i+1)%poly.length],sa=cjSide(c,A)*(keepNeg?-1:1),sb=cjSide(c,B)*(keepNeg?-1:1);
  if(sa>=0)out.push(A);if((sa>=0)!==(sb>=0)){const t=sa/(sa-sb);out.push([A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t])}}return out}
function cjPolys(G,cuts){const out=[];for(let k=0;k<=cuts.length;k++){let P=G.poly.slice();if(k>0)P=cjClip(P,cuts[k-1],false);if(k<cuts.length)P=cjClip(P,cuts[k],true);out.push(P)}return out}
let _charSyncJ=charSync;
charSync=function(el){const keep=el.rig?el.rig.clips.slice():[];_charSyncJ(el);const rig=el.rig;rig.clips=keep;
 const split=el.cb.parts.filter(p=>p.img&&p.joints&&p.joints.length);const pieceOf={};
 for(const p of split){const i=rig.parts.findIndex(q=>q.id===p.id);if(i<0)continue;const base=rig.parts[i],{G,cuts}=cjGeo(el,p),polys=cjPolys(G,cuts);
  const ps=polys.map((poly,k)=>({id:k?p.id+'_'+k:p.id,name:cjPieceName(p,k),poly:poly.map(q=>q.map(r3)),anchor:(k?cuts[k-1].J:base.anchor).map(r3),parent:k?(k>1?p.id+'_'+(k-1):p.id):base.parent}));
  rig.parts.splice(i,1,...ps);pieceOf[p.id]={cuts}}
 /* a part hung on a split part (a hat on the head, a sword in the hand) follows the piece it sits on */
 rig.parts.forEach(q=>{const P=q.parent&&pieceOf[q.parent];if(!P||q.id.startsWith(q.parent+'_'))return;const k=cjRegion(P.cuts,q.anchor);if(k)q.parent=q.parent+'_'+k});
 const ok=new Set(['body',...rig.parts.map(p=>p.id)]);rig.clips=rig.clips.filter(c=>ok.has(c.tg))};
function charPaintSplit(g,el,p,X,src,hh){const{G,cuts}=cjGeo(el,p);if(!cuts.length)return false;const ids=[p.id,...cuts.map((c,k)=>p.id+'_'+(k+1))],Ms=ids.map(id=>X[id]||X[p.id]||[1,0,0,1,0,0]);
 const drawImg=()=>{g.translate(p.cx*hh,p.cy*hh);g.rotate(p.rot*Math.PI/180);if(p.flip)g.scale(-1,1);g.drawImage(src,-G.w*hh/2,-G.h*hh/2,G.w*hh,G.h*hh)};
 const still=Ms.every(M=>Math.abs(M[0]-Ms[0][0])+Math.abs(M[1]-Ms[0][1])+Math.abs(M[4]-Ms[0][4])+Math.abs(M[5]-Ms[0][5])<1e-6);
 const xf=M=>g.transform(M[0],M[1],M[2],M[3],M[4]*hh,M[5]*hh);
 if(still){g.save();xf(Ms[0]);drawImg();g.restore();return true}
 if((el.cb.bend||'smooth')==='smooth'&&cjMesh(g,el,p,G,cuts,Ms,src,hh))return true;
 const polys=cjPolys(G,cuts);
 polys.forEach((poly,k)=>{if(poly.length<3)return;g.save();xf(Ms[k]);g.beginPath();poly.forEach((q,i)=>i?g.lineTo(q[0]*hh,q[1]*hh):g.moveTo(q[0]*hh,q[1]*hh));g.closePath();g.clip();drawImg();g.restore();
  if(k>0){const c=cuts[k-1];g.save();xf(Ms[k]);g.beginPath();g.arc(c.J[0]*hh,c.J[1]*hh,c.r*hh,0,Math.PI*2);g.clip();drawImg();g.restore()}});return true}
function cjMesh(g,el,p,G,cuts,Ms,src,hh){const tw=src.width||src.naturalWidth,th=src.height||src.naturalHeight;if(!tw||!th)return false;
 const ar=G.w/G.h,nu=clamp(Math.round(Math.sqrt(700*ar)),4,60),nv=clamp(Math.round(700/nu),6,90),n=cuts.length,band=cuts.map(c=>Math.max(.02,c.r*1.3));
 const sm=x=>x<=0?0:x>=1?1:x*x*(3-2*x),V=new Array((nu+1)*(nv+1));
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const ui=i/nu,v=j/nv,ud=p.flip?1-ui:ui,P=G.L(ud,v);const s=cuts.map((c,k)=>sm((cjSide(c,P)+band[k]/2)/band[k]));
  const w=new Array(n+1);w[0]=1-s[0];for(let k=1;k<n;k++)w[k]=s[k-1]*(1-s[k]);w[n]=s[n-1];
  /* keep each piece's own side solid: a point past cut k can't take weight from pieces before k-1 */
  let x=0,y=0,tot=0;for(let k=0;k<=n;k++){const ww=Math.max(0,w[k]);if(ww<1e-5)continue;const M=Ms[k];x+=ww*(M[0]*P[0]+M[2]*P[1]+M[4]);y+=ww*(M[1]*P[0]+M[3]*P[1]+M[5]);tot+=ww}
  if(tot>0){x/=tot;y/=tot}V[j*(nu+1)+i]=[ui*tw,v*th,x*hh,y*hh]}
 const tris=[];for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+2,d=a+nu+1;tris.push(V[a],V[b],V[c],V[a],V[c],V[d])}
 if(rigGL(g,[{img:src,iw:tw,ih:th,tris}]))return true;const M0=g.getTransform(),grow=.7/(Math.hypot(M0.a,M0.b)||1);for(let k=0;k<tris.length;k+=3)rigTri(g,src,tw,th,tris[k],tris[k+1],tris[k+2],grow);return true}
function cjCentre(el,p,P,d){const G=charGeo(p),T=charTex(el,p);if(!T)return P;const nx=-d[1],ny=d[0],a=s=>{const Q=[P[0]+nx*s,P[1]+ny*s],uv=G.toImg(Q[0],Q[1]);if(uv[0]<0||uv[0]>1||uv[1]<0||uv[1]>1)return 0;return charAlpha(T,uv)};
 if(a(0)<40)return P;const st=.003;let s1=0,s2=0;for(let s=st;s<1;s+=st){if(a(s)<40)break;s1=s}for(let s=st;s<1;s+=st){if(a(-s)<40)break;s2=s}const m=(s1-s2)/2;return[P[0]+nx*m,P[1]+ny*m]}
function cjTip(el,p){const G=charGeo(p),T=charTex(el,p);let best=null,bd=-1;for(let j=0;j<=40;j++)for(let i=0;i<=20;i++){const u=i/20,v=j/40;if(T&&charAlpha(T,[u,v])<60)continue;const ud=p.flip?1-u:u,P=G.L(ud,v),d=Math.hypot(P[0]-G.piv[0],P[1]-G.piv[1]);if(d>bd){bd=d;best=P}}return best}
function cjSet(el,p,list){/* list of points in char units → sorted from the pivot outward, stored in picture coords */const G=charGeo(p);list.sort((A,B)=>Math.hypot(A[0]-G.piv[0],A[1]-G.piv[1])-Math.hypot(B[0]-G.piv[0],B[1]-G.piv[1]));
 p.joints=list.slice(0,4).map(P=>{const uv=G.toImg(P[0],P[1]);return{u:r3(uv[0]),v:r3(uv[1])}});charSync(el)}
let ERC=new WeakMap();
function eraseSig(el){return JSON.stringify((el.erase||[]).filter(q=>q.on).map(q=>[q.mode,q.feather,q.gr,q.poly]))}
/* a cut that opens and closes: its outline grows from its middle */
function erPoly(q){if(q.gr==null||q.gr===1)return q.poly;const n=q.poly.length,m=q.poly.reduce((s,p)=>[s[0]+p[0]/n,s[1]+p[1]/n],[0,0]),k=Math.max(0,q.gr);return q.poly.map(p=>[m[0]+(p[0]-m[0])*k,m[1]+(p[1]-m[1])*k])}
function eraseApply(el,base){if(!base)return base;const L=(el.erase||[]).filter(q=>q.on&&q.poly&&q.poly.length>=3);if(!L.length)return base;
 const iw=base.naturalWidth||base.videoWidth||base.width,ih=base.naturalHeight||base.videoHeight||base.height;if(!iw||!ih)return base;
 const sig=eraseSig(el)+'|'+iw+'x'+ih;let m=ERC.get(base);if(!m){m=new Map();ERC.set(base,m)}const hit=m.get(el.id);if(hit&&hit.sig===sig)return hit.c;
 const sc=Math.min(1,4096/Math.max(iw,ih)),w=Math.round(iw*sc),h=Math.round(ih*sc),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(base,0,0,w,h);
 /* picture units → pixels: x is in half-heights from the centre, y in half-heights */
 const ar=iw/ih,P=(p)=>[(p[0]/ar+1)/2*w,(p[1]+1)/2*h];
 const mask=(list)=>{const k=document.createElement('canvas');k.width=w;k.height=h;const q=k.getContext('2d');list.forEach(it=>{const f=it.feather*sc;q.save();if(f>0.3)q.filter=`blur(${f.toFixed(1)}px)`;q.beginPath();erPoly(it).forEach((p,i)=>{const s=P(p);i?q.lineTo(s[0],s[1]):q.moveTo(s[0],s[1])});q.closePath();q.fillStyle='#fff';q.fill();q.restore()});return k};
 const keep=L.filter(q=>q.mode==='keep'),rem=L.filter(q=>q.mode==='remove');
 if(keep.length){g.globalCompositeOperation='destination-in';g.drawImage(mask(keep),0,0)}
 if(rem.length){g.globalCompositeOperation='destination-out';g.drawImage(mask(rem),0,0)}
 g.globalCompositeOperation='source-over';m.set(el.id,{sig,c});return c}
let EDGEP={print:{l:'Printed',rough:.35,size:5,smooth:.25,ink:.3,wob:.12,boil:8},cut:{l:'Cut paper',rough:.6,size:9,smooth:0,ink:0,wob:0,boil:0},
 stamp:{l:'Ink stamp',rough:.5,size:3,smooth:.2,ink:.6,wob:.08,boil:0},soft:{l:'Soft ink',rough:.08,size:6,smooth:.65,ink:.12,wob:0,boil:0},
 hand:{l:'Hand-drawn',rough:.22,size:6,smooth:.3,ink:.08,wob:.5,boil:8},worn:{l:'Worn',rough:.75,size:14,smooth:.15,ink:.45,wob:0,boil:0}};
function cleanEdge(e){e=e&&typeof e==='object'?e:{};return{on:!!e.on,pre:EDGEP[e.pre]?e.pre:'',rough:clamp(num(e.rough,.35),0,1),size:clamp(num(e.size,5),1,40),smooth:clamp(num(e.smooth,.25),0,1),ink:clamp(num(e.ink,.3),0,1),wob:clamp(num(e.wob,0),0,1),boil:[0,4,6,8,12].includes(+e.boil)?+e.boil:0,seed:clamp(num(e.seed,0),0,999)}}
let ENZ=(()=>{const N=256,A=new Float32Array(N*N),rnd=(i,j,o)=>{let h=(i*374761393+j*668265263+o*2246822519)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967295};
 const oct=[[16,.55],[32,.28],[64,.17]];for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0;oct.forEach(([c,w],o)=>{const s=N/c,gx=x/s,gy=y/s,i=Math.floor(gx),j=Math.floor(gy),fx=gx-i,fy=gy-j,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy),
  a=rnd(i%c,j%c,o),b=rnd((i+1)%c,j%c,o),c2=rnd(i%c,(j+1)%c,o),d=rnd((i+1)%c,(j+1)%c,o);v+=w*((a*(1-ux)+b*ux)*(1-uy)+(c2*(1-ux)+d*ux)*uy)});A[y*N+x]=v}
 let mn=1,mx=0;for(const v of A){if(v<mn)mn=v;if(v>mx)mx=v}for(let i=0;i<A.length;i++)A[i]=(A[i]-mn)/(mx-mn);return{N,A}})();
function enz(u,v){const N=ENZ.N,A=ENZ.A;u=((u%N)+N)%N;v=((v%N)+N)%N;const i=u|0,j=v|0,fx=u-i,fy=v-j,i1=(i+1)%N,j1=(j+1)%N;return(A[j*N+i]*(1-fx)+A[j*N+i1]*fx)*(1-fy)+(A[j1*N+i]*(1-fx)+A[j1*N+i1]*fx)*fy}
function boxBlur(src,dst,w,h,r,tmp){r=Math.max(1,Math.round(r));const n=2*r+1;
 for(let y=0;y<h;y++){let s=0;const o=y*w;for(let x=-r;x<=r;x++)s+=src[o+Math.min(w-1,Math.max(0,x))];for(let x=0;x<w;x++){tmp[o+x]=s/n;s+=src[o+Math.min(w-1,x+r+1)]-src[o+Math.max(0,x-r)]}}
 for(let x=0;x<w;x++){let s=0;for(let y=-r;y<=r;y++)s+=tmp[Math.min(h-1,Math.max(0,y))*w+x];for(let y=0;y<h;y++){dst[y*w+x]=s/n;s+=tmp[Math.min(h-1,y+r+1)*w+x]-tmp[Math.max(0,y-r)*w+x]}}}
let EDC=new Map();
let EDH=document.createElement('canvas');
let EDHq=EDH.getContext('2d',{willReadFrequently:true});
function edgeProc(src,lw,lh,E,T,t,id){
 const seed=(E.boil?Math.floor(t*E.boil):0)+E.seed*13;
 EDHq.clearRect(0,0,40,40);EDHq.drawImage(src,0,0,lw,lh,0,0,40,40);const hd=EDHq.getImageData(0,0,40,40).data;let hs=0;for(let i=0;i<hd.length;i+=3)hs=(hs*31+hd[i])|0;
 const key=[lw,lh,T.map(v=>v.toFixed(3)).join(','),seed,E.rough,E.size,E.smooth,E.ink,E.wob,E.ec,E.ecw,E.eca,hs,exporting?1:0,draftQ?1:0].join('|');let ent=EDC.get(id);
 if(ent&&ent.key===key)return ent.cv;if(!ent){ent={cv:document.createElement('canvas'),key:''};EDC.set(id,ent);if(EDC.size>80)EDC.delete(EDC.keys().next().value)}
 let q=exporting?1:(draftQ?.45:1);const EDMAX=exporting?700000:(draftQ?180000:500000);if(lw*lh*q*q>EDMAX)q=Math.sqrt(EDMAX/(lw*lh));const w=Math.max(2,Math.round(lw*q)),h=Math.max(2,Math.round(lh*q));
 const W1=ent.cv;W1.width=w;W1.height=h;const wq=W1.getContext('2d',{willReadFrequently:true});wq.clearRect(0,0,w,h);wq.drawImage(src,0,0,lw,lh,0,0,w,h);const im=wq.getImageData(0,0,w,h),d=im.data,n=w*h;
 const[a,b,c,dd,e,f]=T,det=a*dd-b*c||1e-9,ia=dd/det,ib=-b/det,ic=-c/det,id2=a/det,ie=-(ia*e+ic*f),iff=-(ib*e+id2*f),px=Math.sqrt(Math.abs(det))*q;
 const LX=(x,y)=>ia*(x/q)+ic*(y/q)+ie,LY=(x,y)=>ib*(x/q)+id2*(y/q)+iff;
 const so=seed*37.13,so2=seed*91.71;
 let R=new Float32Array(n),G2=new Float32Array(n),B=new Float32Array(n),A=new Float32Array(n);for(let i=0,p=0;p<n;p++,i+=4){const al=d[i+3]/255;A[p]=al;R[p]=d[i]*al;G2[p]=d[i+1]*al;B[p]=d[i+2]*al}
 if(E.wob>0){const amp=E.wob*5*px,sz=40,nR=new Float32Array(n),nG=new Float32Array(n),nB=new Float32Array(n),nA=new Float32Array(n);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const lx=LX(x,y),ly=LY(x,y),dx=(enz(lx/sz*16+so,ly/sz*16)-.5)*2*amp,dy=(enz(lx/sz*16+97+so2,ly/sz*16+51)-.5)*2*amp,sx=Math.min(w-1,Math.max(0,Math.round(x+dx))),sy=Math.min(h-1,Math.max(0,Math.round(y+dy))),s=sy*w+sx,p=y*w+x;nR[p]=R[s];nG[p]=G2[s];nB[p]=B[s];nA[p]=A[s]}
  R=nR;G2=nG;B=nB;A=nA}
 const rad=Math.max(E.smooth*6,E.rough>0?E.size*.35:0)*px,doEdge=(E.rough>.001||E.smooth>.001)&&rad>=.6;let Ab=A,Rb=R,Gb=G2,Bb=B;
 if(doEdge){const tmp=new Float32Array(n);Ab=new Float32Array(n);boxBlur(A,Ab,w,h,rad,tmp);const A2=new Float32Array(n);boxBlur(Ab,A2,w,h,rad*.6,tmp);Ab=A2;
  Rb=new Float32Array(n);Gb=new Float32Array(n);Bb=new Float32Array(n);boxBlur(R,Rb,w,h,rad,tmp);boxBlur(G2,Gb,w,h,rad,tmp);boxBlur(B,Bb,w,h,rad,tmp)}
 const wd=.035+.22*E.smooth*(E.rough<.05?1:.45),inkS=1.7,ink=E.ink;
 for(let y=0,p=0;y<h;y++)for(let x=0;x<w;x++,p++){let al=A[p];
  if(doEdge){const ab=Ab[p];if(ab<=.001&&al<=.001){d[p*4+3]=0;continue}let v=ab;if(E.rough>.001&&ab>.005&&ab<.995){const lx=LX(x,y),ly=LY(x,y);v+=E.rough*(enz(lx/E.size*16+so,ly/E.size*16+so2)-.5)*1.6}
   if(v<=.5-wd)al=0;else if(v>=.5+wd)al=1;else{const s2=(v-(.5-wd))/(2*wd);al=s2*s2*(3-2*s2)}}
  if(ink>0&&al>.01){const lx=LX(x,y),ly=LY(x,y),sp=enz(lx/inkS*16+so*.5+11,ly/inkS*16+7),bl=enz(lx+201,ly+so2*.3+77);al*=1-ink*.85*Math.min(1,Math.max(0,(sp-.6)*4))-ink*.18*Math.max(0,bl-.55)}
  const i=p*4;if(al<=0){d[i+3]=0;continue}
  if(A[p]>.5){d[i]=R[p]/A[p];d[i+1]=G2[p]/A[p];d[i+2]=B[p]/A[p]}else{const ab=doEdge?Ab[p]:A[p];if(ab>1e-4){d[i]=Rb[p]/ab;d[i+1]=Gb[p]/ab;d[i+2]=Bb[p]/ab}}
  d[i+3]=Math.round(Math.min(1,al)*255)}
 if(E.ec)edgeColourPass(d,w,h,E,px);
 wq.putImageData(im,0,0);ent.key=key;ent.q=q;return W1}
let EDL=new Map();
function edgeDraw(lq,lw,lh,el,G,f,k,tt,o,M,x0,y0,t){const E=el.look.edge,[hw,hh]=elHalf(el),pad=Math.ceil(E.size*.8+E.wob*7+8+(el.type==='image'?0:4));
 const Tm=new DOMMatrix([M.a,M.b,M.c,M.d,M.e-x0,M.f-y0]).translate(G.X+f.dx,G.Y+f.dy).rotate(G.rot+(f.rot||0)).scale(k*(f.sx||1),k),scr=Math.sqrt(Math.abs(Tm.a*Tm.d-Tm.b*Tm.c));
 let res=exporting?Math.pow(2,Math.ceil(Math.log2(Math.max(.05,scr))*8)/8):Math.pow(2,Math.round(Math.log2(Math.max(.05,scr)*1.15)));res=clamp(res,.1,exporting?6:3);
 const W2=Math.max(2,Math.ceil((2*hw+2*pad)*res)),H2=Math.max(2,Math.ceil((2*hh+2*pad)*res));if(W2*H2>9e6)return false;
 let Lo=EDL.get(el.id);if(!Lo){Lo=document.createElement('canvas');EDL.set(el.id,Lo);if(EDL.size>80)EDL.delete(EDL.keys().next().value)}if(Lo.width!==W2||Lo.height!==H2){Lo.width=W2;Lo.height=H2}
 const lo=Lo.getContext('2d');lo.setTransform(1,0,0,1,0,0);lo.globalAlpha=1;lo.globalCompositeOperation='source-over';lo.clearRect(0,0,W2,H2);lo.setTransform(res,0,0,res,(hw+pad)*res,(hh+pad)*res);
 if(f.wipe!=null&&f.wipe<1){const m=hw*1.15+30,mh=hh*1.3+60;lo.beginPath();lo.rect(-m,-mh,2*m*f.wipe,2*mh);lo.clip()}
 paintBody(lo,el,tt,k,o);lo.setTransform(1,0,0,1,0,0);
 const out=edgeProc(Lo,W2,H2,E,[res,0,0,res,(hw+pad)*res,(hh+pad)*res],t,el.id);
 lq.setTransform(1,0,0,1,0,0);lq.clearRect(0,0,lw,lh);lq.setTransform(Tm.a,Tm.b,Tm.c,Tm.d,Tm.e,Tm.f);lq.imageSmoothingEnabled=true;lq.imageSmoothingQuality='high';lq.drawImage(out,0,0,out.width,out.height,-hw-pad,-hh-pad,2*hw+2*pad,2*hh+2*pad);lq.setTransform(1,0,0,1,0,0);return true}
let _cleanEdgeEC=cleanEdge;
cleanEdge=function(e){const r=_cleanEdgeEC.apply(this,arguments),s=e&&typeof e==='object'?e:{};
 r.ec=typeof s.ec==='string'&&/^#[0-9a-f]{6}$/i.test(s.ec)?s.ec:'';r.ecw=clamp(num(s.ecw,3),.5,30);r.eca=clamp(num(s.eca,1),0,1);return r};
function edgeColourPass(d,w,h,E,px){if(!E.ec)return;const n=w*h,F=new Float32Array(n),Fb=new Float32Array(n),tmp=new Float32Array(n);
 for(let p=0;p<n;p++)F[p]=d[p*4+3]/255;const rad=Math.max(.7,E.ecw*px);boxBlur(F,Fb,w,h,rad,tmp);
 const cr=parseInt(E.ec.slice(1,3),16),cg=parseInt(E.ec.slice(3,5),16),cb=parseInt(E.ec.slice(5,7),16),k=E.eca;
 for(let p=0,i=0;p<n;p++,i+=4){if(!d[i+3])continue;const band=Math.min(1,Math.max(0,(1-Fb[p])*2.4))*k;if(band<=0)continue;
  d[i]=d[i]+(cr-d[i])*band;d[i+1]=d[i+1]+(cg-d[i+1])*band;d[i+2]=d[i+2]+(cb-d[i+2])*band}}
let _edgeDrawSH=edgeDraw;
edgeDraw=function(lq,lw,lh,el,G,f,k,tt,o,M,x0,y0,t){const x=el.type==='text'&&el.tx;if(!x||!x.shadow)return _edgeDrawSH.apply(this,arguments);
 x.shadow=false;let r;try{r=_edgeDrawSH.apply(this,arguments)}finally{x.shadow=true}if(!r)return r;
 const cw=lq.canvas.width,ch=lq.canvas.height,Tc=fxTmp(34,cw,ch),tq=Tc.getContext('2d');tq.setTransform(1,0,0,1,0,0);tq.clearRect(0,0,cw,ch);tq.drawImage(lq.canvas,0,0);
 const dK=K*(k||1);lq.save();lq.setTransform(1,0,0,1,0,0);lq.clearRect(0,0,cw,ch);lq.shadowColor=x.shC;lq.shadowBlur=(+x.shB||0)*dK;lq.shadowOffsetX=(+x.shX||0)*dK;lq.shadowOffsetY=(+x.shY||0)*dK;lq.drawImage(Tc,0,0);lq.restore();return r};
function srcSlice(S,inSr,outSr,s,d){const n=Math.max(0,Math.round(d*outSr)),y=new Float32Array(n),k=inSr/outSr,o=s*inSr;for(let i=0;i<n;i++){const x=o+i*k,j=Math.floor(x);if(j+1>=S.length)break;const f=x-j;y[i]=S[j]*(1-f)+S[j+1]*f}return y}
function wsola(x,rate,sr){const N=Math.round(sr*.04)&~1,Hs=N>>1,tol=Math.round(sr*.01),D=8,outLen=Math.floor(x.length/rate),y=new Float32Array(outLen+N),wsum=new Float32Array(outLen+N),w=new Float32Array(N);
 for(let i=0;i<N;i++)w[i]=.5-.5*Math.cos(2*Math.PI*i/(N-1));let prev=0;
 for(let o=0;o<outLen;o+=Hs){const nominal=Math.round(o*rate);let best=nominal;
  if(o>0){const ref=prev+Hs;let bc=-Infinity;for(let dlt=-tol;dlt<=tol;dlt+=D){const c0=nominal+dlt;if(c0<0||c0+N>x.length)continue;let c=0;for(let i=0;i<Hs;i+=D)c+=x[c0+i]*(ref+i<x.length?x[ref+i]:0);if(c>bc){bc=c;best=c0}}}
  if(best+N>x.length)best=Math.max(0,x.length-N);for(let i=0;i<N;i++){if(best+i>=x.length)break;y[o+i]+=x[best+i]*w[i];wsum[o+i]+=w[i]}prev=best}
 for(let i=0;i<outLen;i++)if(wsum[i]>1e-3)y[i]/=wsum[i];return y.subarray(0,outLen)}
let TXP=(o,k,d)=>{const f=o&&o.fx;return f&&f[k]!=null&&f[k]!==''?f[k]:d};
function txBg(g,w,h,col){if(FXCLR)g.clearRect(0,0,w,h);else{g.fillStyle=col||'#000';g.fillRect(0,0,w,h)}}
let outBounce=x=>{const n=7.5625,d=2.75;if(x<1/d)return n*x*x;if(x<2/d)return n*(x-=1.5/d)*x+.75;if(x<2.5/d)return n*(x-=2.25/d)*x+.9375;return n*(x-=2.625/d)*x+.984375};
let outElastic=x=>x<=0?0:x>=1?1:Math.pow(2,-10*x)*Math.sin((x*10-.75)*(2*Math.PI)/3)+1;
let sineIO=x=>.5-.5*Math.cos(Math.PI*clamp(x,0,1));
function pplane(g,img,w,h,fn,o){o=o||{};const N=clamp(Math.round(w*(o.n?.5:1)/8),24,o.n?120:240),/* strips end on whole pixels, so that no line shows between two of them */D=w*(o.dist||1.9),cx=w/2,cy=h/2,u0=o.u0||0,u1=o.u1==null?1:o.u1,iw=img.width,ih=img.height;
 for(let i=0;i<N;i++){const a=u0+(u1-u0)*i/N,b=u0+(u1-u0)*(i+1)/N,[x0,z0]=fn(a),[x1,z1]=fn(b);if(D+z0<=1||D+z1<=1)continue;const k0=D/(D+z0),k1=D/(D+z1),sx0=cx+x0*k0,sx1=cx+x1*k1,front=sx1>sx0;
  if(!front&&!o.back)continue;const km=(k0+k1)/2,hh=h*km,dy=cy-cy*km,x=Math.round(Math.min(sx0,sx1)),wd=Math.round(Math.max(sx0,sx1))-x;if(wd<1)continue;
  g.drawImage(front?img:o.back,a*iw,0,Math.max(.5,(b-a)*iw),ih,x,dy,wd,hh);
  if(o.shade&&!FXCLR){const al=o.shade((a+b)/2,front);if(al>.003){g.fillStyle=al>0?'#000':'#fff';g.globalAlpha=Math.min(1,Math.abs(al));g.fillRect(x,dy,wd,hh);g.globalAlpha=1}}}}
function pplaneRows(g,img,w,h,fn,o){o=o||{};const N=clamp(Math.round(h/6),24,200),D=h*(o.dist||3.2),cx=w/2,cy=h/2,iw=img.width,ih=img.height;
 for(let i=0;i<N;i++){const a=i/N,b=(i+1)/N,[y0,z0]=fn(a),[y1,z1]=fn(b);if(D+z0<=1||D+z1<=1)continue;const k0=D/(D+z0),k1=D/(D+z1),sy0=cy+y0*k0,sy1=cy+y1*k1;if(sy1<=sy0)continue;
  const km=(k0+k1)/2,ww=w*km,dx=cx-cx*km,y=Math.round(sy0),hd=Math.round(sy1)-y;if(hd<1)continue;g.drawImage(img,0,a*ih,iw,Math.max(.5,(b-a)*ih),dx,y,ww,hd);
  if(o.shade){const al=o.shade((a+b)/2);if(al>.003){g.fillStyle='#000';g.globalAlpha=Math.min(1,al);g.fillRect(dx,y,ww,hd);g.globalAlpha=1}}}}
function pageTurn(g,A,B,w,h,o,p){const corner=TXP(o,'corner','br'),rad=+TXP(o,'rad',.11),back=TXP(o,'back','see'),bcol=TXP(o,'bcol','#f3eee3'),shd=+TXP(o,'shadow',.7),lit=+TXP(o,'light',.6),tilt0=+TXP(o,'tilt',10);
 const DIRS={br:[1,1],bl:[-1,1],tr:[1,-1],tl:[-1,-1],r:[1,0],l:[-1,0],t:[0,-1],b:[0,1]},[dx,dy]=DIRS[corner]||DIRS.br;
 let nx=dx*w,ny=dy*h;const L0=Math.hypot(nx,ny)||1;nx/=L0;ny/=L0;const tl=(dx&&dy?dx*dy:1)*tilt0*Math.PI/180,cs=Math.cos(tl),sn=Math.sin(tl);[nx,ny]=[nx*cs-ny*sn,nx*sn+ny*cs];const tx=-ny,ty=nx;
 const R=Math.max(4,rad*Math.hypot(w,h)*.5),PI=Math.PI,BIG=(w+h)*2,qs=[[0,0],[w,0],[w,h],[0,h]].map(([x,y])=>x*nx+y*ny),qmin=Math.min(...qs),qmax=Math.max(...qs);
 const e=sineIO(p),s=qmax+2-(qmax-qmin+PI*R/2+R*.3+6)*e;
 const loc=()=>g.setTransform(nx,ny,tx,ty,0,0),strip=(a,b)=>g.setTransform(a*nx*nx+tx*tx,a*nx*ny+tx*ty,a*nx*ny+tx*ty,a*ny*ny+ty*ty,b*nx,b*ny);
 const band=(x0,x1)=>{loc();g.beginPath();g.rect(Math.min(x0,x1),-BIG,Math.abs(x1-x0),2*BIG);g.clip()};
 const tr=back==='thin'?.85:back==='see'?.4:0,grn=+TXP(o,'grain',.5),bt=fxTmp(16,w,h),bq=bt.getContext('2d');bq.setTransform(1,0,0,1,0,0);bq.globalAlpha=1;bq.globalCompositeOperation='source-over';
 if(back==='picture')bq.drawImage(A,0,0);else{bq.fillStyle=back==='dark'?'#2a2622':bcol;bq.fillRect(0,0,w,h);
  /* print on the other side shows through thin paper: softened, darker, a little washed out */
  if(tr>0){bq.save();if(hasFilter)bq.filter=`blur(${Math.max(.6,Math.min(w,h)*.0018*(1.4-tr)).toFixed(2)}px) saturate(${(.55+.3*tr).toFixed(2)})`;bq.globalCompositeOperation='multiply';bq.globalAlpha=.3+.6*tr;bq.drawImage(A,0,0);bq.restore();
   bq.globalAlpha=.12*(1-tr);bq.fillStyle=bcol;bq.fillRect(0,0,w,h);bq.globalAlpha=1}}
 if(back!=='picture'&&grn>0){bq.save();bq.globalCompositeOperation='multiply';bq.globalAlpha=.55*grn;bq.fillStyle=bq.createPattern(ptGrain(),'repeat');bq.fillRect(0,0,w,h);bq.restore()}
 const bop=back==='picture'||back==='dark'?1:1-.42*tr;
 g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(B,0,0);
 /* shadow of the lifted page on the next scene */
 loc();const sg=g.createLinearGradient(s,0,s+R*3.2,0);sg.addColorStop(0,`rgba(0,0,0,${(.62*shd).toFixed(3)})`);sg.addColorStop(.35,`rgba(0,0,0,${(.3*shd).toFixed(3)})`);sg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=sg;g.fillRect(s,-BIG,R*3.2,2*BIG);
 /* the part still lying flat */
 g.save();band(s+.5,-BIG);g.setTransform(1,0,0,1,0,0);g.drawImage(A,0,0);loc();const ao=g.createLinearGradient(s-R*.9,0,s,0);ao.addColorStop(0,'rgba(0,0,0,0)');ao.addColorStop(1,`rgba(0,0,0,${(.28*shd).toFixed(3)})`);g.fillStyle=ao;g.fillRect(s-R*.9,-BIG,R*.9+.5,2*BIG);g.restore();
 /* front of the curl (0..90°): the page rising, getting darker as it turns away from the light */
 const N1=30;for(let k=0;k<N1;k++){const f0=k/N1*PI/2,f1=(k+1)/N1*PI/2,q0=s+R*f0,q1=s+R*f1,x0=s+R*Math.sin(f0),x1=s+R*Math.sin(f1);if(x1-x0<.02)continue;const a=(x1-x0)/(q1-q0),b=x0-a*q0;
  g.save();band(x0-.35,x1+.35);strip(a,b);g.drawImage(A,0,0);loc();const fm=(f0+f1)/2,al=(1-Math.cos(fm))*.62*(.5+.5*lit)+.04;g.fillStyle=`rgba(0,0,0,${al.toFixed(3)})`;g.fillRect(x0-.35,-BIG,x1-x0+.7,2*BIG);g.restore()}
 /* the turned-over part's outline casts a soft shadow on the page below */
 const poly=[[0,0],[w,0],[w,h],[0,h]].map(([x,y])=>[x*nx+y*ny,x*tx+y*ty]),cut=[],lim=s+PI*R;for(let i=0;i<4;i++){const P0=poly[i],P1=poly[(i+1)%4],in0=P0[0]>=lim,in1=P1[0]>=lim;if(in0)cut.push(P0);if(in0!==in1){const t=(lim-P0[0])/(P1[0]-P0[0]);cut.push([lim,P0[1]+(P1[1]-P0[1])*t])}}
 const ref=cut.map(([q,r])=>[2*s+PI*R-q,r]);
 if(ref.length>2){const OFF=w*3+4000;g.save();band(s+.35,-BIG);g.setTransform(nx,ny,tx,ty,OFF,0);g.shadowColor=`rgba(0,0,0,${(.55*shd).toFixed(3)})`;g.shadowBlur=R*.7;g.shadowOffsetX=-OFF+R*.14;g.shadowOffsetY=R*.22;g.beginPath();ref.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle='#000';g.fill();g.restore()}
 /* back of the curl (90..180°): the page's back coming towards us, with a highlight */
 const N2=30;for(let k=0;k<N2;k++){const f0=PI/2+k/N2*PI/2,f1=PI/2+(k+1)/N2*PI/2,q0=s+R*f0,q1=s+R*f1,x0=s+R*Math.sin(f0),x1=s+R*Math.sin(f1);if(x0-x1<.02)continue;const a=(x1-x0)/(q1-q0),b=x0-a*q0;
  g.save();band(x1-.35,x0+.35);strip(a,b);g.globalAlpha=Math.min(1,bop+.12);g.drawImage(bt,0,0);g.globalAlpha=1;loc();const fm=(f0+f1)/2,nz=-Math.cos(fm),dark=(1-nz)*.5*(.6+.4*lit);g.fillStyle=`rgba(0,0,0,${dark.toFixed(3)})`;g.fillRect(x1-.35,-BIG,x0-x1+.7,2*BIG);
  const hl=lit*.75*Math.exp(-Math.pow((fm-.7*PI)/.1,2));if(hl>.01){g.fillStyle=`rgba(255,255,255,${hl.toFixed(3)})`;g.fillRect(x1-.35,-BIG,x0-x1+.7,2*BIG)}g.restore()}
 /* the back lying flat on top */
 g.save();band(s+.35,-BIG);strip(-1,2*s+PI*R);g.globalAlpha=bop;g.drawImage(bt,0,0);g.globalAlpha=1;loc();const far=Math.max(R*4,qmax-qmin);
 const bg2=g.createLinearGradient(s,0,s-R*3,0);bg2.addColorStop(0,`rgba(0,0,0,${(.2*(.6+.4*lit)).toFixed(3)})`);bg2.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=bg2;g.fillRect(s-R*3,-BIG,R*3+.4,2*BIG);
 const lg=g.createLinearGradient(s-R*3,0,s-far,0);lg.addColorStop(0,`rgba(255,255,255,${(.1*lit).toFixed(3)})`);lg.addColorStop(1,`rgba(0,0,0,${(.1*lit).toFixed(3)})`);g.fillStyle=lg;g.fillRect(s-far,-BIG,far-R*3+.4,2*BIG);g.restore();
 /* a thin bright line where the curl peaks */
 if(lit>0){loc();g.fillStyle=`rgba(255,255,255,${(.22*lit).toFixed(3)})`;g.fillRect(s+R-1.2,-BIG,1.2,2*BIG)}
 g.restore()}
let SHD={};
function shards(w,h,n,seed){const key=[w,h,n,seed|0].join('|');if(SHD[key])return SHD[key];const cols=Math.max(3,Math.round(n)),rows=Math.max(2,Math.round(cols*h/w)),P=[];
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const e=i===0||i===cols||j===0||j===rows;P.push([i/cols*w+(e&&(i===0||i===cols)?0:(rnd(seed+i*7.1+j*3.3)-.5)*w/cols*.8),j/rows*h+(e&&(j===0||j===rows)?0:(rnd(seed+i*5.3+j*9.1)-.5)*h/rows*.8)])}
 const T=[],at=(i,j)=>P[j*(cols+1)+i];for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1),fl=rnd(seed+i*1.7+j*2.9)>.5;(fl?[[a,b,c],[a,c,d]]:[[a,b,d],[b,c,d]]).forEach(t=>T.push({p:t,c:[(t[0][0]+t[1][0]+t[2][0])/3,(t[0][1]+t[1][1]+t[2][1])/3],r:rnd(T.length*3.7+seed)}))}
 return SHD[key]=T}
let NZ2={};
function nz2(seed){if(NZ2[seed])return NZ2[seed];const W2=160,H2=90,f=new Float32Array(W2*H2),lat=(x,y,s)=>rnd(x*57.3+y*131.7+s*7.1),vn=(x,y,s)=>{const x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy),a=lat(x0,y0,s),b=lat(x0+1,y0,s),c=lat(x0,y0+1,s),d=lat(x0+1,y0+1,s);return a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy};
 let mn=1e9,mx=-1e9;for(let y=0;y<H2;y++)for(let x=0;x<W2;x++){const v=vn(x/26,y/26,seed)*.5+vn(x/11,y/11,seed+1)*.3+vn(x/4,y/4,seed+2)*.2;f[y*W2+x]=v;if(v<mn)mn=v;if(v>mx)mx=v}for(let i=0;i<f.length;i++)f[i]=(f[i]-mn)/(mx-mn||1);return NZ2[seed]={f,W2,H2}}
function gpos(x,y,d){return d==='left'?1-x:d==='right'?x:d==='up'?1-y:y}
function burnMask(w,h,th,d,mode,seed){const N=nz2(seed||3),W2=N.W2,H2=N.H2,mk=(i)=>{const c=fxTmp(i,W2,H2);return[c,c.getContext('2d')]},[mc,mq]=mk(17),[cc,cq]=mk(18),[gc,gq]=mk(19);
 const md=mq.createImageData(W2,H2),cd=cq.createImageData(W2,H2),gd=gq.createImageData(W2,H2),M=md.data,C=cd.data,G=gd.data,band=mode==='ink'?.05:.07;
 for(let y=0;y<H2;y++)for(let x=0;x<W2;x++){const i=y*W2+x,u=x/(W2-1),v=y/(H2-1),gr=mode==='ink'?Math.min(1,Math.hypot(u-.5,(v-.5)*.8)*1.5):gpos(u,v,d),val=N.f[i]*.5+gr*.5,dd=val-th,o=i*4;
  if(dd<0){M[o+3]=0;continue}M[o+3]=255;if(dd<band){const k=1-dd/band;C[o]=mode==='ink'?8:40;C[o+1]=mode==='ink'?10:20;C[o+2]=mode==='ink'?14:8;C[o+3]=Math.round(255*Math.min(1,k*1.1));
   if(mode!=='ink'){const gk=Math.pow(k,2.2);G[o]=255;G[o+1]=Math.round(120+110*gk);G[o+2]=Math.round(30*gk);G[o+3]=Math.round(255*Math.min(1,gk*1.4))}}}
 mq.putImageData(md,0,0);cq.putImageData(cd,0,0);gq.putImageData(gd,0,0);return{mc,cc,gc}}
function chanImg(img,w,h,col,slot){const c=fxTmp(slot,w,h),q=c.getContext('2d');q.clearRect(0,0,w,h);q.drawImage(img,0,0);q.globalCompositeOperation='multiply';q.fillStyle=col;q.fillRect(0,0,w,h);q.globalCompositeOperation='destination-in';q.drawImage(img,0,0);q.globalCompositeOperation='source-over';return c}
function shapePath(q,kind,cx,cy,s){q.beginPath();if(kind==='heart'){q.moveTo(cx,cy+s*.35);q.bezierCurveTo(cx-s*1.1,cy-s*.35,cx-s*.55,cy-s*1.05,cx,cy-s*.45);q.bezierCurveTo(cx+s*.55,cy-s*1.05,cx+s*1.1,cy-s*.35,cx,cy+s*.35);q.closePath()}
 else{const n=5;for(let i=0;i<n*2;i++){const r=i%2?s*.45:s,a=-Math.PI/2+i*Math.PI/n;i?q.lineTo(cx+r*Math.cos(a),cy+r*Math.sin(a)):q.moveTo(cx+r*Math.cos(a),cy+r*Math.sin(a))}q.closePath()}}
let _fxCompX=fxComp;
fxComp=function(g,A,B,w,h,ty,o,p,seed){if(!FXI2[ty])return _fxCompX.apply(this,arguments);
 const io=E.io(p),pre=p<.5,d=tdirOf(o),v=DV[d]||[-1,0],u=Math.min(w,h),env=1-Math.abs(2*p-1),fi=Math.floor(p*Math.max(.1,o.dur||.6)*24),PI=Math.PI;
 g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';if(hasFilter)g.filter='none';
 const draw=(img,a)=>{g.globalAlpha=a==null?1:a;g.drawImage(img,0,0);g.globalAlpha=1};
 const at=(img,k,rot,dx,dy,a,kx)=>{g.save();g.globalAlpha=a==null?1:a;g.translate(w/2+(dx||0),h/2+(dy||0));if(rot)g.rotate(rot);g.scale(k*(kx||1),k);g.translate(-w/2,-h/2);g.drawImage(img,0,0);g.restore()};
 const dim=(a)=>{if(FXCLR&&a>.003){g.globalCompositeOperation='source-atop';g.fillStyle=`rgba(0,0,0,${a.toFixed(3)})`;g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over'}};
 try{switch(ty){
 /* ----- cuts & fades ----- */
 case 'dipcolor':{draw(pre?A:B);g.fillStyle=TXP(o,'col','#1d4ed8');g.globalAlpha=E.io(env);g.fillRect(0,0,w,h);g.globalAlpha=1;break}
 case 'filmdissolve':{draw(A);draw(B,Math.pow(io,.8));g.globalCompositeOperation='screen';g.fillStyle='#fff8e8';g.globalAlpha=.16*env;g.fillRect(0,0,w,h);break}
 case 'additive':{txBg(g,w,h);draw(A,Math.min(1,2-2*p));g.globalCompositeOperation='lighter';draw(B,Math.min(1,2*p));break}
 case 'chromadissolve':{txBg(g,w,h);g.globalCompositeOperation='lighter';[['#f00',0],['#0f0',.18],['#00f',.36]].forEach(([c,off],k)=>{const q=clamp((p-off*.6)/.64,0,1),qq=E.io(q),ca=chanImg(A,w,h,c,7),cb=chanImg(B,w,h,c,8);const sh=(1-Math.abs(2*q-1))*u*.012*(k-1);g.globalAlpha=1-qq;g.drawImage(ca,sh,0);g.globalAlpha=qq;g.drawImage(cb,-sh,0)});break}
 case 'noisedissolve':{const gs=Math.max(2,Math.round(u/TXP(o,'grain',160))),W2=Math.ceil(w/gs),H2=Math.ceil(h/gs),c=fxTmp(17,W2,H2),q=c.getContext('2d'),id=q.createImageData(W2,H2),D=id.data;
  for(let i=0;i<W2*H2;i++){const n=rnd(i*.731+seed*13.1);D[i*4+3]=n<io?255:0}q.putImageData(id,0,0);const m=fxTmp(5,w,h),mq=m.getContext('2d');mq.clearRect(0,0,w,h);mq.imageSmoothingEnabled=false;mq.drawImage(c,0,0,W2*gs,H2*gs);mq.imageSmoothingEnabled=true;mq.globalCompositeOperation='source-in';mq.drawImage(B,0,0);draw(A);g.drawImage(m,0,0);break}
 case 'strobe':{const n=Math.floor(p*Math.max(.1,o.dur||.6)*TXP(o,'rate',14)),sh=p<.2?false:p>.8?true:n%2===1;draw(sh?B:A);const fl=Math.pow(env,1.5)*(n%2?.55:.15);g.globalCompositeOperation=FXCLR?'source-atop':'screen';g.fillStyle='#fff';g.globalAlpha=fl;g.fillRect(0,0,w,h);break}
 /* ----- motion ----- */
 case 'bounce':{draw(A);g.fillStyle='rgba(0,0,0,'+(.5*io).toFixed(3)+')';if(!FXCLR)g.fillRect(0,0,w,h);const e=outBounce(clamp(p*1.05,0,1)),ax=d==='left'||d==='right',tr=o.trv||1,dx=ax?-v[0]*w*tr*(1-e):0,dy=ax?0:(d==='up'?-1:1)*-h*tr*(1-e);
  g.save();if(!FXCLR){g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=u*.05;g.shadowOffsetY=u*.02}g.drawImage(B,dx,dy);g.restore();break}
 case 'elastic':{const c0=.4,tr=o.trv||1,x=(p-c0)/(1-c0),e=p<c0?Math.pow(p/c0,1.7)*(1.0):1+.13*Math.sin(x*PI*3.4)*Math.exp(-3.6*x)*(1-x),bx=-v[0]*w*tr*(1-e),by=-v[1]*h*tr*(1-e);txBg(g,w,h);
  if(p<c0)g.drawImage(A,bx+v[0]*w,by+v[1]*h);else if(!FXCLR){/* it swings around its place: its own edge is pulled long to fill the gap */const n=2;if(bx>0)g.drawImage(B,0,0,n,h,0,0,bx+1,h);if(bx<0)g.drawImage(B,w-n,0,n,h,w+bx-1,0,1-bx,h);if(by>0)g.drawImage(B,0,0,w,n,0,0,w,by+1);if(by<0)g.drawImage(B,0,h-n,w,n,0,h+by-1,w,1-by)}
  g.drawImage(B,bx,by);break}
 case 'rotatezoom':{const sg=d==='right'||d==='down'?-1:1;if(pre){const q=E.io(p*2);const c=smear(A,w,h,8,(qq,f)=>{qq.translate(w/2,h/2);qq.rotate(sg*PI/4*q+f*q*.25);qq.scale(1+2.2*q+f*q*.4,1+2.2*q+f*q*.4);qq.translate(-w/2,-h/2)});g.drawImage(c,0,0)}
  else{const q=1-E.io((p-.5)*2);const c=smear(B,w,h,8,(qq,f)=>{qq.translate(w/2,h/2);qq.rotate(-sg*PI/4*q+f*q*.25);qq.scale(1+2.2*q+f*q*.4,1+2.2*q+f*q*.4);qq.translate(-w/2,-h/2)});g.drawImage(c,0,0)}break}
 case 'stretch':{const hz=d==='left'||d==='right',q=pre?E.io(p*2):1-E.io((p-.5)*2),img=pre?A:B,sx=hz?1+3.5*q:1-.2*q,sy=hz?1-.2*q:1+3.5*q;txBg(g,w,h);
  const c=smear(img,w,h,8,(qq,f)=>{qq.translate(w/2,h/2);qq.scale(sx*(hz?1+f*q*.6:1),sy*(hz?1:1+f*q*.6));qq.translate(-w/2,-h/2)});g.globalAlpha=1-.35*q;g.drawImage(c,0,0);g.globalAlpha=1;break}
 case 'warp':{const q=pre?E.io(p*2):1-E.io((p-.5)*2),img=pre?A:B;const c=smear(img,w,h,10,(qq,f)=>{const k=1+(f+.5)*q*1.4;qq.translate(w/2,h/2);qq.scale(k,k);qq.translate(-w/2,-h/2)});g.drawImage(c,0,0);
  g.globalCompositeOperation='lighter';g.strokeStyle='#cfe8ff';g.lineCap='round';for(let i=0;i<70;i++){const a=rnd(i*3.31+seed)*PI*2,r0=(.08+rnd(i*1.7)*.5)*u,len=q*q*u*(.3+rnd(i*9.1)*.9),r1=r0+len;g.globalAlpha=q*(.25+.5*rnd(i*5.5));g.lineWidth=Math.max(.5,u*.002*(1+rnd(i*2.2)*2));g.beginPath();g.moveTo(w/2+Math.cos(a)*r0,h/2+Math.sin(a)*r0);g.lineTo(w/2+Math.cos(a)*r1,h/2+Math.sin(a)*r1);g.stroke()}
  g.globalAlpha=Math.pow(env,3)*.85;g.fillStyle='#fff';g.fillRect(0,0,w,h);break}
 case 'tumble':{txBg(g,w,h);if(!FXCLR){const s1=fxTmp(17,Math.max(2,w>>6),Math.max(2,h>>6)),q1=s1.getContext('2d');q1.globalAlpha=1;q1.drawImage(A,0,0,s1.width,s1.height);q1.globalAlpha=E.io(p);q1.drawImage(B,0,0,s1.width,s1.height);q1.globalAlpha=1;g.imageSmoothingQuality='high';g.drawImage(s1,-w*.04,-h*.04,w*1.08,h*1.08);g.fillStyle='rgba(0,0,0,.45)';g.fillRect(0,0,w,h);g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=u*.05;g.shadowOffsetY=u*.02}const sg=d==='right'||d==='down'?-1:1;if(pre){const q=E.io(p*2);at(A,Math.max(.001,1-q),sg*PI*q)}else{const q=1-E.io((p-.5)*2);at(B,Math.max(.001,1-q),-sg*PI*q)}break}
 case 'splitslide':{const hz=d==='left'||d==='right',e=E.io(p);at(B,1.08-.08*e);
  g.save();if(!FXCLR){g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=u*.05}if(hz){const m=w/2*e;g.save();g.beginPath();g.rect(-m,0,w/2,h);g.clip();g.drawImage(A,-m,0);g.restore();g.save();g.beginPath();g.rect(w/2+m,0,w/2,h);g.clip();g.drawImage(A,m,0);g.restore()}
  else{const m=h/2*e;g.save();g.beginPath();g.rect(0,-m,w,h/2);g.clip();g.drawImage(A,0,-m);g.restore();g.save();g.beginPath();g.rect(0,h/2+m,w,h/2);g.clip();g.drawImage(A,0,m);g.restore()}g.restore();break}
 case 'slices':{const n=Math.max(2,Math.round(TXP(o,'n',7))),sh=h/n;draw(B);for(let i=0;i<n;i++){const q=E.io(clamp(p*1.5-i/n*.5,0,1)),dx=(i%2?1:-1)*w*q;if(q>=1)continue;g.save();g.beginPath();g.rect(dx,i*sh-.5,w,sh+1);g.clip();g.drawImage(A,dx,0);g.restore()}break}
 /* ----- 3D ----- */
 case 'pageturn':pageTurn(g,A,B,w,h,o,p);break;
 case 'cube':{txBg(g,w,h);const sg=d==='right'||d==='down'?1:-1,b=sg*io*PI/2,cb=Math.cos(b),sb=Math.sin(b),pull=w*.28*Math.sin(PI*io),rot=(lx,lz)=>[lx*cb-lz*sb,lx*sb+lz*cb+w/2+pull];
  const fa=uu=>rot((uu-.5)*w,-w/2),fb=sg<0?uu=>rot(w/2,(uu-.5)*w):uu=>rot(-w/2,(.5-uu)*w),za=fa(.5)[1],zb=fb(.5)[1],dA=()=>pplane(g,A,w,h,fa,{shade:()=>(1-Math.cos(b))*.55}),dB=()=>pplane(g,B,w,h,fb,{shade:()=>(1-Math.sin(Math.abs(b)))*.55});
  if(za>zb){dA();dB()}else{dB();dA()}break}
 case 'flip':{txBg(g,w,h);const sg=d==='right'||d==='down'?-1:1,pull=w*.35*Math.sin(PI*p);if(pre){const th=sg*io*PI;pplane(g,A,w,h,uu=>[(uu-.5)*w*Math.cos(th),(uu-.5)*w*Math.sin(th)+pull],{shade:()=>Math.abs(Math.sin(th))*.5})}
  else{const th=sg*(io*PI-PI);pplane(g,B,w,h,uu=>[(uu-.5)*w*Math.cos(th),(uu-.5)*w*Math.sin(th)+pull],{shade:()=>Math.abs(Math.sin(th))*.5});dim(Math.abs(Math.sin(th))*.45)}break}
 case 'doors':{const th=E.io(p)*PI/2*.98;at(B,1.12-.12*io);if(!FXCLR){g.fillStyle=`rgba(0,0,0,${(.55*(1-io)).toFixed(3)})`;g.fillRect(0,0,w,h)}
  pplane(g,A,w,h,uu=>{const lx=uu*w;return[-w/2+lx*Math.cos(th),-lx*Math.sin(th)]},{u0:0,u1:.5,n:56,shade:uu=>Math.sin(th)*.5*(uu*2)});pplane(g,A,w,h,uu=>{const lx=(1-uu)*w;return[w/2-lx*Math.cos(th),-lx*Math.sin(th)]},{u0:.5,u1:1,n:56,shade:uu=>Math.sin(th)*.5*((1-uu)*2)});break}
 case 'swing':{draw(A);if(!FXCLR){g.fillStyle=`rgba(0,0,0,${(.55*io).toFixed(3)})`;g.fillRect(0,0,w,h)}const th=(1-E.o3(p))*PI/2*.97,sg=d==='right'?-1:1;
  pplane(g,B,w,h,sg>0?uu=>{const lx=uu*w;return[-w/2+lx*Math.cos(th),lx*Math.sin(th)]}:uu=>{const lx=(1-uu)*w;return[w/2-lx*Math.cos(th),lx*Math.sin(th)]},{shade:()=>Math.sin(th)*.6});dim(Math.sin(th)*.55);break}
 case 'fall':{draw(B);const th=Math.pow(p,1.6)*PI/2;if(th<PI/2*.995)pplaneRows(g,A,w,h,vv=>{const ly=(1-vv)*h;return[h/2-ly*Math.cos(th),ly*Math.sin(th)]},{shade:()=>Math.sin(th)*.65});break}
 case 'tiles':{const cols=Math.max(2,Math.round(TXP(o,'n',8))),rows=Math.max(1,Math.round(cols*h/w)),cw=w/cols,ch=h/rows;txBg(g,w,h);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const dl=(i/cols+j/rows)/2,q=clamp((p*1.6-dl*.6)/1,0,1),ph=E.io(q)*PI,sx=Math.abs(Math.cos(ph)),img=ph<PI/2?A:B,x=i*cw,y=j*ch;
   g.drawImage(img,x,y,cw,ch,x+cw/2*(1-sx),y,cw*sx+.6,ch+.6);if(!FXCLR){g.fillStyle=`rgba(0,0,0,${(.6*(1-sx)).toFixed(3)})`;g.fillRect(x+cw/2*(1-sx),y,cw*sx+.6,ch+.6)}}break}
 case 'filmstrip':{txBg(g,w,h,'#0b0b0b');const hz=d==='left'||d==='right',sg=d==='right'||d==='down'?-1:1,k=.68,z=p<.22?E.io(p/.22):p>.78?E.io((1-p)/.22):1,sc=1-(1-k)*z,slide=E.io(clamp((p-.22)/.56,0,1));
  g.save();g.translate(w/2,h/2);g.scale(sc,sc);const gap=hz?w*.06:h*.08,stepX=hz?(w+gap):0,stepY=hz?0:(h+gap),ox=-sg*stepX*slide,oy=-sg*stepY*slide;
  g.fillStyle='#111';if(hz)g.fillRect(-w*3,-h/2-h*.16,w*6,h*1.32);else g.fillRect(-w/2-w*.12,-h*3,w*1.24,h*6);g.fillStyle='#e9e6de';
  const hs=Math.min(w,h)*.035;if(hz){for(let x=-w*3+((ox%(hs*3))+hs*3)%(hs*3);x<w*3;x+=hs*3){g.fillRect(x,-h/2-h*.12,hs*1.4,hs);g.fillRect(x,h/2+h*.12-hs,hs*1.4,hs)}}else{for(let y=-h*3+((oy%(hs*3))+hs*3)%(hs*3);y<h*3;y+=hs*3){g.fillRect(-w/2-w*.09,y,hs,hs*1.4);g.fillRect(w/2+w*.09-hs,y,hs,hs*1.4)}}
  g.drawImage(A,-w/2+ox,-h/2+oy);g.drawImage(B,-w/2+ox+sg*stepX,-h/2+oy+sg*stepY);g.restore();break}
 /* ----- wipes & shapes ----- */
 case 'clock':{const sg=d==='right'?-1:1;maskReveal(g,A,B,w,h,q=>{q.beginPath();q.moveTo(w/2,h/2);q.arc(w/2,h/2,Math.hypot(w,h),-PI/2,-PI/2+sg*io*PI*2*1.0001,sg<0);q.closePath();q.fill()},+TXP(o,'soft',6));break}
 case 'barn':{const hz=d==='left'||d==='right';maskReveal(g,A,B,w,h,q=>{if(hz)q.fillRect(w/2-w/2*io,0,w*io,h);else q.fillRect(0,h/2-h/2*io,w,h*io)},+TXP(o,'soft',4));break}
 case 'checker':{const cell=u/Math.max(2,TXP(o,'n',6)),cols=Math.ceil(w/cell),rows=Math.ceil(h/cell);maskReveal(g,A,B,w,h,q=>{for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const ph=(i+j)%2,dl=(i/cols+j/rows)*.12+(ph?.3:0),qq=E.o3(clamp((p-dl)/.44,0,1)),s=cell*Math.min(1,qq*1.02);if(s<=0)continue;q.fillRect(i*cell+(cell-s)/2-.5,j*cell+(cell-s)/2-.5,s+1,s+1)}},0);break}
 case 'zigzag':{const hz=d==='left'||d==='right',amp=u*.06,per=u*.14,span=(hz?w:h)+amp*2,pos=-amp+span*io;maskReveal(g,A,B,w,h,q=>{q.beginPath();const L=hz?h:w;
  const P=(t,e)=>{const x=d==='left'?w-e:d==='right'?e:null,y=d==='up'?h-e:d==='down'?e:null;return hz?[x,t]:[t,y]};const pts=[];for(let t=0;t<=L+per;t+=per/2){const z=((t/per)*2%2<1?1:-1)*amp/2;pts.push(P(t,pos+z))}
  const s0=P(0,-amp*3),s1=P(L,-amp*3);q.moveTo(...s0);pts.forEach(pt=>q.lineTo(...pt));q.lineTo(...P(L+per,-amp*3));q.lineTo(...s1);q.closePath();q.fill()},0);break}
 case 'stripes':{const n=Math.max(3,Math.round(TXP(o,'n',10))),ang=(d==='left'||d==='right'?1:-1)*PI/4,D=Math.hypot(w,h),bw=D/n;maskReveal(g,A,B,w,h,q=>{q.save();q.translate(w/2,h/2);q.rotate(ang);for(let k=0;k<n;k++){const qq=E.io(clamp(p*1.6-k/n*.6,0,1));if(qq<=0)continue;const y=-D/2+k*bw;if(d==='right'||d==='down')q.fillRect(D/2-D*qq,y-.5,D*qq,bw+1);else q.fillRect(-D/2,y-.5,D*qq,bw+1)}q.restore()},0);break}
 case 'circles':{const cell=u/Math.max(2,TXP(o,'n',7)),cols=Math.ceil(w/cell)+1,rows=Math.ceil(h/cell)+1,md=Math.hypot(cols,rows);maskReveal(g,A,B,w,h,q=>{q.beginPath();for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const dl=Math.hypot(i,j)/md,r=cell*.75*E.io(clamp(p*1.6-dl*.6,0,1));if(r<=0)continue;q.moveTo(i*cell+r,j*cell);q.arc(i*cell,j*cell,r,0,PI*2)}q.fill()},0);break}
 case 'heartwipe':case 'starwipe':{const s=Math.hypot(w,h)*(ty==='heartwipe'?1.25:1.9)*Math.pow(io,1.15);maskReveal(g,A,B,w,h,q=>{shapePath(q,ty==='heartwipe'?'heart':'star',w/2,h/2+(ty==='heartwipe'?s*.15:0),s);q.fill()},2);break}
 /* ----- light & film ----- */
 case 'lightsweep':{draw(pre?A:B);const hz=d==='left'||d==='right',pos=(-.35+1.7*io),ang=hz?.35:1.2;g.save();g.translate(w/2,h/2);g.rotate(ang);const D=Math.hypot(w,h),x=(d==='right'||d==='down'?1-pos:pos)*D-D/2,bw=D*.22;
  const gr=g.createLinearGradient(x-bw,0,x+bw,0);gr.addColorStop(0,'rgba(255,240,200,0)');gr.addColorStop(.45,'rgba(255,230,170,.55)');gr.addColorStop(.5,'rgba(255,255,255,.95)');gr.addColorStop(.55,'rgba(255,230,170,.55)');gr.addColorStop(1,'rgba(255,240,200,0)');
  g.globalCompositeOperation='screen';g.fillStyle=gr;g.globalAlpha=.4+.6*env;g.fillRect(x-bw,-D,bw*2,D*2);g.restore();g.globalCompositeOperation='screen';g.fillStyle='#fff3d6';g.globalAlpha=.28*Math.pow(env,2);g.fillRect(0,0,w,h);break}
 case 'tvoff':{txBg(g,w,h);const q=pre?E.io(p*2):1-E.io((p-.5)*2),img=pre?A:B,sy=q<.6?1-.995*E.io(q/.6):.005,sx=q<.6?1:Math.max(.002,1-E.io((q-.6)/.4));
  g.save();g.translate(w/2,h/2);g.scale(sx,sy);g.translate(-w/2,-h/2);g.drawImage(img,0,0);g.globalCompositeOperation='screen';g.fillStyle='#fff';g.globalAlpha=Math.min(1,q*1.4);g.fillRect(0,0,w,h);g.restore();
  if(q>.55){g.globalCompositeOperation='lighter';const r=u*.06*(1-sx)+2,gr=g.createRadialGradient(w/2,h/2,0,w/2,h/2,r*3);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.globalAlpha=Math.min(1,(q-.55)*4);g.fillRect(w/2-r*3,h/2-r*3,r*6,r*6)}break}
 case 'rewind':{const img=pre?A:B,rh=Math.max(2,Math.round(h/90)),roll=(fi*h*.07)%h;txBg(g,w,h);for(let y=0;y<h;y+=rh){const j=(rnd(y*.37+fi*7.3)-.5)*u*.06*env+(Math.sin(y/h*20+fi)*u*.01*env);const sy=(y+roll*env)%h;g.drawImage(img,0,sy,w,rh,j,y,w,rh+.5)}
  g.globalCompositeOperation='screen';for(let k=0;k<14;k++){const y=rnd(k*3.3+fi)*h;g.fillStyle='rgba(255,255,255,'+(.5*env*rnd(k+fi*.7)).toFixed(3)+')';g.fillRect(0,y,w,1+rnd(k*9.1)*u*.006)}
  const by=((p*3)%1)*h;g.fillStyle='rgba(255,255,255,'+(.18*env).toFixed(3)+')';g.fillRect(0,by,w,u*.05);break}
 case 'rgbzoom':{const img=pre?A:B,q=pre?E.io(p*2):1-E.io((p-.5)*2),k=1+q*.35;txBg(g,w,h);g.globalCompositeOperation='lighter';[['#f00',1+q*.05],['#0f0',1],['#00f',1-q*.04]].forEach(([c,kk],i)=>{const ci=chanImg(img,w,h,c,7+i);at(ci,k*kk)});break}
 /* ----- paper, ink & art ----- */
 case 'burnpaper':case 'inkbleed':{const ink=ty==='inkbleed',th=-.06+1.14*sineIO(p),{mc,cc,gc}=burnMask(w,h,th,d,ink?'ink':'burn',ink?5:3),c=fxTmp(5,w,h),q=c.getContext('2d');q.clearRect(0,0,w,h);q.drawImage(A,0,0);
  q.globalCompositeOperation='destination-in';q.drawImage(mc,0,0,w,h);q.globalCompositeOperation='source-atop';q.globalAlpha=ink?.95:.9;q.drawImage(cc,0,0,w,h);q.globalAlpha=1;q.globalCompositeOperation='source-over';
  draw(B);g.drawImage(c,0,0);if(!ink){g.globalCompositeOperation='lighter';if(hasFilter)g.filter=`blur(${(u*.006).toFixed(1)}px)`;g.drawImage(gc,0,0,w,h);if(hasFilter)g.filter='none';g.globalAlpha=.8;g.drawImage(gc,0,0,w,h);g.globalAlpha=1;
   g.fillStyle='#ffcf6a';for(let k=0;k<40;k++){const s=rnd(k*7.7+seed),x=rnd(k*3.1+fi*.3)*w,y=(rnd(k*5.3)*h-p*h*.5*s+h)%h;g.globalAlpha=env*.7*rnd(k*1.9+fi);g.fillRect(x,y,1.5+s*2,1.5+s*2)}g.globalAlpha=1}break}
 case 'brush':{const n=Math.max(3,Math.round(TXP(o,'n',5))),hz=d==='left'||d==='right';maskReveal(g,A,B,w,h,q=>{const L=hz?h:w,bw=L/n,span=hz?w:h;q.lineCap='round';q.lineJoin='round';q.strokeStyle='#fff';
  for(let k=0;k<n;k++){const st=k/n*.75,qq=clamp((p-st)/(1/n*1.6),0,1);if(qq<=0)continue;const y0=(k+.5)*bw,len=span*1.25*E.o3(qq),rev=(k%2===1)!==(d==='right'||d==='down');const pts=[];for(let t=0;t<=1.0001;t+=.04){const x=-span*.12+len*t,y=y0+Math.sin(t*5+k)*bw*.12;pts.push([rev?span-x:x,y])}
   const pt=([x,y])=>hz?[x,y]:[y,x];q.lineWidth=bw*1.55;q.beginPath();pts.forEach((pp,i)=>i?q.lineTo(...pt(pp)):q.moveTo(...pt(pp)));q.stroke();
   q.lineWidth=Math.max(1,bw*.06);for(let b=0;b<9;b++){const off=(rnd(k*9+b)-.5)*bw*1.9;q.globalAlpha=.6;q.beginPath();pts.forEach((pp,i)=>{const xy=pt([pp[0],pp[1]+off]);i?q.lineTo(...xy):q.moveTo(...xy)});q.stroke()}q.globalAlpha=1}},0);break}
 /* ----- distort & break ----- */
 case 'shatter':{const T=shards(w,h,TXP(o,'n',FXCLR?22:11),7),ix=w*(.5+(d==='left'?.18:d==='right'?-.18:0)),iy=h*(.5+(d==='up'?.18:d==='down'?-.18:0)),md=Math.hypot(w,h);if(!FXCLR)at(B,1.06-.06*io);
  const crack=clamp(p/.14,0,1),fly=clamp((p-.12)/.88,0,1);for(const s of T){const dd=Math.hypot(s.c[0]-ix,s.c[1]-iy)/md,tq=clamp((fly-dd*.35)/.65,0,1),e=tq*tq;if(e>=1)continue;
   const vx=(s.c[0]-ix)/md*u*(1.4+s.r),vy=(s.c[1]-iy)/md*u*(1.4+s.r)-u*.25,dx=vx*e*1.6,dy=vy*e*1.6+u*1.6*e*e,rot=(s.r-.5)*3*e,sc=1-.35*e;
   g.save();g.globalAlpha=1-e*e;g.translate(s.c[0]+dx,s.c[1]+dy);g.rotate(rot);g.scale(sc,sc);g.translate(-s.c[0],-s.c[1]);g.beginPath();g.moveTo(...s.p[0]);g.lineTo(...s.p[1]);g.lineTo(...s.p[2]);g.closePath();g.save();g.clip();g.drawImage(A,0,0);if(e>0){g.fillStyle=`rgba(255,255,255,${(.18*e).toFixed(3)})`;g.fill()}g.restore();
   if(crack>0&&!FXCLR){g.strokeStyle=`rgba(255,255,255,${(.55*crack*(1-e)).toFixed(3)})`;g.lineWidth=Math.max(.6,u*.0015);g.stroke()}g.restore()}break}
 case 'disintegrate':{const cs=Math.max(6,u/Math.max(6,TXP(o,'grain',22))),cols=Math.ceil(w/cs),rows=Math.ceil(h/cs);draw(B);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const gx=i/cols,gy=j/rows,dl=gpos(gx,gy,d)*.55+rnd(i*3.7+j*9.1+seed)*.25,tq=clamp((p-dl*.8)/.3,0,1);if(tq>=1)continue;const x=i*cs,y=j*cs;
   if(tq<=0){g.globalAlpha=1;g.drawImage(A,x,y,cs,cs,x,y,cs+.5,cs+.5);continue}const e=tq*tq,dx=(d==='right'?1:d==='left'?-1:(rnd(i+j)-.5))*u*.35*e+(rnd(i*1.3+j)-.5)*u*.08*e,dy=-u*.3*e+(rnd(i*2.1+j*.7)-.5)*u*.06*e,sc=1-.7*tq;
   g.globalAlpha=1-tq;g.drawImage(A,x,y,cs,cs,x+dx+cs*(1-sc)/2,y+dy+cs*(1-sc)/2,cs*sc,cs*sc)}g.globalAlpha=1;break}
 case 'wave':{const rh=Math.max(2,Math.round(h/220)),amp=env*u*+TXP(o,'amp',.05),fr=TXP(o,'freq',3);txBg(g,w,h);[[A,1-io],[B,io]].forEach(([img,al])=>{if(al<=.002)return;g.globalAlpha=al;for(let y=0;y<h;y+=rh){const dx=Math.sin(y/h*PI*2*fr+p*PI*4)*amp;g.drawImage(img,0,y,w,rh,dx-amp,y,w+2*amp,rh+.5)}});g.globalAlpha=1;break}
 case 'kaleido':{draw(pre?A:B);const K2=fxTmp(16,w,h),q=K2.getContext('2d'),n=Math.max(3,Math.round(TXP(o,'n',6))),ang=PI*2/n,R=Math.hypot(w,h),img=pre?A:B,spin=p*PI*.8,zz=1+env*.8;q.clearRect(0,0,w,h);
  for(let k=0;k<n;k++){q.save();q.translate(w/2,h/2);q.rotate(k*ang+spin);if(k%2)q.scale(1,-1);q.beginPath();q.moveTo(0,0);q.arc(0,0,R,-ang/2-.004,ang/2+.004);q.closePath();q.clip();q.scale(zz,zz);q.drawImage(img,-w/2,-h/2);q.restore()}
  g.globalAlpha=Math.min(1,env*1.6);g.drawImage(K2,0,0);g.globalAlpha=1;break}
 default:draw(A);draw(B,io)}}
 finally{g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';if(hasFilter)g.filter='none'}};
const q01=(p,k)=>clamp(k,0,1),sq=x=>x*x,ZM=(p,big,pw)=>{const e=p<.5?Math.pow(2*p,pw):Math.pow(2-2*p,pw);return{e,z:1+(big-1)*e}};
/** what is drawn by the graphics chip: the name of the effect and its numbers */
const GLT={whip:()=>({n:'whip'}),spin:()=>({n:'spin'}),speedramp:()=>({n:'drift'}),stretch:()=>({n:'stretch'}),shake:(o,p,d)=>({n:'shake',q0:p*d}),
 crosszoom:(o,p,d,env)=>{const Z=ZM(p,3.2,2);return{n:'zoom',q0:o.zio==='out'?1/(1+1.6*Z.e):Z.z,q1:.55*Math.pow(env,1.2)}},crashzoom:(o,p,d,env)=>{const Z=ZM(p,4.6,3);return{n:'zoom',q0:Z.z,q1:.95*Math.pow(env,1.6),q3:.12*env,q4:.25}},
 rotatezoom:(o,p,d,env,v)=>{const Z=ZM(p,3.1,2.2),s=v[0]>0||v[1]>0?-1:1;return{n:'zoom',q0:Z.z,q1:.45*env,q2:(p<.5?1:-1)*s*.95*Z.e,q3:.75*Math.pow(env,1.3)}},
 smoke:()=>({n:'smoke'}),liquid:()=>({n:'liquid'}),grunge:()=>({n:'grunge'}),inkbleed:()=>({n:'ink'}),burnpaper:()=>({n:'burn'}),papertear:()=>({n:'tear'}),brush:o=>({n:'brush',q0:Math.max(3,Math.min(12,Math.round(TXP(o,'n',5))))}),
 lightleak:()=>({n:'leak'}),stripes:o=>({n:'stripes',q0:Math.max(3,Math.round(TXP(o,'n',10)))}),morph:()=>({n:'morph'}),disintegrate:o=>({n:'dust',q0:Math.max(40,TXP(o,'grain',22)*8)}),glitch:(o,p,d)=>({n:'glitch',q0:p*d*20}),rgbzoom:()=>({n:'rgbz'}),flicker:(o,p,d)=>({n:'flick',q0:p*d*22}),flashback:o=>({n:'flash',q0:1})};
let _fxComp2=fxComp;
fxComp=function(g,A,B,w,h,ty,o,p,seed){const f=GLT[ty];if(f&&w>1&&h>1){const d=Math.max(.1,o.dur||.6),env=1-Math.abs(2*p-1),v=DV[!o.tdir&&ty==='liquid'?'down':tdirOf(o)]||[-1,0],u=f(o,p,d,env,v),tr=o.trv||1,k=glShade(u.n,w,h,A,B,{p,io:E.io(p),env,seed:(Math.abs(seed)%23)+.37,el:FXCLR?1:0,t:p*d,dir:[v[0]*tr,v[1]*tr],...(FXCLR&&o.bx?{bx:o.bx}:{}),...u});
  if(k){g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';if(hasFilter)g.filter='none';if(FXCLR)g.clearRect(0,0,w,h);g.drawImage(k,0,0,w,h,0,0,w,h);return}}
 return _fxComp2.call(this,g,A,B,w,h,ty==='flashback'?'wave':ty,o,p,seed)};
let TPARAM={
 pageturn:[['corner','Peels from','sel',{br:'Bottom-right corner',bl:'Bottom-left corner',tr:'Top-right corner',tl:'Top-left corner',r:'Right edge',l:'Left edge',b:'Bottom edge',t:'Top edge'},'br'],['rad','Curl size','rng',.04,.3,.01,.11],['tilt','Fold angle','rng',-30,30,1,10,'°'],['back','Paper','sel',{paper:'Opaque paper',see:'Translucent paper',thin:'Very thin paper (heavily see-through)',dark:'Dark card',picture:'Same picture on the back'},'see'],['grain','Paper grain','rng',0,1,.05,.5],['bcol','Paper colour','col','#f3eee3'],['shadow','Shadow','rng',0,1,.05,.7],['light','Shine','rng',0,1,.05,.6]],
 dipcolor:[['col','Colour','col','#1d4ed8']],noisedissolve:[['grain','Grain','rng',40,400,10,160]],strobe:[['rate','Flashes per second','rng',4,30,1,14]],
 slices:[['n','Strips','rng',2,20,1,7]],tiles:[['n','Tiles across','rng',3,20,1,8]],checker:[['n','Squares across','rng',3,16,1,6]],stripes:[['n','Stripes','rng',3,24,1,10]],circles:[['n','Bubbles across','rng',3,16,1,7]],
 brush:[['n','Strokes','rng',3,10,1,5]],shatter:[['n','Pieces across','rng',4,20,1,9]],disintegrate:[['grain','Particles across','rng',8,60,1,22]],wave:[['amp','Ripple size','rng',.01,.15,.005,.05],['freq','Ripples','rng',1,10,.5,3]],
 kaleido:[['n','Mirrors','rng',3,12,1,6]],clock:[['soft','Edge softness','rng',0,40,1,6,'px']],barn:[['soft','Edge softness','rng',0,40,1,4,'px']]};
function cleanFxs(L){return Array.isArray(L)?L.filter(f=>f&&typeof f==='object'&&typeof f.type==='string').map(f=>JSON.parse(JSON.stringify(f))).slice(0,24):[]}
let FXBL={'source-over':'Normal',behind:'Behind',lighter:'Add',screen:'Screen',overlay:'Overlay','soft-light':'Soft light','hard-light':'Hard light','color-dodge':'Colour dodge','color-burn':'Colour burn',multiply:'Multiply',darken:'Darken',lighten:'Lighten',difference:'Difference',exclusion:'Exclusion',hue:'Hue',saturation:'Saturation',color:'Colour',luminosity:'Luminosity'};
let FXPOOL=[];
function fxp(i,w,h){let c=FXPOOL[i];if(!c){c=FXPOOL[i]=document.createElement('canvas')}if(c.width!==w||c.height!==h){c.width=w;c.height=h}return c}
function fxClear(c){const q=c.getContext('2d');q.setTransform(1,0,0,1,0,0);q.globalAlpha=1;q.globalCompositeOperation='source-over';if(hasFilter)q.filter='none';q.clearRect(0,0,c.width,c.height);return q}
function deepGlow(src,w,h,R,inten,fall,tint,sat,slot){slot=slot||40;const hw=Math.max(2,Math.round(w/2)),hh=Math.max(2,Math.round(h/2)),G=fxp(slot,hw,hh),gq=fxClear(G);
 const radii=[.05,.12,.26,.5,.95,1.7],wts=radii.map((r,i)=>Math.pow(clamp(fall,.2,.95),i));const sum=wts.reduce((a,b)=>a+b,0);gq.globalCompositeOperation='lighter';
 radii.forEach((k,i)=>{const r=Math.max(.6,k*R),ds=clamp(r/5,1,24)*2,lw=Math.max(2,Math.round(w/ds)),lh=Math.max(2,Math.round(h/ds)),L=fxp(slot+1+i,lw,lh),lq=fxClear(L);
  if(hasFilter){lq.filter=`blur(${(r/ds).toFixed(2)}px)`;lq.drawImage(src,0,0,lw,lh);lq.filter='none'}else{const t=fxp(slot+8,Math.max(2,lw>>2),Math.max(2,lh>>2));fxClear(t).drawImage(src,0,0,t.width,t.height);lq.drawImage(t,0,0,lw,lh)}
  let a=wts[i]/sum*inten*2.2;while(a>0){gq.globalAlpha=Math.min(1,a);gq.drawImage(L,0,0,hw,hh);a-=1}});
 gq.globalAlpha=1;if(tint){gq.globalCompositeOperation='source-atop';gq.fillStyle=tint;gq.globalAlpha=.85;gq.fillRect(0,0,hw,hh);gq.globalAlpha=1}gq.globalCompositeOperation='source-over';
 if(sat&&sat!==1&&hasFilter){const S=fxp(slot+9,hw,hh),sq=fxClear(S);sq.filter=`saturate(${sat})`;sq.drawImage(G,0,0);sq.filter='none';return S}return G}
let FXT2={
 glow:{n:'Glow',b:'screen',p:[['r','Radius','rng',2,400,1,60,'px'],['i','Intensity','rng',0,4,.05,1.2],['f','Falloff','rng',.2,.95,.01,.62],['tint','Colour','colopt',''],['sat','Saturation','rng',0,3,.05,1.25]],
  light:1,run:(c)=>deepGlow(c.src,c.w,c.h,c.f.r*c.K,c.f.i,c.f.f,c.f.tint||null,c.f.sat)},
 shadow:{n:'Drop shadow',b:'behind',p:[['ang','Angle','rng',0,360,1,135,'°'],['d','Distance','rng',0,200,1,14,'px'],['soft','Softness','rng',0,200,1,18,'px'],['col','Colour','col','#000000'],['op','Opacity','rng',0,1,.01,.55]],
  run:(c)=>{const o=fxp(c.slot,c.w,c.h),q=fxClear(o),a=c.f.ang*Math.PI/180,d=c.f.d*c.K;if(hasFilter&&c.f.soft>0)q.filter=`blur(${(c.f.soft*c.K/2).toFixed(1)}px)`;q.drawImage(c.src,Math.cos(a)*d,Math.sin(a)*d);q.filter='none';q.globalCompositeOperation='source-in';q.fillStyle=c.f.col;q.globalAlpha=c.f.op;q.fillRect(0,0,c.w,c.h);q.globalAlpha=1;q.globalCompositeOperation='source-over';return o}},
 stroke:{n:'Outline',b:'behind',p:[['w','Width','rng',1,60,.5,6,'px'],['col','Colour','col','#ffffff'],['soft','Softness','rng',0,20,.5,0,'px']],
  run:(c)=>{const o=fxp(c.slot,c.w,c.h),q=fxClear(o),r=c.f.w*c.K,n=Math.min(32,Math.max(12,Math.round(r*2)));for(let i=0;i<n;i++){const a=i/n*Math.PI*2;q.drawImage(c.src,Math.cos(a)*r,Math.sin(a)*r)}if(r>2)for(let i=0;i<n;i++){const a=(i+.5)/n*Math.PI*2;q.drawImage(c.src,Math.cos(a)*r*.6,Math.sin(a)*r*.6)}
   q.globalCompositeOperation='source-in';q.fillStyle=c.f.col;q.fillRect(0,0,c.w,c.h);q.globalCompositeOperation='source-over';if(c.f.soft>0&&hasFilter){const o2=fxp(c.slot+1,c.w,c.h),q2=fxClear(o2);q2.filter=`blur(${(c.f.soft*c.K).toFixed(1)}px)`;q2.drawImage(o,0,0);q2.filter='none';return o2}return o}},
 blur:{n:'Blur',b:'source-over',p:[['r','Amount','rng',0,200,.5,8,'px']],run:(c)=>{const o=fxp(c.slot,c.w,c.h),q=fxClear(o);if(hasFilter)q.filter=`blur(${(c.f.r*c.K).toFixed(1)}px)`;q.drawImage(c.src,0,0);q.filter='none';return o},replace:true},
 color:{n:'Colour correction',b:'source-over',p:[['bri','Brightness','rng',0,3,.01,1],['con','Contrast','rng',0,3,.01,1],['sat','Saturation','rng',0,3,.01,1],['hue','Hue shift','rng',-180,180,1,0,'°'],['inv','Invert','rng',0,1,.01,0],['sep','Sepia','rng',0,1,.01,0]],
  run:(c)=>{const o=fxp(c.slot,c.w,c.h),q=fxClear(o),f=c.f;if(hasFilter)q.filter=`brightness(${f.bri}) contrast(${f.con}) saturate(${f.sat}) hue-rotate(${f.hue}deg) invert(${f.inv}) sepia(${f.sep})`;q.drawImage(c.src,0,0);q.filter='none';return o},replace:true},
 fill:{n:'Colour overlay',b:'color',p:[['col','Colour','col','#ff3b6b']],run:(c)=>{const o=fxp(c.slot,c.w,c.h),q=fxClear(o);q.drawImage(c.src,0,0);q.globalCompositeOperation='source-in';q.fillStyle=c.f.col;q.fillRect(0,0,c.w,c.h);q.globalCompositeOperation='source-over';return o},mask:true},
 gradient:{n:'Gradient overlay',b:'source-over',bi:'soft-light',p:[['c1','From','col','#ffb300'],['c2','To','col','#ff2d8a'],['ang','Angle','rng',0,360,1,90,'°']],
  run:(c)=>{const o=fxp(c.slot,c.w,c.h),q=fxClear(o),b=c.box,a=c.f.ang*Math.PI/180,cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2,R=Math.hypot(b.x1-b.x0,b.y1-b.y0)/2,gr=q.createLinearGradient(cx-Math.cos(a)*R,cy-Math.sin(a)*R,cx+Math.cos(a)*R,cy+Math.sin(a)*R);gr.addColorStop(0,c.f.c1);gr.addColorStop(1,c.f.c2);
   q.drawImage(c.src,0,0);q.globalCompositeOperation='source-in';q.fillStyle=gr;q.fillRect(0,0,c.w,c.h);q.globalCompositeOperation='source-over';return o},mask:true},
 grain:{n:'Film grain',b:'overlay',p:[['amt','Strength','rng',0,1,.01,.35],['size','Grain size','rng',.5,4,.1,1.2],['col','Colour grain','rng',0,1,.01,0],['speed','Changes per second','rng',0,30,1,24]],
  run:(c)=>{const o=fxp(c.slot,c.w,c.h),q=fxClear(o);grainFill(q,c.w,c.h,c.f.size*Math.max(.5,c.K*1.6),c.f.col,Math.floor(c.t*(c.f.speed||24)));q.globalCompositeOperation='destination-in';q.drawImage(c.src,0,0);q.globalCompositeOperation='source-over';return o},amtAlpha:'amt',mask:true},
 halftone:{n:'Halftone dots',b:'source-over',p:[['cell','Dot size','rng',3,60,1,9,'px'],['ang','Angle','rng',0,90,1,45,'°'],['mode','Colours','sel',{own:'Picture colours',ink:'One ink colour'},'own'],['ink','Ink','col','#141414'],['paper','Paper','colopt','']],
  run:(c)=>{const G=glShade('dots',c.w,c.h,c.src,null,{el:c.full?0:1,bx:[c.box.x0,c.box.y0,c.box.x1,c.box.y1],q0:Math.max(2,c.f.cell*c.K),q1:c.f.ang*Math.PI/180,q2:c.f.mode==='ink'?1:0,q3:c.f.paper?1:0,c0:rgb3(c.f.ink),c1:rgb3(c.f.paper||'#ffffff')});if(!G)return halftoneFx(c);const o=fxp(c.slot,c.w,c.h);fxClear(o).drawImage(G,0,0,c.w,c.h,0,0,c.w,c.h);return o},replace:true},
 rgb:{n:'Chromatic split',b:'source-over',p:[['d','Distance','rng',0,60,.5,6,'px'],['ang','Angle','rng',0,360,1,0,'°']],
  run:(c)=>{const o=fxp(c.slot,c.w,c.h),q=fxClear(o),a=c.f.ang*Math.PI/180,d=c.f.d*c.K,G=glShade('rgb',c.w,c.h,c.src,null,{el:c.full?0:1,q0:Math.cos(a)*d,q1:Math.sin(a)*d});if(G){q.drawImage(G,0,0,c.w,c.h,0,0,c.w,c.h);return o}q.globalCompositeOperation='lighter';[['#f00',1],['#0f0',0],['#00f',-1]].forEach(([col,k],i)=>{const ci=chanImg(c.src,c.w,c.h,col,30+i);q.drawImage(ci,Math.cos(a)*d*k,Math.sin(a)*d*k)});q.globalCompositeOperation='source-over';return o},replace:true},
 rays:{n:'Light rays',b:'screen',p:[['len','Length','rng',.02,1,.01,.35],['i','Intensity','rng',0,3,.05,1],['cx','Centre across','rng',0,1,.01,.5],['cy','Centre down','rng',0,1,.01,.5],['tint','Colour','colopt','']],light:1,
  run:(c)=>{const b0=c.box,ph=c.photo?1:0,/* rays are soft: half the size does while one edits */hz=exporting||c.w<700?1:.5,gw=Math.max(2,Math.round(c.w*hz)),gh=Math.max(2,Math.round(c.h*hz)),G=glShade('godray',gw,gh,c.src,null,{el:c.full?0:1,q0:(b0.x0+(b0.x1-b0.x0)*c.f.cx)/c.w,q1:(b0.y0+(b0.y1-b0.y0)*c.f.cy)/c.h,q2:c.f.len,q3:c.f.i,q4:ph,q5:c.f.tint?1:0,c0:rgb3(c.f.tint||'#ffffff')});if(G){const o=fxp(c.slot,c.w,c.h),q=fxClear(o);q.drawImage(G,0,0,gw,gh,0,0,c.w,c.h);return o}const hw=Math.max(2,c.w>>1),hh=Math.max(2,c.h>>1),o=fxp(c.slot,hw,hh),q=fxClear(o),b=c.box,cx=(b.x0+(b.x1-b.x0)*c.f.cx)/2,cy=(b.y0+(b.y1-b.y0)*c.f.cy)/2,N=24;q.globalCompositeOperation='lighter';
   for(let i=0;i<N;i++){const k=1+c.f.len*i/N;q.globalAlpha=c.f.i*.11*(1-i/N);q.setTransform(k,0,0,k,cx*(1-k),cy*(1-k));q.drawImage(c.src,0,0,hw,hh)}q.setTransform(1,0,0,1,0,0);q.globalAlpha=1;q.globalCompositeOperation='source-over';return o}},
 pixel:{n:'Pixelate',b:'source-over',p:[['s','Block size','rng',2,80,1,12,'px']],run:(c)=>{const s=Math.max(1,c.f.s*c.K),lw=Math.max(1,Math.round(c.w/s)),lh=Math.max(1,Math.round(c.h/s)),t=fxp(c.slot+1,lw,lh);fxClear(t).drawImage(c.src,0,0,lw,lh);const o=fxp(c.slot,c.w,c.h),q=fxClear(o);q.imageSmoothingEnabled=false;q.drawImage(t,0,0,c.w,c.h);q.imageSmoothingEnabled=true;return o},replace:true},
 wave:{n:'Wave warp',b:'source-over',p:[['amp','Height','rng',0,80,.5,8,'px'],['len','Wavelength','rng',10,800,1,120,'px'],['sp','Speed','rng',0,10,.1,1],['dir','Direction','sel',{h:'Side to side',v:'Up and down'},'h']],
  run:(c)=>{const o=fxp(c.slot,c.w,c.h),q=fxClear(o),A=c.f.amp*c.K,L=Math.max(4,c.f.len*c.K),ph=c.t*c.f.sp*Math.PI*2,st=Math.max(2,Math.round(2*c.K));
   if(c.f.dir==='v'){for(let x=0;x<c.w;x+=st){const dy=Math.sin(x/L*Math.PI*2+ph)*A;q.drawImage(c.src,x,0,st,c.h,x,dy,st+.5,c.h)}}else{for(let y=0;y<c.h;y+=st){const dx=Math.sin(y/L*Math.PI*2+ph)*A;q.drawImage(c.src,0,y,c.w,st,dx,y,c.w,st+.5)}}return o},replace:true},
 tex:{n:'Texture',b:'multiply',p:[['k','Texture','sel',{'r:paper':'Paper (scan)','r:crumpled':'Crumpled paper (scan)','r:oldpaper':'Old paper (scan)','r:kraft':'Kraft paper (scan)','r:cardboard':'Cardboard (scan)','r:grunge':'Dirty stains (scan)','b:canvas':'Canvas weave','b:newsprint':'Newsprint','b:dots':'Dot pattern'},'r:paper'],['sc','Size','rng',.1,4,.05,1,'×'],['boil','Boil','rng',0,24,1,0,'/s']],
  run:(c)=>{const o=fxp(c.slot,c.w,c.h),q=fxClear(o);let img=null;try{img=texSrc(c.f.k)}catch(e){}if(c.f.fix&&c.at){/* it stays on the item: it moves, turns and grows with it */
   if(!img)return null;const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height,a=c.at,step=c.f.boil>0?Math.floor(c.t*c.f.boil):0,r=k=>rnd(step*5.17+k+hashId(c.el.id)%101),fx=step&&r(1)>.5?-1:1,fy=step&&r(2)>.5?-1:1,sc=Math.max(.05,c.f.sc)*a.k;q.save();
   if(String(c.f.k).startsWith('a:')){const w=Math.max(1,a.hw*2),h=Math.max(1,a.hh*2),s=Math.max(w/iw,h/ih)*Math.max(.05,c.f.sc)*1.08;q.translate(a.x,a.y);q.rotate(a.r);q.scale(a.k,a.k);if(step)q.translate((r(3)-.5)*w*.04,(r(4)-.5)*h*.04);q.scale(fx,fy);q.drawImage(img,-iw*s/2,-ih*s/2,iw*s,ih*s)}
   else{const pat=q.createPattern(img,'repeat');try{pat.setTransform(new DOMMatrix().translate(a.x,a.y).rotate(a.r*180/Math.PI).translate(r(3)*iw*sc,r(4)*ih*sc).scale(sc*fx,sc*fy))}catch(e){}q.fillStyle=pat;q.fillRect(0,0,c.w,c.h)}q.restore();q.fillStyle='transparent'}
   else if(img&&(img.width||img.naturalWidth)){const pat=q.createPattern(img,'repeat');if(pat&&pat.setTransform)pat.setTransform(new DOMMatrix().scale(c.f.sc*c.K*2));q.fillStyle=pat||'#888'}else q.fillStyle='#c8bfae';q.fillRect(0,0,c.w,c.h);q.globalCompositeOperation='destination-in';q.drawImage(c.src,0,0);q.globalCompositeOperation='source-over';return o},mask:true}};
Object.assign(FXT2,more({fxp,fxClear,shade:glShade,rgb3,FXO,clamp,rnd}));
/** what used to be an overlay, as an effect: laid over the thing or over the whole picture, in the shape of what is there. ov: its kind and settings */
FXT2.over={n:'Overlay',b:'source-over',replace:true,move:1,lay:1,p:[],run:(c)=>{const o=c.f.ov=c.f.ov||cleanOv(),O=fxp(c.slot,c.w,c.h),q=fxClear(O),b=c.box,s=c.full?c.w/1920:c.K*(c.unit||1),st=(c.el&&c.el.start)||0;q.drawImage(c.src,0,0);q.save();
 if(o.kind==='rain'){q.fillStyle=`rgba(16,24,40,${(.16*Math.min(1.5,o.amt)).toFixed(3)})`;q.fillRect(0,0,c.w,c.h);const k=liteQ?.5:1,cw=Math.max(2,Math.round(c.w*k)),ch=Math.max(2,Math.round(c.h*k)),G=glShade('rain',cw,ch,null,null,{t:c.t+2,q0:o.amt,q1:o.ang*Math.PI/180,q2:o.spd,q3:.95});if(G)q.drawImage(G,0,0,cw,ch,0,0,c.w,c.h)}
 else if(o.kind==='vignette'){const w=Math.max(2,b.x1-b.x0),h=Math.max(2,b.y1-b.y0),cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2,vg=q.createRadialGradient(cx,cy,h*.35,cx,cy,h*.95);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(.5,`rgba(0,0,0,${clamp(.24*o.amt,0,1).toFixed(3)})`);vg.addColorStop(1,`rgba(0,0,0,${clamp(.72*o.amt,0,1).toFixed(3)})`);q.fillStyle=vg;q.fillRect(0,0,c.w,c.h);void w}
 else if(o.kind==='paper')drawPaper(q,O,c.t+st,o,1,s);
 else if(o.kind==='texture')drawTexOv(q,O,c.t+st,o,1,s);
 else if(FXO[o.kind])drawFxo(q,O,c.t+st,o,1,s);
 else if(o.kind==='clip')drawClipOv(q,O,c.t,{id:((c.el&&c.el.id)||'')+'~'+(c.lid||''),start:0,end:1e9,ov:o},1);
 else for(let a=.4*o.amt;a>.004;a-=1)grainDraw(q,O,c.t+st,Math.min(1,a),1.5*(o.sc||1));
 q.restore();q.setTransform(1,0,0,1,0,0);q.globalAlpha=1;q.globalCompositeOperation='destination-in';q.drawImage(c.src,0,0);q.globalCompositeOperation='source-over';return O}};
Object.assign(FXT2,edges9({fxp,fxClear,shade:glShade,rgb3}));
Object.assign(FXT2,live({fxp,fxClear,shade:glShade,rgb3,rnd}));
let GRT={tiles:[],sz:0};
function grainTiles(){if(GRT.tiles.length)return GRT.tiles;const S=256;for(let k=0;k<6;k++){const c=document.createElement('canvas');c.width=c.height=S;const q=c.getContext('2d'),id=q.createImageData(S,S),D=id.data;let sd=k*9973+1;const r=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
  for(let i=0;i<S*S;i++){/* sum of 3 uniforms ≈ gaussian */const v=(r()+r()+r())/3,cv=[(r()-.5)*.35,(r()-.5)*.35,(r()-.5)*.35];const g=128+(v-.5)*255*1.6;D[i*4]=clamp(g+cv[0]*255,0,255);D[i*4+1]=clamp(g+cv[1]*255,0,255);D[i*4+2]=clamp(g+cv[2]*255,0,255);D[i*4+3]=255}
  q.putImageData(id,0,0);if(hasFilter){const c2=document.createElement('canvas');c2.width=c2.height=S;const q2=c2.getContext('2d');q2.filter='blur(.45px)';q2.drawImage(c,0,0);q2.filter='none';q2.globalAlpha=.55;q2.drawImage(c,0,0);GRT.tiles.push(c2)}else GRT.tiles.push(c)}return GRT.tiles}
function grainFill(q,w,h,size,colAmt,frame){const T=grainTiles(),t=T[((frame%T.length)+T.length)%T.length],s=Math.max(.5,size),ox=(rnd(frame*1.7)*256)|0,oy=(rnd(frame*3.1)*256)|0;q.save();q.setTransform(s,0,0,s,-ox*s,-oy*s);const pat=q.createPattern(t,'repeat');q.fillStyle=pat;q.fillRect(0,0,(w/s)+512,(h/s)+512);q.restore();
 if(colAmt<1&&hasFilter){const g=fxp(39,w,h),gq=fxClear(g);gq.filter=`saturate(${colAmt.toFixed(2)})`;gq.drawImage(q.canvas,0,0);gq.filter='none';q.clearRect(0,0,w,h);q.drawImage(g,0,0)}}
function halftoneFx(c){const cell=Math.max(2,c.f.cell*c.K),b=c.box,x0=Math.max(0,Math.floor(b.x0-cell)),y0=Math.max(0,Math.floor(b.y0-cell)),x1=Math.min(c.w,Math.ceil(b.x1+cell)),y1=Math.min(c.h,Math.ceil(b.y1+cell)),bw=x1-x0,bh=y1-y0,o=fxp(c.slot,c.w,c.h),q=fxClear(o);if(bw<2||bh<2)return o;
 const sw=Math.max(1,Math.ceil(bw/cell)*2),sh=Math.max(1,Math.ceil(bh/cell)*2),sm=fxp(c.slot+1,sw,sh),sq=fxClear(sm);sq.drawImage(c.src,x0,y0,bw,bh,0,0,sw,sh);const D=sq.getImageData(0,0,sw,sh).data,a=c.f.ang*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),cx=x0+bw/2,cy=y0+bh/2,R=Math.hypot(bw,bh)/2+cell;
 if(c.f.paper){q.drawImage(c.src,0,0);q.globalCompositeOperation='source-in';q.fillStyle=c.f.paper;q.fillRect(0,0,c.w,c.h);q.globalCompositeOperation='source-over'}
 const ink=c.f.mode==='ink';if(ink)q.fillStyle=c.f.ink;
 for(let v=-R;v<=R;v+=cell)for(let u=-R;u<=R;u+=cell){const x=cx+u*ca-v*sa,y=cy+u*sa+v*ca;if(x<x0||y<y0||x>=x1||y>=y1)continue;const ix=Math.min(sw-1,((x-x0)/bw*sw)|0),iy=Math.min(sh-1,((y-y0)/bh*sh)|0),i=(iy*sw+ix)*4,al=D[i+3]/255;if(al<.04)continue;
  const lum=(D[i]*.299+D[i+1]*.587+D[i+2]*.114)/255,dark=ink?1-lum:Math.max(.25,1-lum*.6),r=cell*.5*Math.sqrt(dark)*1.25*Math.sqrt(al);if(r<.3)continue;if(!ink)q.fillStyle=`rgb(${D[i]},${D[i+1]},${D[i+2]})`;q.beginPath();q.arc(x,y,r,0,Math.PI*2);q.fill()}
 q.globalCompositeOperation='destination-in';q.drawImage(c.src,0,0);q.globalCompositeOperation='source-over';return o}
function fxDefaults(type){const o={};(FXT2[type].p||[]).forEach(r=>{o[r[0]]=r[2]==='sel'?r[4]:r[2]==='col'||r[2]==='colopt'||r[2]==='txt'?r[3]:r[6]});return o}
function fxReach(f,K2){const p=Object.assign(fxDefaults(f.type),f.f||{});switch(f.type){case 'glow':return p.r*K2*2.2;case 'shadow':return (p.d+p.soft*1.5)*K2;case 'stroke':return (p.w+p.soft*2)*K2+2;case 'blur':return p.r*K2*2.5;case 'wave':return p.amp*K2+2;case 'rgb':return p.d*K2+2;case 'heat':case 'water':case 'rings':case 'memory':return p.s*K2*1.6+2;case 'rays':return 1e5;default:return FXT2[f.type]&&FXT2[f.type].edge?edgeReach(f.type,p,K2)+4:3}}
let GPT=(()=>{const X={ok:false,failed:false};let c,gl,prog,tA,tB,U={};
 const VS=`#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
 const FS=`#version 300 es
precision highp float;uniform sampler2D TA,TB;uniform vec2 sz,n,L2,off;uniform float s,R,shd,lit,bmix,tr,grn;uniform vec3 bcol;out vec4 o;const float PI=3.14159265;
vec2 tt(){return vec2(-n.y,n.x);}
vec2 toImg(float q,float r){return q*n+r*tt();}
float cover(vec2 p){vec2 d=min(p,sz-p);return clamp(min(d.x,d.y)+.5,0.,1.);}
vec3 tA(vec2 p){return texture(TA,clamp(p,vec2(.5),sz-.5)/sz).rgb;}
float hash(vec2 p){return fract(sin(dot(floor(p),vec2(12.9898,78.233)))*43758.5453);}
float backCov(vec2 p){float x=dot(p,n),r=dot(p,tt());if(x>s)return 0.;float q=2.*s+PI*R-x;return cover(toImg(q,r));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=hash(i),b=hash(i+vec2(1.,0.)),c=hash(i+vec2(0.,1.)),d=hash(i+vec2(1.,1.));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float fbm(vec2 p){return .55*vn(p)+.3*vn(p*2.3+7.)+.15*vn(p*5.1+3.);}
vec3 backCol(vec2 pi){if(bmix<.5)return tA(pi);
 float u=sz.y/1080.;vec3 paper=bcol*(1.-grn*(.07*fbm(pi*.03/u)+.05*fbm(pi*.19/u)+.03*hash(pi)));
 float fib=smoothstep(.72,.9,vn(vec2(pi.x*.6,pi.y*.05)/u));paper*=1.-grn*.035*fib;
 if(tr<=0.)return paper;
 float bl=max(1.,u*2.2*(1.45-tr));vec3 ink=(tA(pi)*.4+tA(pi+vec2(bl,0.))*.15+tA(pi-vec2(bl,0.))*.15+tA(pi+vec2(0.,bl))*.15+tA(pi-vec2(0.,bl))*.15);
 ink=mix(vec3(dot(ink,vec3(.3,.59,.11))),ink,.5+.35*tr);ink=mix(ink,vec3(1.),.3-.15*tr);
 return paper*mix(vec3(1.),ink,.16+.62*tr);}
void main(){vec2 p=vec2(gl_FragCoord.x,sz.y-gl_FragCoord.y);float x=dot(p,n),r=dot(p,tt());
 vec3 col=texture(TB,p/sz).rgb;
 if(x>s){float d=(x-s)/R;col*=1.-shd*(.72*exp(-d*.55)+.2*exp(-d*3.));}
 if(x<s){vec3 a=tA(p);a*=1.-shd*.3*smoothstep(s-R*1.1,s,x);
  float sc=0.;for(int k=0;k<8;k++){float an=float(k)*.785398;sc+=backCov(p-off+vec2(cos(an),sin(an))*R*.32);}sc/=8.;a*=1.-shd*.5*sc;
  col=mix(col,a,cover(p)*clamp(s-x+.5,0.,1.));}
 if(x>=s-1.&&x<=s+R+1.){float e=clamp(s+R-x+.5,0.,1.);float u=clamp((x-s)/R,0.,1.);
  float ph=asin(u),q=s+R*ph;vec2 pi=toImg(q,r);float c=cover(pi)*e;if(c>0.){vec3 a=tA(pi);vec2 N=vec2(-sin(ph),cos(ph));float dif=max(0.,dot(N,L2));a*=.28+.72*dif/max(.25,L2.y);col=mix(col,a,c);}
  float pb=PI-asin(u),qb=s+R*pb;vec2 pj=toImg(qb,r);float cb=cover(pj)*e;if(cb>0.){vec3 b=backCol(pj);vec2 N=vec2(sin(pb),-cos(pb));float dif=max(0.,dot(N,L2));b*=.32+.68*dif/max(.25,L2.y);
   vec2 H=normalize(L2+vec2(0.,1.));b+=vec3(pow(max(dot(N,H),0.),40.)*lit*.85);b+=vec3(.06*lit*exp(-pow((x-(s+R*.98))/(R*.05),2.)));col=mix(col,b,cb*(1.-.3*tr));}}
 if(x<=s+.5){float q=2.*s+PI*R-x;vec2 pi=toImg(q,r);float c=cover(pi)*clamp(s-x+.5,0.,1.);if(c>0.){vec3 b=backCol(pi);float far=(s-x)/max(R*4.,sz.x*.6);b*=.92-.14*exp(-(s-x)/(R*1.4))+.04*lit+.06*lit*(.5-clamp(far,0.,1.));col=mix(col,b,c*(1.-.38*tr*tr));}}
 o=vec4(col,1.);}`;
 function init(){if(X.ok)return true;if(X.failed)return false;try{c=document.createElement('canvas');gl=c.getContext('webgl2',{premultipliedAlpha:false,alpha:false,antialias:false,preserveDrawingBuffer:true});if(!gl)throw new Error('no WebGL2');
   const sh=(t,src)=>{const x=gl.createShader(t);gl.shaderSource(x,src);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x};
   prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.bindAttribLocation(prog,0,'p');gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));
   const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
   const mk=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t};tA=mk();tB=mk();
   gl.useProgram(prog);['TA','TB','sz','n','L2','off','s','R','shd','lit','bmix','bcol','tr','grn'].forEach(k=>U[k]=gl.getUniformLocation(prog,k));gl.uniform1i(U.TA,0);gl.uniform1i(U.TB,1);
   c.addEventListener('webglcontextlost',e=>{e.preventDefault();X.ok=false;X.failed=true});X.ok=true}catch(e){console.warn('page turn on the GPU unavailable:',e);X.failed=true}return X.ok}
 X.draw=function(g,A,B,w,h,P2){if(!init())return false;if(c.width!==w)c.width=w;if(c.height!==h)c.height=h;gl.viewport(0,0,w,h);gl.useProgram(prog);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tA);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,A);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tB);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,B);
  gl.uniform2f(U.sz,w,h);gl.uniform2f(U.n,P2.nx,P2.ny);gl.uniform2f(U.L2,P2.L2[0],P2.L2[1]);gl.uniform2f(U.off,P2.off[0],P2.off[1]);gl.uniform1f(U.s,P2.s);gl.uniform1f(U.R,P2.R);gl.uniform1f(U.shd,P2.shd);gl.uniform1f(U.lit,P2.lit);gl.uniform1f(U.bmix,P2.bmix);gl.uniform1f(U.tr,P2.tr||0);gl.uniform1f(U.grn,P2.grn==null?.5:P2.grn);gl.uniform3f(U.bcol,...P2.bcol);
  gl.drawArrays(gl.TRIANGLES,0,3);if(gl.getError()===gl.CONTEXT_LOST_WEBGL)return false;g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.drawImage(c,0,0);g.restore();return true};
 return X})();
let _pageTurnCPU=pageTurn;
pageTurn=function(g,A,B,w,h,o,p){try{const corner=TXP(o,'corner','br'),rad=+TXP(o,'rad',.11),back=TXP(o,'back','see'),bc=TXP(o,'bcol','#f3eee3'),shd=+TXP(o,'shadow',.7),lit=+TXP(o,'light',.6),tilt0=+TXP(o,'tilt',10);
  const DIRS={br:[1,1],bl:[-1,1],tr:[1,-1],tl:[-1,-1],r:[1,0],l:[-1,0],t:[0,-1],b:[0,1]},[dx,dy]=DIRS[corner]||DIRS.br;let nx=dx*w,ny=dy*h;const L0=Math.hypot(nx,ny)||1;nx/=L0;ny/=L0;const tl=(dx&&dy?dx*dy:1)*tilt0*Math.PI/180,cs=Math.cos(tl),sn=Math.sin(tl);[nx,ny]=[nx*cs-ny*sn,nx*sn+ny*cs];
  const R=Math.max(4,rad*Math.hypot(w,h)*.5),qs=[[0,0],[w,0],[w,h],[0,h]].map(([x,y])=>x*nx+y*ny),qmin=Math.min(...qs),qmax=Math.max(...qs),e=sineIO(p),s=qmax+2-(qmax-qmin+Math.PI*R/2+R*.3+6)*e;
  const lsx=-.55,lsy=-.83,ln=lsx*nx+lsy*ny,Ll=Math.hypot(ln*.7,.75),hex=back==='dark'?'#2a2622':bc,col=[parseInt(hex.slice(1,3),16)/255,parseInt(hex.slice(3,5),16)/255,parseInt(hex.slice(5,7),16)/255];
  if(GPT.draw(g,A,B,w,h,{nx,ny,s,R,shd,lit,L2:[ln*.7/Ll,.75/Ll],off:[R*.14,R*.2],bmix:back==='picture'?0:1,tr:back==='thin'?.85:back==='see'?.4:0,grn:+TXP(o,'grain',.5),bcol:col}))return}catch(e){console.warn('page turn GPU',e)}
 return _pageTurnCPU.apply(this,arguments)};
function grainDraw(g,c,t,alpha,big){g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=clamp(alpha,0,1);g.globalCompositeOperation='overlay';const T=grainTiles(),f=Math.floor(t*24),tile=T[((f%T.length)+T.length)%T.length],s=Math.max(.6,K*1.35*(big||1)),ox=(rnd(f*1.7)*256)|0,oy=(rnd(f*3.1)*256)|0;
 const pat=g.createPattern(tile,'repeat');if(pat&&pat.setTransform)pat.setTransform(new DOMMatrix().translate(-ox*s,-oy*s).scale(s));g.fillStyle=pat;g.fillRect(0,0,c.width,c.height);g.restore()}
let hex3=h=>{const m=/^#?([0-9a-f]{6})$/i.exec(h||'');if(!m)return[0,0,0];const n=parseInt(m[1],16);return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]};
let ERM=new Map();
let ERO=new Map();
function eraseMasks(el,iw,ih){const L=(el.erase||[]).filter(q=>q.on&&q.poly&&q.poly.length>=3);if(!L.length)return null;
 const sc=Math.min(1,(L.some(q=>q.gr!=null)&&!exporting?1280:4096)/Math.max(iw,ih)),w=Math.max(1,Math.round(iw*sc)),h=Math.max(1,Math.round(ih*sc)),sig=eraseSig(el)+'|'+w+'x'+h;const hit=ERM.get(el.id);if(hit&&hit.sig===sig)return hit;
 const ar=iw/ih,P=p=>[(p[0]/ar+1)/2*w,(p[1]+1)/2*h];
 const mask=list=>{if(!list.length)return null;const k=document.createElement('canvas');k.width=w;k.height=h;const q=k.getContext('2d');list.forEach(it=>{const f=it.feather*sc;q.save();if(hasFilter&&f>0.3)q.filter=`blur(${f.toFixed(1)}px)`;q.beginPath();erPoly(it).forEach((p,i)=>{const s=P(p);i?q.lineTo(s[0],s[1]):q.moveTo(s[0],s[1])});q.closePath();q.fillStyle='#fff';q.fill();q.restore()});return k};
 const m={sig,w,h,keep:mask(L.filter(q=>q.mode==='keep')),rem:mask(L.filter(q=>q.mode==='remove'))};ERM.set(el.id,m);return m}
function eraseLive(el,base){const iw=base.videoWidth||base.naturalWidth||base.displayWidth||base.width,ih=base.videoHeight||base.naturalHeight||base.displayHeight||base.height;if(!iw||!ih)return base;
 const m=eraseMasks(el,iw,ih);if(!m)return base;let c=ERO.get(el.id);if(!c){c=document.createElement('canvas');ERO.set(el.id,c)}if(c.width!==m.w||c.height!==m.h){c.width=m.w;c.height=m.h}
 const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,m.w,m.h);try{g.drawImage(base,0,0,m.w,m.h)}catch(e){return base}
 if(m.keep){g.globalCompositeOperation='destination-in';g.drawImage(m.keep,0,0)}if(m.rem){g.globalCompositeOperation='destination-out';g.drawImage(m.rem,0,0)}g.globalCompositeOperation='source-over';return c}
let PFREE=(()=>{function $(e,t,u,x=h=>h){return e*x(.5-t*(.5-u))}function se(e){return[-e[0],-e[1]]}function l(e,t){return[e[0]+t[0],e[1]+t[1]]}function a(e,t){return[e[0]-t[0],e[1]-t[1]]}function b(e,t){return[e[0]*t,e[1]*t]}function he(e,t){return[e[0]/t,e[1]/t]}function R(e){return[e[1],-e[0]]}function B(e,t){return e[0]*t[0]+e[1]*t[1]}function ue(e,t){return e[0]===t[0]&&e[1]===t[1]}function ge(e){return Math.hypot(e[0],e[1])}function de(e){return e[0]*e[0]+e[1]*e[1]}function A(e,t){return de(a(e,t))}function G(e){return he(e,ge(e))}function ie(e,t){return Math.hypot(e[1]-t[1],e[0]-t[0])}function L(e,t,u){let x=Math.sin(u),h=Math.cos(u),y=e[0]-t[0],n=e[1]-t[1],f=y*h-n*x,d=y*x+n*h;return[f+t[0],d+t[1]]}function K(e,t,u){return l(e,b(a(t,e),u))}function ee(e,t,u){return l(e,b(t,u))}var{min:C,PI:xe}=Math,pe=.275,V=xe+1e-4;function ce(e,t={}){let{size:u=16,smoothing:x=.5,thinning:h=.5,simulatePressure:y=!0,easing:n=r=>r,start:f={},end:d={},last:D=!1}=t,{cap:S=!0,easing:j=r=>r*(2-r)}=f,{cap:q=!0,easing:c=r=>--r*r*r+1}=d;if(e.length===0||u<=0)return[];let p=e[e.length-1].runningLength,g=f.taper===!1?0:f.taper===!0?Math.max(u,p):f.taper,T=d.taper===!1?0:d.taper===!0?Math.max(u,p):d.taper,te=Math.pow(u*x,2),_=[],M=[],H=e.slice(0,10).reduce((r,i)=>{let o=i.pressure;if(y){let s=C(1,i.distance/u),W=C(1,1-s);o=C(1,r+(W-r)*(s*pe))}return(r+o)/2},e[0].pressure),m=$(u,h,e[e.length-1].pressure,n),U,X=e[0].vector,z=e[0].point,F=z,O=z,E=F,J=!1;for(let r=0;r<e.length;r++){let{pressure:i}=e[r],{point:o,vector:s,distance:W,runningLength:I}=e[r];if(r<e.length-1&&p-I<3)continue;if(h){if(y){let v=C(1,W/u),Z=C(1,1-v);i=C(1,H+(Z-H)*(v*pe))}m=$(u,h,i,n)}else m=u/2;U===void 0&&(U=m);let le=I<g?j(I/g):1,fe=p-I<T?c((p-I)/T):1;m=Math.max(.01,m*Math.min(le,fe));let re=(r<e.length-1?e[r+1]:e[r]).vector,Y=r<e.length-1?B(s,re):1,be=B(s,X)<0&&!J,ne=Y!==null&&Y<0;if(be||ne){let v=b(R(X),m);for(let Z=1/13,w=0;w<=1;w+=Z)O=L(a(o,v),o,V*w),_.push(O),E=L(l(o,v),o,V*-w),M.push(E);z=O,F=E,ne&&(J=!0);continue}if(J=!1,r===e.length-1){let v=b(R(s),m);_.push(a(o,v)),M.push(l(o,v));continue}let oe=b(R(K(re,s,Y)),m);O=a(o,oe),(r<=1||A(z,O)>te)&&(_.push(O),z=O),E=l(o,oe),(r<=1||A(F,E)>te)&&(M.push(E),F=E),H=i,X=s}let P=e[0].point.slice(0,2),k=e.length>1?e[e.length-1].point.slice(0,2):l(e[0].point,[1,1]),Q=[],N=[];if(e.length===1){if(!(g||T)||D){let r=ee(P,G(R(a(P,k))),-(U||m)),i=[];for(let o=1/13,s=o;s<=1;s+=o)i.push(L(r,P,V*2*s));return i}}else{if(!(g||T&&e.length===1))if(S)for(let i=1/13,o=i;o<=1;o+=i){let s=L(M[0],P,V*o);Q.push(s)}else{let i=a(_[0],M[0]),o=b(i,.5),s=b(i,.51);Q.push(a(P,o),a(P,s),l(P,s),l(P,o))}let r=R(se(e[e.length-1].vector));if(T||g&&e.length===1)N.push(k);else if(q){let i=ee(k,r,m);for(let o=1/29,s=o;s<1;s+=o)N.push(L(i,k,V*3*s))}else N.push(l(k,b(r,m)),l(k,b(r,m*.99)),a(k,b(r,m*.99)),a(k,b(r,m)))}return _.concat(N,M.reverse(),Q)}function me(e,t={}){var q;let{streamline:u=.5,size:x=16,last:h=!1}=t;if(e.length===0)return[];let y=.15+(1-u)*.85,n=Array.isArray(e[0])?e:e.map(({x:c,y:p,pressure:g=.5})=>[c,p,g]);if(n.length===2){let c=n[1];n=n.slice(0,-1);for(let p=1;p<5;p++)n.push(K(n[0],c,p/4))}n.length===1&&(n=[...n,[...l(n[0],[1,1]),...n[0].slice(2)]]);let f=[{point:[n[0][0],n[0][1]],pressure:n[0][2]>=0?n[0][2]:.25,vector:[1,1],distance:0,runningLength:0}],d=!1,D=0,S=f[0],j=n.length-1;for(let c=1;c<n.length;c++){let p=h&&c===j?n[c].slice(0,2):K(S.point,n[c],y);if(ue(S.point,p))continue;let g=ie(p,S.point);if(D+=g,c<j&&!d){if(D<x)continue;d=!0}S={point:p,pressure:n[c][2]>=0?n[c][2]:.5,vector:G(a(S.point,p)),distance:g,runningLength:D},f.push(S)}return f[0].vector=((q=f[1])==null?void 0:q.vector)||[0,0],f}function ae(e,t={}){return ce(me(e,t),t)}return ae})();
let DRB={pen:{n:'Pen',ic:'✒',s:6,o:1,thin:.55,sm:.5,st:.45},ink:{n:'Ink',ic:'🖋',s:9,o:1,thin:.75,sm:.6,st:.5,tap:[.6,2.5]},pencil:{n:'Pencil',ic:'✏',s:4,o:.9,thin:.3,sm:.4,st:.35,grain:1,tilt:1},
 marker:{n:'Marker',ic:'🖍',s:14,o:1,thin:0,sm:.6,st:.55},hl:{n:'Highlighter',ic:'▮',s:28,o:.35,thin:0,sm:.7,st:.6},soft:{n:'Soft brush',ic:'☁',s:30,o:.8,thin:.5,sm:.6,st:.5,soft:1},
 neon:{n:'Neon',ic:'✦',s:8,o:1,thin:.3,sm:.55,st:.5,neon:1},erase:{n:'Eraser',ic:'⌫',s:30,o:1,thin:0,sm:.5,st:.4}};
let isDraw=el=>!!el&&el.type==='shape'&&el.shape==='draw'&&!!el.dr;
let DREV=new WeakMap();
let STRK=new WeakMap();
function stPts(s,r){const p=s.p,np=p.length/4,i0=r?Math.max(0,r[0]):0,i1=r?Math.min(np,r[1]):np,out=[];const pc=s.b==='pencil'&&s.tl;
 for(let i=i0;i<i1;i++){let pr=p[i*4+2];if(pc){const tl=s.tl[i]||0;pr=Math.min(1,pr*(.55+tl*1.1))}out.push([p[i*4],p[i*4+1],pr])}return out}
function stPathOf(s,r,mul){const B=DRB[s.b]||DRB.pen,np=s.p.length/4,full=!r||r[0]<=0&&r[1]>=np,sz=s.s*(mul||1)*(s.b==='pencil'&&s.tl?1.6:1);
 if(full){const c=STRK.get(s);if(c&&c.m===(mul||1))return c.path}
 let path=new Path2D();
 if(s.geo){const i0=full?0:Math.max(0,r[0]),i1=full?np:Math.min(np,r[1]);if(i1-i0<1)return path;for(let i=i0;i<i1;i++)i>i0?path.lineTo(s.p[i*4],s.p[i*4+1]):path.moveTo(s.p[i*4],s.p[i*4+1]);if(i1-i0===1)path.lineTo(s.p[i0*4]+.01,s.p[i0*4+1])}
 else{const pts=stPts(s,full?null:r);if(!pts.length)return path;const tp=B.tap,endFull=full||r[1]>=np,startFull=full||r[0]<=0;
  const o=PFREE(pts,{size:sz,thinning:B.thin,smoothing:B.sm,streamline:B.st,simulatePressure:!s.pr,last:endFull,start:{taper:tp&&startFull?sz*tp[0]*3:0,cap:true},end:{taper:tp&&endFull?sz*tp[1]*3:0,cap:true}});
  if(o.length>2){path.moveTo(o[0][0],o[0][1]);for(let i=1;i<o.length-1;i++){const a=o[i],b=o[i+1];path.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2)}path.closePath()}}
 if(full)STRK.set(s,{m:mul||1,path});return path}
let GRAIN=new Map();
function grainPat(ctx,col){let c=GRAIN.get(col);if(!c){c=document.createElement('canvas');c.width=c.height=96;const q=c.getContext('2d'),d=q.createImageData(96,96),[r,g,b]=hex3(col).map(v=>Math.round(v*255));let sd=7;const rn=()=>((sd=(sd*16807)%2147483647)/2147483647);
 for(let i=0;i<d.data.length;i+=4){const v=rn();d.data[i]=r;d.data[i+1]=g;d.data[i+2]=b;d.data[i+3]=v<.22?0:Math.round(150+105*v)}q.putImageData(d,0,0);GRAIN.set(col,c)}return ctx.createPattern(c,'repeat')}
function drPaint(q,D,vis,devScale,mulW){const L=D.st;let grp=null;const flush=()=>{if(!grp)return;q.globalAlpha=grp.o;q.fillStyle=grp.c;q.fill(grp.path);grp=null};
 for(let i=0;i<L.length;i++){const s=L[i],B=DRB[s.b]||DRB.pen,r=vis?vis(i):null;if(r===false)continue;
  const path=stPathOf(s,r,mulW);q.globalCompositeOperation='source-over';q.filter='none';q.shadowBlur=0;
  if(s.geo){flush();q.lineCap='round';q.lineJoin='round';q.lineWidth=s.s*(mulW||1);q.strokeStyle=s.c;q.globalAlpha=s.o;if(s.b==='erase'){q.globalCompositeOperation='destination-out';q.globalAlpha=1}
   if(B.neon){q.shadowColor=s.c;q.shadowBlur=s.s*2.2*devScale}q.stroke(path);if(B.neon){q.shadowBlur=0;q.globalCompositeOperation='lighter';q.globalAlpha=.5;q.lineWidth=s.s*.35*(mulW||1);q.strokeStyle='#ffffff';q.stroke(path)}continue}
  if(s.b==='erase'){flush();q.globalCompositeOperation='destination-out';q.globalAlpha=1;q.fillStyle='#000';q.fill(path);continue}
  if(B.grain){flush();q.globalAlpha=s.o;q.fillStyle=grainPat(q,s.c);q.fill(path);continue}
  if(B.soft){flush();q.globalAlpha=s.o;q.fillStyle=s.c;if(hasFilter)q.filter=`blur(${Math.max(.5,s.s*.28*devScale).toFixed(1)}px)`;q.fill(path);q.filter='none';continue}
  if(B.neon){flush();q.globalAlpha=s.o;q.fillStyle=s.c;q.shadowColor=s.c;q.shadowBlur=s.s*2.4*devScale;q.fill(path);q.fill(path);q.shadowBlur=0;q.globalCompositeOperation='lighter';q.globalAlpha=.55;q.fillStyle='#ffffff';q.fill(stPathOf(s,r,(mulW||1)*.38));continue}
  if(grp&&grp.c===s.c&&grp.o===s.o&&s.o<1)grp.path.addPath(path);else{flush();if(s.o<1){grp={c:s.c,o:s.o,path:new Path2D()};grp.path.addPath(path)}else{q.globalAlpha=1;q.fillStyle=s.c;q.fill(path)}}}
 flush();q.globalAlpha=1;q.globalCompositeOperation='source-over';q.filter='none';q.shadowBlur=0}
function drBounds(D){const c=STRK.get(D);if(c&&c.bbN===D.st.length&&c.bbR===(DREV.get(D)||0))return c.bb;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
 D.st.forEach(s=>{const m=s.s*(s.b==='neon'?4:s.b==='soft'?2:s.b==='pencil'?1.8:1)+4;for(let i=0;i<s.p.length;i+=4){const x=s.p[i],y=s.p[i+1];if(x-m<x0)x0=x-m;if(y-m<y0)y0=y-m;if(x+m>x1)x1=x+m;if(y+m>y1)y1=y+m}});
 const bb=x0>x1?null:{x0,y0,x1,y1};STRK.set(D,{bb,bbN:D.st.length,bbR:DREV.get(D)||0});return bb}
function drTimes(D,even){const T=[];let acc=0;D.st.forEach(s=>{const n=s.p.length/4;let d;if(even||s.geo){let L=0;for(let i=1;i<n;i++)L+=Math.hypot(s.p[i*4]-s.p[i*4-4],s.p[i*4+1]-s.p[i*4-3]);d=Math.max(80,L*1.2)}else d=Math.max(60,s.p[(n-1)*4+3]||0);
 const gap=even?60:Math.min(350,Math.max(40,s.g||0));acc+=T.length?gap:0;T.push([acc,acc+d]);acc+=d});return{T,total:Math.max(1,acc)}}
function drLimit(D,el,tt){const o=el.dro;if(!o||o.on==='none'||!D.st.length)return null;const len=Math.max(.1,el.end-el.start),dur=clamp(+o.dur||1.5,.1,len);let a=0,b=1;
 if(o.on==='on')b=clamp(tt/dur,0,1);else if(o.on==='off')b=clamp((len-tt)/dur,0,1);else{const d2=Math.min(dur,len/2);b=clamp(tt/d2,0,1);a=1-clamp((len-tt)/d2,0,1)}
 if(a<=0&&b>=1)return null;if(b<=a)return{none:true};const{T,total}=drTimes(D,!!o.even);return{A:a*total,B:b*total,T,even:!!o.even,key:Math.round(a*total)+'-'+Math.round(b*total)}}
function drVis(D,lim){if(!lim)return null;const{A,B,T}=lim;const idxAt=(s,tau,d)=>{const np=s.p.length/4;if(s.geo||lim.even)return clamp(Math.round(tau/d*np),0,np);let j=0;while(j<np&&s.p[j*4+3]<=tau)j++;return j};
 return i=>{const s=D.st[i],[a,b]=T[i];if(b<=A||a>=B)return false;if(a>=A&&b<=B)return null;const d=Math.max(1,b-a),np=s.p.length/4;const i0=a<A?idxAt(s,(A-a)/d*(s.geo||lim.even?d:(s.p[(np-1)*4+3]||d)),d):0,i1=b>B?idxAt(s,(B-a)/d*(s.geo||lim.even?d:(s.p[(np-1)*4+3]||d)),d):np;return i1-i0<1?false:[i0,i1]}}
let DRC=new WeakMap();
function drawDrawing(g,el,tt){const D=el.dr;if(!D||!D.st.length)return;const bb=drBounds(D);if(!bb)return;const k=el.size/D.w,m=g.getTransform(),dev=Math.max(.05,Math.hypot(m.a,m.b)*k),mulW=+(D.wm||1);
 const lim=drLimit(D,el,tt);if(lim&&lim.none)return;
 let res=dev;const bw=bb.x1-bb.x0,bh=bb.y1-bb.y0,cap=4096/Math.max(bw*res,bh*res);if(cap<1)res*=cap;const cw=Math.max(1,Math.ceil(bw*res)),ch=Math.max(1,Math.ceil(bh*res));
 const key=[D.st.length,DREV.get(D)||0,Math.round(Math.log2(res)*12),lim?lim.key:'f',mulW].join('|');let c=DRC.get(D);
 if(!c||c.key!==key){if(!c){c={cv:document.createElement('canvas')};DRC.set(D,c)}c.key=key;if(c.cv.width!==cw||c.cv.height!==ch){c.cv.width=cw;c.cv.height=ch}const q=c.cv.getContext('2d');q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,cw,ch);q.setTransform(res,0,0,res,-bb.x0*res,-bb.y0*res);drPaint(q,D,drVis(D,lim),res,mulW)}
 g.drawImage(c.cv,bb.x0*k,bb.y0*k,bw*k,bh*k)}
function cleanDr(d){if(!d||typeof d!=='object'||!Array.isArray(d.st))return null;const num2=(v,f)=>isFinite(+v)?+v:f;
 return{v:1,w:Math.max(10,num2(d.w,1920)),h:Math.max(10,num2(d.h,1080)),wm:clamp(num2(d.wm,1),.1,8),st:d.st.filter(s=>s&&Array.isArray(s.p)&&s.p.length>=4).map(s=>{const o={b:DRB[s.b]?s.b:'pen',c:/^#[0-9a-f]{6}$/i.test(s.c)?s.c:'#ffffff',s:clamp(num2(s.s,6),.3,600),o:clamp(num2(s.o,1),.02,1),p:s.p.map(v=>+v||0),g:num2(s.g,0)};if(s.pr)o.pr=1;if(Array.isArray(s.tl))o.tl=s.tl.map(v=>clamp(+v||0,0,1));if(['line','rect','ell','tri','arrow'].includes(s.geo))o.geo=s.geo;return o})}}
let PTG=null;
function ptGrain(){if(PTG)return PTG;const N=384,c=document.createElement('canvas');c.width=c.height=N;const q=c.getContext('2d'),im=q.createImageData(N,N),d=im.data;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const v=enz(x/38,y/38)*.55+enz(x/9+50,y/9)*.3+Math.random()*.15,k=Math.round(235+20*v),i=(y*N+x)*4;d[i]=k;d[i+1]=k-1;d[i+2]=k-4;d[i+3]=255}q.putImageData(im,0,0);
 q.lineCap='round';for(let i=0;i<260;i++){const x=Math.random()*N,y=Math.random()*N,a=Math.random()*Math.PI*2,l=4+Math.random()*16;q.strokeStyle=`rgba(${Math.random()<.5?'120,110,95':'255,255,250'},${(.12+Math.random()*.18).toFixed(2)})`;q.lineWidth=.4+Math.random()*.6;
  q.beginPath();q.moveTo(x,y);q.quadraticCurveTo(x+Math.cos(a+.6)*l*.5,y+Math.sin(a+.6)*l*.5,x+Math.cos(a)*l,y+Math.sin(a)*l);q.stroke()}return PTG=c}

/* ---- how Depth Cut 2 calls the library ---- */
/** draw the change between scene A and the next one at time t (p = 0..1 through it) onto g */
export function transition(g, A, p, t) { const w = g.canvas.width, h = g.canvas.height; for (const c of [bA, bB, tmpC, mskC]) if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } canvasSize(w, h); const a = starts().a, ty = P.shots[A].out.type; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); if (ty === 'matchzoom' || ty === 'zoomcut' || ty === 'zoom') zoomComp(A, p, t, a, g); else comp(A, p, t, a, g); g.restore(); }
let deep = 0;
/** effect layers, dots and the deep glow: draw(ctx) paints the item, box is where it sits (in g's own units) */
/** an effect that is only in one part: ar = { k: 'oval' | 'box', x, y, w, h (parts of the thing), s: soft edge, inv } */
function areaMask(ar, b, w, h, slot) {
  const W2 = b.x1 - b.x0, H2 = b.y1 - b.y0, cx = b.x0 + W2 * (ar.x ?? 0.5), cy = b.y0 + H2 * (ar.y ?? 0.5), rx = Math.max(1, W2 * (ar.w ?? 0.5) / 2), ry = Math.max(1, H2 * (ar.h ?? 0.5) / 2), s = clamp(ar.s ?? 0.35, 0, 1), m = fxp(slot, w, h), z = fxClear(m);
  if (ar.k === 'box') { const bl = s * Math.min(rx, ry) * 0.5; if (hasFilter && bl > 0.6) z.filter = `blur(${bl.toFixed(1)}px)`; z.fillStyle = '#000'; z.fillRect(cx - rx + bl, cy - ry + bl, 2 * (rx - bl), 2 * (ry - bl)); if (hasFilter) z.filter = 'none'; }
  else { const g = z.createRadialGradient(0, 0, 0, 0, 0, 1); for (let i = 0; i <= 8; i++) { const u = i / 8, e = 1 - u * u * (3 - 2 * u); g.addColorStop(clamp((1 - s) + s * u, 0, 1), `rgba(0,0,0,${e.toFixed(3)})`); } if (s < 0.01) g.addColorStop(1, 'rgba(0,0,0,1)'); z.save(); z.translate(cx, cy); z.scale(rx, ry); z.fillStyle = g; z.beginPath(); z.arc(0, 0, 1, 0, 7); z.fill(); z.restore(); }
  if (ar.inv) { z.globalCompositeOperation = 'source-out'; z.fillStyle = '#000'; z.fillRect(0, 0, w, h); z.globalCompositeOperation = 'source-over'; } return m;
}
export function effectLayers(g, el, t, draw, opt = {}) {
  const lk = el.look, L0 = (el.fxs || []).filter((f) => f.on !== false && FXT2[f.type]), glow = lk.glow, L = lk.half > 0 ? L0.concat([{ id: '_ht', type: 'halftone', blend: 'source-over', amt: 1, f: { cell: lk.half, mode: 'own' } }]) : L0; if (deep > 2) return draw(g);
  const GW = g.canvas.width, GH = g.canvas.height, M = g.getTransform(), k = Math.hypot(M.a, M.b) || K, base = 50 * deep, b = elBox(el, t), xs = [], ys = []; for (const [x, y] of [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]]) { xs.push(M.a * x + M.c * y + M.e); ys.push(M.b * x + M.d * y + M.f); }
  const bx = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }; let reach = 8; L.forEach((f) => (reach = Math.max(reach, fxReach(f, k)))); if (glow) reach = Math.max(reach, (lk.glowSize || 18) * k * 5.8);
  let x0 = clamp(Math.floor(bx.x0 - reach), 0, GW), y0 = clamp(Math.floor(bx.y0 - reach), 0, GH), x1 = clamp(Math.ceil(bx.x1 + reach), 0, GW), y1 = clamp(Math.ceil(bx.y1 + reach), 0, GH); if (!(x1 > x0 + 1 && y1 > y0 + 1) || (opt.full && L.some((f) => f.type === 'over'))) { x0 = y0 = 0; x1 = GW; y1 = GH; } const w = x1 - x0, h = y1 - y0; deep++; let at = null; if (L.some((f) => f.type === 'tex' && f.f && f.f.fix)) { const G = placeOf(el, t); at = { x: M.a * G.X + M.c * G.Y + M.e - x0, y: M.b * G.X + M.d * G.Y + M.f - y0, r: (G.rot * Math.PI) / 180 + Math.atan2(M.b, M.a), k: G.sc * k, hw: G.hw, hh: G.hh }; }
  try { const lay = fxp(base, w, h), q = fxClear(lay); q.setTransform(M.a, M.b, M.c, M.d, M.e - x0, M.f - y0); draw(q); const box = { x0: bx.x0 - x0, y0: bx.y0 - y0, x1: bx.x1 - x0, y1: bx.y1 - y0 }; let acc = lay, flip = 1;
    const step = (img, blend, amt, full) => { const out = fxp(base + flip, w, h), o = fxClear(out); flip = flip === 1 ? 2 : 1; o.drawImage(acc, 0, 0); o.globalAlpha = clamp(amt, 0, 1); o.globalCompositeOperation = blend === 'behind' ? 'destination-over' : blend || 'source-over'; full ? o.drawImage(img, 0, 0, w, h) : o.drawImage(img, 0, 0); o.globalAlpha = 1; o.globalCompositeOperation = 'source-over'; acc = out; };
    const photo = opt.photo ?? (el.type === 'image' || el.type === 'map'), hi = () => { const m = fxp(base + 45, w, h), z = fxClear(m); if (hasFilter) z.filter = 'brightness(.82) contrast(2.3)'; z.drawImage(acc, 0, 0); if (hasFilter) z.filter = 'none'; return m; };
    /* light: around the thing it falls on what is already there; on the thing itself only its bright parts shine */
    const shine = (img, amt, tint, run) => { if (!opt.full) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); if (hasFilter) g.filter = 'none'; g.globalCompositeOperation = 'screen'; let same = false; for (let a = amt; a > 0.01; a -= 1) { g.globalAlpha = Math.min(1, a); g.drawImage(img, x0, y0, w, h); if (opt.rec) opt.rec(img, x0, y0, w, h, 'screen', Math.min(1, a), same); same = true; } if (tint) { g.globalCompositeOperation = 'source-over'; g.globalAlpha = Math.min(1, amt) * 0.3; g.drawImage(img, x0, y0, w, h); if (opt.rec) opt.rec(img, x0, y0, w, h, 'source-over', Math.min(1, amt) * 0.3, same); } g.restore(); }
      const im = photo && run ? run(hi()) : img, out = fxp(base + flip, w, h), o = fxClear(out); flip = flip === 1 ? 2 : 1; o.drawImage(acc, 0, 0); o.globalCompositeOperation = 'screen'; o.globalAlpha = clamp(amt * (photo ? (opt.full ? 0.6 : 0.5) : 0.18), 0, 1); o.drawImage(im, 0, 0, w, h); o.globalAlpha = 1; o.globalCompositeOperation = 'destination-in'; o.drawImage(acc, 0, 0); o.globalCompositeOperation = 'source-over'; acc = out; };
    L.forEach((f, i) => { const T = FXT2[f.type], ff = Object.assign(fxDefaults(f.type), f.f || {}); let img; try { const C = { src: acc, base: lay, w, h, lid: f.id, K: k, t: T.move ? t - (el.start || 0) : t, el, at, f: ff, box: opt.full && f.type === 'over' ? { x0: 0, y0: 0, x1: w, y1: h } : box, slot: base + 3 + (i % 3) * 4, full: opt.full, photo, unit: P.size[1] / 1080 }; img = T.run(C); if (T.light && img && (!f.blend || f.blend === 'screen')) { shine(img, f.amt == null ? 1 : +f.amt, ff.tint, f.type === 'glow' ? (s) => T.run({ ...C, src: s }) : null); return; } } catch (e) { console.warn('effect', f.type, e); return; } if (!img) return; let amt = f.amt == null ? 1 : +f.amt; if (T.amtAlpha) amt *= clamp(+ff[T.amtAlpha], 0, 1); const bl = f.blend || T.b, over = T.replace && (!bl || bl === 'source-over'), M9 = f.ar && f.ar.k ? areaMask(f.ar, box, w, h, base + 46) : null; if (M9) { const c = fxp(base + 47, w, h), z = fxClear(c); z.drawImage(img, 0, 0, w, h); z.globalCompositeOperation = 'destination-in'; z.drawImage(M9, 0, 0); z.globalCompositeOperation = 'source-over'; img = c; }
      if (!over) return step(img, bl, amt, img.width !== w || img.height !== h); amt = clamp(amt, 0, 1); const out = fxp(base + flip, w, h), o = fxClear(out); flip = flip === 1 ? 2 : 1; if (M9) { o.drawImage(M9, 0, 0); o.globalAlpha = 1; o.globalCompositeOperation = 'source-out'; o.drawImage(acc, 0, 0); o.globalCompositeOperation = 'lighter'; if (amt < 1) { const c = fxp(base + 48, w, h), z = fxClear(c); z.drawImage(acc, 0, 0); z.globalCompositeOperation = 'destination-in'; z.drawImage(M9, 0, 0); o.globalAlpha = 1 - amt; o.drawImage(c, 0, 0); } } else { o.globalAlpha = 1 - amt; if (amt < 1) o.drawImage(acc, 0, 0); o.globalCompositeOperation = 'lighter'; } o.globalAlpha = amt; o.drawImage(img, 0, 0, w, h); o.globalAlpha = 1; o.globalCompositeOperation = 'source-over'; acc = out; });
    if (glow) { const ga = lk.glowAmt == null ? 1 : +lk.glowAmt, img = deepGlow(acc, w, h, (lk.glowSize || 18) * k * 2.6, ga * 1.1, 0.62, lk.glowColor || null, 1.2, base + 30); shine(img, Math.max(1, ga * 0.8), lk.glowColor, (s) => deepGlow(s, w, h, (lk.glowSize || 18) * k * 2.6, ga * 1.1, 0.62, lk.glowColor || null, 1.2, base + 30)); }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = lk.blend && BLENDS[lk.blend] ? lk.blend : 'source-over'; if (hasFilter) g.filter = 'none'; g.drawImage(acc, x0, y0); if (opt.rec) opt.rec(acc, x0, y0, acc.width, acc.height, g.globalCompositeOperation, 1); g.restore(); } finally { deep--; }
}
/** light a finished item (canvas c, frame-sized) that stands at depth z in a scene */
export function lightItem(c, scene, u, z) { if (!isLit(scene)) return; canvasSize(c.width, c.height); lmFrame = JSON.stringify(scene.lights); lightCanvas(c, 0, 0, scene, u, z); }
/** footage overlays: put each one on the exact moment before a frame is saved */
export async function seekClips(t) { await Promise.all(P.els.flatMap((e) => [e, ...(e.fxs || []).filter((f) => f.type === 'over' && f.on !== false && f.f && f.f.ov && f.f.ov.kind === 'clip').map((f) => ({ it: { type: 'fx' }, id: e.id + '~' + f.id, start: e.start, end: e.end, hidden: e.hidden, ov: f.f.ov }))]).map((e) => { if (!isO(e) || !e.ov || e.ov.kind !== 'clip' || e.hidden || t < e.start - 1e-6 || t > e.end + 1e-6) return null; const v = clipVidFor(e); if (!v) return null; return (async () => { if (!(v.duration > 0)) await new Promise((r) => { const z = setTimeout(r, 15000); v.addEventListener('loadeddata', () => { clearTimeout(z); r(); }, { once: true }); }); v.pause(); const u = clipU(e, t); if (Math.abs(v.currentTime - u) < 0.004) return; await new Promise((r) => { const z = setTimeout(r, 2500); v.addEventListener('seeked', () => { clearTimeout(z); r(); }, { once: true }); v.currentTime = u; }); })(); })); }
export const wrapFx = (fn) => fn;
/** textures and footage that still have to load before a frame is final */
export async function ready() { await fontsFor(P.els.map((e) => ({ ...(e.it || e), type: (e.it || e).type }))); const L = [...document.fonts].filter((f) => f.status === 'loading').map((f) => f.loaded.catch(() => {})); for (const e of P.els) { const k = (e.ov && e.ov.kind === 'texture' && e.ov.tex) || e.look.tex; if (k) texSrc(k); for (const f of e.fxs || []) { if (f.type === 'tex' && f.f && f.f.k) texSrc(f.f.k); const o = f.type === 'over' && f.f && f.f.ov; if (o && o.kind === 'texture') texSrc(o.tex); if (o && o.kind === 'dust') texSrc('r:dust'); } if (e.type === 'overlay' && e.ov && e.ov.kind === 'dust') texSrc('r:dust'); } { const N = []; for (const e of P.els) for (const f of e.fxs || []) if (f.on !== false && FXT2[f.type] && FXT2[f.type].need && playhead >= e.start - 0.1 && playhead <= e.end + 0.1) N.push([f.type, Object.assign(fxDefaults(f.type), f.f || {}), playhead - (e.start || 0)]); if (N.length) L.push(needLive(N)); } for (const k in rtxImg) { const i = rtxImg[k]; if (i && i.decode && !i.complete) L.push(i.decode().catch(() => {})); } await Promise.all(L); }
/** fonts finished loading: measure every text again */
export const clearText = () => { txCache.clear(); shCache.clear(); };

/* captions: which word is being said, and how many letters have been said */
function capWord(cw, tt, n) { let a = -1; for (let i = 0; i < cw.length; i++) if (tt >= cw[i][0] - 0.02) a = i; return Math.min(a, n - 1); }
function capChars(L, cw, tt) { const n = {}; L.lines.forEach((l) => l.ch.forEach((c) => { if (!c.sp) n[c.wi] = (n[c.wi] || 0) + 1; })); let k = 0; for (let i = 0; i < L.nw; i++) { const w = cw[Math.min(i, cw.length - 1)]; k += (n[i] || 0) * clamp((tt - w[0]) / Math.max(0.05, w[1] - w[0]), 0, 1); } return k; }

export { HL9, hlBehind, regionBox, shapeCS, softN, comp, zoomComp, tdirOf, TGROUPS, TRANS, FXINFO, TXP, FXEL, FXT, FXHALF, twin, rampT, drawCallout, cleanCo, CON, COFAM, coBoxes, drawMarkup, cleanMk, MKN, COFN, mkHalf, coHalf, drawFxo, drawPaper, drawTexOv, drawClipOv, clipSync, clipVidFor, cleanOv, FXO, FXP, cleanFxp, texSrc, RTX, TXGEN, CLIPS, FXT2, fxReach, fxDefaults, cleanFxs, fxp, fxClear, lightMaps, lightCanvas, LPRE, mkLight, mkLights, cleanLights, LTYPES, lightAt, lightScr, lmCache, drawVShape, shHalf, mkSh, cleanSh, SHAPELIB, SHDEF, OPENSH, drawShape, drawHL, hlActive, hlWin, regionPath, regionCanvas, regionCenter, hlAt, between, rigPaint, rigMake, rigPlace, RIGT, RIGM, RIGG, RIGR, cleanRig, rigPose, charPaint, charSync, charGeo, charTex, cleanCb, CSLOT, CGRP, CGRPJ, cslotName, PMV, partXfs, partPose, partCentroid, charAlpha, PG, MX, edgeDraw, EDGEP, cleanEdge, eraseApply, eraseLive, wsola, srcSlice, rnd, hashId, OVN, BLENDS, FXBL, deepGlow, texEl, shpEl, fxElDraw, draw3D, rleEnc, rleDec, grainDraw, rigTalkV, drawOvEls, shpAt, drawItem, drawDrawing, isDraw, cleanDr, drBounds, mkTx, txLayout, FONTS, FONTMAP, TXANIM, TXCASE, ensureFont, pageTurn, TPARAM, cjTip, cjCentre, cjSet, cjNames, cjDisp, CJA, HLEDGE, HLOV, HLSPOT, TDESC, clamp, uid, num, E as EZ, ease as easeOld };
