import { scales } from './parts.js';
import { THREE, Builder, TAU, ink, arc, poly, art, SP, onC, V3 } from './core.js';
export function buildMa(team='son',P0={}){ const b=new Builder(team,53),C=b.C,M=()=>b.F('M'); b.P=P0; b.lotus(122); b.seat(122); b.part('than',[0,78,0],()=>{
  const hoof=(p,q,r0=13,r1=20)=>b.pipe([p,q],[r0,r1],b.F('K'),{cap:[0,0],n:2,seg:20,hull:.7});
  const lt=v=>b.tex(512,768,(g,w,h)=>{ g.fillStyle=C.M; g.fillRect(0,0,w,h); g.fillStyle=C.S; g.fillRect(0,h*v,w,h*.05); for(const y of [v,v+.05]) ink(g,[[0,h*y],[w*.5,h*y+3],[w,h*y]],13,C.K); }); const L1=lt(.85);
  // chân có khớp gối và cổ chân rõ, bắp nở ở trên
  const front=()=>{ b.part('chanA',[29,234,36],()=>{ b.pipe([[35,96,43],[35,112,44],[35,134,46],[35,158,49],[34,176,47],[33,204,42],[30,244,34]],[14.5,10.5,10.5,16,15,24,34],L1,{cap:[0,1]}); hoof([35,103,43],[35,79,46],14,22); b.line([[45,188,60],[50,208,54],[52,230,42]],1.5); }); }; if(!P0.chom) front();
  b.both(()=>{ b.pipe([[37,96,-88],[37,112,-90],[37,132,-95],[37,156,-103],[37,176,-92],[36,202,-76],[33,238,-62]],[14.5,10.5,11,16,18,33,42],L1,{cap:[0,1]}); hoof([37,103,-88],[37,79,-84],14,22); });
  // chân co cao, đạp mây
  const front2=()=>b.part('chanB',[-32,236,40],()=>{ b.pipe([[-32,242,40],[-36,218,74],[-38,204,102],[-38,190,110],[-38,168,100],[-38,150,90]],[34,25,16.5,14,10.5,12.5],b.F('M'),{cap:[1,0]}); hoof([-38,154,92],[-39,131,80],13,21); b.line([[-52,232,66],[-54,216,86],[-52,204,102]],1.5); }); if(!P0.chom) front2();
  if(!P0.chom) for(const [x,y,z,r] of [[-42,98,88,19],[-60,92,84,15],[-26,93,94,15],[-44,90,106,15],[-40,92,72,15]]) b.ell([x,y,z],[r,r*.86,r],b.fcl||(b.fcl=b.tex(512,256,(g,w,h)=>{ g.fillStyle=C.C; g.fillRect(0,0,w,h); for(const u of [.18,.5,.84]) ink(g,SP(w*u,h*.46,34,1).slice(1).split(' L').map(s=>s.split(' ').map(Number)),9,C.K); },{grain:.2})));
  b.part('minh',[0,205,-72],()=>{ if(P0.chom){ front(); front2(); }
  // mình (đuôi -> ức)
  const B=b.pipe([[0,250,-92],[0,256,-62],[0,246,-14],[0,248,28],[0,246,62]],[[46,46],[66,62],[56,52],[62,64],[46,54]],b.tex(1536,1024,(g,w,h)=>{ g.fillStyle=C.M; g.fillRect(0,0,w,h); for(const u of [.24,.76]) ink(g,SP(w*u,h*.84,62,1.3,u<.5?1:-1).slice(1).split(' L').map(s=>s.split(' ').map(Number)),20,C.S); }),{seg:44,cap:[.6,.6]});
  // bắp vai, ức và mông: khối nổi, có nét khắc ở mép cơ
  b.both(()=>{ b.ell([25,240,82],[25,34,24],M(),{hull:.8}); b.ell([42,236,40],[25,44,32],M(),{rot:[.25,0,0],hull:.8}); b.ell([42,240,-70],[27,48,42],M(),{rot:[-.3,0,0],hull:.8}); b.line([[62,272,18],[68,248,24],[66,222,34],[57,202,46]],1.8); b.line([[60,276,-50],[69,250,-40],[66,220,-46],[56,198,-60]],1.8); b.line([[4,262,100],[3,244,107],[3,222,104]],1.6); });
  // cổ vươn cong, gáy dày
  let N,HD; b.part('co',[0,275,30],()=>{
  N=b.pipe([[0,256,26],[0,312,34],[0,366,36],[0,414,48],[0,440,66]],[[54,62],[42,56],[32,46],[27,37],[22,26]],M(),{seg:36,cap:[0,1]});
  b.both(()=>{ b.line([[33,384,62],[40,346,66],[46,308,72],[42,280,86]],1.8); b.line([[30,396,30],[38,356,22],[47,316,14]],1.5); });
  // đầu hình nêm: trán rộng, hàm bạnh, mõm gọn
  HD=b.pipe([[0,440,58],[0,434,84],[0,406,108],[0,376,124],[0,354,130]],[[24,26],[28,32],[21,27],[15.5,18],[17,16]],M(),{seg:36,cap:[1,.8]});
  const eye=b.tex(256,128,(g,w,h)=>{ g.fillStyle=C.C; g.fillRect(0,0,w,h); poly(g,arc(w*.5,h*.40,38,0,TAU,20,42),C.K); poly(g,arc(w*.46,h*.32,7,0,TAU,10,8),C.C); },{grain:.1});
  b.both(()=>{ b.ell([15,408,84],[14,27,25],M(),{rot:[-.35,0,0],hull:.8}); // hàm
    b.ell([24.5,425,100],[7,8,9],eye,{rot:[-.05,.72,0],hull:.95}); b.pipe([[8,432,117],[20,433,110],[31,430,97],[33,419,82]],[3.5,7,6.5,2.5],M(),{seg:12,hull:.9}); b.line([[17,415,110],[25,416,103],[30,418,94]],1.9); // mắt sâu dưới gờ mày
    b.line([[24,410,104],[20,394,115],[17,378,127]],1.7); b.line([[27,424,72],[31,404,70],[25,386,82]],1.8);
    b.ell([11,363,142],[7,8,6],M(),{rot:[-.4,.5,0],hull:.9,seg:16}); b.ell([13,363,146.5],[3.8,5.4,2.8],b.F('K'),{hull:0,rot:[-.4,.6,0],seg:12}); b.line([[0,343,144],[12,345,139],[18,352,126],[18,362,114]],2.2); });
  // tai nhọn, dựng về trước
  b.both(()=>b.at([15,456,62],[.12,.35,-.16],()=>{ const d='M222 148 C234 128 232 108 221 90 C208 104 203 126 207 146 Z'; b.slab(d,10,b.slabTex(d,'M',P=>P('M220 140 C226 126 226 114 221 106 C214 116 211 128 213 138 Z','W','K',3)),{ox:214,oy:148,bevel:2.5}); },[.86,.86,.86]));
  // giáp mặt: tấm che trán có gờ giữa
  b.sheet((u,v)=>{ const x=(u-.5)*2,w=v<.3?.74+v*.5:.89-(v-.3)*.75; return HD.at(.17+v*.62,x*w,4.5+(1-Math.abs(x))*3.5); },16,14,b.tex(420,900,(g,w,h)=>{ g.fillStyle=C.S; g.fillRect(0,0,w,h); ink(g,[[w*.5,h*.03],[w*.5,h*.5]],13,C.K); ink(g,[[w*.5,h*.72],[w*.5,h*.97]],13,C.K); for(const k of [0,1,2]) for(const e of [-1,1]) ink(g,[[w*.5,h*(.80-k*.1)],[w*(.5+e*.42),h*(.86-k*.1)]],9,C.K); }),2.4);
  { const q=HD.at(.36,0,7); b.ell(q,[7.5,9,5.5],b.F('A'),{rot:[-.7,0,0],seg:18,hull:.9}); }
  // dây cương
  const S=b.F('S'); const loop=(P,t,z)=>{ const p=Array.from({length:21},(_,i)=>P.at(t,i/20*TAU,z)); b.pipe(p,p.map(()=>3.6),b.F('A'),{seg:8,cap:[0,0],n:60,hull:.7,s:[0,.8,.6]}); }; loop(HD,.8,2.4);
  b.both(()=>{ const e=HD.at(.8,Math.PI/2,3); b.pipe([e,[24,400,98],[31,420,74],[25,444,56]],[3,3,3,3],b.F('A'),{seg:8,hull:.7}); b.ell(e,[5,8,8],S,{hull:.8,seg:18}); b.pipe([e,[36,350,96],[48,318,62],[48,302,24],[26,308,6]],[3,3,3,3,3],b.F('A'),{seg:8,hull:.7}); });
  // bờm: các lọn nhọn như lửa, bạt gió về sau
  const lock=(c,p,r)=>b.pipe(p,r,b.F(c),{seg:16,s:[1,0,0]});
  lock('S',[[0,452,72],[0,476,66],[0,492,44],[0,512,26]],[[9,8],[11,10],[8,8],[1,1]]); b.both(()=>lock('A',[[5,450,64],[9,470,54],[10,480,34],[13,496,18]],[[8,7],[9,8],[6,6],[1,1]]));
  for(let i=0;i<7;i++){ const p=N.at(.93-i*.125,0,-7),sd=i%2?1:-1,k=.92+i*.05; lock(i%2?'A':'S',[p,[sd*5,p[1]+9*k,p[2]-17*k],[sd*10,p[1]+1,p[2]-36*k],[sd*8,p[1]+13*k,p[2]-55*k]],[[13*k,13],[14*k,15],[9*k,9],[1,1]]); b.line([[sd*4,p[1]+23*k,p[2]-14*k],[sd*9,p[1]+13,p[2]-34*k],[sd*8,p[1]+16*k,p[2]-48*k]],1.4); }
  });
  // giáp ức: vảy phủ dưới vòng lục lạc
  b.sheet((u,v)=>{ const a=-1.5+3*u,c=Math.max(0,Math.cos(a)); return [(70-v*8*c)*Math.sin(a),284-52*Math.cos(a)-v*(24+34*c*c),32+74*Math.max(-.2,Math.cos(a))+Math.sin(v*Math.PI)*7*c]; },40,10,b.tex(1200,360,(g,w,h)=>{ scales(g,C,w,h,13,4,9); g.fillStyle=C.A; g.fillRect(0,h*.86,w,h*.14); ink(g,Array.from({length:40},(_,i)=>[i*w/39,h*.86]),12,C.K); }),2.3);
  // yếm lục lạc
  const yp=a=>[71*Math.sin(a),285-52*Math.cos(a),33+75*Math.max(-.2,Math.cos(a))]; const ya=Array.from({length:17},(_,i)=>yp(-1.5+3*i/16)); b.pipe(ya,ya.map(()=>6),b.F('A'),{seg:12,s:[0,1,0]}); for(const a of [-1.0,-.55,.55,1.0]){ const p=yp(a); b.ell([p[0]*1.03,p[1]-13,p[2]+3],[9,10,9],b.F('S'),{hull:.9,seg:20}); b.line([[p[0]*1.05,p[1]-15,p[2]+12.4],[p[0]*1.05,p[1]-22,p[2]+10]],1.2); } 
  // thảm + yên
  b.sheet((u,v)=>{ const a=(u-.5)*2*1.62,t=.35+v*.32; return B.at(t,a,4.5+Math.abs(u-.5)*3); },44,10,b.tex(1300,560,(g,w,h)=>{ g.fillStyle=C.S; g.fillRect(0,0,w,h); const m=52; const r=[[m,m],[w-m,m],[w-m,h-m],[m,h-m]]; poly(g,r,C.A); ink(g,r,16,C.K,true); for(const x of [w*.17,w*.83]){ const q=6,P=art(g,C,(X,Y)=>[x+X*q,h/2+Y*q],q); for(let k=0;k<6;k++) P('M0 -7 q-7 -7 0 -15 q7 8 0 15 Z','C','K',2.6,`rotate(${k*60})`); P.e(0,0,7,7,'S','K',3.5); } }),2.3);
  for(const e of [-1,1]) for(let i=0;i<6;i++){ const p=B.at(.375+i*.053,e*1.64,7); b.pipe([p,[p[0],p[1]-14,p[2]]],[[5,3],[.8,.8]],b.F('R'),{n:2,seg:10,cap:[0,0],hull:.7,s:[0,0,1]}); }
  b.sheet((u,v)=>{ const a=(u-.5)*2*.95,t=.385+v*.25,e=Math.pow(Math.abs(v-.5)*2,2.4); return B.at(t,a,10+e*26*Math.max(0,1-Math.abs(u-.5)*1.7)); },30,16,b.tex(700,420,(g,w,h)=>{ g.fillStyle=C.M; g.fillRect(0,0,w,h); for(const y of [.14,.86]) ink(g,[[w*.1,h*y],[w*.5,h*y],[w*.9,h*y]],16,C.S); }),2.6);
  // đuôi
  const duoi=(c,p,r)=>b.pipe(p,r,b.F(c),{seg:18,s:[-1,0,0]});
  duoi('S',[[0,280,-100],[0,304,-120],[0,286,-142],[0,236,-146],[0,186,-134],[0,146,-146]],[[10,9],[15,12],[20,14],[21,13],[14,9],[1.5,1.5]]);
  b.both(()=>duoi('A',[[7,290,-122],[15,268,-138],[20,226,-136],[19,192,-124],[25,166,-134]],[[8,7],[11,9],[12,9],[8,7],[1.2,1.2]])); for(const x of [-7,0,7]) b.line([[x,290,-153],[x*1.3,240,-160],[x*.8,196,-146]],1.4);
  }); }); const G=b.done(),seen=new Set(); // kéo phần trên sàn đứng cho đủ 92% chiều cao Vua
  G.traverse(m=>{ if(!m.isMesh||seen.has(m.geometry)) return; seen.add(m.geometry); const p=m.geometry.attributes.position; for(let i=0;i<p.count;i++){ const y=p.getY(i); if(y>78) p.setY(i,78+(y-78)*1.0208); } p.needsUpdate=true; });
  return G; }
