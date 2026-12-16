/* 3D C. elegans nervous system: real morphologies (OpenWorm c302) + Cook et al. 2019 connectome.
   Activity: Greenberg–Hastings excitable network on the real wiring diagram. */
import * as THREE from '../vendor/three/three.module.min.js';
import {OrbitControls} from '../vendor/three/OrbitControls.js';

/* neuron classes -> palette accent variables */
export const CLS={sensory:['cy','Sensory'],inter:['au','Interneuron'],motor:['pk','Motor'],pharyngeal:['vi','Pharyngeal']};
const cssCol=n=>new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue('--'+n).trim());
const isDark=()=>document.documentElement.dataset.mode==='dark';

export async function loadWorm(base='data/'){
  const [meta,segs,sc]=await Promise.all([
    fetch(base+'worm.json').then(r=>r.json()),
    M.bin(base+'worm_segs.i16',Int16Array),
    M.bin(base+'worm_segcell.u16',Uint16Array)]);
  return {meta,segs,sc};
}

/* excitable-network model on the connectome */
export function makeGH(meta,{theta=4,R=6,p=0.0015}={}){
  const N=meta.cells.length,inh=meta.cells.map(c=>/^GABA(?!.*uptake)/.test(c.t)?-1:1);
  const inc=Array.from({length:N},()=>[]),nb=Array.from({length:N},()=>new Set());
  for(const [a,b,cs,gj] of meta.edges){if(cs){inc[b].push([a,cs*inh[a]]);nb[a].add(b);nb[b].add(a)}if(gj){inc[b].push([a,gj]);inc[a].push([b,gj]);nb[a].add(b);nb[b].add(a)}}
  const s=new Uint8Array(N),act=new Float32Array(N);
  const g={N,s,act,inc,nb,theta,R,p,
    step(){const n=new Uint8Array(N);for(let i=0;i<N;i++){if(s[i]===0){let I=0;for(const [j,w] of inc[i])if(s[j]===1)I+=w;if(I>=g.theta||Math.random()<g.p)n[i]=1}else n[i]=s[i]>=g.R?0:s[i]+1}s.set(n);for(let i=0;i<N;i++)if(s[i]===1)act[i]=1},
    decay(dt){for(let i=0;i<N;i++)act[i]=Math.max(0,act[i]-dt*1.6)},
    kick(i){if(s[i]===0){s[i]=1;act[i]=1}},
    active(){let k=0;for(let i=0;i<N;i++)k+=s[i]===1;return k}};
  return g;
}

export function wormScene(host,data,{controls=true,autoRotate=true,neurites=true,onPick=null,bg=null}={}){
  const {meta,segs,sc}=data,N=meta.cells.length;
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:!bg});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));
  if(bg)renderer.setClearColor(bg,1);
  host.appendChild(renderer.domElement);renderer.domElement.style.display='block';
  const scene=new THREE.Scene();
  const cam=new THREE.PerspectiveCamera(32,1,1,6000);
  /* worm long axis (y) -> scene X; dorsoventral (z) -> scene Y; left-right (x) -> scene Z */
  const P=(x,y,z)=>[y-50,z-10,x];
  const root=new THREE.Group();scene.add(root);const grp=new THREE.Group();root.add(grp);
  /* neurites */
  const ns=segs.length/6,pos=new Float32Array(ns*6),col=new Float32Array(ns*6);
  let cc=meta.cells.map(c=>cssCol((CLS[c.c]||['mute'])[0]));
  for(let k=0;k<ns;k++){const a=P(segs[6*k]/10,segs[6*k+1]/10,segs[6*k+2]/10),b=P(segs[6*k+3]/10,segs[6*k+4]/10,segs[6*k+5]/10);pos.set(a,6*k);pos.set(b,6*k+3);const c=cc[sc[k]];col.set([c.r,c.g,c.b,c.r,c.g,c.b],6*k)}
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(pos,3));lg.setAttribute('color',new THREE.BufferAttribute(col,3));
  const lm=new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.28,blending:THREE.AdditiveBlending,depthWrite:false});
  const lines=new THREE.LineSegments(lg,lm);lines.visible=neurites;grp.add(lines);
  /* somas with glow */
  const sp=new Float32Array(N*3),scol=new Float32Array(N*3),sact=new Float32Array(N),svis=new Float32Array(N).fill(1);
  meta.cells.forEach((c,i)=>{sp.set(P(...c.p),3*i);scol.set([cc[i].r,cc[i].g,cc[i].b],3*i)});
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(sp,3));pg.setAttribute('color',new THREE.BufferAttribute(scol,3));
  pg.setAttribute('act',new THREE.BufferAttribute(sact,1));pg.setAttribute('vis',new THREE.BufferAttribute(svis,1));
  const pm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{sc:{value:1},dark:{value:1}},
    vertexShader:`attribute float act;attribute float vis;attribute vec3 color;varying vec3 vc;varying float va;varying float vv;uniform float sc;
      void main(){vc=color;va=act;vv=vis;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=sc*(9.+26.*act)*(300./-mv.z)*(.35+.65*vis);}`,
    fragmentShader:`varying vec3 vc;varying float va;varying float vv;uniform float dark;void main(){vec2 d=gl_PointCoord-.5;float r=length(d);if(r>.5)discard;float core=smoothstep(.2,.0,r);float halo=smoothstep(.5,.0,r);
      if(dark>.5){vec3 c=mix(vc,vec3(1.),core*(.35+.6*va));gl_FragColor=vec4(c*(halo*(.45+1.4*va)),halo*(.25+.75*vv));}
      else{float disk=smoothstep(.5,.38,r);gl_FragColor=vec4(mix(vc,vc*.55,core*va),disk*(.12+.88*vv)*(.55+.45*va));}}`});
  const pts=new THREE.Points(pg,pm);grp.add(pts);
  /* partner edges for picking */
  const eg=new THREE.BufferGeometry();const em=new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.4,blending:THREE.AdditiveBlending,depthWrite:false});
  const edges=new THREE.LineSegments(eg,em);grp.add(edges);
  const ctr=new THREE.Box3().setFromBufferAttribute(pg.attributes.position).getCenter(new THREE.Vector3());grp.position.sub(ctr);
  cam.position.set(-120,240,760);
  /* worm extent in its own frame: length along X, used to fit portrait screens */
  const bx=new THREE.Box3().setFromBufferAttribute(lg.attributes.position);const half=bx.getSize(new THREE.Vector3()).multiplyScalar(.5);
  let ctl=null;
  if(controls){ctl=new OrbitControls(cam,renderer.domElement);ctl.enableDamping=true;ctl.autoRotate=autoRotate&&!matchMedia('(prefers-reduced-motion: reduce)').matches;ctl.autoRotateSpeed=.6;ctl.minDistance=60;ctl.maxDistance=2000}
  else{cam.lookAt(0,0,0)}
  let portrait=null;
  /* portrait screens (phones): stand the worm upright, head at the top, and fit its whole length */
  const orient=p=>{portrait=p;root.rotation.z=p?-Math.PI/2:0;
    if(p){const t=Math.tan(THREE.MathUtils.degToRad(cam.fov/2)),w=Math.hypot(half.y,half.z);
      const d=Math.max(half.x*1.06/t,w*1.35/(t*cam.aspect))+w;cam.position.set(0,0,d);if(ctl){ctl.target.set(0,0,0);ctl.maxDistance=Math.max(2000,d*1.6)}}
    else cam.position.set(-120,240,760);
    cam.lookAt(0,0,0);ctl&&ctl.update()};
  const size=()=>{const r=host.getBoundingClientRect();if(!r.width||!r.height)return;renderer.setSize(r.width,r.height,false);renderer.domElement.style.width='100%';renderer.domElement.style.height='100%';cam.aspect=r.width/Math.max(1,r.height);cam.updateProjectionMatrix();
    const p=cam.aspect<.85;if(p!==portrait){orient(p);api&&api.onOrient&&api.onOrient(p)}pm.uniforms.sc.value=Math.min(1.4,Math.max(.6,r.height/600))*renderer.getPixelRatio()*(portrait?Math.min(2,cam.position.length()/800):1)};
  let api=null;new ResizeObserver(size).observe(host);size();
  /* picking */
  const ray=new THREE.Raycaster();ray.params.Points.threshold=7;const mouse=new THREE.Vector2();
  let downXY=null;
  renderer.domElement.addEventListener('pointerdown',e=>{downXY=[e.clientX,e.clientY]});
  renderer.domElement.addEventListener('pointerup',e=>{if(!onPick||!downXY||Math.hypot(e.clientX-downXY[0],e.clientY-downXY[1])>5)return;const r=renderer.domElement.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mouse,cam);const h=ray.intersectObject(pts).filter(h=>svis[h.index]>.5);onPick(h.length?h[0].index:-1)});
  api={renderer,scene,cam,ctl,grp,root,lines,pts,
    setAct(a){sact.set(a);pg.attributes.act.needsUpdate=true},
    setVisible(f){for(let i=0;i<N;i++)svis[i]=f(i)?1:0;pg.attributes.vis.needsUpdate=true;
      for(let k=0;k<ns;k++){const v=svis[sc[k]];const c=cc[sc[k]];const m=v?1:.08;col.set([c.r*m,c.g*m,c.b*m,c.r*m,c.g*m,c.b*m],6*k)}lg.attributes.color.needsUpdate=true},
    showEdges(list){/* list of [i,j,type] type 0 chem out,1 chem in,2 gap */const p=new Float32Array(list.length*6),c=new Float32Array(list.length*6);const K=[cssCol('au'),cssCol('cy'),cssCol('gr')];
      list.forEach(([i,j,t],k)=>{p.set(sp.subarray(3*i,3*i+3),6*k);p.set(sp.subarray(3*j,3*j+3),6*k+3);const q=K[t];c.set([q.r,q.g,q.b,q.r,q.g,q.b],6*k)});
      eg.setAttribute('position',new THREE.BufferAttribute(p,3));eg.setAttribute('color',new THREE.BufferAttribute(c,3));eg.computeBoundingSphere()},
    focus(i){if(!ctl)return;root.updateMatrixWorld(true);const v=new THREE.Vector3(sp[3*i],sp[3*i+1],sp[3*i+2]).applyMatrix4(grp.matrixWorld);ctl.target.lerp(v,1)},
    get portrait(){return portrait},onOrient:null,
    setPalette(){cc=meta.cells.map(c=>cssCol((CLS[c.c]||['mute'])[0]));const dk=isDark();
      meta.cells.forEach((c,i)=>scol.set([cc[i].r,cc[i].g,cc[i].b],3*i));pg.attributes.color.needsUpdate=true;
      for(let k=0;k<ns;k++){const v=svis[sc[k]]?1:.08;const c=cc[sc[k]];col.set([c.r*v,c.g*v,c.b*v,c.r*v,c.g*v,c.b*v],6*k)}lg.attributes.color.needsUpdate=true;
      const bl=dk?THREE.AdditiveBlending:THREE.NormalBlending;for(const m of [lm,pm,em]){m.blending=bl;m.needsUpdate=true}
      lm.opacity=dk?.28:.42;em.opacity=dk?.4:.55;pm.uniforms.dark.value=dk?1:0;if(last)api.showEdges(last)},
    render(){ctl&&ctl.update();renderer.render(scene,cam)}};
  let last=null;const _se=api.showEdges;api.showEdges=l=>{last=l;_se(l)};
  api.setPalette();addEventListener('palette',()=>api.setPalette());
  return api;
}
