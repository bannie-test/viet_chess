import { THREE, Builder, TAU, ink, arc, poly, star, art, onC } from './core.js';
import { head, fist, sword, disc, starP, scales, limb, pts2 } from './parts.js';
export function buildHau(team='son',P0={}){ const b=new Builder(team,23),C=b.C; b.P=P0; b.lotus(108); b.seat(108); b.part('than',[0,78,0],()=>{
  // chân, xà cạp, hài
  for(const x of [-30,30]){ b.ell([x,85,12],[15,10,27],b.F('C'),{hull:1}); b.pipe([[x,88,0],[x,120,0],[x*.95,160,0]],[14.5,17,19],b.tex(512,256,(g,w,h)=>{ g.fillStyle=C.S; g.fillRect(0,0,w,h); for(const y of [.35,.58,.8]) ink(g,[[0,h*y],[w*.5,h*(y-.04)],[w,h*y]],12,C.K); })); }
  // chiến bào
  const R=b.loft([[132,80,60],[137,81,61],[170,70,53],[214,54,42],[234,43,35]],b.tex(2048,512,(g,w,h)=>{ g.fillStyle=C.M; g.fillRect(0,0,w,h); g.fillStyle=C.S; g.fillRect(0,h*.82,w,h*.18); ink(g,Array.from({length:50},(_,i)=>[i*w/49,h*.82]),16,C.K); for(const u of [.03,.14,.24,.33,.67,.76,.86,.97]) ink(g,[[w*u,h*.3],[w*u+6,h*.76]],13,C.K); }),{capMat:b.F('K')});
  const sm=b.tex(420,560,(g,w,h)=>scales(g,C,w,h,3,6,13)); for(const s of [-1,1]) b.relief(R,s*.72,154,pts2(s<0?'M162 374 L190 380 L188 444 Q160 448 136 434 Z':'M238 374 L210 380 L212 444 Q240 448 264 434 Z',200+s*38,446),4,sm,{rings:6});
  const ta='M186 376 L214 376 L218 462 L200 480 L182 462 Z'; b.relief(R,0,140,pts2(ta,200,460),k=>7,b.slabTex(ta,'A',P=>{ P('M200 404 q12 14 0 30 q-12 -16 0 -30 Z','S','K',3.5); P('M190 450 L200 460 L210 450',null,'C',4); },6),{rings:6});
  // thân giáp vảy
  const T=b.loft([[214,41,33],[240,41,33],[280,45,36],[310,48,37],[332,42,31],[344,26,23]],b.tex(1800,760,(g,w,h)=>scales(g,C,w,h,15,9,14)));
  b.loft([[211,43,35],[214,46,38],[232,45,37],[235,42,34]],b.F('M'),{n:2,caps:false}); const bk='M184 370 L216 370 L212 392 L200 400 L188 392 Z'; b.at([0,4,40],[0,0,0],()=>b.slab(bk,9,b.slabTex(bk,'S',P=>P.e(200,382,6,6,'R','K',3),7)));
  b.relief(T,0,280,disc(30),k=>k<.72?4:7,b.tex(496,496,(g,w)=>{ const c=w/2; g.fillStyle=C.M; g.fillRect(0,0,w,w); poly(g,arc(c,c,184,0,TAU,50),C.C); ink(g,arc(c,c,184,0,TAU,50),26,C.K); const s=star(c,c,144,10); poly(g,s,C.S); ink(g,s,21,C.K,true); },{grain:.7}));
  // tay giơ kiếm (bên trái người xem) và tay hạ kiếm
  const br=b.tex(512,384,(g,w,h)=>{ g.fillStyle=C.S; g.fillRect(0,0,w,h); for(const y of [.22,.74]) ink(g,[[0,h*y],[w*.5,h*(y+.02)],[w,h*y]],16,C.K); });
  if(!P0.tayRieng){ const TA=P0.tayT||{l:[[-46,318,0],[-80,300,6],[-96,268,20],[-90,246,36]],f:[[-94,254,30],[-82,238,52],[-66,230,66]],h:[-54,227,72],k:[-.12,0,-.9],L:176}; limb(b,TA.l,[18,17,16,15],'M'); b.pipe(TA.f,[18,16.5,14.5],br,{cap:[0,0]}); fist(b,TA.h); if(!TA.no) sword(b,TA.h,TA.k,TA.L); }
  const TB=P0.tayP||{l:[[46,318,0],[78,300,4],[98,274,10],[102,256,14]],f:[[102,262,13],[104,236,18],[104,212,24]],h:[104,200,27],k:[.42,0,-2.72],L:122}; limb(b,TB.l,[18,17,16,15],'M'); b.pipe(TB.f,[18,16.5,14.5],br,{cap:[0,0]}); fist(b,TB.h); if(!TB.no) sword(b,TB.h,TB.k,TB.L);
  // vai giáp
  const pd=b.tex(512,320,(g,w,h)=>{ g.fillStyle=C.S; g.fillRect(0,0,w,h); g.fillStyle=C.M; g.fillRect(0,h*.6,w,h*.4); ink(g,Array.from({length:30},(_,i)=>[i*w/29,h*.6]),13,C.K); for(const u of [.2,.5,.8]) ink(g,arc(w*u,h*.38,24,0,TAU*.75,16),10,C.K); }); b.both(()=>b.ell([54,320,0],[27,24,30],pd,{rot:[0,0,-.42]}));
  // áo choàng
  const A0=1.32,cape=(u,v)=>{ const a=A0+(TAU-2*A0)*u, e=1-Math.pow(v,1.5), f=Math.sin(a*9)*7*v+Math.sin(a*4+1)*5*v, side=Math.abs(Math.sin(a)); const r=42+(92-14*side)*Math.pow(v,.92)+f, h=340-(248+(u-.5)*0)*v+Math.sin(a*9+1.2)*6*v; return [r*Math.sin(a)*1.02,h,r*Math.cos(a)*(.62+.44*v)-4]; };
  b.part('choang',[0,340,0],()=>{ b.sheet(cape,72,26,b.tex(1800,1080,(g,w,h)=>{ g.fillStyle=C.V; g.fillRect(0,0,w,h); g.fillStyle=C.S; g.fillRect(0,h*.94,w,h*.035); for(const y of [.94,.975]) ink(g,Array.from({length:50},(_,i)=>[i*w/49,h*y]),11,C.K); for(let i=0;i<9;i++){ const u=(i+.7)/9.4; ink(g,[[w*(.5+(u-.5)*.8),h*(.3+.05*(i%3))],[w*(.5+(u-.5)*.92),h*.6],[w*u,h*.92]],13,C.K); } const c=[w*.5,h*.54],q=5.2; poly(g,arc(...c,27*q,0,TAU,44,27*q*.92),C.S); ink(g,arc(...c,27*q,0,TAU,44,27*q*.92),20,C.K); poly(g,arc(...c,19*q,0,TAU,40,19*q*.92),C.C); ink(g,arc(...c,19*q,0,TAU,40,19*q*.92),14,C.K); const s=star(...c,15*q,12); poly(g,s,C.M); ink(g,s,11,C.K,true); }),2.4); });
  // khăn cổ
  b.loft([[318,31,28],[323,40,35],[333,40,36],[341,31,30],[344,27,27]],b.tex(1024,160,(g,w,h)=>{ g.fillStyle=C.R; g.fillRect(0,0,w,h); ink(g,Array.from({length:40},(_,i)=>[i*w/39,h*(.5+.12*Math.cos(i/39*TAU))]),10,C.K); }),{n:3});
  b.part('dau',[0,346,0],()=>{
  head(b,0,396,1.03,{war:true,hair:{top:-40}}); b.both(()=>b.ell([46,374,7],[5,5,5],b.F('S'),{hull:.7,seg:16}));
  // tóc dài sau lưng, hai lọn trước vai
  b.pipe([[0,436,-22],[0,392,-40],[0,340,-49],[0,300,-57],[0,276,-61]],[[37,24],[44,20],[44,15],[36,12],[14,5]],b.F('K'),{s:[-1,0,0],hull:.8}); for(const x of [-22,-8,8,22]) b.pipe([[x,400,-58],[x*1.1,350,-64],[x,306,-70]],[1,1,.6],b.F('C'),{hull:0,seg:6});
  b.both(()=>b.pipe([[40,414,-20],[48,374,-16],[52,340,2],[48,312,22]],[[9,12],[9,12],[8,11],[2,3]],b.F('K'),{hull:.7}));
  // tóc mái + dải khăn trán
  b.at([0,416,0],[-.30,0,0],()=>{ b.loft([[-3,44,44],[6,44.5,45],[18,41,42],[29,29,30],[33,13,13]],b.F('K'),{hull:.8}); b.loft([[-5,45,45.5],[-3,46.5,47.5],[7,46,46.5],[9,44,44.5]],b.F('R'),{n:2,caps:false,hull:.9}); b.ell([0,3,47.5],[8,8.5,4.5],b.F('S'),{hull:.8}); });
  // khăn vành: vòng quấn sau đầu
  b.ell([0,436,-20],[46,46,17],b.F('K'),{hull:0}); b.at([0,430,-22],[-.24,0,0],()=>{ const n=72,m=20,P=[],U=[]; const g=new THREE.TorusGeometry(60,1,m,n); const p=g.attributes.position,uv=g.attributes.uv; for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){ const k=j*(n+1)+i,a=i/n*TAU+Math.PI/2,q=j/m*TAU; const r=60+21*Math.cos(q); p.setXYZ(k,r*Math.cos(a),r*Math.sin(a),22*Math.sin(q)); uv.setXY(k,i/n,j/m); } g.computeVertexNormals(); b.add(g,b.tex(1024,512,(g,w,h)=>{ g.fillStyle=C.S; g.fillRect(0,0,w,h); for(const [v,wd,c] of [[.16,30,'M'],[.33,14,'K'],[.67,14,'K'],[.84,30,'M']]) ink(g,Array.from({length:50},(_,i)=>[i*w/49,h*v]),wd,C[c]); })); });
  // chim Lạc
  b.part('lac',[0,500,-24],()=>{
  b.at([0,2,-24],[0,0,0],()=>{ b.pipe([[-70,494,0],[-40,499,0],[-24,503,0],[0,503,0],[24,498,0],[60,489,0]],[[1.5,1.5],[4,4],[10,10],[13,12],[10,8],[17,2]],b.F('M'),{s:[0,0,1]}); for(const z of [-9,9]) b.ell([-27,505,z],[4,4,2],b.F('C'),{hull:.6,seg:14}); for(const s of [-1,1]) b.at([0,506,s*5],[s*.9,0,0],()=>{ const d='M182 600 C184 572 198 552 204 548 C212 536 230 528 252 526 C246 534 248 540 240 544 C248 547 244 555 234 557 C242 561 234 568 226 568 C232 580 224 594 218 600 Z'; b.slab(d,5,b.slabTex(d,s>0?'M':'M',P=>{ P('M206 592 Q216 566 240 546 M196 594 Q200 570 222 548',null,'S',4.5); }),{hull:.9}); }); });
  }); }); }); return b.done(); }
