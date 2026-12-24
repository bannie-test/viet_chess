import { THREE, setMuc, Builder, TAU, ink, arc, poly, art, onC, revolve, V3 } from './core.js';
import { limb, scales } from './parts.js';
export const VOI=[[0,254,104],[0,218,128],[0,178,134],[0,144,128],[0,122,138],[0,134,150]];
export function voiTuong(b,voi){ const C=b.C; const V0=voi||VOI; b.pipe(V0,[[34,31],[28,26],[22,21],[17,17],[13,13],[11,10]],b.vt||(b.vt=b.tex(512,1400,(g,w,h)=>{ g.fillStyle=C.M; g.fillRect(0,0,w,h); for(let i=0;i<11;i++){ const y=h*(.93-.10-i*.066); ink(g,[[w*.24,y-14],[w*.5,y+12],[w*.76,y-14]],14,C.K); } })),{seg:28,n:44}); if(!voi) for(const x of [-5,5]) b.ell([x*.8,142,156],[2.4,2.6,2],b.F('K'),{hull:0,seg:10}); }
export function buildTuong(team='son',P0={}){ const b=new Builder(team,41),C=b.C,M=()=>b.F('M'); b.P=P0; b.lotus(122); b.seat(122); b.part('than',[0,78,0],()=>{
  // bốn chân
  const lg=b.tex(512,512,(g,w,h)=>{ g.fillStyle=C.M; g.fillRect(0,0,w,h); const y0=h*.80; g.fillStyle=C.S; g.fillRect(0,h*.58,w,h*.29); for(let i=0;i<9;i++) ink(g,[[w*i/9,h*.79],[w*(i+.5)/9,h*.62],[w*(i+1)/9,h*.79]],9,C.K); for(const y of [h*.58,y0,y0+h*.07]) ink(g,[[0,y],[w*.5,y+4],[w,y]],14,C.K); });
  for(const z of [50,-62]) b.both(sd=>b.part((z>0?'chanT':'chanS')+(sd>0?'P':'T'),[40,215,z],()=>{ b.pipe([[45,79,z],[45,110,z],[44,160,z],[40,215,z]],[29,25,29,37],lg,{cap:[0,1]}); for(const a of [-.62,0,.62]) b.ell([45+28.5*Math.sin(a),85,z+28.5*Math.cos(a)],[7.5,8.5,4.5],b.F('C'),{rot:[0,a,0],hull:.8,seg:16}); }));
  // mình
  const B=b.pipe([[0,226,-88],[0,238,-56],[0,240,-10],[0,242,34],[0,246,66]],[[54,54],[82,78],[86,82],[84,84],[62,66]],M(),{seg:48,cap:[.6,.6]});
  // bắp vai và mông
  b.both(()=>{ b.ell([55,204,46],[30,46,32],M(),{hull:.8}); b.ell([54,218,-62],[31,52,36],M(),{hull:.8}); b.line([[84,250,28],[88,218,22],[80,186,28]],1.9); b.line([[82,250,-36],[88,216,-30],[80,182,-36]],1.9); });

  // thảm lưng: phủ từ sống lưng xuống hai bên
  const cw=1500,ch=700; b.sheet((u,v)=>{ const a=(u-.5)*2*1.72, t=.31+v*.40; return B.at(t,a,6+Math.abs(u-.5)*3); },48,12,b.tex(cw,ch,(g,w,h)=>{ g.fillStyle=C.S; g.fillRect(0,0,w,h); const m=62; poly(g,[[m,m],[w-m,m],[w-m,h-m],[m,h-m]],C.A); ink(g,[[m,m],[w-m,m],[w-m,h-m],[m,h-m]],17,C.K,true); for(const x of [w*.21,w*.79]){ const c=[x,h/2],q=5.4; poly(g,arc(...c,29*q,0,TAU,40),C.C); ink(g,arc(...c,29*q,0,TAU,40),23,C.K); const P=art(g,C,(x,y)=>[c[0]+x*q,c[1]+y*q],q); for(let k=0;k<8;k++) P('M0 -9 q-8 -8 0 -17 q8 9 0 17 Z','M','K',2.6,`rotate(${k*45})`); P.e(0,0,8,8,'S','K',3.5); } }),2.3);
  for(const e of [-1,1]) for(let i=0;i<8;i++){ const p=B.at(.325+i*.053,e*1.74,9); b.pipe([p,[p[0]+e*1,p[1]-16,p[2]]],[[5.5,3],[.8,.8]],b.F(i%2?'S':'M'),{n:2,seg:10,cap:[0,0],hull:.7,s:[0,0,1]}); }
  // giáp cổ và giáp mông: vảy đồng viền xanh
  for(const [t0,t1] of [[.77,.93],[.13,.27]]) b.sheet((u,v)=>B.at(t0+v*(t1-t0),(u-.5)*2*1.55,6.5),44,8,b.tex(1500,300,(g,w,h)=>{ scales(g,C,w,h,20,4,9); g.fillStyle=C.A; g.fillRect(0,0,w,h*.13); g.fillRect(0,h*.87,w,h*.13); for(const y of [.13,.87]) ink(g,Array.from({length:50},(_,i)=>[i*w/49,h*y]),11,C.K); }),2.3);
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
  // sọ hai bướu, trán dô, gờ mày nặng
  b.ell([0,264,88],[52,64,42],M(),{seg:44}); b.both(()=>{ b.ell([21,304,82],[27,27,30],M(),{hull:.9}); b.ell([31,232,98],[20,26,24],M(),{hull:.7}); });
  const eye=b.tex(256,128,(g,w,h)=>{ g.fillStyle=C.C; g.fillRect(0,0,w,h); poly(g,arc(w*.5,h*.42,38,0,TAU,20,42),C.K); poly(g,arc(w*.46,h*.34,7,0,TAU,10,8),C.C); },{grain:.1});
  b.both(()=>{ b.ell([37,261,118],[8,8.5,7.5],eye,{rot:[.08,.42,0],hull:.95}); b.pipe([[15,259,133],[27,270,131],[43,275,116],[53,266,98]],[4,8,7.5,2.5],M(),{seg:14,hull:.9}); b.line([[28,253,125],[38,252,118],[46,254,108]],2); });
  // giáp trán: mũi nhọn xuống gốc vòi
  b.sheet((u,v)=>{ const x=(u-.5)*2,w=v<.42?33:33*(1-(v-.42)/.6),X=x*w,Y=322-v*74; const dy=(Y-264)/64,z0=88+42*Math.sqrt(Math.max(.05,1-dy*dy-(X/56)**2)); const bx=Math.abs(X)-21,by=Y-304,q=1-(bx/27)**2-(by/27)**2,z1=q>0?82+30*Math.sqrt(q):0; const m=1-((X/21)**2)*.0; return [X,Y,Math.max(z0,z1,Y>290?82+30*Math.sqrt(Math.max(0,1-(by/27)**2))*.98:0)+4.5+(1-Math.abs(x))*2.5]; },22,20,b.tex(900,900,(g,w,h)=>{ g.fillStyle=C.S; g.fillRect(0,0,w,h); const c=[w*.5,h*.30]; ink(g,[[w*.5,h*.02],[w*.5,h*.98]],20,C.K); for(const e of [-1,1]) for(const k of [0,1,2]) ink(g,[[w*.5,h*(.64+k*.12)],[w*(.5+e*.24),h*(.55+k*.12)],[w*(.5+e*.46),h*(.40+k*.14)]],14,C.K); poly(g,arc(...c,120,0,TAU,40),C.A); ink(g,arc(...c,120,0,TAU,40),22,C.K); poly(g,arc(...c,46,0,TAU,24),C.C); ink(g,arc(...c,46,0,TAU,24),16,C.K); }),2.5);
  // vòi
  if(!P0.voiRieng) voiTuong(b,P0.voi);
  // ngà lớn, cong vút lên, bịt đai kim loại
  b.both(()=>{ b.pipe([[26,226,106],[43,194,122],[60,176,136],[71,178,148],[73,200,156]],[13,12,10,7,1.2],b.F('C'),{seg:18,n:26}); b.pipe([[38,203,118],[48,188,126]],[14,13],b.F('S'),{seg:18,cap:[0,0],n:2,hull:.8}); });
  // tai: rìa gấp khúc, ép về sau
  b.both(()=>b.at([44,0,82],[0,.52,0],()=>{ const d='M246 286 C266 258 304 256 328 276 C338 294 332 312 340 328 C330 342 334 358 322 372 C314 376 312 394 296 408 C282 400 262 378 242 352 Z'; b.slab(d,10,b.slabTex(d,'M',P=>{ P('M260 302 C278 280 302 280 316 294 C322 318 316 348 298 378 C284 372 268 354 254 340 Z','W','K',3.5); P('M268 306 Q296 318 298 356 M264 324 Q282 334 286 358',null,'K',3); }),{ox:246,bevel:3}); }));
  });
  // đuôi
  b.pipe([[0,262,-104],[0,254,-122],[0,214,-130],[0,184,-131]],[7,6,5,4.5],M(),{seg:14}); b.pipe([[0,190,-131],[0,168,-133],[0,140,-131]],[4,9,1.5],b.F('K'),{seg:14,hull:.6});
  }); return b.done(); }
