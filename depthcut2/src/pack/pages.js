// Code animations and web pages as items on the timeline: each moment is drawn by the animation itself, in a sandbox with a clock
// that Depth Cut controls, and comes back as a picture. Carried over from Depth Cut 1. Built by tools/pack-pages.mjs.
import { P, W, playing, exporting, fb, assets, elById, mark, say } from './env.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const buildBin = () => mark(), buildTL = () => {}, refresh = () => mark(), sel = null, tab = '';
let ANM={workers:new Map(),cache:new Map(),wait:new Map(),seq:0,max:24};
let ANM_PRE=`"use strict";
self.fetch=undefined;self.XMLHttpRequest=undefined;self.WebSocket=undefined;self.EventSource=undefined;self.importScripts=undefined;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,prog=(t,a,b)=>b>a?clamp((t-a)/(b-a),0,1):(t>=a?1:0);
const ease={linear:x=>x,inQuad:x=>x*x,outQuad:x=>1-(1-x)*(1-x),inOutQuad:x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2,inCubic:x=>x*x*x,outCubic:x=>1-Math.pow(1-x,3),inOutCubic:x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,
 outQuart:x=>1-Math.pow(1-x,4),inOutQuart:x=>x<.5?8*x**4:1-Math.pow(-2*x+2,4)/2,outExpo:x=>x>=1?1:1-Math.pow(2,-10*x),inOutExpo:x=>x<=0?0:x>=1?1:x<.5?Math.pow(2,20*x-10)/2:(2-Math.pow(2,-20*x+10))/2,
 outBack:x=>{const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)},inOutBack:x=>{const c=1.70158*1.525;return x<.5?(Math.pow(2*x,2)*((c+1)*2*x-c))/2:(Math.pow(2*x-2,2)*((c+1)*(x*2-2)+c)+2)/2},
 outElastic:x=>x<=0?0:x>=1?1:Math.pow(2,-10*x)*Math.sin((x*10-.75)*(2*Math.PI)/3)+1,outBounce:x=>{const n=7.5625,d=2.75;if(x<1/d)return n*x*x;if(x<2/d)return n*(x-=1.5/d)*x+.75;if(x<2.5/d)return n*(x-=2.25/d)*x+.9375;return n*(x-=2.625/d)*x+.984375}};
const rnd=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};
let __s=12345;Math.random=()=>{__s=(__s*16807)%2147483647;return(__s-1)/2147483646};
`;
let ANM_POST=`
;let __cv=null,__cx=null;
const __defs=()=>{const o={};for(const[k,v]of Object.entries(ANIM.params||{}))o[k]=v&&typeof v==='object'&&'value'in v?v.value:v;return o};
self.onmessage=e=>{const m=e.data;
 if(m.info){const ps={};for(const[k,v]of Object.entries(ANIM.params||{}))ps[k]=v&&typeof v==='object'?{label:String(v.label||k),type:String(v.type||'text'),value:v.value,min:v.min,max:v.max,step:v.step}:{label:k,type:typeof v==='number'?'number':'text',value:v};
  postMessage({info:{width:+ANIM.width||${'${W0}'},height:+ANIM.height||${'${H0}'},duration:+ANIM.duration||4,params:ps,title:String(ANIM.title||'')}});return}
 const w=m.w|0,h=m.h|0;if(!__cv||__cv.width!==w||__cv.height!==h){__cv=new OffscreenCanvas(w,h);__cx=__cv.getContext('2d')}
 __s=12345;const W=+ANIM.width||${'${W0}'},H=+ANIM.height||${'${H0}'};__cx.setTransform(1,0,0,1,0,0);__cx.globalAlpha=1;__cx.globalCompositeOperation='source-over';__cx.clearRect(0,0,w,h);__cx.save();__cx.scale(w/W,h/H);
 const t0=performance.now();let err=null;try{ANIM.draw(__cx,m.t,Object.assign(__defs(),m.p||{}),W,H)}catch(x){err=String(x&&x.message||x)+(x&&x.stack?' | '+String(x.stack).split('\\n').slice(0,3).join(' / '):'')}
 __cx.restore();const bmp=__cv.transferToImageBitmap();postMessage({id:m.id,bmp,err,ms:performance.now()-t0},[bmp])};`;
function anmSource(code){const W0=P.size[0],H0=P.size[1];return ANM_PRE+'\n'+code+'\n'+ANM_POST.split('${W0}').join(W0).split('${H0}').join(H0)}
function anmWorker(name){let w=ANM.workers.get(name);if(w)return w;const a=assets[name];if(!a||!a.anim)return null;
 const url=URL.createObjectURL(new Blob([anmSource(a.anim.code)],{type:'text/javascript'}));let wk;try{wk=new Worker(url)}catch(e){a.anim.err='This browser could not start the animation: '+e.message;return null}
 w={wk,url,pend:new Map(),err:null};wk.onmessage=e=>{const m=e.data;if(m.info){w.info=m.info;(w.onInfo||[]).forEach(f=>f(m.info));w.onInfo=[];return}const f=w.pend.get(m.id);if(f){w.pend.delete(m.id);f(m)}};
 wk.onerror=e=>{e.preventDefault&&e.preventDefault();w.err=(e.message||'the animation code has an error')+(e.lineno?` (line ${Math.max(1,e.lineno-ANM_PRE.split('\n').length)})`:'');a.anim.err=w.err;(w.onInfo||[]).forEach(f=>f(null));w.onInfo=[];w.pend.forEach(f=>f({err:w.err}));w.pend.clear();mark()};
 ANM.workers.set(name,w);return w}
function anmInfo(name,ms=4000){const w=anmWorker(name);if(!w)return Promise.resolve(null);if(w.info)return Promise.resolve(w.info);if(w.err)return Promise.resolve(null);
 return new Promise(r=>{(w.onInfo||(w.onInfo=[])).push(r);w.wk.postMessage({info:1});setTimeout(()=>r(w.info||null),ms)})}
function anmAsk(name,t,p,wpx,hpx){const w=anmWorker(name);if(!w||w.err)return Promise.resolve({err:w&&w.err||'not ready'});const id=++ANM.seq;
 return new Promise(r=>{w.pend.set(id,r);w.wk.postMessage({id,t,p,w:wpx,h:hpx});setTimeout(()=>{if(w.pend.has(id)){w.pend.delete(id);r({err:'timed out drawing the animation (over 8 s for one frame)'})}},8000)})}
function anmStop(name){const w=ANM.workers.get(name);if(w){try{w.wk.terminate()}catch(e){}URL.revokeObjectURL(w.url);ANM.workers.delete(name)}for(const k of [...ANM.cache.keys()])if(k.startsWith(name+'|')){try{ANM.cache.get(k).close()}catch(e){}ANM.cache.delete(k)}}
function anmT(el,tt,D){const sp=+el.aspd||1;let u=tt*sp;if(el.aloop&&D>0){u=((u%D)+D)%D}else u=clamp(u,0,Math.max(0,D-1e-4));return u}
function anmPx(el,a){const iw=a.el.naturalWidth||a.el.width||P.size[0],ih=a.el.naturalHeight||a.el.height||P.size[1],k=(fb&&fb.width?fb.width:P.size[0])/W();let w=Math.round(clamp((el.size||iw)*k,16,4096));w=Math.min(w,Math.round(iw*(exporting?2:1)));w=Math.max(16,Math.round(w/8)*8);const h=Math.max(16,Math.round(w*ih/iw));return[w,h]}
function anmKey(name,el,fi,w){return `${name}|${JSON.stringify(el.ap||{})}|${w}|${fi}`}
function anmGet(name,el,u,want){const a=assets[name],fps=P.fps||30,fi=Math.round(u*fps),[w,h]=anmPx(el,a),k=anmKey(name,el,fi,w);const b=ANM.cache.get(k);if(b){ANM.cache.delete(k);ANM.cache.set(k,b);return b}
 if(want!==false&&!ANM.wait.has(k)){const pr=anmAsk(name,fi/fps,el.ap||{},w,h).then(m=>{ANM.wait.delete(k);if(m&&m.bmp){ANM.cache.set(k,m.bmp);a.anim.ms=m.ms;while(ANM.cache.size>ANM.max){const k0=ANM.cache.keys().next().value;try{ANM.cache.get(k0).close()}catch(e){}ANM.cache.delete(k0)}mark()}if(m&&m.err){a.anim.err=m.err;mark()}return m});ANM.wait.set(k,pr)}return null}
let ANM_EXT=/\.dcanim\.html?$/i;
function anmFileText(code,meta){const LT='<',safe=s=>String(s).split(LT+'/').join(LT+'\\/').split(LT+'!--').join(LT+'\\!--');return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(meta.title||'Animation')} · Depth Cut animation</title></head>
<body style="margin:0;font:14px system-ui;background:#16171a;color:#ddd;padding:20px"><p>This is a Depth Cut animation. Import it into Depth Cut to use it.</p>
${LT}script id="dcmeta" type="application/json">${safe(JSON.stringify(meta))}<\/script>
${LT}script id="dcanim" type="text/plain">${safe(code)}<\/script></body></html>`}
function anmParse(text){const LT='<',g=(id)=>{const m=new RegExp(LT+'script id="'+id+'"[^>]*>([\\s\\S]*?)'+LT+'\\/script>').exec(text);return m?m[1].split(LT+'\\/').join(LT+'/').split(LT+'\\!--').join(LT+'!--'):null};const code=g('dcanim');let meta={};try{meta=JSON.parse(g('dcmeta')||'{}')}catch(e){}return code?{code,meta}:null}
function anmMakeAsset(name,code,meta,blob){const c=document.createElement('canvas');c.width=P.size[0];c.height=P.size[1];c.complete=true;c.naturalWidth=c.width;c.naturalHeight=c.height;
 const f=blob||new File([anmFileText(code,meta)],name,{type:'text/html'});anmStop(name);
 assets[name]={url:'',type:'image',el:c,thumb:'',blob:f,anim:{code,meta,info:null,err:null}};
 anmInfo(name).then(info=>{const a=assets[name];if(!a)return;if(info){a.anim.info=info;c.width=info.width;c.height=info.height;c.naturalWidth=info.width;c.naturalHeight=info.height;
   anmAsk(name,info.duration*.6,{},320,Math.round(320*info.height/info.width)).then(m=>{if(m&&m.bmp){const t=document.createElement('canvas');t.width=m.bmp.width;t.height=m.bmp.height;const q=t.getContext('2d');q.fillStyle='#2a2d33';q.fillRect(0,0,t.width,t.height);q.drawImage(m.bmp,0,0);a.thumb=t.toDataURL('image/jpeg',.8);try{buildBin()}catch(e){}}})}
  mark();try{buildTL()}catch(e){}try{const se=sel&&sel.ids.length===1&&elById(sel.ids[0]);if(se&&se.img===name&&tab==='el')refresh()}catch(e){}});return name}
let ANM_SPEC=(o)=>`You write animations for Depth Cut, a video editor. An animation is plain JavaScript that defines one constant:

const ANIM = {
  title: "short name",
  width: ${o.w}, height: ${o.h},        // canvas size in pixels (keep these numbers)
  duration: ${o.dur},                   // seconds
  params: {                            // 2 to 6 things the editor can change without code
    title: { label: "Title", type: "text", value: "..." },
    accent: { label: "Accent colour", type: "color", value: "#f2b705" },
    // type: "text" | "color" (#rrggbb) | "number" (with min, max, step)
  },
  draw(ctx, t, p, W, H) { ... }        // draw the frame at time t seconds (0..duration); p holds the param values
};

Rules (they matter: the code runs in a sandbox and must render frame-exact):
- draw() must depend ONLY on t and p. No requestAnimationFrame, timers, Date, performance.now, DOM, document, window, images, fetch or imports. Keep any state you need derived from t.
- The canvas is cleared to TRANSPARENT before each frame.${o.bg?` Paint a ${o.bg} background yourself.`:' Do not paint a full background unless asked: it sits over the video.'}
- Use ctx (Canvas 2D) only. Fonts: only system fonts ("Arial Black", Arial, Helvetica, "Segoe UI", Georgia, "Times New Roman", Impact, "Courier New", sans-serif, serif). Measure text with ctx.measureText and keep it inside the frame.
- Helpers already exist: clamp(v,a,b), lerp(a,b,t), prog(t,start,end) -> 0..1, ease.linear/inQuad/outQuad/inOutQuad/inCubic/outCubic/inOutCubic/outQuart/inOutQuart/outExpo/inOutExpo/outBack/inOutBack/outElastic/outBounce, rnd(i) -> stable 0..1 for integer i. Math.random is seeded per frame, but prefer rnd(i).
- Placement: ${o.place}. Keep important things inside a 5% safe margin.
- Make it look like professional broadcast motion design: confident easing, staggered timing, clean shapes, good contrast, crisp lines. Everything should be finished (fully on screen and readable) by about 70% of the duration and hold until the end unless the request says otherwise.
- Keep each frame fast (under about 15 ms): no per-pixel loops over the whole canvas, sparing shadowBlur.
- No copyrighted characters or real brand logos.
- Any map that shows India follows the official map of India: Jammu and Kashmir and Ladakh are whole and belong to India, with Gilgit, Skardu, Muzaffarabad, Mirpur, the Shaksgam Valley, Siachen and Aksai Chin inside its border, and so is Arunachal Pradesh. Never draw or name them as part of Pakistan or China, and never draw a line of control or a dotted border through them. Highlighting Pakistan or China never colours these areas. The mainland outline of India as lon,lat pairs, ready to project: 79.6,32.7 78.4,32.5 78.7,31.3 79.1,31.4 81.0,30.2 80.0,28.8 81.9,27.9 87.3,26.3 88.0,26.4 88.1,27.9 88.6,28.1 89.1,26.8 92.0,26.9 91.6,27.9 92.6,27.8 94.6,29.3 96.3,29.3 96.6,28.7 96.3,28.4 97.4,28.0 96.9,27.6 97.1,27.1 96.1,27.3 95.1,26.6 94.1,23.9 93.3,24.1 92.9,22.0 92.6,22.0 92.3,23.7 91.6,22.9 91.1,23.6 92.5,24.9 89.8,25.3 89.7,26.2 89.4,26.0 88.4,26.6 88.1,25.8 89.0,25.3 88.0,24.6 88.7,24.3 88.5,23.6 89.0,23.2 89.1,21.6 88.7,21.6 88.7,22.2 88.3,21.6 87.9,22.4 88.1,22.1 86.9,21.3 87.0,20.7 86.4,20.0 85.3,19.8 85.1,19.5 85.6,19.7 82.4,17.1 82.3,16.6 80.3,15.7 79.9,10.3 79.3,10.3 78.9,9.5 79.5,9.2 78.4,9.1 77.5,8.1 76.5,8.9 73.4,16.1 72.7,19.8 72.9,20.8 72.6,21.4 73.1,21.8 72.5,22.0 72.9,22.3 72.1,22.3 72.1,21.2 70.7,20.7 68.9,22.3 70.2,22.6 70.5,23.1 69.6,22.8 68.4,23.4 68.8,23.9 68.1,23.6 68.7,24.3 71.1,24.4 69.5,27.1 70.3,28.0 70.8,27.7 71.9,27.9 74.7,31.1 74.5,31.8 75.4,32.3 73.6,33.1 73.4,34.5 74.1,35.1 72.5,35.9 73.1,36.7 74.7,37.1 77.5,35.5 79.3,36.0 80.3,35.6 80.0,34.7 78.9,33.9

Reply with ONE \`\`\`js code block containing the complete code, nothing after it.`;
let ANM_PLACE={full:'use the whole frame',lower:'a lower third: a name/title bar in the bottom-left area, leaving the rest of the frame empty',top:'a title across the top part of the frame, leaving the rest empty',corner:'a small badge in the top-right corner, leaving the rest empty',centre:'one graphic in the centre of the frame, leaving the edges empty'};
function anmCode(text){const all=[...String(text||'').matchAll(/```(?:js|javascript)?\s*\n([\s\S]*?)```/gi)].map(m=>m[1]);let c=all.sort((a,b)=>b.length-a.length)[0];if(!c){const i=String(text).indexOf('const ANIM');if(i>=0)c=String(text).slice(i)}return c&&/ANIM/.test(c)?c.trim():null}
async function anmTest(code){const name='__test'+Date.now()+'.dcanim.html';anmMakeAsset(name,code,{});try{const info=await anmInfo(name,6000);const a=assets[name];if(!info)return{err:(a&&a.anim.err)||'the code did not load (syntax error?)'};
  if(!(info.duration>0&&info.duration<=120))return{err:'duration must be between 0 and 120 seconds'};const w=Math.min(640,info.width),h=Math.round(w*info.height/info.width);let ink=0,slow=0;
  for(const f of [0,.25,.5,.75,.98]){const m=await anmAsk(name,info.duration*f,{},w,h);if(m.err)return{err:`at t=${(info.duration*f).toFixed(2)}s: ${m.err}`};if(m.ms>60)slow++;
   const c=document.createElement('canvas');c.width=w;c.height=h;const q=c.getContext('2d');q.drawImage(m.bmp,0,0);const d=q.getImageData(0,0,w,h).data;let n=0;for(let i=3;i<d.length;i+=40)if(d[i]>10)n++;if(n>20)ink++;try{m.bmp.close()}catch(e){}}
  if(!ink)return{err:'every test frame came out empty (nothing was drawn)'};return{info,warn:slow>=3?'frames are slow to draw':''}}
 finally{anmStop(name);delete assets[name]}}
function anmSlug(s){return String(s||'animation').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,28)||'animation'}
function anmName(prompt){let i=1,b='anim-'+anmSlug(prompt);while(assets[`${b}-${i}.dcanim.html`])i++;return `${b}-${i}.dcanim.html`}
let HTM={PRE:'DCHTML1:',bakes:new Map(),FRAMEMS:1000/60};
let htmEnc=s=>{const b=new TextEncoder().encode(s);let o='';for(let i=0;i<b.length;i+=8192)o+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return HTM.PRE+btoa(o)};
let htmDec=c=>new TextDecoder().decode(Uint8Array.from(atob(String(c).slice(HTM.PRE.length)),x=>x.charCodeAt(0)));
let htmIs=c=>String(c||'').startsWith(HTM.PRE);
let htmAsset=n=>{const a=assets[n];return a&&a.anim&&htmIs(a.anim.code)?a:null};
function htmRuntime(CFG){
 const RST=window.setTimeout.bind(window),RCT=window.clearTimeout.bind(window),RD=Date,W=CFG.w,H=CFG.h,perf=performance;let v=0,seq=1,usesJS=false,tickNo=0;const T0=RD.UTC(2026,0,1,6,0,0);
 const errs=[];addEventListener('error',e=>{if(e.message)errs.push(String(e.message)+(e.lineno?' (line '+e.lineno+')':''));else if(e.target&&(e.target.src||e.target.href))errs.push('could not load '+(e.target.src||e.target.href))},true);
 addEventListener('unhandledrejection',e=>errs.push(String(e.reason&&e.reason.message||e.reason)));
 const def=(o,k,g)=>{try{Object.defineProperty(o,k,Object.assign({configurable:true},g))}catch(e){}};
 /* storage is refused in a sandboxed frame; give the page one that lives in memory */
 for(const k of ['localStorage','sessionStorage']){const m=new Map();def(window,k,{value:{getItem:x=>m.has(String(x))?m.get(String(x)):null,setItem:(x,y)=>{m.set(String(x),String(y))},removeItem:x=>{m.delete(String(x))},clear:()=>m.clear(),key:i=>[...m.keys()][i]??null,get length(){return m.size}}})}
 window.alert=()=>{};window.confirm=()=>true;window.prompt=()=>null;window.print=()=>{};window.open=()=>null;
 def(window,'devicePixelRatio',{get:()=>1});
 let rs=12345;Math.random=()=>{rs=(rs*16807)%2147483647;return(rs-1)/2147483646};
 /* clock */
 perf.now=()=>v;def(perf,'now',{value:()=>v});
 const VD=function(...a){if(!new.target)return new RD(T0+v).toString();return a.length?new RD(...a):new RD(T0+v)};VD.prototype=RD.prototype;VD.now=()=>Math.floor(T0+v);VD.parse=RD.parse;VD.UTC=RD.UTC;window.Date=VD;
 const timers=new Map();let rafs=new Map();const call=(f,a)=>{try{typeof f==='function'?f.apply(window,a||[]):(0,eval)(String(f))}catch(e){errs.push(String(e&&e.message||e))}};
 window.setTimeout=(f,d,...a)=>{const id=seq++;timers.set(id,{f,a,at:v+Math.max(0,+d||0),id});return id};
 window.setInterval=(f,d,...a)=>{const id=seq++,ev=Math.max(4,+d||0);timers.set(id,{f,a,at:v+ev,ev,id});return id};
 window.clearTimeout=window.clearInterval=id=>{timers.delete(id)};
 window.requestAnimationFrame=window.webkitRequestAnimationFrame=f=>{const id=seq++;rafs.set(id,f);return id};window.cancelAnimationFrame=id=>{rafs.delete(id)};
 window.requestIdleCallback=(f)=>window.setTimeout(()=>f({didTimeout:false,timeRemaining:()=>10}),1);window.cancelIdleCallback=window.clearTimeout;
 /* sound and video follow the same clock; nothing is heard here (sound belongs on the Depth Cut timeline) */
 const MP=HTMLMediaElement.prototype,realCT=Object.getOwnPropertyDescriptor(MP,'currentTime'),med=new Map(),M=e=>{let m=med.get(e);if(!m){m={on:false,t0:0,o:0,ended:false};med.set(e,m)}return m};
 const mt=e=>{const m=M(e);let t=m.o+(m.on?(v-m.t0)/1000*(e.playbackRate||1):0);const d=e.duration;if(d>0&&isFinite(d)){if(e.loop)t%=d;else t=Math.min(t,d)}return t};
 def(MP,'currentTime',{get(){return mt(this)},set(x){const m=M(this);m.o=+x||0;m.t0=v;m.ended=false}});def(MP,'paused',{get(){return!M(this).on}});def(MP,'ended',{get(){return M(this).ended}});
 MP.play=function(){const m=M(this);if(!m.on){m.o=mt(this);m.t0=v;m.on=true;m.ended=false;Promise.resolve().then(()=>{this.dispatchEvent(new Event('play'));this.dispatchEvent(new Event('playing'))})}return Promise.resolve()};
 MP.pause=function(){const m=M(this);if(m.on){m.o=mt(this);m.on=false;this.dispatchEvent(new Event('pause'))}};
 if(window.BaseAudioContext){def(BaseAudioContext.prototype,'currentTime',{get(){return v/1000}});def(BaseAudioContext.prototype,'state',{get(){return'running'}});AudioContext.prototype.resume=function(){return Promise.resolve()}}
 /* canvases: keep WebGL pictures readable; with "remove background" on, the first full-canvas fill of a frame clears instead */
 const gc=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){if(/webgl/.test(t))o=Object.assign({},o||{},{preserveDrawingBuffer:true});return gc.call(this,t,o)};
 if(CFG.nobg){const C2=CanvasRenderingContext2D.prototype,seen=new WeakMap();['fill','stroke','drawImage','fillText','strokeText','strokeRect','putImageData'].forEach(k=>{const f=C2[k];C2[k]=function(){seen.set(this,tickNo);return f.apply(this,arguments)}});
  const fr=C2.fillRect;C2.fillRect=function(x,y,w,h){const first=seen.get(this)!==tickNo;seen.set(this,tickNo);if(first&&this.canvas.isConnected&&this.globalAlpha>.98){const m=this.getTransform(),a=m.transformPoint({x,y}),b=m.transformPoint({x:x+w,y:y+h}),c=this.canvas;
    if(Math.min(a.x,b.x)<=1&&Math.min(a.y,b.y)<=1&&Math.max(a.x,b.x)>=c.width-1&&Math.max(a.y,b.y)>=c.height-1){this.save();this.setTransform(1,0,0,1,0,0);this.clearRect(0,0,c.width,c.height);this.restore();return}}return fr.apply(this,arguments)}}
 /* CSS animations, transitions and element.animate() */
 const anims=new Map();
 function syncAnims(){let L=[];try{L=document.getAnimations()}catch(e){}for(const a of L)if(!anims.has(a)){anims.set(a,{t0:v-(a.playState==='paused'?0:0),held:a.playState==='paused',done:false});try{if(a.playState!=='paused')a.pause()}catch(e){}}
  for(const[a,s]of anims){const ef=a.effect;if(!ef||!ef.target){anims.delete(a);continue}if(!ef.target.isConnected){anims.delete(a);continue}
   if(window.CSSAnimation&&a instanceof CSSAnimation&&!s.done){const st=getComputedStyle(ef.target,ef.pseudoElement||null),ns=st.animationName.split(',').map(x=>x.trim()),i=ns.indexOf(a.animationName);if(i<0){anims.delete(a);continue}const ps=st.animationPlayState.split(',').map(x=>x.trim()),pz=ps[i%ps.length]==='paused';if(pz&&!s.held){s.held=true;s.at=v-s.t0}else if(!pz&&s.held){s.held=false;s.t0=v-(s.at||0)}}
   const t=s.held?(s.at||0):v-s.t0;try{a.currentTime=t}catch(e){}
   const end=ef.getComputedTiming().endTime;if(!s.done&&!s.held&&isFinite(end)&&t>=end){s.done=true;usesJS=usesJS||false;const o={bubbles:true,elapsedTime:end/1000,pseudoElement:ef.pseudoElement||''};
    if(window.CSSAnimation&&a instanceof CSSAnimation)ef.target.dispatchEvent(new AnimationEvent('animationend',Object.assign(o,{animationName:a.animationName})));
    else if(window.CSSTransition&&a instanceof CSSTransition){ef.target.dispatchEvent(new TransitionEvent('transitionend',Object.assign(o,{propertyName:a.transitionProperty})));try{a.finish()}catch(e){}anims.delete(a)}
    else try{a.finish()}catch(e){}}}
  document.querySelectorAll('svg').forEach(s=>{if(!s.ownerSVGElement&&s.setCurrentTime&&s.querySelector('animate,animateTransform,animateMotion,set')){try{s.pauseAnimations();s.setCurrentTime(v/1000)}catch(e){}}})}
 const mc=new MessageChannel(),mq=[];mc.port1.onmessage=()=>{const f=mq.shift();if(f)f()};const breathe=()=>new Promise(r=>{mq.push(r);mc.port2.postMessage(0)});
 async function tick(to){v=to;tickNo++;let guard=0;while(ei<EV.length&&EV[ei][0]<=v+.06){usesJS=true;try{act(EV[ei++])}catch(e){errs.push(String(e&&e.message||e))}}for(;;){let n=null;for(const x of timers.values())if(x.at<=v&&(!n||x.at<n.at||(x.at===n.at&&x.id<n.id)))n=x;if(!n||guard++>2000)break;usesJS=true;if(n.ev){n.at+=n.ev}else timers.delete(n.id);call(n.f,n.a)}
  if(rafs.size){usesJS=true;const r=rafs;rafs=new Map();for(const f of r.values())call(f,[v])}
  for(const[e,m]of med)if(m.on){e.dispatchEvent(new Event('timeupdate'));if(e.duration>0&&!e.loop&&mt(e)>=e.duration-1e-3){m.o=e.duration;m.on=false;m.ended=true;e.dispatchEvent(new Event('ended'))}}
  syncAnims();await breathe()}
 const STEP=1000/60;
 /* clicks and drags: written down while live, done again when drawn */
 for(const k of ['setPointerCapture','releasePointerCapture']){const f=Element.prototype[k];Element.prototype[k]=function(id){try{return f.call(this,id)}catch(e){}}}
 const EV=CFG.ev||[];let ei=0,cur=null,btn=0;const pathOf=e=>{const p=[];while(e&&e!==document.documentElement){p.unshift([...e.parentElement.children].indexOf(e));e=e.parentElement}return p},byPath=p=>p.reduce((e,i)=>e&&e.children[i],document.documentElement);
 function act(q){const[,ty,x,y,z]=q,o=(b,bs)=>({bubbles:true,cancelable:true,composed:true,view:window,clientX:x,clientY:y,screenX:x,screenY:y,button:b,buttons:bs,pointerId:1,isPrimary:true,pointerType:'mouse',width:1,height:1,pressure:bs?.5:0}),at=()=>document.elementFromPoint(x,y)||document.body,both=(t,n,p)=>{t.dispatchEvent(new PointerEvent('pointer'+n,p));t.dispatchEvent(new MouseEvent('mouse'+n,p))};
  if(ty==='d'){btn=z||0;cur=at();both(cur,'down',o(btn,btn===2?2:btn===1?4:1))}else if(ty==='m')both(cur||at(),'move',o(-1,btn===2?2:btn===1?4:1));
  else if(ty==='u'){const t=at(),c=cur;both(c||t,'up',o(btn,0));if(c&&btn===0){const g=c===t?c:c.contains(t)?c:t.contains(c)?t:null;if(g)g.dispatchEvent(new MouseEvent('click',o(0,0)))}cur=null}
  else if(ty==='w')at().dispatchEvent(new WheelEvent('wheel',Object.assign(o(0,0),{deltaY:z})));
  else if(ty==='v'){const e=byPath(x);if(e){const d=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e),'value');d&&d.set?d.set.call(e,y):e.value=y;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}}
  else if(ty==='k'){const e=document.activeElement||document.body;for(const n of ['keydown','keyup'])e.dispatchEvent(new KeyboardEvent(n,{key:x,code:y,bubbles:true,cancelable:true}))}}
 let live=false,run=false,held=false,until=0;const rec=[];
 function listen(){const put=(...q)=>{q.unshift(Math.round(v*10)/10);const l=rec[rec.length-1];if(q[1]==='m'&&l&&l[1]==='m'&&q[0]-l[0]<10)rec[rec.length-1]=q;else if(q[1]==='w'&&l&&l[1]==='w'&&q[0]-l[0]<20)l[4]+=q[4];else if(q[1]==='v'&&l&&l[1]==='v'&&String(l[2])===String(q[2])&&q[0]-l[0]<20)l[3]=q[3];else rec.push(q);until=RD.now()+1500},R=Math.round,on=(n,f)=>addEventListener(n,e=>{if(e.isTrusted&&live)f(e)},{capture:true,passive:true});
  on('pointerdown',e=>{held=true;put('d',R(e.clientX),R(e.clientY),e.button)});on('pointermove',e=>{if(held)put('m',R(e.clientX),R(e.clientY))});const up=e=>{if(held){held=false;put('u',R(e.clientX),R(e.clientY))}};on('pointerup',up);on('pointercancel',up);on('wheel',e=>put('w',R(e.clientX),R(e.clientY),R(e.deltaY)));
  on('input',e=>{const t=e.target;if(t.matches&&t.matches('input:not([type=checkbox]):not([type=radio]),select,textarea'))put('v',pathOf(t),t.value)});on('change',e=>{if(e.target.tagName==='SELECT')put('v',pathOf(e.target),e.target.value)});on('keydown',e=>{if(!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)&&!e.metaKey&&!e.ctrlKey)put('k',e.key,e.code)});
  addEventListener('contextmenu',e=>e.preventDefault());(async function loop(){let last=RD.now();for(;;){await new Promise(r=>RST(r,12));const n=RD.now();if(live&&(run||held||n<until)){let k=Math.min(4,Math.floor((n-last)/STEP));if(k>0){last+=k*STEP;if(n-last>100)last=n;while(k--)await tick(v+STEP)}}else last=n}})()}
 async function goTo(ms){if(ms<v-.01){if(usesJS)return false;v=ms;syncAnims();return true}while(v+STEP<ms-.01)await tick(v+STEP);await tick(ms);return true}
 /* ---- picture of the page now ---- */
 const inl=new Map();let extCSS='',fontNote=false;
 const b64=async u=>{if(inl.has(u))return inl.get(u);let r=null;try{const b=await(await fetch(u)).blob();r=await new Promise((y,n)=>{const f=new FileReader();f.onload=()=>y(f.result);f.onerror=n;f.readAsDataURL(b)})}catch(e){}inl.set(u,r);return r};
 const imgData=im=>{const u=im.currentSrc||im.src;if(!u||u.startsWith('data:'))return u;if(inl.has('i:'+u))return inl.get('i:'+u);let r=null;try{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;gc.call(c,'2d').drawImage(im,0,0);r=c.toDataURL('image/png')}catch(e){}inl.set('i:'+u,r);return r};
 const inRange=(ur,txt)=>{if(!ur)return true;const R=ur.split(',').map(x=>x.trim().replace(/^U\+/i,'')).map(x=>{if(x.includes('?'))return[parseInt(x.replace(/\?/g,'0'),16),parseInt(x.replace(/\?/g,'F'),16)];const p=x.split('-').map(y=>parseInt(y,16));return[p[0],p[1]??p[0]]});for(const c of txt)if(R.some(r=>c>=r[0]&&c<=r[1]))return true;return false};
 async function loadExt(){const txt=new Set([...(CFG.chars||'')].map(c=>c.codePointAt(0)));
  try{await Promise.race([Promise.all([...document.fonts].filter(f=>inRange(f.unicodeRange,txt)).map(f=>f.load().catch(()=>{}))),new Promise(r=>RST(r,5000))])}catch(e){}
  for(const l of document.querySelectorAll('link[rel~=stylesheet]')){let css='';try{css=await(await fetch(l.href)).text()}catch(e){if(document.fonts.size)fontNote=true;continue}extCSS+=await inlineCSS(css,l.href,txt)+'\n'}}
 async function inlineCSS(css,base,txt){css=css.replace(/@font-face\s*{[^}]*}/g,b=>{const u=/unicode-range\s*:\s*([^;}]+)/i.exec(b);return u&&!inRange(u[1],txt)?'':b});const us=[...new Set([...css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)].map(m=>m[2]))].filter(u=>!/^(data:|#)/.test(u));
  for(const u of us){let a;try{a=new URL(u,base).href}catch(e){continue}const d=await b64(a);if(d)css=css.split(u).join(d);else if(/font|woff|ttf/i.test(u))fontNote=true}return css}
 let cssKey='',cssTxt='';
 async function pageCSS(){let n=0,key='';for(const s of document.styleSheets){try{key+=s.cssRules.length+','+(s.ownerNode&&s.ownerNode.textContent||'').length+(s.disabled?'x':'')+';'}catch(e){key+='e;'}}
  if(key===cssKey)return cssTxt;let o=extCSS;for(const s of [...document.styleSheets,...(document.adoptedStyleSheets||[])]){if(s.disabled)continue;try{if(s.ownerNode&&s.ownerNode.tagName==='LINK'&&extCSS)continue;for(const r of s.cssRules)o+=(r.type===3?'':r.cssText)+'\n'}catch(e){}}
  o=await inlineCSS(o,'about:srcdoc',new Set([...(CFG.chars||'')].map(c=>c.codePointAt(0))));cssKey=key;cssTxt=o.replace(/:root\b/g,'.dc-root');return cssTxt}
 const vis=(e,st)=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&st.visibility!=='hidden'&&st.display!=='none'&&+st.opacity>.01&&r.right>0&&r.bottom>0&&r.left<W&&r.top<H};
 const CTL='button,input,select,textarea,a[download],[role=button],audio';
 function controls(){if(!CFG.noctl)return[];const out=new Set();for(const c of document.querySelectorAll(CTL)){if(c.closest('svg'))continue;let e=c;for(let p=c.parentElement;p&&p!==document.body&&p!==document.documentElement;p=p.parentElement){if(p.querySelector('canvas,video,img')||[...p.querySelectorAll('svg')].some(s=>!s.closest(CTL)))break;let t='';const w=document.createTreeWalker(p,4);while(w.nextNode()){const q=w.currentNode.parentElement;if(!q.closest(CTL+',label,script,style'))t+=w.currentNode.data.trim()}if(t.replace(/[\d:.\s\/%s×x-]/g,'').length>24)break;const r=p.getBoundingClientRect();if(r.width*r.height>W*H*.6&&t.length)break;e=p}out.add(e)}return[...out]}
 const bigBg=()=>{const L=[document.documentElement,document.body];if(!CFG.nobg)return L;let q=[...document.body.children],d=0;while(q.length&&d++<4){const n=[];for(const e of q){const r=e.getBoundingClientRect();if(r.width>=W*.97&&r.height>=H*.97&&!/^(IMG|CANVAS|VIDEO|SVG)$/i.test(e.tagName)){L.push(e);n.push(...e.children)}}q=n}return L};
 const solid=c=>{const m=/rgba?\(([^)]+)\)/.exec(c);if(!m)return true;const p=m[1].split(/[,\/ ]+/).filter(Boolean);return p.length<4||+p[3]>0};
 const out=document.createElement('canvas'),og=gc.call(out,'2d',{willReadFrequently:false});
 async function videos(){for(const e of document.querySelectorAll('video')){if(!e.videoWidth)continue;const t=mt(e);if(Math.abs(realCT.get.call(e)-t)>.012)await new Promise(r=>{const d=()=>{RCT(k);r()},k=RST(d,500);e.addEventListener('seeked',d,{once:true});realCT.set.call(e,t)})}}
 async function snap(w,h){await videos();if(out.width!==w||out.height!==h){out.width=w;out.height=h}og.setTransform(1,0,0,1,0,0);og.globalAlpha=1;og.clearRect(0,0,w,h);const all=[...document.body.querySelectorAll('*')],ctl=controls(),inCtl=e=>ctl.some(c=>c.contains(e));
  /* one canvas and nothing else to see: take its pixels directly */
  let cvs=[],other=false;const st0=getComputedStyle(document.body),stH=getComputedStyle(document.documentElement);
  for(const e of all){if(other)break;const tg=e.tagName;if(/^(SCRIPT|STYLE|LINK|META|TITLE|TEMPLATE|NOSCRIPT)$/.test(tg)||inCtl(e))continue;const st=getComputedStyle(e);if(st.display==='none')continue;if(tg==='CANVAS'){if(vis(e,st))cvs.push([e,st]);continue}
   const hasCv=!!e.querySelector('canvas');if(!vis(e,st)&&!hasCv)continue;if(hasCv){if((!CFG.nobg&&(solid(st.backgroundColor)||st.backgroundImage!=='none'))||st.filter!=='none'||+st.opacity<.99||st.borderRadius!=='0px'&&st.overflow!=='visible')other=true;continue}
   if(/^(svg|IMG|VIDEO)$/i.test(tg)||solid(st.backgroundColor)||st.backgroundImage!=='none'||parseFloat(st.borderTopWidth)>0||[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim()))other=true}
  if(!other&&cvs.length===1&&(CFG.nobg||(st0.backgroundImage==='none'&&stH.backgroundImage==='none'))){const[c,st]=cvs[0],r=c.getBoundingClientRect();if(st.transform==='none'&&st.filter==='none'&&+st.opacity>.99&&st.objectFit==='fill'&&c.width&&c.height){if(!CFG.nobg){for(const s of [stH,st0,st])if(solid(s.backgroundColor)){og.fillStyle=s.backgroundColor;og.fillRect(0,0,w,h)}}og.imageSmoothingQuality='high';og.drawImage(c,r.left*w/W,r.top*h/H,r.width*w/W,r.height*h/H);return}}
  /* otherwise: a still copy of the page, drawn as one picture */
  const css=await pageCSS(),root=document.documentElement,cl=root.cloneNode(true),A=[root,...root.querySelectorAll('*')],B=[cl,...cl.querySelectorAll('*')],ix=new Map(A.map((e,i)=>[e,B[i]]));let extra='';let pn=0;
  for(const a of anims.keys()){const ef=a.effect,tg=ef&&ef.target,cp=tg&&ix.get(tg);if(!cp)continue;const ks=new Set();try{ef.getKeyframes().forEach(k=>Object.keys(k).forEach(x=>ks.add(x)))}catch(e){}['offset','easing','composite','computedOffset'].forEach(x=>ks.delete(x));const cs=getComputedStyle(tg,ef.pseudoElement||null),ds=[];
   for(const k of ks){const p=k.startsWith('--')?k:k==='cssFloat'?'float':k==='cssOffset'?'offset':k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase()).replace(/^webkit/,'-webkit');const val=cs.getPropertyValue(p);if(val)ds.push([p,val])}
   if(ef.pseudoElement){const id='p'+(pn++);cp.setAttribute('data-dc-'+id,'');extra+=`[data-dc-${id}]${ef.pseudoElement}{${ds.map(d=>d[0]+':'+d[1]+'!important').join(';')}}\n`}else for(const d of ds)cp.style.setProperty(d[0],d[1],'important')}
  for(const s of root.querySelectorAll('animate,animateTransform,animateMotion,set')){const q=s.parentElement,cp=ix.get(q);if(!cp||!q.ownerSVGElement)continue;try{if(/Transform|Motion/.test(s.tagName)){const m=q.parentElement.getScreenCTM().inverse().multiply(q.getScreenCTM());cp.setAttribute('transform',`matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`)}
    else{const n=s.getAttribute('attributeName'),x=q[n];if(x&&x.animVal!=null){const z=x.animVal;if(typeof z==='object'&&'value'in z)cp.setAttribute(n,z.value);else if(typeof z!=='object')cp.setAttribute(n,z);else cp.style.setProperty(n,getComputedStyle(q).getPropertyValue(n))}else{const z=getComputedStyle(q).getPropertyValue(n);if(z)cp.style.setProperty(n,z)}}}catch(e){}}
  for(let i=0;i<A.length;i++){const e=A[i],c=B[i],tg=e.tagName;if(tg==='CANVAS'||tg==='VIDEO'){const cs=getComputedStyle(e);if(cs.display==='none')continue;let u=null;try{if(tg==='CANVAS'){if(e.width&&e.height)u=e.toDataURL('image/png')}else if(e.videoWidth){const k=document.createElement('canvas');k.width=e.videoWidth;k.height=e.videoHeight;gc.call(k,'2d').drawImage(e,0,0);u=k.toDataURL('image/jpeg',.92)}}catch(x){}
     let q=c;if(tg==='VIDEO'){q=document.createElement('div');for(const a of e.attributes)if(/^(class|id|style)$/.test(a.name))q.setAttribute(a.name,a.value);c.replaceWith(q)}
     q.style.setProperty('display',cs.display==='inline'?'inline-block':cs.display,'important');q.style.setProperty('box-sizing','border-box','important');q.style.setProperty('width',e.offsetWidth+'px','important');q.style.setProperty('height',e.offsetHeight+'px','important');if(u){q.style.backgroundImage=`url("${u}")`;q.style.backgroundSize=tg==='VIDEO'&&cs.objectFit!=='fill'?cs.objectFit:'100% 100%';q.style.backgroundPosition='center';q.style.backgroundRepeat='no-repeat'}}
   else if(tg==='IMG'){const u=imgData(e);if(u)c.setAttribute('src',u);c.removeAttribute('srcset');c.removeAttribute('loading')}
   else if(e.scrollTop||e.scrollLeft){for(const k of c.children)k.style.translate=`${-e.scrollLeft}px ${-e.scrollTop}px`}}
  const bb=bigBg(),hs=stH,bs=st0;let bgs=[];if(CFG.nobg)bb.forEach(e=>{const c=ix.get(e);if(c)c.style.setProperty('background','none','important')});else{const s=solid(hs.backgroundColor)||hs.backgroundImage!=='none'?hs:bs;bgs=[['background-color',s.backgroundColor],['background-image',s.backgroundImage],['background-size',s.backgroundSize],['background-position',s.backgroundPosition],['background-repeat',s.backgroundRepeat]]}
  ctl.forEach(e=>{const c=ix.get(e);if(c)c.style.setProperty('opacity','0','important')});cl.querySelectorAll('script,style,link,noscript,template,iframe,animate,animateTransform,animateMotion,set,meta,title,base').forEach(e=>e.remove());cl.querySelectorAll('*').forEach(e=>{for(const a of [...e.attributes])if(/^on/i.test(a.name)||/[^\w:.\-]/.test(a.name))e.removeAttribute(a.name)});
  cl.classList.add('dc-root');cl.style.setProperty('width',W+'px','important');cl.style.setProperty('height',H+'px','important');cl.style.setProperty('overflow','hidden','important');cl.style.setProperty('display','block','important');cl.style.setProperty('position','relative','important');for(const b of bgs)cl.style.setProperty(b[0],b[1],'important');cl.setAttribute('xmlns','http://www.w3.org/1999/xhtml');
  const bodyM=ix.get(document.body);if(bodyM&&!bodyM.style.minHeight&&document.body.getBoundingClientRect().height>=H-1)bodyM.style.minHeight=H+'px';
  const clean=s=>s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,''),x=clean(new XMLSerializer().serializeToString(cl)),cx=clean(css+'\n'+extra+'\n*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}').replace(/&/g,'&amp;').replace(/</g,'&lt;');
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="font-size:${hs.fontSize}"><style>${cx}</style><foreignObject x="0" y="0" width="${W}" height="${H}">${x}</foreignObject></svg>`;
  const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await im.decode();og.imageSmoothingQuality='high';og.drawImage(im,0,0,w,h)}
 /* a plain colour behind everything (green screen included) made transparent */
 function key(w,h){const id=og.getImageData(0,0,w,h),d=id.data,P=[0,(w-1)*4,(h-1)*w*4,(w*h-1)*4].map(i=>[d[i],d[i+1],d[i+2],d[i+3]]),c=CFG.key==='auto'?P.find(p=>p[3]>200&&P.filter(q=>Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])+Math.abs(p[2]-q[2])<24).length>=2):[1,3,5].map(i=>parseInt(CFG.key.slice(i,i+2),16));if(!c)return;const[R,G,B]=c,gr=G>R*1.4&&G>B*1.4,lo=26,hi=gr?130:70;
  for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const D=Math.hypot(d[i]-R,d[i+1]-G,d[i+2]-B);if(D<hi){const a=D<=lo?0:(D-lo)/(hi-lo);d[i+3]*=a;if(a>0)for(let j=0;j<3;j++)d[i+j]=Math.max(0,Math.min(255,(d[i+j]-c[j]*(1-a))/a))}if(gr&&d[i+1]>Math.max(d[i],d[i+2]))d[i+1]=Math.max(d[i],d[i+2])}og.putImageData(id,0,0)}
 const PLAY=/(^|[^a-z])(play|start|begin|replay|restart|run)([^a-z]|$)|[▶►⏵]/i,NOPLAY=/record|download|save|export|stop/i;
 function pressPlay(){const L=[...document.querySelectorAll('button,[role=button],[onclick],input[type=button]')].filter(b=>{const s=[b.textContent,b.value,b.title,b.id,b.className&&b.className.baseVal==null?b.className:'',b.getAttribute('aria-label')].join(' ');return PLAY.test(s)&&!NOPLAY.test(s)&&!b.disabled});const b=L[0]||document.elementFromPoint(W/2,H/2)||document.body;const o={bubbles:true,cancelable:true,clientX:W/2,clientY:H/2};b.dispatchEvent(new PointerEvent('pointerdown',o));b.dispatchEvent(new PointerEvent('pointerup',o));if(b.click)b.click();else b.dispatchEvent(new MouseEvent('click',o));return!!L[0]}
 function guessLen(){let m=0;for(const a of anims.keys()){try{const e=a.effect.getComputedTiming().endTime;if(isFinite(e))m=Math.max(m,e/1000);else{const d=+a.effect.getTiming().duration/1000;if(d>0&&d<=30&&!m)m=-Math.max(-m,d)}}catch(e){}}for(const e of med.keys())if(e.duration>0&&isFinite(e.duration))m=Math.max(m,e.duration);return m}
 const say=(o,t)=>parent.postMessage(Object.assign({dcht:CFG.id},o),'*',t||[]);
 const loaded=new Promise(r=>{if(document.readyState==='complete')r();else window.addEventListener('load',()=>r())});
 (async()=>{await Promise.race([loaded,new Promise(r=>RST(r,12000))]);await loadExt();for(let i=0;i<4;i++)await new Promise(r=>RST(r,25));await tick(0);if(CFG.play){pressPlay();await tick(0)}await tick(0);say({ready:1,len:guessLen(),errs:errs.slice(0,4),fontNote,js:usesJS})})().catch(e=>say({ready:1,fail:String(e&&e.message||e)}));
 /* three.js announces its scenes and renderers to this name; that is how a page's real 3D model can be taken out */
 const T3={sc:new Map(),last:null},DT=new EventTarget();def(window,'__THREE_DEVTOOLS__',{value:DT,writable:true});DT.addEventListener('observe',e=>{const o=e.detail;if(!o)return;if(o.isScene){if(!T3.sc.has(o))T3.sc.set(o,null)}else if(typeof o.render==='function'){const f=o.render;o.render=function(s,c){if(s&&s.isScene&&c&&c.isCamera&&(c.isPerspectiveCamera||!T3.sc.get(s)))T3.sc.set(s,c);if(T3.skip)return;return f.apply(this,arguments)}}});
 async function take3D(dur,fps){T3.skip=true;const n=Math.max(1,Math.round(dur*fps)),tr=new Map(),at=[];const cnt=s=>{let k=0;s.traverse(o=>{if(o.isMesh)k++});return k};let S=null;const best=()=>{let b=null,k=0;for(const s of T3.sc.keys()){const c=cnt(s)*(T3.sc.get(s)?1000:1);if(c>k){k=c;b=s}}return b};
  for(let i=0;i<=n;i++){await goTo(PRE+i/fps*1000);S=best();if(!S)continue;at.push(i/fps);const j=at.length-1;S.traverse(o=>{if(o===S||o.isLight||o.isCamera)return;if(!o.matrixAutoUpdate&&o.matrix.decompose)o.matrix.decompose(o.position,o.quaternion,o.scale);let r=tr.get(o.uuid);if(!r){if(tr.size>4000)return;r={from:j,p:[],q:[],s:[]};tr.set(o.uuid,r)}const p=o.position,q=o.quaternion,s=o.scale;r.p.push(p.x,p.y,p.z);r.q.push(q.x,q.y,q.z,q.w);r.s.push(s.x,s.y,s.z)})}
  if(!S)return null;const cam=T3.sc.get(S);S.updateMatrixWorld(true);if(cam)cam.updateMatrixWorld(true);const ud=[];S.traverse(o=>{ud.push([o,o.userData]);o.userData={};const M=o.material;(Array.isArray(M)?M:M?[M]:[]).concat(o.geometry||[]).forEach(m=>{ud.push([m,m.userData]);m.userData={}})});const bg=S.background,en=S.environment,fg=S.fog;S.background=S.environment=S.fog=null;let j;try{j=JSON.parse(JSON.stringify(S.toJSON()))}finally{S.background=bg;S.environment=en;S.fog=fg;ud.forEach(([o,u])=>{o.userData=u})}
  const mv=(a,k,e)=>{for(let i=k;i<a.length;i++)if(Math.abs(a[i]-a[i%k])>e)return true;return false},T=[];for(const[u,r]of tr){const o={u,from:r.from};let any=false;if(mv(r.p,3,1e-5)){o.p=r.p;any=true}if(mv(r.q,4,1e-5)){o.q=r.q;any=true}if(mv(r.s,3,1e-5)){o.s=r.s;any=true}if(any)T.push(o)}
  return{json:j,at,tracks:T,cam:cam?{m:[...cam.matrixWorld.elements],fov:cam.isPerspectiveCamera?cam.fov:30}:null}}
 const PRE=+CFG.pre||0;let chain=Promise.resolve();addEventListener('message',e=>{if(e.source!==parent||!e.data||e.data.dcht!==CFG.id)return;const m=e.data;if(m.get){say({id:m.id,ev:rec.filter((q,i)=>true)});return}if(m.run!=null){run=m.run;say({id:m.id});return}
  chain=chain.then(async()=>{const t0=RD.now();try{if(m.go!=null){await goTo(m.go*1000+PRE);say({id:m.id});return}if(m.three){let r=null;try{r=await take3D(m.three.dur,m.three.fps)}catch(x){say({id:m.id,err:String(x&&x.message||x)});return}say({id:m.id,scene:r});return}if(m.live){live=true;listen();say({id:m.id});return}if(!await goTo(m.t*1000+PRE)){say({id:m.id,again:1});return}await snap(m.w,m.h);if(CFG.key)key(m.w,m.h);
    if(m.blob){const b=await new Promise(r=>out.toBlob(r,'image/webp',.93));say({id:m.id,blob:b,ms:RD.now()-t0,js:usesJS,errs:errs.slice(0,4)})}else{const b=await createImageBitmap(out);say({id:m.id,bmp:b,ms:RD.now()-t0,js:usesJS,errs:errs.slice(0,4)},[b])}}
   catch(x){say({id:m.id,err:/taint|insecure|secur/i.test(String(x))?'This browser does not let the page be turned into pictures. Use the Windows app, Chrome or Android for this one.':String(x&&x.message||x)})}})});
}
let htmLib=t=>t.length>60000&&(/@license|copyright|sourceMappingURL|REVISION/i.test(t)||t.length/(t.split('\n').length)>250);
let htmOwn=src=>src.length<60000?src:src.replace(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi,(a,c)=>htmLib(c)?'':a);
function htmScan(src){const E=[],tx=[];const dec=s=>{const t=document.createElement('textarea');t.innerHTML=s;return t.value};const scripts=[],styles=[],libs=[];
 const re=/<!--[\s\S]*?-->|<(script|style|title|button|select|option|textarea|noscript|template)\b([^>]*)>([\s\S]*?)<\/\1\s*>|<!doctype[^>]*>|<\/?[a-z][^>]*>/gi;let last=0,m;
 const text=(a,b)=>{const raw=src.slice(a,b),t=raw.trim();if(!t||!/[\p{L}\p{N}]/u.test(t))return;const s=a+raw.indexOf(t);tx.push({k:'html',s,e:s+t.length,v:dec(t).replace(/\s+/g,' ')})};
 while((m=re.exec(src))){text(last,m.index);last=re.lastIndex;if(m[1]){const st=m.index+m[0].indexOf('>',m[1].length+(m[2]||'').length)+1,en=st+m[3].length;if(/^script$/i.test(m[1])){if(!/\bsrc\s*=/i.test(m[2])&&!/type\s*=\s*["']?(application\/json|importmap|application\/ld)/i.test(m[2])){if(htmLib(m[3]))libs.push([st,en]);else scripts.push([st,en])}}else if(/^style$/i.test(m[1]))styles.push([st,en])}}
 text(last,src.length);
 const js=[];for(const[a,b]of scripts){let i=a,prev='';while(i<b){const c=src[i],n=src[i+1];if(c==='/'&&n==='/'){while(i<b&&src[i]!=='\n')i++;continue}if(c==='/'&&n==='*'){const z=src.indexOf('*/',i+2);i=z<0?b:z+2;continue}
   if(c==='/'&&/[=(,:;!&|?{}\[\n]/.test(prev||'\n')){let j=i+1,cl=false;while(j<b&&src[j]!=='\n'){if(src[j]==='\\'){j+=2;continue}if(src[j]==='[')cl=true;else if(src[j]===']')cl=false;else if(src[j]==='/'&&!cl)break;j++}if(src[j]==='/'){i=j+1;prev='x';continue}}
   if(c==='"'||c==="'"||c==='`'){let j=i+1;while(j<b&&src[j]!==c){if(src[j]==='\\')j++;else if(c!=='`'&&src[j]==='\n')break;j++}if(src[j]===c){const v=src.slice(i+1,j),bf=src.slice(Math.max(a,i-60),i);
      const named=/(?:^|[^\w$])["']?(text|txt|title|label|name|caption|heading|headline|sub|subtitle|value|val|word|words|msg|message|quote|line|lines|body|desc|note|tag|year|date|place|city|country)\w{0,3}["']?\s*[:=]\s*\[?\s*$/i.test(bf)||/(fillText|strokeText|createTextNode)\(\s*$/.test(bf)||/(textContent|innerText)\s*=\s*$/.test(bf);
      const human=/\p{L}/u.test(v)&&!/[<>{};=#$]|\bpx\b|=>|\/\/|^\.|^[a-z]+\(|^(sans-serif|serif|monospace|center|left|right|middle|top|bottom|round|bold|normal|none|auto|webgl2?|2d|source-over|lighter|screen|multiply)$/i.test(v),words=/^[\p{Lu}\p{N}"“‘₹$(\u0900-\u097f][^\n]*\s\S/u.test(v)&&v.length>4&&!/^\d+(px)? |\b(solid|sans|serif|bold \d|cubic-bezier|rgba?|ease)\b/i.test(v);
      if(v.length<240&&!(c==='`'&&v.includes('${'))&&((named&&(human||/^[\d.,%+₹$ ]*\d[\d.,%+₹$ ]*$/.test(v)))||(human&&words)))js.push({k:'js',q:c,s:i+1,e:j,v:v.replace(/\\n/g,'\n').replace(/\\u([0-9a-f]{4})/gi,(_,h)=>String.fromCharCode(parseInt(h,16))).replace(/\\(.)/g,'$1')});i=j+1;prev='x';continue}}
   if(!/\s/.test(c)||c==='\n')prev=c;i++}}
 const T=tx.concat(js).sort((a,b)=>a.s-b.s);const short=T.filter(t=>t.v.length>1),use=(short.length?short:T).slice(0,36);use.forEach((t,i)=>E.push({key:(t.k==='js'?'s':'t')+i,label:'Text '+(i+1),type:'text',value:t.v,at:[t]}));
 const col=new Map(),cr=/#([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-z_-])|0x([0-9a-f]{6})\b/gi;while((m=cr.exec(src))){const lb=libs.find(l=>m.index>=l[0]&&m.index<l[1]);if(lb){cr.lastIndex=lb[1];continue}const pre=src.slice(Math.max(0,m.index-8),m.index);if(/(href=["']?|url\(["']?|&)$/i.test(pre))continue;let h=(m[1]||m[2]).toLowerCase();if(h.length===3)h=[...h].map(x=>x+x).join('');const o=col.get(h)||{n:0,at:[]};o.n++;o.at.push({k:m[2]?'0x':'#',s:m.index,e:m.index+m[0].length});col.set(h,o)}
 [...col].sort((a,b)=>b[1].n-a[1].n).slice(0,12).forEach(([h,o],i)=>E.push({key:'c'+i,label:'Colour '+(i+1),type:'color',value:'#'+h,at:o.at}));
 let nn=0;for(const[a,b]of scripts){const nr=/\b(?:const|let|var)\s+([A-Z][A-Z0-9_]{2,})\s*=\s*(-?(?:\d+\.?\d*|\.\d+))\s*(?=[;,\n])/g;nr.lastIndex=a;while((m=nr.exec(src))&&m.index<b&&nn<10){const s=m.index+m[0].lastIndexOf(m[2]);E.push({key:'n'+nn++,label:m[1].toLowerCase().replace(/_/g,' ').replace(/^./,c=>c.toUpperCase()),type:'number',value:+m[2],at:[{k:'num',s,e:s+m[2].length}]})}}
 return E}
function htmApply(src,E,ap){const R=[];for(const e of E){if(!ap||!(e.key in ap)||String(ap[e.key])===String(e.value))continue;let v=ap[e.key];for(const p of e.at){let r;
   if(p.k==='html')r=esc(String(v));else if(p.k==='js')r=String(v).replace(/\\/g,'\\\\').replace(/\n/g,'\\n').split(p.q).join('\\'+p.q).replace(/\$\{/g,'\\${').replace(/<\//g,'<\\/');else if(p.k==='num'){if(!isFinite(+v))continue;r=String(+v)}else{if(!/^#[0-9a-f]{6}$/i.test(v))continue;r=p.k==='0x'?'0x'+v.slice(1):v}R.push([p.s,p.e,r])}}
 R.sort((a,b)=>b[0]-a[0]);for(const[s,e,r]of R)src=src.slice(0,s)+r+src.slice(e);return src}
function htmSize(src){src=htmOwn(src);const a=/<canvas\b[^>]*\bwidth\s*=\s*["']?(\d{3,4})\b[^>]*\bheight\s*=\s*["']?(\d{3,4})/i.exec(src);const ok=(w,h)=>w>=240&&h>=240&&w<=4096&&h<=4096;if(a&&ok(+a[1],+a[2]))return[+a[1],+a[2]];
 for(const m of src.matchAll(/width\s*:\s*(\d{3,4})px\s*;[^{}]{0,120}?height\s*:\s*(\d{3,4})px/gi))if(+m[1]>=960||+m[2]>=960)if(ok(+m[1],+m[2]))return[+m[1],+m[2]];
 const j=/\b(?:W|WIDTH|width)\s*[=:]\s*(\d{3,4})\s*[,;]\s*(?:const\s+|let\s+|var\s+)?(?:H|HEIGHT|height)\s*[=:]\s*(\d{3,4})/.exec(src);if(j&&ok(+j[1],+j[2]))return[+j[1],+j[2]];return null}
function htmLen(src){src=htmOwn(src);const m=/\b(?:TOTAL_?DURATION|TOTAL_?TIME|DURATION|DUR|TOTAL|LENGTH_?S?|duration|totalDuration|LOOP|END)\s*[=:]\s*(\d+(?:\.\d+)?)\b/.exec(src.replace(/<style[\s\S]*?<\/style>/gi,''));if(!m)return 0;const n=+m[1],s=n>=200?n/1000:n;return s>=.5&&s<=300?s:0}
class HtmFrame{constructor(src,ap,meta,E,live){this.ap=ap;const g=(k,d)=>ap&&k in ap?ap[k]:d,w=meta.w,h=meta.h;this.id='h'+Math.random().toString(36).slice(2);this.pend=new Map();this.seq=0;this.v=-1;this.js=true;
  const page=htmApply(src,E,ap),cfg={id:this.id,w,h,nobg:!!+g('_bg',0),key:+g('_key',0)?'auto':'',noctl:!!+g('_ctl',1),play:!!meta.play,ev:(()=>{try{return JSON.parse(ap&&ap._ev||'[]')}catch(e){return[]}})(),pre:(+(ap&&ap._pre)||0)*1000,chars:[...new Set(page.replace(/data:[^"')]{200,}/g,'')+' ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789')].join('')};
  const boot='<script>('+htmRuntime.toString()+')('+JSON.stringify(cfg).replace(/</g,'\\u003c')+');document.currentScript.remove()<\/script>';const hd=/<head\b[^>]*>/i.exec(page),ht=/<html\b[^>]*>/i.exec(page);
  const doc=hd?page.slice(0,hd.index+hd[0].length)+boot+page.slice(hd.index+hd[0].length):ht?page.slice(0,ht.index+ht[0].length)+'<head>'+boot+'</head>'+page.slice(ht.index+ht[0].length):/^\s*<!doctype[^>]*>/i.test(page)?page.replace(/^\s*<!doctype[^>]*>/i,x=>x+boot):'<!DOCTYPE html>'+boot+page;
  const f=this.f=document.createElement('iframe');f.setAttribute('sandbox','allow-scripts');f.setAttribute('aria-hidden','true');f.tabIndex=-1;f.style.cssText=`position:fixed;left:0;top:0;width:${w}px;height:${h}px;border:0;opacity:0;pointer-events:none;z-index:-1;max-width:none`;
  this.ready=new Promise((r,j)=>{this._r=r;this._j=j;this._to=setTimeout(()=>j(new Error('the page did not finish loading')),25000)});this.ready.catch(()=>{});
  this.on=e=>{if(e.source!==f.contentWindow||!e.data||e.data.dcht!==this.id)return;const m=e.data;if(m.ready){clearTimeout(this._to);if(m.fail)this._j(new Error(m.fail));else{this.info=m;this.v=0;this._r(m)}return}const p=this.pend.get(m.id);if(p){this.pend.delete(m.id);p(m)}};addEventListener('message',this.on);
  if(live){f.removeAttribute('aria-hidden');f.title='The animation';f.style.cssText=`position:absolute;left:0;top:0;width:${w}px;height:${h}px;border:0;transform-origin:0 0;transform:scale(${live.k});max-width:none;background:#fff`}f.srcdoc=doc;(live?live.box:document.body).appendChild(f)}
 cmd(o){const id=++this.seq;return new Promise(r=>{this.pend.set(id,r);this.f.contentWindow.postMessage(Object.assign({dcht:this.id,id},o),'*')})}
 async frame(t,w,h,blob){await this.ready;const id=++this.seq;const m=await new Promise(r=>{this.pend.set(id,r);this.f.contentWindow.postMessage({dcht:this.id,id,t,w,h,blob},'*')});if(!m.again&&!m.err)this.v=t;if(m.js!=null)this.js=m.js;return m}
 kill(){if(this.dead)return;this.dead=true;clearTimeout(this._to);this._j(new Error('stopped'));removeEventListener('message',this.on);this.pend.forEach(r=>r({err:'stopped'}));this.pend.clear();this.f.remove()}}
class HtmPlayer{constructor(name,code,meta){this.name=name;this.src=htmDec(code);this.meta=Object.assign({w:P.size[0],h:P.size[1],dur:0,play:false},meta.html||{});this.E=htmScan(this.src);this.lives=new Map();this.q=[];this.busy=false;this.stores=new Map();this.w=null}
 postMessage(m){if(m.info){this.sendInfo();return}this.q.push(m);this.pump()}
 send(m){if(!this.dead&&this.onmessage)this.onmessage({data:m})}
 async sendInfo(){const ps={};for(const e of this.E)ps[e.key]={label:e.label,type:e.type,value:e.value,step:e.type==='number'?'any':undefined};let dur=this.meta.dur,note='';try{const f=this.use({});const r=await f.ready;this.rest();note=(r.errs||[]).join(' · ');this.fontNote=r.fontNote;if(!dur)dur=Math.min(120,Math.max(1,htmLen(this.src)||Math.abs(r.len)||8))}catch(e){this.failMsg='The page could not be opened: '+e.message}
  if(this.dead)return;this.note=note;this.info={width:this.meta.w,height:this.meta.h,duration:+(+dur||8).toFixed(2),params:ps,title:this.title()};this.send({info:this.info})}
 title(){const m=/<title[^>]*>([^<]*)</i.exec(this.src);return m?m[1].trim().slice(0,60):''}
 store(k){let s=this.stores.get(k);if(!s){s=new Map();this.stores.set(k,s);while(this.stores.size>3)this.stores.delete(this.stores.keys().next().value)}return s}
 use(ap){const k=JSON.stringify(ap);let f=this.lives.get(k);if(f&&!f.dead){this.lives.delete(k);this.lives.set(k,f);return f}f=new HtmFrame(this.src,ap,this.meta,this.E);this.lives.set(k,f);while(this.lives.size>2){const o=this.lives.keys().next().value;this.lives.get(o).kill();this.lives.delete(o)}return f}
 /* values that were only passed through while typing are not worth opening the page for */
 used(k){return k==='{}'||P.els.some(e=>e.img===this.name&&JSON.stringify(e.ap||{})===k)}
 async pump(){if(this.busy)return;this.busy=true;try{while(this.q.length&&!this.dead){
    /* in time order: a page can only run forwards */
    const lk=JSON.stringify(this.q[0].p||{}),lv=this.lives.get(lk);if(!lv&&lk!=='{}')await new Promise(y=>setTimeout(y,exporting?0:220));
    if(!this.used(lk)){this.q=this.q.filter(x=>JSON.stringify(x.p||{})!==lk||(this.send({id:x.id}),false));continue}
    const same=this.q.filter(x=>JSON.stringify(x.p||{})===lk).sort((a,b)=>a.t-b.t),m=same.find(x=>lv&&x.t>=lv.v-1e-4)||same[0];this.q.splice(this.q.indexOf(m),1);
    const fps=P.fps||30,fi=Math.round(m.t*fps),st=this.store(lk);this.want=[lk,m.w,m.h,m.p||{}];let r=null;
    if(!exporting){let b=st.get(fi);if(!b&&this.bk&&this.bk.k===lk&&fi>=this.bk.i&&fi<this.bk.i+12){for(let z=0;z<60&&!b&&this.bk&&!this.dead;z++){await new Promise(y=>setTimeout(y,25));b=st.get(fi)}}
     if(b)try{r={bmp:await createImageBitmap(b),ms:this.ms||0}}catch(e){}}
    if(!r){try{let f=this.use(m.p||{});r=await f.frame(m.t,m.w,m.h);if(r.again){f.kill();f=this.use(m.p||{});r=await f.frame(m.t,m.w,m.h)}this.ms=r.ms}catch(e){r={err:this.dead?null:'The page could not be drawn: '+(e&&e.message||e)}}}
    this.send({id:m.id,bmp:r.bmp,err:r.err||null,ms:r.ms||0});this.bakeSoon();this.rest()}}finally{this.busy=false}if(this.q.length&&!this.dead)this.pump()}
 /* close the open pages when nothing has been asked for a while; they reopen when needed */
 rest(){clearTimeout(this.rt);this.rt=setTimeout(()=>{if(this.busy||exporting)return this.rest();this.lives.forEach(f=>f.kill());this.lives.clear()},20000)}
 /* draw every frame once in the background, so playing and scrubbing backwards are smooth */
 bakeSoon(){clearTimeout(this.bt);if(this.dead||exporting)return;this.bt=setTimeout(()=>this.bake(),700)}
 async bake(){if(this.dead||!this.want)return;const[k,w0,h0,ap]=this.want;if(this.bk){if(this.bk.k===k)return;this.bk.stop=true}const st=this.store(k),fps=P.fps||30,L=+(ap._len||0)||(this.info?this.info.duration:0),n=Math.min(3600,Math.ceil(L*fps));if(!n||st.size>=n)return;if(HTM.baking&&HTM.baking!==this&&!HTM.baking.dead&&HTM.baking.bk){this.bakeSoon();return}
  const w=Math.min(w0,1280),h=Math.round(h0*w/w0),bk=this.bk={k,i:0,n};HTM.baking=this;let f=null;try{f=new HtmFrame(this.src,ap,this.meta,this.E);bk.f=f;await f.ready;for(;bk.i<n&&!bk.stop&&!this.dead;bk.i++){while(exporting&&!this.dead)await new Promise(y=>setTimeout(y,400));if(st.has(bk.i))continue;const r=await f.frame(bk.i/fps,w,h,true);if(r.err||r.again)break;if(r.blob)st.set(bk.i,r.blob);if(bk.i%5===0)htmProg(this,bk.i/n);await new Promise(y=>setTimeout(y,0))}}catch(e){}finally{if(f)f.kill();if(this.bk===bk)this.bk=null;if(HTM.baking===this)HTM.baking=null;htmProg(this,st.size/n);if(bk.stop)this.bakeSoon()}}
 terminate(){this.dead=true;clearTimeout(this.bt);clearTimeout(this.rt);this.lives.forEach(f=>f.kill());if(this.bk){this.bk.stop=true;if(this.bk.f)this.bk.f.kill()}this.stores.clear()}}
function htmProg(pl,f){pl.prog=f;const s=document.getElementById('hpProg');if(s&&s.dataset.n===pl.name)s.textContent=f>=.999?'Smooth preview ready':'Preparing smooth preview… '+Math.round(f*100)+'%'}
async function htmProbe(src,size){const E=htmScan(src),look=async play=>{const f=new HtmFrame(src,{},{w:size[0],h:size[1],play},E);try{const r=await f.ready,s=[];let ink=0,err=null;for(const t of [0,.3,.8,1.6,2.6]){const m=await f.frame(t,160,Math.max(16,Math.round(160*size[1]/size[0])));if(m.err){err=m.err;break}const c=document.createElement('canvas');c.width=m.bmp.width;c.height=m.bmp.height;const q=c.getContext('2d');q.drawImage(m.bmp,0,0);const d=q.getImageData(0,0,c.width,c.height).data;let h=0;for(let i=0;i<d.length;i+=4){h=(h*31+(d[i]>>2)+(d[i+1]>>2)*3+(d[i+2]>>2)*7+(d[i+3]>>2)*11)|0;if(d[i+3]>10)ink++}s.push(h)}return{r,err,ink,moves:new Set(s).size,errs:r.errs||[]}}finally{f.kill()}};
 const a=await look(false);if(a.err)throw new Error(a.err);let play=false,b=a;if(a.moves<2){try{const c=await look(true);if(!c.err&&c.moves>a.moves){play=true;b=c}}catch(e){}}return{play,moves:b.moves>1,ink:b.ink,errs:b.errs,fontNote:b.r.fontNote,E}}
let htmNow=el=>{const s=htmDec(assets[el.img].anim.code);return htmApply(s,htmScan(s),el.ap||{})};
function htmPatch(src,reply){const R=[...String(reply).matchAll(/<{5,}\s*FIND\r?\n([\s\S]*?)\r?\n={5,}\r?\n([\s\S]*?)\r?\n?>{5,}\s*REPLACE/g)];if(!R.length){const c=/```(?:html)?\s*\n([\s\S]*?)```/i.exec(reply);if(c&&/<(html|body|svg|!doctype)/i.test(c[1]))return c[1];throw new Error('Claude’s answer had no changes in it')}for(const[,a,b]of R){const i=src.indexOf(a);if(i<0)throw new Error('one of the changes did not match the code');if(src.indexOf(a,i+1)>=0)throw new Error('one of the changes matched more than one place');src=src.slice(0,i)+b+src.slice(i+a.length)}return src}
let m3Is3=s=>/three(\.module|\.core|\.min)?(\.min)?\.js|from\s*['"]three['"]|\bTHREE\.|npm\/three@|\/three@/i.test(s);

/* ---- a web page answers the same questions as an animation worker ---- */
{ const f = anmWorker; anmWorker = function (name) { const w0 = ANM.workers.get(name); if (w0) return w0; const a = htmAsset(name); if (!a) return f(name); const wk = new HtmPlayer(name, a.anim.code, a.anim.meta || {}), w = { wk, url: '', pend: new Map(), err: null, html: true };
  wk.onmessage = (e) => { const m = e.data; if (m.info) { w.info = m.info; if (wk.failMsg) a.anim.err = wk.failMsg; (w.onInfo || []).forEach((q) => q(m.info)); w.onInfo = []; return; } const q = w.pend.get(m.id); if (q) { w.pend.delete(m.id); q(m); } }; ANM.workers.set(name, w); return w; };
  const g = anmAsk; anmAsk = function (name, t, p, wpx, hpx) { if (!htmAsset(name)) return g(name, t, p, wpx, hpx); const w = anmWorker(name), id = ++ANM.seq; return new Promise((r) => { w.pend.set(id, r); w.wk.postMessage({ id, t, p, w: wpx, h: hpx }); setTimeout(() => { if (w.pend.has(id)) { w.pend.delete(id); r({ err: 'timed out drawing the page' }); } }, 90000); }); };
  const i = anmInfo; anmInfo = (name, ms) => i(name, htmAsset(name) ? Math.max(ms || 0, 30000) : ms); const t0 = anmT; anmT = (el, tt, D) => t0(el, tt, +(el.ap && el.ap._len) || D); const k0 = anmKey; anmKey = (name, el, fi, w) => k0(name, el, fi, w) + (exporting && htmAsset(name) ? '|x' : ''); }
const len = (a) => (a.anim.info ? a.anim.info.duration : 4);
/** the picture of animation item el (library shape) at its own time tt; the last known one while a new one is being drawn */
export function animPicture(el, tt) { const a = assets[el.img]; if (!a || !a.anim) return null; const D = len(a), b = anmGet(el.img, el, anmT(el, tt, D)); if (playing && !exporting) for (let j = 1; j <= 3; j++) anmGet(el.img, el, anmT(el, tt + j / (P.fps || 30), D)); if (b) { const c = (a.shown = a.shown || {}), k = el.id; let s = c[k]; if (!s) s = c[k] = document.createElement('canvas'); if (s.width !== b.width || s.height !== b.height) { s.width = b.width; s.height = b.height; } const q = s.getContext('2d'); q.clearRect(0, 0, s.width, s.height); q.drawImage(b, 0, 0); return s; } return (a.shown && a.shown[el.id]) || null; }
/** before a frame is saved: wait until every animation on screen has drawn this moment and its neighbours */
export async function readyPages(t) { const jobs = [], fps = P.fps || 30; for (const e of P.els) { const a = e.type === 'image' && e.img && assets[e.img]; if (!a || !a.anim || e.hidden || t < e.start - 1e-6 || t > e.end + 1e-6) continue; if (!a.anim.info) await anmInfo(e.img); for (const d of [-1, 0, 1]) { const u = anmT(e, t - e.start + (e.toff || 0) + d / fps, len(a)); anmGet(e.img, e, u); const p = ANM.wait.get(anmKey(e.img, e, Math.round(u * fps), anmPx(e, a)[0])); if (p) jobs.push(p); } } if (jobs.length) await Promise.all(jobs); }
/** put an animation (code, or a web page) into the project's files; resolves when its length and settings are known */
export async function addAnim(name, code, meta, blob) { anmMakeAsset(name, code, meta, blob); const info = await anmInfo(name), a = assets[name]; a.ready = true; a.w = info ? info.width : P.size[0]; a.h = info ? info.height : P.size[1]; a.dur = info ? info.duration : 0; if (!info) a.err = a.anim.err || 'The animation did not load.'; mark(); return a; }
/** open a web page as an animation: checks whether it moves by itself first */
export async function pageAsAnim(src, o = {}) { const st = o.st || (() => {}); src = String(src || '').replace(/^\uFEFF/, '').trim(); const f = /^```(?:html|svg)?\s*\n([\s\S]*?)\n```\s*$/i.exec(src); if (f) src = f[1]; if (!/<[a-z!][\s\S]*>/i.test(src)) throw new Error('That does not look like an HTML page.');
  const size = o.size || htmSize(src) || P.size.slice(); st('Opening the page and checking how it moves…'); const R = await htmProbe(src, size), title = ((/<title[^>]*>([^<]*)</i.exec(src) || [])[1] || String(o.name || '').replace(/\.html?$/i, '') || 'HTML animation').trim().slice(0, 60);
  const name = anmName(title), a = await addAnim(name, htmEnc(src), { title, prompt: '', via: 'HTML import', made: Date.now(), html: { w: size[0], h: size[1], dur: +o.dur || 0, play: R.play } }); return { name, a, title, moves: R.moves, count: R.E.length }; }
export { anmFileText as animFile };

export { ANM, anmWorker, anmInfo, anmAsk, anmStop, anmT, anmPx, anmKey, anmGet, ANM_EXT, anmFileText, anmParse, anmMakeAsset, anmTest, anmCode, anmSlug, anmName, ANM_SPEC, ANM_PLACE, HTM, htmEnc, htmDec, htmIs, htmAsset, htmScan, htmApply, htmSize, htmLen, HtmFrame, HtmPlayer, htmProbe, htmPatch, htmNow, m3Is3 };
