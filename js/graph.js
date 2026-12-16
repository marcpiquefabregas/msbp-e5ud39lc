/* Graph theory on small weighted networks (dense N x N, symmetric, zero diagonal).
   Used by networks.html and lesions.html. Plain ES module, no dependencies. */

export const dense=(W)=>{const N=W.length,A=new Float64Array(N*N);for(let i=0;i<N;i++)for(let j=0;j<N;j++)A[i*N+j]=W[i][j];return A};
export const nOf=A=>Math.round(Math.sqrt(A.length));
export const copy=A=>Float64Array.from(A);

export function strength(A){const N=nOf(A),s=new Float64Array(N);for(let i=0;i<N;i++){let t=0;for(let j=0;j<N;j++)t+=A[i*N+j];s[i]=t}return s}
export function degree(A){const N=nOf(A),k=new Float64Array(N);for(let i=0;i<N;i++){let t=0;for(let j=0;j<N;j++)t+=A[i*N+j]>0;k[i]=t}return k}
export function edgeCount(A){const N=nOf(A);let e=0;for(let i=0;i<N;i++)for(let j=i+1;j<N;j++)e+=A[i*N+j]>0;return e}

/* weighted clustering (Onnela et al. 2005): geometric mean of normalised triangle weights */
export function clustering(A){const N=nOf(A);let mx=0;for(const v of A)mx=Math.max(mx,v);const c=new Float64Array(N);if(!mx)return c;
  const w=A.map(v=>Math.cbrt(v/mx));
  for(let i=0;i<N;i++){const nb=[];for(let j=0;j<N;j++)if(A[i*N+j]>0)nb.push(j);const k=nb.length;if(k<2)continue;let t=0;
    for(let a=0;a<k;a++)for(let b=a+1;b<k;b++){const j=nb[a],h=nb[b];if(A[j*N+h]>0)t+=w[i*N+j]*w[j*N+h]*w[h*N+i]}c[i]=2*t/(k*(k-1))}return c}

/* all-pairs shortest paths, edge length = 1/weight (strong connections are "short"); Floyd–Warshall with successor matrix */
export function apsp(A,len=w=>1/w){const N=nOf(A),D=new Float64Array(N*N).fill(Infinity),nx=new Int16Array(N*N).fill(-1);
  for(let i=0;i<N;i++){D[i*N+i]=0;nx[i*N+i]=i;for(let j=0;j<N;j++)if(A[i*N+j]>0){D[i*N+j]=len(A[i*N+j]);nx[i*N+j]=j}}
  for(let k=0;k<N;k++)for(let i=0;i<N;i++){const dik=D[i*N+k];if(dik===Infinity)continue;for(let j=0;j<N;j++){const v=dik+D[k*N+j];if(v<D[i*N+j]){D[i*N+j]=v;nx[i*N+j]=nx[i*N+k]}}}
  return {D,nx,N}}
export function route(P,i,j){if(P.nx[i*P.N+j]<0)return null;const r=[i];while(i!==j){i=P.nx[i*P.N+j];r.push(i)}return r}
/* global efficiency (Latora & Marchiori 2001), averaged over all ordered pairs of the N original nodes */
export function efficiency(A,P=apsp(A)){const N=P.N;let e=0;for(let i=0;i<N;i++)for(let j=0;j<N;j++)if(i!==j&&P.D[i*N+j]<Infinity)e+=1/P.D[i*N+j];return e/(N*(N-1))}
export function nodalEff(A,P=apsp(A)){const N=P.N,e=new Float64Array(N);for(let i=0;i<N;i++){let t=0;for(let j=0;j<N;j++)if(i!==j&&P.D[i*N+j]<Infinity)t+=1/P.D[i*N+j];e[i]=t/(N-1)}return e}
export function charPath(A,P=apsp(A)){const N=P.N;let s=0,n=0;for(let i=0;i<N;i++)for(let j=0;j<N;j++)if(i!==j&&P.D[i*N+j]<Infinity){s+=P.D[i*N+j];n++}return n?s/n:Infinity}

/* betweenness centrality, Brandes (2001) with Dijkstra on lengths 1/w */
export function betweenness(A,len=w=>1/w){const N=nOf(A),B=new Float64Array(N);
  for(let s=0;s<N;s++){const S=[],Pr=Array.from({length:N},()=>[]),sg=new Float64Array(N),d=new Float64Array(N).fill(Infinity),done=new Uint8Array(N);sg[s]=1;d[s]=0;
    for(;;){let u=-1,best=Infinity;for(let i=0;i<N;i++)if(!done[i]&&d[i]<best){best=d[i];u=i}if(u<0)break;done[u]=1;S.push(u);
      for(let v=0;v<N;v++){const w=A[u*N+v];if(!(w>0)||done[v])continue;const nd=d[u]+len(w);
        if(nd<d[v]-1e-12){d[v]=nd;sg[v]=sg[u];Pr[v]=[u]}else if(Math.abs(nd-d[v])<=1e-12){sg[v]+=sg[u];Pr[v].push(u)}}}
    const dl=new Float64Array(N);while(S.length){const w=S.pop();for(const v of Pr[w])dl[v]+=sg[v]/sg[w]*(1+dl[w]);if(w!==s)B[w]+=dl[w]}}
  const f=2/((N-1)*(N-2));for(let i=0;i<N;i++)B[i]*=f/2;return B}

export function eigCentrality(A,it=300){const N=nOf(A);let x=new Float64Array(N).fill(1/Math.sqrt(N));
  for(let k=0;k<it;k++){const y=new Float64Array(N);for(let i=0;i<N;i++){let t=x[i]*1e-9;for(let j=0;j<N;j++)t+=A[i*N+j]*x[j];y[i]=t}let n=Math.hypot(...y)||1;for(let i=0;i<N;i++)y[i]/=n;x=y}return x}

/* connected components (binary), giant component size */
export function components(A,alive=null){const N=nOf(A),c=new Int16Array(N).fill(-1);let n=0;
  for(let s=0;s<N;s++){if(c[s]>=0||(alive&&!alive[s]))continue;const q=[s];c[s]=n;while(q.length){const u=q.pop();for(let v=0;v<N;v++)if(A[u*N+v]>0&&c[v]<0&&(!alive||alive[v])){c[v]=n;q.push(v)}}n++}
  const sz=new Array(n).fill(0);for(const x of c)if(x>=0)sz[x]++;return {c,n,sizes:sz,giant:n?Math.max(...sz):0}}
/* binary global efficiency over surviving pairs, normalised by the original N (BFS) */
export function binEff(A,alive,N0=nOf(A)){const N=nOf(A);let e=0;const d=new Int16Array(N);
  for(let s=0;s<N;s++){if(!alive[s])continue;d.fill(-1);d[s]=0;const q=[s];let h=0;while(h<q.length){const u=q[h++];for(let v=0;v<N;v++)if(alive[v]&&A[u*N+v]>0&&d[v]<0){d[v]=d[u]+1;q.push(v);e+=1/d[v]}}}
  return e/(N0*(N0-1))}

/* modularity and Louvain community detection (Blondel et al. 2008) */
export function modularity(A,comm){const N=nOf(A),k=strength(A);let m2=0;for(const v of k)m2+=v;if(!m2)return 0;let Q=0;
  for(let i=0;i<N;i++)for(let j=0;j<N;j++)if(comm[i]===comm[j])Q+=A[i*N+j]-k[i]*k[j]/m2;return Q/m2}
export function louvain(A,{gamma=1,seed=1}={}){const rng=mulberry(seed);let N0=nOf(A),G=copy(A),n=N0,memb=Array.from({length:N0},(_,i)=>i);
  for(let level=0;level<10;level++){const k=strength(G);let m2=0;for(const v of k)m2+=v;if(!m2)break;
    const c=Array.from({length:n},(_,i)=>i),tot=Float64Array.from(k);let moved=true,any=false,pass=0;
    while(moved&&pass++<50){moved=false;const ord=shuffle([...Array(n).keys()],rng);
      for(const i of ord){const ci=c[i],kin=new Map();for(let j=0;j<n;j++){const w=G[i*n+j];if(w>0&&j!==i)kin.set(c[j],(kin.get(c[j])||0)+w)}
        tot[ci]-=k[i];let best=ci,bg=(kin.get(ci)||0)-gamma*tot[ci]*k[i]/m2;
        for(const [cc,w] of kin){const g=w-gamma*tot[cc]*k[i]/m2;if(g>bg+1e-12){bg=g;best=cc}}
        tot[best]+=k[i];if(best!==ci){c[i]=best;moved=true;any=true}}}
    if(!any)break;const lab=new Map();let m=0;for(const x of c)if(!lab.has(x))lab.set(x,m++);
    memb=memb.map(x=>lab.get(c[x]));const H=new Float64Array(m*m);for(let i=0;i<n;i++)for(let j=0;j<n;j++)H[lab.get(c[i])*m+lab.get(c[j])]+=G[i*n+j];
    /* internal weight stays on the diagonal as self-loops, so strengths are conserved across levels */
    if(m===n)break;G=H;n=m}
  return memb}
/* best of several Louvain runs */
export function communities(A,runs=12){let best=null,bq=-1;for(let s=1;s<=runs;s++){const m=louvain(A,{seed:s});const q=modularity(A,m);if(q>bq){bq=q;best=m}}return {memb:best,Q:bq}}
/* participation coefficient (Guimerà & Amaral 2005) */
export function participation(A,comm){const N=nOf(A),k=strength(A),P=new Float64Array(N);
  for(let i=0;i<N;i++){if(!k[i])continue;const m=new Map();for(let j=0;j<N;j++)if(A[i*N+j]>0)m.set(comm[j],(m.get(comm[j])||0)+A[i*N+j]);let s=0;for(const v of m.values())s+=(v/k[i])**2;P[i]=1-s}return P}

/* rich-club coefficient (binary): phi(k) = 2 E_{>k} / (N_{>k}(N_{>k}-1)) */
export function richClub(A,kmax){const N=nOf(A),k=degree(A),phi=[];for(let t=0;t<=kmax;t++){const S=[];for(let i=0;i<N;i++)if(k[i]>t)S.push(i);if(S.length<2){phi.push(NaN);continue}
  let e=0;for(let a=0;a<S.length;a++)for(let b=a+1;b<S.length;b++)e+=A[S[a]*N+S[b]]>0;phi.push(2*e/(S.length*(S.length-1)))}return phi}
/* degree-preserving randomisation (Maslov & Sneppen 2002); weights travel with the edges */
export function rewire(A,swapsPerEdge=10,rng=Math.random){const N=nOf(A),B=copy(A),E=[];for(let i=0;i<N;i++)for(let j=i+1;j<N;j++)if(B[i*N+j]>0)E.push([i,j]);
  const T=E.length*swapsPerEdge;for(let t=0;t<T;t++){const p=Math.floor(rng()*E.length),q=Math.floor(rng()*E.length);if(p===q)continue;
    let [a,b]=E[p],[c,d]=E[q];if(rng()<.5)[c,d]=[d,c];if(a===d||c===b||a===c||b===d||B[a*N+d]>0||B[c*N+b]>0)continue;
    const w1=B[a*N+b],w2=B[c*N+d];B[a*N+b]=B[b*N+a]=0;B[c*N+d]=B[d*N+c]=0;B[a*N+d]=B[d*N+a]=w1;B[c*N+b]=B[b*N+c]=w2;E[p]=[a,d];E[q]=[c,b]}
  return B}

/* symmetric eigen-decomposition (cyclic Jacobi); returns ascending values and column vectors V[i*N+k] */
export function eigSym(S){const N=nOf(S),A=copy(S),V=new Float64Array(N*N);for(let i=0;i<N;i++)V[i*N+i]=1;
  for(let sweep=0;sweep<60;sweep++){let off=0;for(let p=0;p<N;p++)for(let q=p+1;q<N;q++)off+=A[p*N+q]**2;if(off<1e-20)break;
    for(let p=0;p<N;p++)for(let q=p+1;q<N;q++){const apq=A[p*N+q];if(Math.abs(apq)<1e-15)continue;
      const th=(A[q*N+q]-A[p*N+p])/(2*apq),t=Math.sign(th||1)/(Math.abs(th)+Math.sqrt(th*th+1)),c=1/Math.sqrt(t*t+1),s=t*c;
      for(let k=0;k<N;k++){const akp=A[k*N+p],akq=A[k*N+q];A[k*N+p]=c*akp-s*akq;A[k*N+q]=s*akp+c*akq}
      for(let k=0;k<N;k++){const apk=A[p*N+k],aqk=A[q*N+k];A[p*N+k]=c*apk-s*aqk;A[q*N+k]=s*apk+c*aqk}
      for(let k=0;k<N;k++){const vkp=V[k*N+p],vkq=V[k*N+q];V[k*N+p]=c*vkp-s*vkq;V[k*N+q]=s*vkp+c*vkq}}}
  const idx=[...Array(N).keys()].sort((a,b)=>A[a*N+a]-A[b*N+b]),val=idx.map(i=>A[i*N+i]),Vs=new Float64Array(N*N);
  idx.forEach((c,k)=>{for(let i=0;i<N;i++)Vs[i*N+k]=V[i*N+c]});return {val,V:Vs,N}}
/* normalised Laplacian I - D^-1/2 A D^-1/2 on a node subset */
export function normLaplacian(A,nodes){const N=nOf(A),n=nodes.length,k=strength(A),L=new Float64Array(n*n);
  for(let a=0;a<n;a++)for(let b=0;b<n;b++){const i=nodes[a],j=nodes[b];L[a*n+b]=(a===b?1:0)-(A[i*N+j]>0?A[i*N+j]/Math.sqrt(k[i]*k[j]):0)}return L}

export function corr(X,n,T){/* X[t*n+i] -> Pearson correlation matrix n x n */const m=new Float64Array(n),s=new Float64Array(n);
  for(let t=0;t<T;t++)for(let i=0;i<n;i++)m[i]+=X[t*n+i];for(let i=0;i<n;i++)m[i]/=T;
  const C=new Float64Array(n*n);for(let t=0;t<T;t++)for(let i=0;i<n;i++){const a=X[t*n+i]-m[i];if(!a)continue;for(let j=i;j<n;j++)C[i*n+j]+=a*(X[t*n+j]-m[j])}
  for(let i=0;i<n;i++)s[i]=Math.sqrt(C[i*n+i])||1;for(let i=0;i<n;i++)for(let j=i;j<n;j++){const v=C[i*n+j]/(s[i]*s[j]);C[i*n+j]=C[j*n+i]=i===j?1:v}return C}
export function pearson(a,b){const n=a.length;let ma=0,mb=0;for(let i=0;i<n;i++){ma+=a[i];mb+=b[i]}ma/=n;mb/=n;let sab=0,sa=0,sb=0;for(let i=0;i<n;i++){const x=a[i]-ma,y=b[i]-mb;sab+=x*y;sa+=x*x;sb+=y*y}return sab/Math.sqrt(sa*sb||1)}

export function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function shuffle(a,rng=Math.random){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function gauss(rng){let u=0,v=0;while(!u)u=rng();v=rng();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
