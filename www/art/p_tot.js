import { THREE, Builder, TAU, ink, arc, poly, SP, onC, revolve, V3 } from './core.js';
import { head, fist, limb } from './parts.js';
export function buildTot(team='son',P0={}){ const b=new Builder(team,31),C=b.C; b.P=P0; b.sam=1; b.lotus(100); b.seat(100); b.part('than',[0,78,0],()=>{
  b.both(()=>{ b.at([26,78,11],[0,.14,0],()=>b.loft([[0,18,31],[1,19.5,32.5],[8,19,32]],b.F('S'),{n:2,seg:40,capMat:b.F('K')})); // hài vải: đế vàng, mũi hơi hếch, viền cổ
    b.pipe([[23,97,-16],[24,99,-6],[26,96,9],[28.5,92.5,24],[30.5,92.5,35],[32,99,43]],[[12,11],[16.5,15],[17,13],[15.5,9.5],[11.5,7],[2.5,2.5]],b.F('K'),{seg:28,n:26,hull:.7}); b.pipe([[23.6,103,-3],[23.5,110,-2]],[18.6,18.4],b.F('A'),{cap:[0,0],n:2,hull:.8});
    b.pipe([[24,92,-2],[23,120,0],[22,160,0]],[17,17,19],b.tex(512,256,(g,w,h)=>{ g.fillStyle=C.C; g.fillRect(0,0,w,h); for(const y of [.4,.62]) ink(g,[[0,h*y],[w*.5,h*(y-.05)],[w,h*y]],12,C.K); })); });
  const L=b.loft([[136,66,52],[141,67,53],[180,61,48],[230,52,41],[270,44,34],[284,34,28]],b.tex(2048,760,(g,w,h)=>{ g.fillStyle=C.M; g.fillRect(0,0,w,h); g.fillStyle=C.S; g.fillRect(0,h*.88,w,h*.12); ink(g,Array.from({length:50},(_,i)=>[i*w/49,h*.88]),16,C.K); for(const u of [.5,.002,.998]) ink(g,[[w*u,h*.08],[w*u+4,h*.5],[w*u,h*.98]],16,C.K); for(const y of [.36,.52,.68]) ink(g,[[w*.485,h*y],[w*.515,h*y]],13,C.K); for(const u of [.2,.32,.68,.8]) ink(g,[[w*u,h*.6],[w*u,h*.84]],12,C.K); }),{capMat:b.F('K')});
  // giáo (đứng trước vành nón)
  b.part('giao',[84,232,48],()=>{
  const p0=[72,79,34],p1=[93,410,58]; b.pipe([p0,[82.5,241,46],p1],[5.5,5.5,5.5],b.F('S'),{seg:12,cap:[1,0]}); b.at([93,410,58],[.05,0,-.064],()=>{ const s='M300 128 C284 152 284 174 292 194 L308 194 C316 174 316 152 300 128 Z'; b.slab(s,9,b.slabTex(s,'C',P=>P('M300 144 L300 194',null,'K',3)),{ox:300,oy:196,bevel:2}); b.pipe([[0,4,0],[0,-12,0],[0,-28,0]],[10,13,15],b.tex(256,128,(g,w,h)=>{ g.fillStyle=C.M; g.fillRect(0,0,w,h); for(let i=0;i<9;i++) ink(g,[[w*(i+.5)/9,h*.35],[w*(i+.5)/9,h]],7,C.K); }),{cap:[0,0],seg:18}); });
  });
  // tay cầm giáo, tay cầm khiên
  const TG=P0.tayG||{l:[[40,270,0],[70,248,4],[84,228,20],[84,226,38]],c:[[84.5,226,33],[84.5,227,42]],h:[84,232,48]};
  if(!P0.tayRieng){ limb(b,TG.l,[18,18,17,16]); b.pipe(TG.c,[17.5,17.5],b.F('S'),{cap:[0,0],n:2}); fist(b,TG.h,[0,.2,0]); }
  limb(b,[[-40,270,0],[-68,244,6],[-70,216,28],[-56,200,48]],[18,18,17,14]);
  b.part('khien',[-52,196,66],()=>{ b.at([-52,196,66],[-.05,-.2,0],()=>{ const g=revolve([[0,-9],[62,-3],[66,0],[63,4],[44,10],[14,15],[0,16]],64); const uv=g.attributes.uv,p=g.attributes.position; for(let i=0;i<p.count;i++) uv.setXY(i,.5+p.getX(i)/132,.5-p.getZ(i)/132); g.rotateX(Math.PI/2); b.add(g,b.tex(1056,1056,(g,w)=>{ const c=w/2,q=8; g.fillStyle=C.S; g.fillRect(0,0,w,w); for(const [r,k] of [[55,'M'],[42,'C']]){ poly(g,arc(c,c,r*q,0,TAU,70),C[k]); ink(g,arc(c,c,r*q,0,TAU,70),34,C.K); } ink(g,SP(c,c,35*q,4).slice(1).split(' L').map(s=>s.split(' ').map(Number)),22,C.K); poly(g,arc(c,c,12*q,0,TAU,30),C.S); ink(g,arc(c,c,12*q,0,TAU,30),32,C.K); for(let k=0;k<16;k++) poly(g,arc(c+60.5*q*Math.cos(k*TAU/16),c+60.5*q*Math.sin(k*TAU/16),19,0,TAU,12),C.K); }),1); });
  });
  // khăn cổ
  b.loft([[250,44,36],[258,50,43],[272,48,42],[283,36,33],[287,28,27]],b.F('A'),{n:3}); for(const [d,r] of [['M196 342 L184 374 L199 366 L204 344 Z',.1],['M200 342 L214 376 L222 362 L208 340 Z',-.1]]) b.at([0,-2,44],[-.12,0,0],()=>b.slab(d,6,b.F('A'),{hull:.9}));
  head(b,0,328,1.06,{hair:{top:-38}});
  // quai nón
  b.part('non',[0,400,0],()=>{
  b.both(()=>b.line([[50,362,4],[47,322,15],[33,292,28],[11,278,38]],1.7));
  b.at([0,359,0],[-.13,0,0],()=>b.at([0,-352,0],[0,0,0],()=>{
  // nón
  const hat=b.tex(2048,1024,(g,w,h)=>{ g.fillStyle=C.S; g.fillRect(0,0,w,h); for(const y of [.28,.5,.72]) ink(g,Array.from({length:60},(_,i)=>[i*w/59,h*y+Math.sin(i*1.3)*3]),16,C.K); for(let i=0;i<16;i++) ink(g,[[w*(i+.5)/16,0],[w*(i+.5)/16,h]],15,C.K); });
  b.add(revolve([[97,352],[96,360],[62,378],[34,402],[16,428],[11,441]].reduce((o,p,i,a)=>{ if(i) for(let t=1;t<=4;t++) o.push([a[i-1][0]+(p[0]-a[i-1][0])*t/4,a[i-1][1]+(p[1]-a[i-1][1])*t/4]); else o.push(p); return o; },[])),hat); b.add(revolve([[0,392],[40,380],[97,352]].reverse().map(p=>p).reverse()),b.tex(1024,256,(g,w,h)=>{ g.fillStyle=C.W; g.fillRect(0,0,w,h); for(let i=0;i<24;i++) ink(g,[[w*(i+.5)/24,0],[w*(i+.5)/24,h]],7,C.K); }),0);
  b.loft([[436,16,16],[438,17,17],[452,12.5,12.5],[455,10,10]],b.F('M'),{n:3,seg:32}); b.pipe([[0,452,0],[0,466,0],[0,486,0]],[7,7.5,1],b.F('C'),{cap:[0,1]});
  }));
  }); }); return b.done(); }
