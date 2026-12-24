import { THREE, Builder, TAU, ink, arc, poly, art, SP, onC } from './core.js';
import { head, fist, disc } from './parts.js';
export const slvTex=b=>{ const C=b.C; return b.tex(1024,900,(g,w,h)=>{ g.fillStyle=C.M; g.fillRect(0,0,w,h); g.fillStyle=C.S; g.fillRect(0,0,w,h*.13); ink(g,[[0,h*.13],[w*.5,h*.135],[w,h*.13]],16,C.K); for(let i=0;i<20;i++) ink(g,[[w*(i+.5)/20,h*.135],[w*(i+.5)/20+6,h*.17]],9,C.K); const s=SP(0,0,17,1.3); for(const [u,v] of [[.18,.5],[.36,.62],[.82,.5]]) ink(g,s.slice(1).split(' L').map(p=>{ const [x,y]=p.split(' ').map(Number); return [w*u+x*4,h*v+y*4]; }),17,C.S); }); };
export const TAYV={l:[[46,318,0],[78,286,4],[94,246,20],[74,216,50],[34,202,70]],r:[[21,23],[25,30],[25,40],[23,46],[21,44]]};
export function buildVua(team='son',P0={}){ const b=new Builder(team,11),C=b.C; b.P=P0; b.lotus(118); b.seat(118); b.part('than',[0,78,0],()=>{
  // long bào
  const W=2400,H=1040,L=b.loft([[80,99,86],[92,99,86],[130,92,79],[200,74,61],[270,59,47],[318,50,39],[340,38,31]],b.tex(W,H,(g,w,h)=>{ g.fillStyle=C.M; g.fillRect(0,0,w,h); const k=h/262; // sóng thủy ba 3 lớp
      const cols=['S','C','A'],n=22,s=w/n; for(let j=0;j<3;j++) for(let i=-1;i<=n;i++){ const x=(i+(j%2?1:.5))*s,y=h-(50-j*17)*k+17*k,r=s/2; const p=arc(x,y,r,Math.PI,TAU,18,17*k); poly(g,[...p,[x+r,h],[x-r,h]],C[cols[j]]); ink(g,p,12,C.K); ink(g,arc(x,y,r*.5,Math.PI,TAU,12,9*k),10,C.K); }
      for(const u of [.30,.39,.61,.70,.2,.8]) ink(g,[[w*u,h*.52],[w*(u+(u<.5?-.006:.006)),h*.66],[w*u,h*.78]],12,C.K); }),{hull:1});
  // dải đai trước + sau
  const pan=[[-18,0],[-22,-112],[0,-122],[22,-112],[18,0]].reduce((o,p,i,a)=>{ const q=a[(i+1)%a.length]; for(let t=0;t<8;t++) o.push([p[0]+(q[0]-p[0])*t/8,p[1]+(q[1]-p[1])*t/8]); return o; },[]);
  const pm=b.tex(264,732,(g,w,h)=>{ g.fillStyle=C.S; g.fillRect(0,0,w,h); const P=art(g,C,(x,y)=>[(x-178)*6,(y-392)*6],6); P('M190 418 q10 -14 20 0 q-10 14 -20 0 Z M188 452 q12 -16 24 0 q-12 16 -24 0 Z','M','K',3); P('M176 484 Q200 494 224 484',null,'K',3); });
  for(const t of [0,Math.PI]) b.relief(L,t,208,pan,3,pm,{rings:6});
  // đai ngọc
  b.loft([[201,77,65],[203,79,67],[222,76,63],[224,73,60]],b.tex(2048,96,(g,w,h)=>{ g.fillStyle=C.A; g.fillRect(0,0,w,h); for(let i=0;i<16;i++){ const x=i*w/16; poly(g,arc(x,h/2,22,0,TAU,20),C.S); ink(g,arc(x,h/2,22,0,TAU,20),9,C.K); } }),{n:2,caps:false});
  // bổ tử rồng trước ngực và sau lưng
  const dr=b.tex(688,688,(g,w)=>{ g.fillStyle=C.S; g.fillRect(0,0,w,w); const P=art(g,C,(x,y)=>[(x-157)*8,(y-275)*8],8); P.e(200,318,35,35,null,'K',2.5); const q='M224 332 C216 350 186 350 178 330 C172 312 190 298 204 306 C216 314 210 328 200 326'; P(q,null,'K',12); P(q,null,'M',7); P('M226 336 l-1 -12 l8 -5 l-13 -7 l-7 12 Z','M','K',3); P('M178 336 l-8 6 M184 346 l-4 9 M200 349 l0 9 M178 318 l-9 -4 M186 306 l-6 -8 M202 303 l2 -9',null,'K',3); });
  for(const t of [0,Math.PI]) b.relief(L,t,280,disc(40),k=>k<.84?5:7,dr);
  // tay áo thụng, chắp trước bụng
  const slv=slvTex(b);
  const TV=P0.tay; if(!P0.tayRieng) b.both(sd=>{ b.pipe(TV?TV.l:[[46,318,0],[78,286,4],[94,246,20],[74,216,50],[34,202,70]],TV?[[21,23],[25,28],[26,34],[27,38],[26,37]]:[[21,23],[25,30],[25,40],[23,46],[21,44]],slv,{s:TV&&TV.s||[-.6,0,.8],cap:[1,0],seg:32,closed:[0,b.F(TV?'S':'K')]}); });
  if(TV) b.both(()=>fist(b,TV.h)); else b.part('chap',[0,217,70],()=>{ b.pipe([[24,214,69],[4,217,73]],[12,13],b.da(),{hull:.9}); b.pipe([[-24,214,69],[-4,217,73]],[12,13],b.da(),{hull:.9});
  for(const x of [-1,1]) for(const y of [-5,0.5,6]) b.line([[x*4,217+y,86],[x*10,216.6+y,85.4],[x*16,216+y,83]],.9); });
  // cổ áo
  b.loft([[318,50,41],[324,51,42],[334,44,37],[341,33,29]],b.tex(1024,128,(g,w,h)=>{ g.fillStyle=C.S; g.fillRect(0,0,w,h); ink(g,Array.from({length:40},(_,i)=>[i*w/39,h*.52]),8,C.K); }),{n:3});
  b.part('dau',[0,346,0],()=>{
  head(b,0,389,1.06,{beard:true,hair:{top:-30}});
  // mũ bình thiên
  b.part('mu',[0,420,0],()=>{
  const cap=b.loft([[424,47,47],[440,46.5,46.5],[474,44,44]],b.tex(1536,256,(g,w,h)=>{ g.fillStyle=C.M; g.fillRect(0,0,w,h); for(const c of [.5,0,1]) for(const x of [-1,0]){ const X=w*c+x*95+48; ink(g,arc(X,h*.45,40,Math.PI*1.05,TAU*.98,16,26),17,C.S); } }),{n:3});
  b.loft([[416,48.5,48.5],[418,50.5,50.5],[430,50,50],[432,48,48]],b.F('S'),{n:2,caps:false});
  b.ell([0,425,50],[8,8,5],b.F('A'),{hull:.8}); for(const a of [.55,-.55,Math.PI]) b.ell(onC(50.5,a,424),[4.4,4.4,4.4],b.F('C'),{hull:.7,seg:16});
  const sq=[[118,488],[282,488],[282,488]]; b.at([0,479,0],[-Math.PI/2,0,0],()=>{ const d='M124 518 L276 518 Q282 518 282 524 L282 676 Q282 682 276 682 L124 682 Q118 682 118 676 L118 524 Q118 518 124 518 Z'; b.slab(d,17,b.slabTex(d,'S',P=>{ P('M129 529 L271 529 L271 671 L129 671 Z','M','K',4.5); P('M142 542 L258 542 L258 658 L142 658 Z',null,'S',4); for(const x of [158,242]) for(const y of [558,642]) P(SP(x,y,10,1.2),null,'S',4); }),{bevel:0}); });
  const bA=b.F('A'),bC=b.F('C'),bM=b.F('M'); for(const z of [-73,73]) for(const x of [-74,-58,58,74]){ b.line([[x,471,z],[x,450,z],[x,428,z]],1.2); for(let i=0;i<4;i++) b.ell([x,463-i*10,z],[4.5,4.5,4.5],i%2?bA:bC,{hull:.62,seg:12}); b.pipe([[x,426,z],[x,413,z]],[4,5],bM,{n:2,seg:12,cap:[0,0],hull:.7}); }
  // mặt trời lửa
  const f='M176 113 C160 88 176 80 172 62 C186 66 186 52 200 34 C214 52 214 66 228 62 C224 80 240 88 224 113 Z'; b.slab(f,22,b.slabTex(f,'M',P=>{ P.e(200,82,15,15,'S','K',4.5); P(SP(200,82,9,1.2),null,'K',2.5); }),{bevel:8,bs:-1.5});
  }); }); }); return b.done(); }
