/* Human region-level connectome: data loading, a 3D network viewer inside a glass brain, and light 2D brain maps.
   Data: HCP-1065 tractography atlas (Yeh 2022) with DKT cortical regions, see data/README.md. */
import * as THREE from '../vendor/three/three.module.min.js';
import {OrbitControls} from '../vendor/three/OrbitControls.js';

const LOBE={frontal:'superior_frontal rostral_middle_frontal caudal_middle_frontal pars_opercularis pars_triangularis pars_orbitalis lateral_orbitofrontal medial_orbitofrontal precentral paracentral',
  parietal:'superior_parietal inferior_parietal supramarginal postcentral precuneus',
  temporal:'superior_temporal middle_temporal inferior_temporal transverse_temporal fusiform entorhinal parahippocampal',
  occipital:'lateral_occipital lingual cuneus pericalcarine',cingulate:'rostral_anterior_cingulate caudal_anterior_cingulate posterior_cingulate isthmus_cingulate',insula:'insula'};
export const lobeOf=r=>{const b=r.replace(/^(left|right)_/,'');for(const [k,v] of Object.entries(LOBE))if(v.split(' ').includes(b))return k;return 'other'};
export const hemi=r=>r.startsWith('left')?'L':'R';
export const nice=r=>r.replace(/^left_/,'Left ').replace(/^right_/,'Right ').replace(/_/g,' ');
export const short=r=>r.replace(/^left_/,'L ').replace(/^right_/,'R ').replace(/_/g,' ');

export async function loadHuman(base='data/'){
  const [H,Ls,BV,BF]=await Promise.all([fetch(base+'human.json').then(r=>r.json()),fetch(base+'lesion.json').then(r=>r.json()),M.bin(base+'brain_v.i16',Int16Array),M.bin(base+'brain_f.u16',Uint16Array)]);
  return {H,Ls,BV,BF,N:H.regions.length};
}

/* colour helpers driven by the active palette */
const css=n=>new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue('--'+n).trim());
const isDark=()=>document.documentElement.dataset.mode==='dark';
export function ramp(kind){/* returns v (0..1, or -1..1 for 'div') -> [r,g,b] 0..1 */
  if(kind==='div'){const lo=css('cy'),mid=isDark()?css('mute'):css('line'),hi=css('au');return v=>{v=Math.max(-1,Math.min(1,v));const c=v<0?mid.clone().lerp(lo,-v):mid.clone().lerp(hi,v);return [c.r,c.g,c.b]}}
  const st=[css('cy'),css('vi'),css('pk'),css('au')];return v=>{v=Math.max(0,Math.min(1,v))*(st.length-1);const k=Math.min(st.length-2,Math.floor(v));const c=st[k].clone().lerp(st[k+1],v-k);return [c.r,c.g,c.b]}}
export const CAT=['cy','au','pk','gr','vi','ink','mute'];
export const catCol=k=>{const c=css(CAT[k%CAT.length]);return [c.r,c.g,c.b]};
export const hex=([r,g,b])=>'#'+[r,g,b].map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');

/* MNI (x,y,z) -> scene (x, z, -y): x right, y up, z posterior */
const S3=(x,y,z)=>[x,z,-y];

export function brainScene(host,D,{onPick=null}={}){
  const {H,BV,BF,N}=D,cen=H.centroids.map(c=>S3(...c));
  const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));
  host.appendChild(renderer.domElement);renderer.domElement.style.display='block';
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,1,3000),ctl=new OrbitControls(cam,renderer.domElement);
  ctl.enableDamping=true;ctl.target.set(0,2,12);ctl.minDistance=120;ctl.maxDistance=1200;ctl.autoRotateSpeed=1;
  /* glass brain */
  const bv=new Float32Array(BV.length);for(let i=0;i<BV.length;i+=3)bv.set(S3(BV[i]/10,BV[i+1]/10,BV[i+2]/10),i);
  const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(bv,3));bg.setIndex(new THREE.BufferAttribute(BF,1));bg.computeVertexNormals();
  const gm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{dark:{value:0},col:{value:new THREE.Color()}},
    vertexShader:`varying vec3 n;varying vec3 v;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform float dark;uniform vec3 col;varying vec3 n;varying vec3 v;void main(){float f=pow(1.-abs(dot(n,v)),2.6);gl_FragColor=dark>.5?vec4(col*f*.5,1.):vec4(col,f*.26);}`});
  const glass=new THREE.Mesh(bg,gm);
  /* nodes */
  const np=new Float32Array(N*3),nc=new Float32Array(N*3).fill(.5),ns=new Float32Array(N).fill(1),na=new Float32Array(N).fill(1);cen.forEach((c,i)=>np.set(c,3*i));
  const ng=new THREE.BufferGeometry();ng.setAttribute('position',new THREE.BufferAttribute(np,3));ng.setAttribute('color',new THREE.BufferAttribute(nc,3));ng.setAttribute('sz',new THREE.BufferAttribute(ns,1));ng.setAttribute('al',new THREE.BufferAttribute(na,1));
  const nm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{s:{value:1},dark:{value:0},ring:{value:new THREE.Color()}},
    vertexShader:`attribute vec3 color;attribute float sz;attribute float al;varying vec3 vc;varying float va;uniform float s;void main(){vc=color;va=al;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=s*sz*15.*(420./-mv.z);}`,
    fragmentShader:`uniform float dark;uniform vec3 ring;varying vec3 vc;varying float va;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;
      if(va<.5){float o=smoothstep(.5,.42,r)*smoothstep(.3,.38,r);if(o<.05)discard;gl_FragColor=vec4(ring,o*.9);return;}
      float d=smoothstep(.5,.4,r);vec3 c=mix(vc,vec3(1.),dark>.5?smoothstep(.25,0.,r)*.35:0.);gl_FragColor=vec4(mix(ring,c,smoothstep(.5,.36,r)),d);}`});
  const nodes=new THREE.Points(ng,nm);nodes.renderOrder=3;
  /* edges */
  const eg=new THREE.BufferGeometry(),em=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{},vertexShader:`attribute vec4 c;varying vec4 vc;void main(){vc=c;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec4 vc;void main(){gl_FragColor=vc;}`});
  const edges=new THREE.LineSegments(eg,em);edges.renderOrder=2;
  /* emphasised routes as tubes */
  const tubes=new THREE.Group();
  scene.add(glass,edges,tubes,nodes);
  let portrait=null;
  const view=v=>{const t=ctl.target,d=(portrait?360:430)*Math.max(1,(portrait?.92:1.15)/cam.aspect);
    const o={L:[-d,0,0],R:[d,0,0],A:[0,0,-d],P:[0,0,d],S:[0,d,.01],I:[0,-d,.01],O:[-d*.62,d*.62,-d*.48]}[v];
    cam.up.set(0,1,0);if(v==='S'||v==='I')cam.up.set(0,0,-1);cam.position.set(t.x+o[0],t.y+o[1],t.z+o[2]);cam.lookAt(t);ctl.update()};
  const size=()=>{const r=host.getBoundingClientRect();if(!r.width||!r.height)return;renderer.setSize(r.width,r.height,false);renderer.domElement.style.width='100%';renderer.domElement.style.height='100%';
    cam.aspect=r.width/r.height;cam.updateProjectionMatrix();nm.uniforms.s.value=renderer.getPixelRatio()*Math.min(1.25,Math.max(.7,r.height/560));
    const p=cam.aspect<.85;if(p!==portrait){portrait=p;view(p?'S':'O')}};
  new ResizeObserver(size).observe(host);size();
  /* picking */
  const ray=new THREE.Raycaster();ray.params.Points.threshold=5;const mouse=new THREE.Vector2();let down=null;
  renderer.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
  renderer.domElement.addEventListener('pointerup',e=>{if(!onPick||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;const r=renderer.domElement.getBoundingClientRect();
    mouse.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mouse,cam);const h=ray.intersectObject(nodes);onPick(h.length?h[0].index:-1)});
  let edgeList=[];
  const api={renderer,cam,ctl,scene,view,cen,get portrait(){return portrait},
    nodes(color,size=null,alive=null){for(let i=0;i<N;i++){const c=color(i);nc.set(c,3*i);ns[i]=size?size(i):1;na[i]=alive&&!alive[i]?0:1}
      ng.attributes.color.needsUpdate=ng.attributes.sz.needsUpdate=ng.attributes.al.needsUpdate=true;dirty=true},
    edges(list){/* [i,j,r,g,b,a] */edgeList=list;const p=new Float32Array(list.length*6),c=new Float32Array(list.length*8);
      list.forEach(([i,j,r,g,b,a],k)=>{p.set(cen[i],6*k);p.set(cen[j],6*k+3);c.set([r,g,b,a,r,g,b,a],8*k)});
      eg.setAttribute('position',new THREE.BufferAttribute(p,3));eg.setAttribute('c',new THREE.BufferAttribute(c,4));eg.computeBoundingSphere();dirty=true},
    route(path,col){for(const m of [...tubes.children]){m.geometry.dispose();tubes.remove(m)}if(!path||path.length<2){dirty=true;return}
      const mat=new THREE.MeshBasicMaterial({color:new THREE.Color(...col)});
      for(let k=0;k<path.length-1;k++){const a=new THREE.Vector3(...cen[path[k]]),b=new THREE.Vector3(...cen[path[k+1]]);const L=a.distanceTo(b);
        const m=new THREE.Mesh(new THREE.CylinderGeometry(1.3,1.3,L,10,1),mat);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());tubes.add(m)}dirty=true},
    palette(){const dk=isDark();renderer.setClearColor(css('stage'),1);gm.uniforms.dark.value=nm.uniforms.dark.value=dk?1:0;gm.uniforms.col.value=dk?css('cy'):css('ink');
      gm.blending=dk?THREE.AdditiveBlending:THREE.NormalBlending;gm.needsUpdate=true;nm.uniforms.ring.value=dk?css('mute'):css('ink');dirty=true},
    render(){ctl.update();renderer.render(scene,cam)}};
  let dirty=true,on=false;ctl.addEventListener('change',()=>dirty=true);
  new IntersectionObserver(es=>{on=es[0].isIntersecting}).observe(host);
  const loop=()=>{if(on&&(dirty||ctl.autoRotate)){dirty=false;api.render()}else if(on)ctl.update();requestAnimationFrame(loop)};requestAnimationFrame(loop);
  api.palette();addEventListener('palette',()=>api.palette());return api;
}

/* 2D brain maps: axial (top view, anterior up) and sagittal (left view, anterior left). Silhouettes come from the glass-brain mesh. */
export function brainMap(canvas,D,{view='axial',onPick=null}={}){
  const {H,BV,BF,N}=D,cen=H.centroids;
  const pr=view==='axial'?(x,y,z)=>[x,y]:(x,y,z)=>[-y,z];
  const B=view==='axial'?[-75,75,-112,78]:[-78,112,-52,84];
  const c=M.canvas(canvas,w=>w*(B[3]-B[2])/(B[1]-B[0]));let sil=null,last=null;
  const T=(p)=>{const s=Math.min(c.w/(B[1]-B[0]),c.h/(B[3]-B[2]));const ox=(c.w-s*(B[1]-B[0]))/2,oy=(c.h-s*(B[3]-B[2]))/2;return [ox+(p[0]-B[0])*s,c.h-oy-(p[1]-B[2])*s,s]};
  const silhouette=()=>{const o=document.createElement('canvas');o.width=c.el.width;o.height=c.el.height;const g=o.getContext('2d');const d=c.el.width/c.w;g.setTransform(d,0,0,d,0,0);
    g.fillStyle=M.C.line;g.strokeStyle=M.C.line;g.lineWidth=.6;for(let f=0;f<BF.length;f+=3){g.beginPath();for(let k=0;k<3;k++){const v=3*BF[f+k];const [X,Y]=T(pr(BV[v]/10,BV[v+1]/10,BV[v+2]/10));k?g.lineTo(X,Y):g.moveTo(X,Y)}g.closePath();g.fill();g.stroke()}
    /* soften: fill once more with the stage colour at low alpha so the silhouette reads as a light ground */g.globalCompositeOperation='source-atop';g.fillStyle=M.a('stage',.45);g.fillRect(0,0,c.w,c.h);return o};
  const api={c,T:i=>T(pr(...cen[i])),
    draw({color,size=()=>1,alive=null,edges=[],label=null,ring=null}={}){if(!sil)sil=silhouette();last=arguments[0];const g=c.ctx;g.clearRect(0,0,c.w,c.h);g.fillStyle=M.C.stage;g.fillRect(0,0,c.w,c.h);g.drawImage(sil,0,0,c.w,c.h);
      for(const [i,j,col,w] of edges){const a=api.T(i),b=api.T(j);g.strokeStyle=col;g.lineWidth=w||1;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}
      const ord=[...Array(N).keys()].sort((a,b)=>view==='axial'?cen[a][2]-cen[b][2]:(cen[b][0]-cen[a][0]));
      for(const i of ord){const [x,y,s]=api.T(i);const r=Math.max(2.2,s*3.2)*size(i);if(alive&&!alive[i]){g.strokeStyle=M.C.mute;g.lineWidth=1.2;g.setLineDash([2,2]);g.beginPath();g.arc(x,y,r,0,7);g.stroke();g.setLineDash([]);continue}
        g.fillStyle=color(i);g.beginPath();g.arc(x,y,r,0,7);g.fill();g.strokeStyle=ring&&ring(i)?M.C.ink:M.a('ink',.25);g.lineWidth=ring&&ring(i)?2:.8;g.stroke()}
      g.fillStyle=M.C.mute;g.font='12px Inter,sans-serif';g.textAlign='left';g.fillText(view==='axial'?'top view · anterior up':'left side view · anterior left',8,c.h-8);if(label){g.textAlign='right';g.fillStyle=M.C.ink;g.fillText(label,c.w-8,16)}},
    redraw(){sil=null;if(last)api.draw(last)}};
  new ResizeObserver(()=>{c.fit();api.redraw()}).observe(canvas);addEventListener('palette',()=>api.redraw());
  if(onPick)canvas.addEventListener('click',e=>{const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let best=-1,bd=196;for(let i=0;i<N;i++){const [X,Y]=api.T(i);const d=(X-x)**2+(Y-y)**2;if(d<bd){bd=d;best=i}}onPick(best)});
  return api;
}

/* small matrix heat map (N x N) */
export function matrixPlot(canvas,{h=w=>w}={}){const c=M.canvas(canvas,h);let last=null;
  const api={c,draw(Mx,N,{order=null,col,sel=-1,blocks=null}={}){last=[Mx,N,{order,col,sel,blocks}];const g=c.ctx,s=Math.min(c.w,c.h)/N,o=order||[...Array(N).keys()];g.fillStyle=M.C.stage;g.fillRect(0,0,c.w,c.h);
      for(let a=0;a<N;a++)for(let b=0;b<N;b++){const v=Mx[o[a]*N+o[b]];if(v===0||!isFinite(v))continue;g.fillStyle=col(v);g.fillRect(b*s,a*s,Math.ceil(s),Math.ceil(s))}
      if(blocks){g.strokeStyle=M.C.ink;g.lineWidth=1;let st=0;for(let a=1;a<=N;a++)if(a===N||blocks[o[a]]!==blocks[o[a-1]]){g.strokeRect(st*s,st*s,(a-st)*s,(a-st)*s);st=a}}
      if(sel>=0){const a=o.indexOf(sel);g.strokeStyle=M.C.au;g.lineWidth=1.5;g.strokeRect(0,a*s,N*s,s);g.strokeRect(a*s,0,s,N*s)}},
    redraw(){c.fit();if(last)api.draw(...last)}};
  new ResizeObserver(()=>api.redraw()).observe(canvas);addEventListener('palette',()=>api.redraw());return api}
