import { THREE, setMuc, Builder, TAU, ink, arc, poly, art, onC, revolve, V3 } from './core.js';
import { limb } from './parts.js';
export const VOI=[[0,250,106],[0,222,124],[0,184,127],[0,152,124],[0,134,130],[0,136,142]];
export function voiTuong(b,voi){ const C=b.C; const V0=voi||VOI; b.pipe(V0,[[27,25],[24,22],[20,19],[17,17],[16,15],[14,13]],b.vt||(b.vt=b.tex(512,1400,(g,w,h)=>{ g.fillStyle=C.M; g.fillRect(0,0,w,h); for(let i=0;i<9;i++){ const y=h*(.93-.07-i*.075); ink(g,[[w*.24,y-14],[w*.5,y+12],[w*.76,y-14]],14,C.K); } })),{seg:28,n:44}); if(!voi) for(const x of [-5,5]) b.ell([x,139,152.5],[2.6,3.4,2],b.F('K'),{hull:0,seg:10}); }
export function buildTuong(team='son',P0={}){ const b=new Builder(team,41),C=b.C,M=()=>b.F('M'); b.P=P0; b.lotus(122); b.seat(122); b.part('than',[0,78,0],()=>{
  // bốn chân
  const lg=b.tex(512,512,(g,w,h)=>{ g.fillStyle=C.M; g.fillRect(0,0,w,h); const y0=h*.80; g.fillStyle=C.S; g.fillRect(0,y0,w,h*.07); for(const y of [y0,y0+h*.07]) ink(g,[[0,y],[w*.5,y+4],[w,y]],14,C.K); });
  for(const z of [50,-62]) b.both(sd=>b.part((z>0?'chanT':'chanS')+(sd>0?'P':'T'),[40,215,z],()=>{ b.pipe([[45,79,z],[45,110,z],[44,160,z],[40,215,z]],[25,24,27,32],lg,{cap:[0,1]}); for(const a of [-.62,0,.62]) b.ell([45+25*Math.sin(a),84,z+25*Math.cos(a)],[6.5,7.5,4],b.F('C'),{rot:[0,a,0],hull:.8,seg:16}); }));
  // mình
  const B=b.pipe([[0,226,-88],[0,238,-56],[0,240,-10],[0,238,34],[0,240,66]],[[52,54],[80,80],[86,84],[80,80],[56,60]],M(),{seg:48,cap:[.6,.6]});
  // thảm lưng: phủ từ sống lưng xuống hai bên
  const cw=1500,ch=700; b.sheet((u,v)=>{ const a=(u-.5)*2*1.72, t=.36+v*.36; return B.at(t,a,5+Math.abs(u-.5)*3); },48,12,b.tex(cw,ch,(g,w,h)=>{ g.fillStyle=C.S; g.fillRect(0,0,w,h); const m=62; poly(g,[[m,m],[w-m,m],[w-m,h-m],[m,h-m]],C.A); ink(g,[[m,m],[w-m,m],[w-m,h-m],[m,h-m]],17,C.K,true); for(const x of [w*.21,w*.79]){ const c=[x,h/2],q=5.4; poly(g,arc(...c,29*q,0,TAU,40),C.C); ink(g,arc(...c,29*q,0,TAU,40),23,C.K); const P=art(g,C,(x,y)=>[c[0]+x*q,c[1]+y*q],q); for(let k=0;k<8;k++) P('M0 -9 q-8 -8 0 -17 q8 9 0 17 Z','M','K',2.6,`rotate(${k*45})`); P.e(0,0,8,8,'S','K',3.5); } }),2.3);
  for(const e of [-1,1]) for(let i=0;i<8;i++){ const p=B.at(.375+i*.047,e*1.74,8); b.pipe([p,[p[0]+e*1,p[1]-16,p[2]]],[[5.5,3],[.8,.8]],b.F(i%2?'S':'M'),{n:2,seg:10,cap:[0,0],hull:.7,s:[0,0,1]}); }
  // bành voi
  b.loft([[306,46,38],[318,47,39],[350,55,47]],b.tex(1400,220,(g,w,h)=>{ g.fillStyle=C.M; g.fillRect(0,0,w,h); for(let i=0;i<20;i++) ink(g,[[w*(i+.5)/20,h*.3],[w*(i+.5)/20,h*.78]],20,C.S); }),{e:5,n:3,capMat:b.F('W')}); 
  b.loft([[348,56,48],[350,59,51],[360,61,53],[362,58,50]],b.F('S'),{e:5,n:2,capMat:b.F('W')});
  // lọng
  b.part('long',[0,350,0],()=>{
  b.pipe([[0,330,0],[0,420,0],[0,516,0]],[4.5,4.5,4.5],b.F('S'),{seg:12});
  const um=b.tex(2048,512,(g,w,h)=>{ g.fillStyle=C.M; g.fillRect(0,0,w,h); for(let i=0;i<8;i++) ink(g,[[w*(i+.5)/8,0],[w*(i+.5)/8,h]],17,C.K); }); const pr=[]; for(let i=0;i<=12;i++){ const a=i/12*Math.PI/2; pr.push([88*Math.cos(a),454+72*Math.pow(Math.sin(a),1.05)]); } pr[12][0]=0; b.add(revolve(pr),um);
  b.add(revolve([[87,436],[91,438],[90,454],[86,456]]),b.F('S')); b.add(revolve([[0,470],[50,462],[87,437]]),b.F('W'),0);
  for(let i=0;i<24;i++){ const a=i/24*TAU,p=onC(88,a,438); b.pipe([p,onC(88,a,421)],[[7,3],[.8,.8]],b.F(i%2?'A':'C'),{n:2,seg:10,cap:[0,0],hull:.75,s:[Math.cos(a),0,-Math.sin(a)]}); }
  b.pipe([[0,522,0],[0,536,0],[0,554,0]],[8,9,1],b.F('S'),{cap:[0,1]});
  });
  // đầu
  b.part('dau',[0,262,62],()=>{
  const W=1536,H=768,hc=[0,262,88],hr=[50,66,42]; b.ell(hc,hr,b.tex(W,H,(g)=>{ g.fillStyle=C.M; g.fillRect(0,0,W,H); const map=(x,y)=>{ const dy=Math.max(-.99,Math.min(.99,(338-y)/66)),v=Math.acos(dy)/Math.PI; const r=50*Math.sqrt(1-dy*dy); return [(Math.asin(Math.max(-1,Math.min(1,(x-200)/Math.max(r,1))))/TAU+.5)*W,v*H]; }; const q=W/(TAU*46),P=art(g,C,map,q);
    P('M160 312 C160 262 180 272 200 272 C220 272 240 262 240 312 C230 298 212 296 200 326 C188 296 170 298 160 312 Z','S','K',4.5); P.e(200,288,8,7,'A','K',3.5);
    for(const x of [175,225]){ setMuc(1); P(`M${x-13} 336 Q${x} 323 ${x+13} 336 Q${x} 346 ${x-13} 336 Z`,'C','K',3.5); setMuc(-1); P(`M${x} 333 l0 2`,null,'K',8); setMuc(1); P(`M${x-15} 321 Q${x} 309 ${x+15} 321`,null,'K',3.5); setMuc(0); } },{grain:.7}),{seg:48});
  // vòi + ngà
  if(!P0.voiRieng) voiTuong(b,P0.voi);
  b.both(()=>b.pipe([[22,222,112],[33,198,128],[39,180,140],[40,170,149]],[9.5,8,5.5,1.5],b.F('C'),{seg:16}));
  // tai
  b.both(()=>b.at([44,0,84],[0,.5,0],()=>{ const d='M250 296 C292 274 338 300 332 350 C328 392 294 416 270 412 C262 392 250 376 242 356 Z'; b.slab(d,9,b.slabTex(d,'M',P=>{ P('M262 310 C292 296 322 314 318 348 C314 376 294 396 278 396 C274 380 266 368 258 354 Z','P','K',3.5); P('M278 326 Q298 336 294 370 M270 340 Q282 350 282 372',null,'M',4); }),{ox:246,bevel:3}); }));
  });
  // đuôi
  b.pipe([[0,262,-104],[0,254,-122],[0,214,-130],[0,184,-131]],[7,6,5,4.5],M(),{seg:14}); b.pipe([[0,190,-131],[0,168,-133],[0,140,-131]],[4,9,1.5],b.F('K'),{seg:14,hull:.6});
  }); return b.done(); }
