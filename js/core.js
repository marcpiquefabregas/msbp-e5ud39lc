/* Shared shell: navigation, footer, reveal-on-scroll, KaTeX, plotting and integration helpers */
(function(){
const PAGES=[
 ['index.html','Home'],
 ['emergence.html','Emergence'],
 ['patterns.html','Patterns'],
 ['neuron.html','Neuron'],
 ['circuits.html','Circuits'],
 ['connectome.html','Worm'],
 ['tractography.html','Human brain'],
 ['networks.html','Networks'],
 ['disease.html','Disease'],
 ['lesions.html','Lesions'],
 ['mathlab.html','Math Lab'],
 ['poster.html','Poster']];
const here=(location.pathname.split('/').pop()||'index.html');
const LOGO='<svg width="26" height="26" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="13" fill="none" stroke="var(--ink)" stroke-width="1.5"/><path d="M9 11 20 9 21 20 10 20Z M9 11 21 20" fill="none" stroke="var(--mute)" stroke-width="1"/><circle cx="9" cy="11" r="2.4" fill="var(--au)"/><circle cx="20" cy="9" r="2" fill="var(--cy)"/><circle cx="21" cy="20" r="2.4" fill="var(--pk)"/><circle cx="10" cy="20" r="1.8" fill="var(--cy)"/></svg>';
const top=document.createElement('header');top.className='top';
const PK=Object.keys(window.PALETTES||{});
const sw=k=>{const v=PALETTES[k].v;return `<span class="sw" aria-hidden="true">${[v.bg,v.cy,v.au,v.pk,v.ink].map(c=>`<i style="background:${c}"></i>`).join('')}</span>`};
top.innerHTML=`<div class="wrap"><a class="brand" href="index.html">${LOGO}<span>Multi-Scale Brain Physics</span></a><nav id="nav" aria-label="Chapters">${PAGES.slice(1).map(([h,t])=>`<a href="${h}"${h===here?' aria-current="page"':''}>${t}</a>`).join('')}</nav>
<div class="pal"><button type="button" id="palb" aria-haspopup="true" aria-expanded="false" aria-label="Colour palette"><span class="dots" aria-hidden="true"><i style="background:var(--cy)"></i><i style="background:var(--au)"></i><i style="background:var(--pk)"></i></span><span>Palette</span></button><ul role="menu" aria-label="Colour palette">${PK.map(k=>`<li><button type="button" role="menuitemradio" data-pal="${k}" aria-checked="${document.documentElement.dataset.palette===k}">${sw(k)}${PALETTES[k].label}</button></li>`).join('')}</ul></div>
<button id="menu" type="button" aria-expanded="false" aria-controls="nav" aria-label="Menu"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 4.5h14M2 9h14M2 13.5h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span>Menu</span></button></div><div class="prog"></div>`;
document.body.prepend(top);
const nav=top.querySelector('nav'),mb=top.querySelector('#menu');
mb.addEventListener('click',()=>{const o=nav.classList.toggle('open');mb.setAttribute('aria-expanded',o)});
const pal=top.querySelector('.pal'),pb=top.querySelector('#palb');
pb.addEventListener('click',e=>{e.stopPropagation();const o=pal.classList.toggle('open');pb.setAttribute('aria-expanded',o)});
pal.querySelector('ul').addEventListener('click',e=>{const b=e.target.closest('[data-pal]');if(!b)return;setPalette(b.dataset.pal);pal.querySelectorAll('[data-pal]').forEach(x=>x.setAttribute('aria-checked',x===b));pal.classList.remove('open');pb.setAttribute('aria-expanded','false')});
document.addEventListener('click',e=>{if(!pal.contains(e.target)){pal.classList.remove('open');pb.setAttribute('aria-expanded','false')}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pal.classList.contains('open')){pal.classList.remove('open');pb.setAttribute('aria-expanded','false');pb.focus()}});
const i=PAGES.findIndex(p=>p[0]===here);
const foot=document.createElement('footer');foot.className='foot';
const prev=i>0?PAGES[i-1]:null,next=i>=0&&i<PAGES.length-1?PAGES[i+1]:null;
foot.innerHTML=`<div class="wrap"><div class="next">${prev?`<a href="${prev[0]}"><span>← Previous</span><b>${prev[1]}</b></a>`:''}${next?`<a class="r" href="${next[0]}"><span>Next →</span><b>${next[1]}</b></a>`:''}</div>
<p class="small">Marc Piqué Fàbregas · <a href="https://www.linkedin.com/in/marc-piqu%C3%A9-f%C3%A0bregas-77563028b">LinkedIn</a> · NanoBioMedicine2026, Barcelona. Every simulation on this site runs live in your browser from the equations shown. Data sources and licences are listed on each page and under <a href="poster.html#references">References</a>.</p></div>`;
document.body.append(foot);
const bar=top.querySelector('.prog');
addEventListener('scroll',()=>{const h=document.documentElement;bar.style.width=(100*h.scrollTop/Math.max(1,h.scrollHeight-h.clientHeight))+'%'},{passive:true});
const ro=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){e.target.classList.add('in');ro.unobserve(e.target)}},{rootMargin:'0px 0px -8% 0px'});
for(const el of document.querySelectorAll('.reveal'))ro.observe(el);
addEventListener('load',()=>{if(window.renderMathInElement)renderMathInElement(document.body,{delimiters:[{left:'$$',right:'$$',display:true},{left:'\\(',right:'\\)',display:false}],throwOnError:false});fitEq();document.fonts&&document.fonts.ready.then(fitEq);setTimeout(fitEq,1200)});
/* narrow screens: shrink display equations that are wider than their column (down to 64%), scroll only beyond that */
function fitEq(){for(const d of document.querySelectorAll('.katex-display')){const k=d.querySelector('.katex');if(!k)continue;k.style.fontSize='';
  const cw=d.clientWidth;if(!cw)continue;const sw=k.scrollWidth;if(sw>cw+1)k.style.fontSize=Math.max(.64,cw/sw*.99)*1.21+'em'}}
let fq=0;addEventListener('resize',()=>{clearTimeout(fq);fq=setTimeout(fitEq,150)});
document.addEventListener('toggle',e=>{if(e.target.tagName==='DETAILS'&&e.target.open)fitEq()},true);
})();

/* ---------- helpers (global namespace M) ---------- */
const M={};
M.css=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const _v=n=>getComputedStyle(document.documentElement).getPropertyValue('--'+n).trim();
/* plot colours follow the active palette: read at draw time */
M.C={};for(const [k,n] of [['bg','stage'],['stage','stage'],['grid','grid'],['axis','axis'],['ink','ink'],['mute','mute'],['cy','cy'],['au','au'],['pk','pk'],['gr','gr'],['vi','vi'],['line','line'],['page','bg']])Object.defineProperty(M.C,k,{get:()=>_v(n)});
M.rgb=n=>{const h=_v(n).replace('#','');const f=h.length===3?h.split('').map(c=>c+c).join(''):h;return [0,2,4].map(i=>parseInt(f.slice(i,i+2),16))};
M.a=(n,al)=>{const [r,g,b]=M.rgb(n);return `rgba(${r},${g},${b},${al})`};
M.mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
M.dark=()=>document.documentElement.dataset.mode==='dark';
M.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
/* canvas with DPR, sized to its CSS width and a given aspect or height */
M.canvas=(el,h)=>{const c={el,ctx:el.getContext('2d'),w:0,h:0};
 c.fit=()=>{const r=el.getBoundingClientRect();const W=Math.max(10,r.width);const H=typeof h==='function'?h(W):h;const d=Math.min(2,devicePixelRatio||1);el.width=W*d;el.height=H*d;el.style.height=H+'px';c.ctx.setTransform(d,0,0,d,0,0);c.w=W;c.h=H;return c};
 c.fit();return c};
/* run fn(dt) each frame only while el is on screen */
M.loop=(el,fn)=>{let on=false,raf=0,t0=0;const tick=t=>{if(!on)return;const dt=Math.min(.05,(t-(t0||t))/1000);t0=t;fn(dt,t/1000);raf=requestAnimationFrame(tick)};
 new IntersectionObserver(es=>{for(const e of es){if(e.isIntersecting&&!on){on=true;t0=0;raf=requestAnimationFrame(tick)}else if(!e.isIntersecting){on=false;cancelAnimationFrame(raf)}}}).observe(el);};
/* bind a range input to an <output>, call cb(value) */
M.slider=(id,cb,fmt=v=>v)=>{const s=document.getElementById(id),o=document.querySelector(`output[for="${id}"]`);const f=()=>{const v=+s.value;if(o)o.value=fmt(v);cb&&cb(v)};s.addEventListener('input',f);f();return s};
/* classical Runge–Kutta 4 step for y'=f(y,t), y array */
M.rk4=(f,y,t,h)=>{const n=y.length,k1=f(y,t),a=new Array(n);for(let i=0;i<n;i++)a[i]=y[i]+h/2*k1[i];const k2=f(a,t+h/2);for(let i=0;i<n;i++)a[i]=y[i]+h/2*k2[i];const k3=f(a,t+h/2);for(let i=0;i<n;i++)a[i]=y[i]+h*k3[i];const k4=f(a,t+h);const o=new Array(n);for(let i=0;i<n;i++)o[i]=y[i]+h/6*(k1[i]+2*k2[i]+2*k3[i]+k4[i]);return o};
/* seeded random numbers and gaussians */
M.rng=(s=1)=>{let a=s>>>0||1;const u=()=>{a^=a<<13;a>>>=0;a^=a>>17;a^=a<<5;a>>>=0;return a/4294967296};u.g=()=>{let x=0,y=0;while(!x)x=u();y=u();return Math.sqrt(-2*Math.log(x))*Math.cos(2*Math.PI*y)};return u};
/* axes: map data box to canvas box; returns {X,Y,draw} */
M.axes=(c,box,{pad=[14,14,34,46],xl='',yl='',xt=null,yt=null}={})=>{const [t,r,b,l]=pad;const W=c.w,H=c.h;
 const X=x=>l+(x-box[0])/(box[1]-box[0])*(W-l-r),Y=y=>H-b-(y-box[2])/(box[3]-box[2])*(H-t-b);
 const draw=()=>{const g=c.ctx;g.save();g.strokeStyle=M.C.grid;g.lineWidth=1;g.font='12px Inter,sans-serif';g.fillStyle=M.C.mute;
  const tk=(a,b2,n)=>{const s=Math.pow(10,Math.floor(Math.log10((b2-a)/n)));const m=[1,2,5,10].find(m=>(b2-a)/(s*m)<=n)*s;const o=[];for(let v=Math.ceil(a/m)*m;v<=b2+1e-9;v+=m)o.push(+v.toFixed(10));return o};
  for(const v of (xt||tk(box[0],box[1],6))){g.beginPath();g.moveTo(X(v),t);g.lineTo(X(v),H-b);g.stroke();g.textAlign='center';g.fillText(+v.toPrecision(3),X(v),H-b+16)}
  for(const v of (yt||tk(box[2],box[3],5))){g.beginPath();g.moveTo(l,Y(v));g.lineTo(W-r,Y(v));g.stroke();g.textAlign='right';g.fillText(+v.toPrecision(3),l-6,Y(v)+4)}
  g.strokeStyle=M.C.axis;g.strokeRect(l,t,W-l-r,H-t-b);g.fillStyle=M.C.ink;g.textAlign='right';g.fillText(xl,W-r,H-4);g.save();g.translate(13,t);g.rotate(-Math.PI/2);g.textAlign='right';g.fillText(yl,0,0);g.restore();g.restore()};
 return {X,Y,draw,inv:(px,py)=>[box[0]+(px-l)/(W-l-r)*(box[1]-box[0]),box[2]+(H-b-py)/(H-t-b)*(box[3]-box[2])]}};
M.line=(g,pts,col,w=2)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();let f=1;for(const [x,y] of pts){if(!isFinite(x)||!isFinite(y)){f=1;continue}f?g.moveTo(x,y):g.lineTo(x,y);f=0}g.stroke()};
M.dot=(g,x,y,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
/* zero-contour of f on a grid (marching squares, line segments) */
M.contour=(f,box,n,X,Y,g,col,w=2,dash=null)=>{const [x0,x1,y0,y1]=box,dx=(x1-x0)/n,dy=(y1-y0)/n,v=[];for(let j=0;j<=n;j++){v[j]=[];for(let i=0;i<=n;i++)v[j][i]=f(x0+i*dx,y0+j*dy)}
 g.strokeStyle=col;g.lineWidth=w;g.setLineDash(dash||[]);g.beginPath();
 const it=(a,b)=>a/(a-b);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=v[j][i],b=v[j][i+1],c=v[j+1][i+1],d=v[j+1][i];const p=[];
  if(a*b<0)p.push([i+it(a,b),j]);if(b*c<0)p.push([i+1,j+it(b,c)]);if(c*d<0)p.push([i+1-it(c,d),j+1]);if(d*a<0)p.push([i,j+1-it(d,a)]);
  if(p.length>=2){g.moveTo(X(x0+p[0][0]*dx),Y(y0+p[0][1]*dy));g.lineTo(X(x0+p[1][0]*dx),Y(y0+p[1][1]*dy));if(p.length===4){g.moveTo(X(x0+p[2][0]*dx),Y(y0+p[2][1]*dy));g.lineTo(X(x0+p[3][0]*dx),Y(y0+p[3][1]*dy))}}}
 g.stroke();g.setLineDash([])};
/* fetch binary with progress text */
/* binary arrays are stored as base64 text files (name.b64.txt) so any static host serves them */
M.bin=async(url,T,onp)=>{const r=await fetch(url+'.b64.txt');if(!r.ok)throw new Error(url+' '+r.status);const rd=r.body.getReader();const ch=[];let got=0;for(;;){const {done,value}=await rd.read();if(done)break;ch.push(value);got+=value.length;onp&&onp(got)}
 const s=new Uint8Array(got);let o=0;for(const c of ch){s.set(c,o);o+=c.length}const bin=atob(new TextDecoder().decode(s).trim());const b=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);return new T(b.buffer)};
M.esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
