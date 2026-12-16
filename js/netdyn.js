/* Whole-brain dynamics on a structural connectome C (dense N x N, Float64Array).
   1) Stuart–Landau (supercritical Hopf normal form) oscillators: Deco et al. 2017, Sci Rep 7:3095.
   2) Two-dimensional Epileptor network with slow permittivity coupling: Proix et al. 2014, NeuroImage 99;
      Jirsa et al. 2017, NeuroImage 145 (Virtual Epileptic Patient). */
import {mulberry,gauss,corr} from './graph.js';

/* dx = (a - x^2 - y^2) x - w y + G sum_j C_ij (x_j - x_i) + beta*eta, same for y with w x.
   Returns the functional connectivity (correlation of x) and a few subsampled traces. */
export function hopf(C,{a=-0.02,G=0.5,beta=0.02,dt=0.1,T=900,burn=100,f=null,seed=7,keep=[],alive=null}={}){
  const N=Math.round(Math.sqrt(C.length)),rng=mulberry(seed),fr=mulberry(seed+101);
  const w=new Float64Array(N);for(let i=0;i<N;i++)w[i]=2*Math.PI*(f?f[i]:0.04+0.03*fr());
  const nb=[];for(let i=0;i<N;i++){const r=[];for(let j=0;j<N;j++)if(C[i*N+j]>0)r.push(j,C[i*N+j]);nb.push(r)}
  let x=new Float64Array(N),y=new Float64Array(N);for(let i=0;i<N;i++){x[i]=.1*gauss(rng);y[i]=.1*gauss(rng)}
  const steps=Math.round((T+burn)/dt),every=Math.max(1,Math.round(1/dt)),nrec=Math.floor(T/(every*dt)),X=new Float64Array(nrec*N);
  const tr=keep.map(()=>new Float32Array(nrec));const sq=Math.sqrt(dt)*beta;let r=0;
  const nx=new Float64Array(N),ny=new Float64Array(N);
  for(let s=0;s<steps;s++){
    for(let i=0;i<N;i++){if(alive&&!alive[i]){nx[i]=ny[i]=0;continue}const xi=x[i],yi=y[i],q=a-xi*xi-yi*yi,L=nb[i];let cx=0,cy=0;
      for(let k=0;k<L.length;k+=2){const j=L[k];if(alive&&!alive[j])continue;cx+=L[k+1]*(x[j]-xi);cy+=L[k+1]*(y[j]-yi)}
      nx[i]=xi+dt*(q*xi-w[i]*yi+G*cx)+sq*gauss(rng);ny[i]=yi+dt*(q*yi+w[i]*xi+G*cy)+sq*gauss(rng)}
    x.set(nx);y.set(ny);
    if(s*dt>=burn&&(s%every===0)&&r<nrec){for(let i=0;i<N;i++)X[r*N+i]=x[i];keep.forEach((i,k)=>tr[k][r]=x[i]);r++}}
  return {FC:corr(X,N,r),X,T:r,traces:tr}}

/* x1' = 1 - x1^3 - 2 x1^2 - z + I1
   z'  = (1/tau0) [4 (x1 - x0) - z - K sum_j C_ij (x1_j - x1_i)]
   Seizure onset of a region = first time x1 crosses `thr`. */
export function epileptor(C,x0,{K=1,tau0=30,I1=3.1,dt=0.02,T=600,alive=null,rec=1}={}){
  const N=x0.length,nb=[];for(let i=0;i<N;i++){const r=[];for(let j=0;j<N;j++)if(C[i*N+j]>0)r.push(j,C[i*N+j]);nb.push(r)}
  const x=new Float64Array(N).fill(-1.6),z=new Float64Array(N).fill(3.6),onset=new Float64Array(N).fill(Infinity);
  const steps=Math.round(T/dt),every=Math.max(1,Math.round(rec/dt)),nrec=Math.floor(steps/every),X=new Float32Array(nrec*N);let r=0;
  const nx=new Float64Array(N);
  for(let s=0;s<steps;s++){
    for(let i=0;i<N;i++){if(alive&&!alive[i]){nx[i]=-1.6;continue}const xi=x[i];
      let c=0;const L=nb[i];for(let k=0;k<L.length;k+=2){const j=L[k];if(alive&&!alive[j])continue;c+=L[k+1]*(x[j]-xi)}
      nx[i]=xi+dt*(1-xi*xi*xi-2*xi*xi-z[i]+I1);z[i]+=dt/tau0*(4*(xi-x0[i])-z[i]-K*c)}
    x.set(nx);const t=(s+1)*dt;for(let i=0;i<N;i++)if(x[i]>-0.5&&onset[i]===Infinity)onset[i]=t;
    if(s%every===0&&r<nrec){for(let i=0;i<N;i++)X[r*N+i]=alive&&!alive[i]?NaN:x[i];r++}}
  return {onset,X,T:r,dt:rec}}
