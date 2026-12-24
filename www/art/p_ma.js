import { THREE, Builder, TAU, ink, arc, poly, art, SP, onC, V3 } from './core.js';
export function buildMa(team='son',P0={}){ const b=new Builder(team,53),C=b.C,M=()=>b.F('M'); b.P=P0; b.lotus(122); b.seat(122); b.part('than',[0,78,0],()=>{
  const hoof=(p,q,r0=13,r1=20)=>b.pipe([p,q],[r0,r1],b.F('K'),{cap:[0,0],n:2,seg:20,hull:.7});
  const lt=v=>b.tex(512,768,(g,w,h)=>{ g.fillStyle=C.M; g.fillRect(0,0,w,h); g.fillStyle=C.S; g.fillRect(0,h*v,w,h*.05); for(const y of [v,v+.05]) ink(g,[[0,h*y],[w*.5,h*y+3],[w,h*y]],13,C.K); }); const L1=lt(.85);
  // chân trụ trước, hai chân sau
  const front=()=>{ b.part('chanA',[29,234,36],()=>{ const Q=P0.chanA&&P0.chanA.p; b.pipe(Q?Q.l:[[34,96,42],[34,130,44],[34,166,46],[32,204,42],[28,240,34]],[13,12.5,17,24,30],L1,{cap:[0,1]}); Q?hoof(...Q.h):hoof([34,101,42],[34,79,44]); }); }; if(!P0.chom) front();
  b.both(()=>{ b.pipe([[36,96,-84],[36,128,-86],[36,152,-90],[36,190,-74],[32,232,-62]],[13,12.5,16,30,38],L1,{cap:[0,1]}); hoof([36,101,-84],[36,79,-81]); });
  // chân co đạp mây
  const front2=()=>b.part('chanB',[-32,236,40],()=>{ const Q=P0.chanB&&P0.chanB.p; b.pipe(Q?Q.l:[[-32,238,40],[-37,204,74],[-39,186,96],[-39,160,98],[-39,144,93]],[30,23,17,13,13],b.F('M'),{cap:[1,0]}); Q?hoof(...Q.h,13,19):hoof([-39,148,95],[-40,126,90],13,19); }); if(!P0.chom) front2();
  if(!P0.chom) for(const [x,y,z,r] of [[-42,98,88,19],[-60,92,84,15],[-26,93,94,15],[-44,90,106,15],[-40,92,72,15]]) b.ell([x,y,z],[r,r*.86,r],b.fcl||(b.fcl=b.tex(512,256,(g,w,h)=>{ g.fillStyle=C.C; g.fillRect(0,0,w,h); for(const u of [.18,.5,.84]) ink(g,SP(w*u,h*.46,34,1).slice(1).split(' L').map(s=>s.split(' ').map(Number)),9,C.K); },{grain:.2})));
  b.part('minh',[0,205,-72],()=>{ if(P0.chom){ front(); front2(); }
  // mình (đuôi -> ức)
  const B=b.pipe([[0,246,-92],[0,252,-62],[0,246,-14],[0,246,28],[0,240,58]],[[44,46],[64,60],[60,56],[62,62],[44,50]],b.tex(1536,1024,(g,w,h)=>{ g.fillStyle=C.M; g.fillRect(0,0,w,h); for(const u of [.24,.76]) ink(g,SP(w*u,h*.84,62,1.3,u<.5?1:-1).slice(1).split(' L').map(s=>s.split(' ').map(Number)),20,C.S); }),{seg:44,cap:[.6,.6]});
  // cổ
  let N,HD; b.part('co',[0,275,30],()=>{
  N=b.pipe([[0,262,26],[0,318,46],[0,372,52],[0,420,54],[0,442,56]],[[52,54],[42,46],[34,38],[29,32],[24,24]],M(),{seg:36,cap:[0,1]});
  // đầu: từ gáy xuống mõm
  HD=b.pipe([[0,434,40],[0,426,66],[0,398,94],[0,368,114],[0,350,124]],[[27,27],[31,31],[25,26],[20,20],[21,19]],b.tex(1024,768,(g,w,h)=>{ g.fillStyle=C.M; g.fillRect(0,0,w,h); ink(g,[[w*.16,h*.02],[w*.05,h*.05],[0,h*.055]],14,C.K); ink(g,[[w*.84,h*.02],[w*.95,h*.05],[w,h*.055]],14,C.K); }),{seg:36,cap:[1,.8]});
  // mắt, lông mày, lỗ mũi, miệng
  const eye=b.tex(256,128,(g,w,h)=>{ g.fillStyle=C.C; g.fillRect(0,0,w,h); poly(g,arc(w*.5,h*.5,24,0,TAU,20,24),C.K); },{grain:.1}); b.both(()=>{ b.ell([25,417,83],[13,9,5],eye,{rot:[-.25,1.02,0],hull:.95}); b.line([[17,433,88],[27,431,86],[33,424,74],[34,414,62]],2.4); b.ell([10,354,140],[4,5,2.5],b.F('K'),{hull:0,rot:[-.5,.5,0],seg:12}); b.line([[0,339,139],[12,340,134],[20,346,120]],1.6); });
  // tai
  b.both(()=>b.at([17,450,44],[-.12,.18,-.12],()=>{ const d='M224 148 C240 124 240 100 228 84 C210 98 202 120 206 142 Z'; b.slab(d,10,b.slabTex(d,'M',P=>P('M222 138 C231 120 230 108 225 100 C216 110 211 122 213 136 Z','P','K',3)),{ox:215,oy:148,bevel:2.5}); }));
  // dây cương
  const S=b.F('S'); const loop=(P,t,z)=>{ const p=Array.from({length:21},(_,i)=>P.at(t,i/20*TAU,z)); b.pipe(p,p.map(()=>3.4),S,{seg:8,cap:[0,0],n:60,hull:.7,s:[0,.8,.6]}); }; loop(HD,.77,2.2);
  b.both(()=>{ const e=HD.at(.77,Math.PI/2,3); b.pipe([e,[25,396,92],[31,414,66],[27,436,44]],[3,3,3,3],S,{seg:8,hull:.7}); b.ell(e,[5,7.5,7.5],b.F('A'),{hull:.8,seg:18}); b.pipe([e,[34,352,84],[44,322,58],[46,304,24],[26,306,8]],[3,3,3,3,3],S,{seg:8,hull:.7}); });
  // mào + bờm: các lọn xoắn, xen màu
  const lock=(c,p,r)=>b.pipe(p,r,b.F(c),{seg:16,s:[1,0,0]}); lock('S',[[0,462,44],[0,462,68],[0,444,92],[0,420,103],[0,404,107]],[[8,8],[13,9],[15,7],[10,5],[2,2]]);
  for(const x of [-5,5]) b.line([[x*.6,464,72],[x,446,99],[x*.5,424,109]],1.2);
  for(let i=0;i<6;i++){ const y=450-i*30,z=[30,20,12,4,-4,-14][i],sd=i%2?1:-1,x=sd*7,k=1+i*.04; lock(i%2?'A':'S',[[x*.3,y+6,z+12],[x,y+4,z-14],[x*1.7,y-16,z-28],[x*1.8,y-34,z-26],[x*2.6,y-42,z-16]],[[15*k,11],[21*k,14],[19*k,12],[11,8],[2.5,2.5]]); b.line([[x*.8,y+14,z-16],[x*1.6,y-8,z-39],[x*1.9,y-28,z-36]],1.3); }
  });
  // yếm lục lạc
  const yp=a=>[67*Math.sin(a),282-52*Math.cos(a),30+70*Math.max(-.2,Math.cos(a))]; const ya=Array.from({length:17},(_,i)=>yp(-1.5+3*i/16)); b.pipe(ya,ya.map(()=>6),b.F('A'),{seg:12,s:[0,1,0]}); for(const a of [-1.0,-.55,.55,1.0]){ const p=yp(a); b.ell([p[0]*1.03,p[1]-13,p[2]+3],[9,10,9],b.F('S'),{hull:.9,seg:20}); b.line([[p[0]*1.05,p[1]-15,p[2]+12.4],[p[0]*1.05,p[1]-22,p[2]+10]],1.2); } b.pipe([[0,232,102],[0,216,107],[0,196,105]],[[5,5],[11,8],[13,7]],b.tex(256,200,(g,w,h)=>{ g.fillStyle=C.R; g.fillRect(0,0,w,h); for(let i=0;i<9;i++) ink(g,[[w*(i+.5)/9,0],[w*(i+.5)/9,h*.55]],7,C.K); }),{cap:[1,0],seg:18});
  // thảm + yên
  b.sheet((u,v)=>{ const a=(u-.5)*2*1.62,t=.35+v*.32; return B.at(t,a,4.5+Math.abs(u-.5)*3); },44,10,b.tex(1300,560,(g,w,h)=>{ g.fillStyle=C.S; g.fillRect(0,0,w,h); const m=52; const r=[[m,m],[w-m,m],[w-m,h-m],[m,h-m]]; poly(g,r,C.A); ink(g,r,16,C.K,true); for(const x of [w*.17,w*.83]){ const q=6,P=art(g,C,(X,Y)=>[x+X*q,h/2+Y*q],q); for(let k=0;k<6;k++) P('M0 -7 q-7 -7 0 -15 q7 8 0 15 Z','C','K',2.6,`rotate(${k*60})`); P.e(0,0,7,7,'S','K',3.5); } }),2.3);
  for(const e of [-1,1]) for(let i=0;i<6;i++){ const p=B.at(.375+i*.053,e*1.64,7); b.pipe([p,[p[0],p[1]-14,p[2]]],[[5,3],[.8,.8]],b.F('R'),{n:2,seg:10,cap:[0,0],hull:.7,s:[0,0,1]}); }
  b.sheet((u,v)=>{ const a=(u-.5)*2*.95,t=.385+v*.25,e=Math.pow(Math.abs(v-.5)*2,2.4); return B.at(t,a,10+e*26*Math.max(0,1-Math.abs(u-.5)*1.7)); },30,16,b.tex(700,420,(g,w,h)=>{ g.fillStyle=C.M; g.fillRect(0,0,w,h); for(const y of [.14,.86]) ink(g,[[w*.1,h*y],[w*.5,h*y],[w*.9,h*y]],16,C.S); }),2.6);
  // đuôi
  b.pipe([[0,274,-104],[0,284,-126],[0,254,-144],[0,206,-142],[0,160,-138],[0,126,-140]],[[9,9],[15,12],[21,14],[22,13],[18,10],[3,3]],b.tex(768,900,(g,w,h)=>{ g.fillStyle=C.S; g.fillRect(0,0,w,h); for(let i=0;i<9;i++) ink(g,[[w*(i+.5)/9,h*.1],[w*(i+.5)/9+10,h*.45],[w*(i+.5)/9,h*.8]],15,C.K); }),{s:[-1,0,0]});
  }); }); const G=b.done(),seen=new Set(); // kéo phần trên sàn đứng cho đủ 92% chiều cao Vua
  G.traverse(m=>{ if(!m.isMesh||seen.has(m.geometry)) return; seen.add(m.geometry); const p=m.geometry.attributes.position; for(let i=0;i<p.count;i++){ const y=p.getY(i); if(y>78) p.setY(i,78+(y-78)*1.0208); } p.needsUpdate=true; });
  return G; }
