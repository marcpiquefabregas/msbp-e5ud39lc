/* Colour palettes. Loaded in <head> so the saved palette applies before the page paints.
   Variables: bg page, bg2 alternate band, card, line, ink headings, ink2 body, mute secondary,
   cy/au/pk/gr/vi five accents (primary, secondary, tertiary, green, violet), on text on primary accent,
   stage canvas background, grid and axis for plots. */
window.PALETTES={
 paper:{label:'Paper',mode:'light',v:{bg:'#fcfcfb',bg2:'#f4f5f6',card:'#ffffff',line:'#e2e4e8',ink:'#111418',ink2:'#2d3239',mute:'#666e79',cy:'#1d64d8',au:'#c2410c',pk:'#be185d',gr:'#15803d',vi:'#7c3aed',on:'#ffffff',stage:'#ffffff',grid:'#eef0f3',axis:'#a3aab4'}},
 mist:{label:'Mist',mode:'light',v:{bg:'#f6f9fa',bg2:'#edf3f5',card:'#ffffff',line:'#d9e3e7',ink:'#0d1f26',ink2:'#26383f',mute:'#5d6f76',cy:'#0e7490',au:'#b45309',pk:'#c0267a',gr:'#2f7d32',vi:'#6d4bd8',on:'#ffffff',stage:'#fbfdfd',grid:'#e8eff1',axis:'#9fb0b6'}},
 contrast:{label:'High contrast',mode:'light',v:{bg:'#ffffff',bg2:'#f2f2f2',card:'#ffffff',line:'#8a8a8a',ink:'#000000',ink2:'#000000',mute:'#3d3d3d',cy:'#0047b3',au:'#a33100',pk:'#a3004f',gr:'#0b6b1d',vi:'#5b1fbf',on:'#ffffff',stage:'#ffffff',grid:'#e0e0e0',axis:'#555555'}},
 graphite:{label:'Graphite',mode:'dark',v:{bg:'#141518',bg2:'#1a1c20',card:'#1d1f24',line:'#2e3138',ink:'#f2f3f5',ink2:'#d4d7dc',mute:'#9aa0a9',cy:'#6ea8ff',au:'#ffb35c',pk:'#ff7aa8',gr:'#72d68f',vi:'#b79cff',on:'#0b0c0e',stage:'#0f1013',grid:'#23262c',axis:'#5c626c'}},
 poster:{label:'Poster',mode:'dark',v:{bg:'#0b1220',bg2:'#111a2b',card:'#162236',line:'#2a3b5c',ink:'#eef3f9',ink2:'#d5deea',mute:'#9db0c8',cy:'#4fd1e8',au:'#ffc857',pk:'#ff7a9c',gr:'#7ee0a1',vi:'#b49cff',on:'#06101c',stage:'#070d18',grid:'#1c2a44',axis:'#5d6f8c'}}};
(function(){
 /* remember every ResizeObserver so a palette change can redraw every figure */
 const RO=window.ResizeObserver,live=[];
 if(RO){window.ResizeObserver=class extends RO{constructor(cb){super(cb);this._cb=cb;this._t=new Set();live.push(this)}observe(t,o){this._t.add(t);super.observe(t,o)}unobserve(t){this._t.delete(t);super.unobserve(t)}};}
 const root=document.documentElement;
 window.setPalette=(k,save=true)=>{const p=PALETTES[k]||PALETTES.paper;for(const [n,v] of Object.entries(p.v))root.style.setProperty('--'+n,v);
  root.dataset.mode=p.mode;root.dataset.palette=k;root.style.colorScheme=p.mode;
  if(save)try{localStorage.setItem('msbp-palette',k)}catch(e){}
  dispatchEvent(new CustomEvent('palette',{detail:{key:k,mode:p.mode}}));
  for(const r of live)for(const t of r._t)try{r._cb([{target:t,contentRect:t.getBoundingClientRect()}],r)}catch(e){}};
 let k='paper';try{k=localStorage.getItem('msbp-palette')||'paper'}catch(e){}
 if(!PALETTES[k])k='paper';
 const p=PALETTES[k];for(const [n,v] of Object.entries(p.v))root.style.setProperty('--'+n,v);root.dataset.mode=p.mode;root.dataset.palette=k;root.style.colorScheme=p.mode;
})();
