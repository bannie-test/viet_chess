import { THREE, setMuc, Builder, TAU, wob, ink, arc, poly, star, art, sub, SP, geo, gridIdx, onC, fixSeam, paint, tex, paintDa, but } from './core.js';
/* đầu người: khối trứng + mặt vẽ quấn quanh; c = tâm mặt trong bản 2D, s = tỉ lệ */
const HP0=[[-50,14,14],[-46,27,27],[-38,36,36],[-26,40.5,41],[-8,42,42],[8,40.8,41.5],[20,37,39.5],[31,31,35.5],[40,22,28],[46,11,17],[48.5,3,7]];
// lính: hàm vuông, gò má cao
const HPL=[[-50,14,14],[-46,27,27],[-38,36,36],[-26,40.5,41],[-8,42,42],[8,41.5,41.5],[20,39.5,40],[31,36,37],[40,29,32],[46,18,22],[49.5,5,9]];
const mau=(b,c)=>c==='D'?b.mda:b.C[c];
export function head(b,cx,cy,s,{beard,war,linh,hair=0}={}){ const HP=linh?HPL:HP0,C=b.C,seg=88,W=3072,H=1200,P=[],Q=[],U=[],n=5; const cr=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t); const R=[];
  for(let i=0;i<HP.length-1;i++)for(let j=0;j<n;j++){ const g=k=>HP[Math.max(0,Math.min(HP.length-1,k))]; R.push([0,1,2].map(k=>cr(g(i-1)[k],g(i)[k],g(i+1)[k],g(i+2)[k],j/n))); } R.push(HP[HP.length-1]); R.reverse();
  // mặt vẽ chiếu thẳng từ phía trước, nên nét 3D khớp đúng bản phẳng
  for(const [y,rx,rz] of R)for(let i=0;i<=seg;i++){ const a=-Math.PI+TAU*i/seg,x=rx*Math.sin(a),z0=rz*Math.cos(a); let z=z0; if(z>0){ z+=6.5*Math.exp(-(x*x)/34-((y-8)**2)/(y<8?110:20)); z+=2.4*Math.exp(-(x*x)/70-((y-27)**2)/16); z+=2.2*Math.exp(-(x*x)/90-((y-41)**2)/30); z-=1.6*Math.exp(-((Math.abs(x)-17)**2)/80-((y+3)**2)/40); }
    P.push(cx+x*s,cy-y*s,z*s); Q.push(cx+x*s,cy-y*s,z0*s); const e=Math.asin(Math.min(1,rx/42.5))/TAU,f=Math.abs(a)<=Math.PI/2?Math.asin(Math.max(-1,Math.min(1,x/42.5)))/TAU:Math.sign(a)*(e+(.5-e)*(Math.abs(a)-Math.PI/2)/(Math.PI/2)); U.push(.5+f,(50-y)/100); }
  const I=gridIdx(seg,R.length-1),g=geo(P,U,I),g0=geo(Q,U,I); fixSeam(g0,seg,R.length); g.attributes.normal.copy(g0.attributes.normal);
  const Y=y=>(y+50)/100*H,k=W/(TAU*42.5),map=(x,y)=>[(Math.asin(Math.max(-1,Math.min(1,x/42.5)))/TAU+.5)*W,Y(y)];
  b.add(g,paintDa(tex(W,H,g=>{ setMuc(-1); g.fillStyle=b.mda; g.fillRect(0,0,W,H);
    const D=(d,w,c='K',e)=>sub(d,1).forEach(({pts})=>but(g,pts.map(p=>map(...p)),w*k,mau(b,c),e)), F=(d,c)=>sub(d,1).forEach(({pts})=>poly(g,pts.map(p=>map(...p)),mau(b,c)));
    const doi=f=>{ f(d=>d); f(d=>d.replace(/-?[\d.]+ -?[\d.]+/g,p=>{ const [x,y]=p.split(' '); return -x+' '+y; })); };
    if(war) for(const x of [-1,1]){ const [X,Yy]=map(x*24,13),rx=17*k,ry=11.5*H/100; g.save(); g.translate(X,Yy); g.rotate(-x*.4); g.scale(1,ry/rx); const m=g.createRadialGradient(0,0,0,0,0,rx); for(const [t,a] of [[0,.34],[.2,.31],[.4,.23],[.6,.13],[.8,.04],[1,0]]) m.addColorStop(t,`rgba(236,104,96,${a})`); g.fillStyle=m; g.beginPath(); g.arc(0,0,rx,0,TAU); g.fill(); g.restore(); } // má Hậu: ửng hồng tan dần, không viền
    // tính cách nằm ở mày, mí và miệng: Vua điềm tĩnh, Hậu quả quyết, Tốt hiền và gan
    const M=war?{ mat:'M-30 -4.5 C-25 -10.5 -13 -9 -6.5 2 C-13 5.3 -24 4.6 -30 -4.5 Z',mi:'M-33 -7.5 C-25 -11.5 -13 -9.5 -6 2.4',duoi:'M-28 -2.5 C-23 5 -13 5.5 -7 1.5',nep:'M-30 -10.5 C-25 -14.5 -18 -14 -13.5 -10.5',may:'M-35 -21 C-26 -26 -14 -21.5 -4.5 -8.5 C-13 -14.5 -23 -19 -35 -21 Z',tr:[-17.5,-2.6,4.7],wm:3.6 }
      :beard?{ mat:'M-29 .3 C-24 -6.8 -12 -7.2 -6 1.2 C-12 5.4 -23 5.4 -29 .3 Z',mi:'M-31 1.6 C-25 -7.4 -12 -7.8 -5.5 1.6',duoi:'M-26 2.4 C-21 6 -12 5.6 -7 1.4',nep:'M-27 -5.5 C-22 -11 -13 -11 -8 -5.5',may:'M-33 -12.5 C-27 -23.5 -13 -23.5 -4.5 -12.5 C-13 -17 -24 -17 -33 -12.5 Z',tr:[-17,-1.2,4.3],wm:3.4 }
      :{ mat:'M-31 -4 C-25 -8.5 -13 -7 -6.5 3 C-12.5 5.4 -24 4.8 -31 -4 Z',mi:'M-34 -7 C-26 -10.5 -13 -8.5 -5.5 3.4',duoi:'M-28 -1 C-22 6 -12.5 6.6 -7 3',nep:'M-27 8.5 C-21 11.5 -14 11 -10 8',may:'M-37 -17 L-33 -24 C-24 -24.5 -11 -19 -3.2 -8.5 L-5.5 -4.5 C-13 -12 -24 -16.5 -37 -17 Z',tr:[-17,-1.2,4.6],wm:4.2 };
    doi(m=>{ F(m(M.mat),'C'); });
    for(const x of [-1,1]){ g.save(); g.beginPath(); sub(x<0?M.mat:M.mat.replace(/-?[\d.]+ -?[\d.]+/g,p=>{ const [a,c]=p.split(' '); return -a+' '+c; }),1)[0].pts.forEach((p,i)=>{ const q=map(...p); i?g.lineTo(...q):g.moveTo(...q); }); g.clip(); const [X,Yy]=map(-x*M.tr[0],M.tr[1]); g.fillStyle=C.K; g.beginPath(); g.arc(X,Yy,M.tr[2]*k,0,TAU); g.fill(); g.fillStyle=C.C; g.beginPath(); g.arc(X-1.5*k,Yy-1.6*k,1.25*k,0,TAU); g.fill(); g.restore(); }
    doi(m=>{ D(m(M.mi),M.wm,'K',[.5,.45]); D(m(M.duoi),1.5,'K',[.3,.4]); D(m(M.nep),1.3,'K',[.25,.25]); F(m(M.may),'K'); D(m(M.may),1.2,'K',[1,1]); });
    // sống mũi một nét như bản khắc
    D('M-3.5 -7 C-4.2 1 -6 7 -8 12 C-7.5 16.5 -2 15.5 0 17 C2.5 16 6 16.5 7.5 13',2.9,'K',[.35,.6]);
    if(war){ F('M-9.5 26.6 C-6 23.4 -3 22.4 0 23.8 C3 22.4 6 23.4 9.5 26.6 C6 31.4 3 32.6 0 32.6 C-3 32.6 -6 31.4 -9.5 26.6 Z','R'); D('M-9.5 26.6 C-6 23.4 -3 22.4 0 23.8 C3 22.4 6 23.4 9.5 26.6',1.4,'K',[.6,.6]); D('M-11.8 27.4 C-8 26.6 -4 26.6 0 27.2 C4 26.6 8 26.6 11.8 27.4',2.1,'K',[.4,.4]); D('M-6.5 30.8 C-4 33 4 33 6.5 30.8',1.5,'K',[.3,.3]); }
    else if(beard){ D('M-8.5 27.5 C-4 30.6 4 30.6 8.5 27.5',2.8,'K',[.5,.5]); D('M-4 34.5 C-1.5 35.8 1.5 35.8 4 34.5',2,'K',[.4,.4]); }
    else { D('M-11.5 29.6 C-6 26.8 6 26.8 11.5 29.6',3.4,'K',[.6,.6]); D('M-5 35.6 C-2 34.4 2 34.4 5 35.6',2,'K',[.4,.4]); doi(m=>{ F(m('M-1.5 20.5 C-7 19.4 -14 22 -19.5 29.5 C-13 27.2 -6 26 -1.5 25 Z'),'K'); D(m('M-30 11 C-29 18 -25 24 -22 32'),1.7,'K',[.25,.35]); D(m('M-3.4 -15 L-2.6 -9.5'),1.6,'K',[.4,.3]); }); F('M-5 38.5 C-2 37.4 2 37.4 5 38.5 L3.4 46 L-3.4 46 Z','K'); }
    if(beard) doi(m=>{ F(m('M-1.5 19.5 C-10 17 -21 21.5 -31 38 C-22 33.5 -11 30.5 -2 25 Z'),'K'); D(m('M-2 22 C-11 21 -22 26 -31 38'),2.2,'K',[1,.3]); });
    // tóc mai và gáy
    if(hair){ const L=[[0,Y(-50)],[W*.5,Y(-50)],[W*.5,Y(hair.top??-40)],[W*.36,Y((hair.top??-40)+4)],[W*.29,Y(-20)],[W*.278,Y(2)],[W*.262,Y(14)],[W*.235,Y(4)],[W*.19,Y(26)],[W*.1,Y(38)],[0,Y(41)]]; for(const f of [0,1]) poly(g,L.map(([x,y])=>[f?W-x:x,y]),C.K); for(const u of [.03,.1,.9,.97]) but(g,[[W*u,Y(-30)],[W*(u+(u<.5?.01:-.01)),Y(4)],[W*u,Y(32)]],2*k,C.C); }
  setMuc(0); },{grain:.12})));
  // tai có vành
  b.both(()=>{ const tz=war?9:0; b.ell([cx+(war?41:42)*s,cy-7*s,(tz-3)*s],[5.5*s,12.5*s,8.5*s],b.da(),{hull:.8,rot:[0,.3,0]}); b.line([[46.9,-1.5,-6.4],[48.1,-10.5,-3.5],[47.6,-14,0],[47,-8,2.8],[47.6,-3,1]].map(([x,y,z])=>[(x-(war?1:0))*s,cy+y*s,(z+tz)*s]),.95*s); });
  if(beard){ b.pipe([[cx,cy-37*s,30*s],[cx,cy-56*s,35*s],[cx,cy-76*s,34*s],[cx,cy-91*s,31*s]],[[12*s,6*s],[11*s,7*s],[6*s,4*s],[1.5,1.5]],b.F('K'),{hull:.6}); for(const x of [-4,4]) b.pipe([[cx+x*s,cy-50*s,42*s],[cx+x*.8*s,cy-64*s,41*s],[cx+x*.3*s,cy-78*s,37*s]],[.9,.9,.5],b.F('C'),{hull:0,seg:6}); } }
export function fist(b,p,rot=[0,0,0],r=1){ const C=b.C; b.fistM=b.fistM||paintDa(tex(256,128,(g,w,h)=>{ g.fillStyle=b.mda; g.fillRect(0,0,w,h); for(const y of [.36,.5,.64]) ink(g,[[w*.3,h*y],[w*.72,h*y]],5,C.K); },{grain:.15})); b.ell(p,[15*r,15*r,14*r],b.fistM,{rot,hull:.9}); }
export function sword(b,p,rot,L){ b.at(p,rot,()=>{ const d=`M-8 -20 L-9 ${-L+26} Q-6 ${-L+8} 2 ${-L} Q9 ${-L+14} 9 ${-L+30} L8 -20 Z`; b.slab(d,6,b.slabTex(d,'C',P=>P(`M0 -20 L0 ${-L+30}`,null,'K',3)),{ox:0,oy:0,hull:.9}); const g='M-22 -14 Q-24 -26 -12 -24 L12 -24 Q24 -26 22 -14 Q0 -8 -22 -14 Z'; b.slab(g,15,b.F('S'),{ox:0,oy:0,hull:.9}); b.pipe([[0,14,0],[0,-26,0]],[6,6],b.F('M'),{n:3,hull:.9}); b.ell([0,-31,0],[8,8,8],b.F('S'),{hull:.9}); }); }
export const disc=(r,n=44)=>Array.from({length:n},(_,i)=>[r*Math.cos(i/n*TAU),r*Math.sin(i/n*TAU)]);
export const starP=(cx,cy,r,n,q=.42)=>'M'+Array.from({length:n*2},(_,k)=>{ const m=k%2?r*q:r,a=k*Math.PI/n; return `${(cx+m*Math.sin(a)).toFixed(1)} ${(cy-m*Math.cos(a)).toFixed(1)}`; }).join(' L')+' Z';
export const pts2=(d,x,y,st=4)=>{ let p=sub(d,st)[0].pts.map(([a,c])=>[a-x,y-c]); if(Math.hypot(p[0][0]-p[p.length-1][0],p[0][1]-p[p.length-1][1])<.5) p=p.slice(0,-1); return p; };
// vảy giáp phủ kín vải
export function scales(g,C,w,h,nx,ny,off=0){ const s=w/nx,r=s/2,dy=h/ny; for(let j=-1;j<=ny;j++) for(let i=-1;i<=nx;i++){ const x=(i+.5+(j%2?.5:0))*s,y=h-(ny-j)*dy+dy*.2; } g.fillStyle=C.S; g.fillRect(0,0,w,h); for(let j=ny+1;j>=-1;j--) for(let i=-1;i<=nx;i++){ const x=(i+.5+(Math.abs(j)%2?.5:0))*s,y=j*dy; const p=arc(x,y,r,0,Math.PI,16,dy*1.05); poly(g,[[x-r,y-dy],[x+r,y-dy],...p],C.S); ink(g,p,off||7,C.K); } }
export function limb(b,p,r,k='M',o){ return b.pipe(p,r,b.F(k),{seg:22,...o}); }
export const drumTex=(b,q=8)=>b.tex(66*q,66*q,(g,w)=>{ const C=b.C,c=w/2; g.fillStyle=C.S; g.fillRect(0,0,w,w); poly(g,arc(c,c,24*q,0,TAU,50),C.C); ink(g,arc(c,c,24*q,0,TAU,50),3.4*q,C.K); const s=star(c,c,19*q,12); poly(g,s,C.M); ink(g,s,2.4*q,C.K,true); },{grain:.7});
