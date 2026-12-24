import { THREE, Builder, TAU, wob, shaftR, tex, ink, arc, poly, star, paint, geo, gridIdx, revolve, onC } from './core.js';
export function buildXe(team='son',P0={}){
  const b=new Builder(team),C=b.C; const add=(g,m,h=true)=>b.add(g,m,h?1:0), line=(p,r,c)=>b.line(p,r,c), ring=(r,h,w)=>b.ring(r,h,w), flat=f=>b.flat(f);
  b.P=P0; b.lotus(116); b.part('than',[0,78,0],()=>{
  // bệ tháp: vảy sóng
  add(revolve([[108,74],[104,110]]),paint(tex(2048,110,(g,w,h)=>{ g.fillStyle=C.S; g.fillRect(0,0,w,h); const n=30,s=w/n; for(let i=0;i<n;i++){ const x=(i+.5)*s,y=h*.74; poly(g,arc(x,y,s*.46,Math.PI,TAU,18,h*.52),i%2?C.C:C.M); ink(g,arc(x,y,s*.46,Math.PI,TAU,18,h*.52),7,C.K); ink(g,arc(x,y,s*.2,Math.PI,TAU,12,h*.24),5.5,C.K);} ink(g,Array.from({length:60},(_,i)=>[i*w/59,h*.75]),6,C.K); })));
  add(revolve([[90,74],[108,74]]),flat(C.S),false); add(revolve([[104,110],[84,110]]),flat(C.S)); ring(108,74.5); ring(104,110);
  add(revolve([[100,110],[92,133]]),flat(C.A)); add(revolve([[92,133],[78,133]]),flat(C.A)); ring(100,111); ring(92,133);
  // thân gạch
  const prof=[]; for(let i=0;i<=24;i++){ const h=132+206*i/24; prof.push([shaftR(h),h]); }
  add(revolve(prof),paint(tex(2880,1200,(g,w,h)=>{ g.fillStyle=C.M; g.fillRect(0,0,w,h); const rows=9,rh=h/rows,n=15;
    for(let r=0;r<rows;r++){ const y=r*rh; if(r) ink(g,Array.from({length:70},(_,i)=>[i*w/69,y+Math.sin(i/69*TAU*6+r)*4]),13,C.K);
      for(let i=0;i<n;i++){ const x=(i+(r%2?.5:0)+.08*wob(i*7+r))*w/n; ink(g,[[x,y],[x+wob(i+r)*8,y+rh]],13,C.K);} } })));
  ring(84,133.5);
  // phù điêu uốn theo thân
  const relief=(th,h0,out,zf,map,rings=10)=>{ const n=out.length,P=[],U=[]; const xs=out.map(p=>p[0]),ys=out.map(p=>p[1]); const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    const at=(x,y,z)=>{ const h=h0+y,r=shaftR(h); return onC(r+z,th+x/r,h); };
    const K=[]; for(let k=0;k<=rings;k++) K.push([k/rings,zf(k/rings)]); K.push([1,-3]);
    K.forEach(([k,z])=>{ for(let i=0;i<=n;i++){ const p=out[i%n]; P.push(...at(p[0]*k,p[1]*k,z)); U.push((p[0]*k-x0)/(x1-x0),(p[1]*k-y0)/(y1-y0)); } });
    add(geo(P,U,gridIdx(n,K.length-1)),paint(map)); return (k,z)=>out.map(p=>at(p[0]*k,p[1]*k,z)); };
  const disc=Array.from({length:40},(_,i)=>[33*Math.cos(-i/40*TAU),33*Math.sin(-i/40*TAU)]);
  const drum=tex(420,420,(g,w)=>{ const c=w/2,q=w/66; g.fillStyle=C.S; g.fillRect(0,0,w,w); poly(g,arc(c,c,24*q,0,TAU,50),C.C); ink(g,arc(c,c,24*q,0,TAU,50),3.6*q,C.K); const s=star(c,c,19*q,12); poly(g,s,C.M); ink(g,s,2.6*q,C.K,true); },{grain:.7});
  for(const t of [0,Math.PI]){ const e=relief(t,262,disc,k=>k<.72?3:7,drum); line(e(1,7),2.2,true); }
  const arch=(hw,H)=>{ const p=[[-hw,0]],n=22,s=H-hw; for(let i=1;i<=4;i++) p.push([-hw,s*i/4]); for(let i=1;i<n;i++){ const a=Math.PI-Math.PI*i/n; p.push([hw*Math.cos(a),s+hw*Math.sin(a)]); } for(let i=4;i>=0;i--) p.push([hw,s*i/4]); for(let i=1;i<8;i++) p.push([hw-2*hw*i/8,0]); return p; };
  const px=(p,hw,H,w,h,k=1)=>p.map(([x,y])=>[(x*k+hw)/(2*hw)*w,h-y*k/H*h]);
  const gO=arch(38,86), gate=tex(456,516,(g,w,h)=>{ g.fillStyle=C.S; g.fillRect(0,0,w,h); const s=h-(86-38)*6,c=w/2;
    for(const a of [-60,-30,0,30,60]){ const A=(a-90)*Math.PI/180; ink(g,[[c+26*6*Math.cos(A),s+26*6*Math.sin(A)],[c+40*6*Math.cos(A),s+40*6*Math.sin(A)]],17,C.K); } for(const y of [.62,.82]) for(const x of [0,w-66]) ink(g,[[x,h*y],[x+66,h*y]],15,C.K);
    const I=px(gO,38,86,w,h,.72); poly(g,I,C.K); poly(g,px(gO,38,86,w,h,.6),C.A); ink(g,[[c,h],[c,h*.42]],20,C.K); for(const x of [c-34,c+34]){ poly(g,arc(x,h*.74,16,0,TAU,20),C.S); ink(g,arc(x,h*.74,16,0,TAU,20),8,C.K);} },{grain:.8});
  { const e=relief(0,134,gO,k=>k<.7?1.5:8,gate,12); line(e(1,8),2.2,true); line(e(.71,8),1.7,true); }
  const wO=arch(16,66), win=tex(192,396,(g,w,h)=>{ g.fillStyle=C.S; g.fillRect(0,0,w,h); poly(g,px(wO.map(([x,y])=>[x,y]),16,66,w,h,1).map(([x,y])=>[w/2+(x-w/2)*.52,h*.5+(y-h*.5)*.74]),C.K); });
  for(const [t,h] of [[Math.PI/2,142],[-Math.PI/2,142],[Math.PI/2,236],[-Math.PI/2,236],[Math.PI,142]]){ const e=relief(t,h,wO,()=>5,win); line(e(1,5),2,true); }
  if(P0.phao){ const z=P0.phao; const ph=()=>b.at([0,176,z],[0,0,0],()=>{ b.pipe([[0,0,0],[0,0,30],[0,0,96],[0,0,104]],[30,30,24,29],b.F('A'),{cap:[1,0],s:[1,0,0]}); for(const q of [22,60]) b.pipe([[0,0,q],[0,0,q+9]],[32-q*.07,32-q*.07],b.F('S'),{cap:[0,0],n:2,s:[1,0,0]}); b.pipe([[0,0,100],[0,0,107]],[31,31],b.F('S'),{cap:[0,0],n:2,s:[1,0,0]}); b.ell([0,0,106],[20,20,3],b.F('K'),{hull:0}); }); P0.song?b.part('phao',[0,176,0],ph):ph(); }
  // gờ cổ
  b.part('dau',[0,332,0],()=>{
  add(revolve([[63,326],[65,335],[62,344]]),flat(C.S)); add(revolve([[52,326],[63,326]]),flat(C.S),false); ring(63.5,326); ring(62.5,344);
  // đầu tháp loe
  const cor=[]; for(let i=0;i<=10;i++){ const a=i/10*Math.PI/2; cor.push([58+36*Math.sin(a),340+36*(1-Math.cos(a))]); }
  add(revolve(cor),flat(C.M,2048,160));
  add(revolve([[94,376],[94,458]]),paint(tex(2880,400,(g,w,h)=>{ g.fillStyle=C.M; g.fillRect(0,0,w,h); const Y=v=>h-(v-376)/82*h, a=Y(430),b=Y(386); g.fillStyle=C.C; g.fillRect(0,a,w,b-a);
    const n=24,s=w/n; g.save(); g.beginPath(); g.rect(0,a,w,b-a); g.clip();
    for(const [o,y,f] of [[0,a+(b-a)*.62,C.S],[.5,a+(b-a)*1.0,C.A]]) for(let i=-1;i<=n;i++){ const x=(i+.5+o)*s,p=arc(x,y,s*.5,Math.PI,TAU,20,(b-a)*.4); poly(g,[...p,[x+s*.5,y+80],[x-s*.5,y+80]],f); ink(g,p,12,C.K); ink(g,arc(x,y,s*.24,Math.PI,TAU,14,(b-a)*.19),10,C.K); }
    g.restore(); for(const y of [a,b]) ink(g,Array.from({length:70},(_,i)=>[i*w/69,y+Math.sin(i/69*TAU*7)*3]),14,C.K); })));
  // mặt tường, lòng tháp
  add(revolve([[94,458],[71,458]]),flat(C.M),false); add(revolve([[71,458],[71,436]]),flat(C.W),false); ring(94,458,1.9); ring(71,458,1.9);
  const fl=new THREE.CircleGeometry(71,64); fl.rotateX(-Math.PI/2); fl.translate(0,437,0);
  add(fl,paint(tex(568,568,(g,w)=>{ const c=w/2; g.fillStyle=C.W; g.fillRect(0,0,w,w); ink(g,arc(c,c,68*4,0,TAU,80),26,C.K); ink(g,arc(c,c,47*4,0,TAU,70),17,C.S); const s=star(c,c,34*4,12); poly(g,s,C.S); ink(g,s,14,C.K,true); poly(g,arc(c,c,28,0,TAU,30),C.C); ink(g,arc(c,c,28,0,TAU,30),11,C.K); })),false);
  // 10 răng tường
  const mM=flat(C.M,256,128), mS=flat(C.S,256,64);
  const block=(a,d,h0,h1,m)=>{ const n=6,r0=71,r1=94,P=[],U=[],I=[]; const face=(f,nu)=>{ const o=P.length/3; for(let j=0;j<=1;j++)for(let i=0;i<=nu;i++){ P.push(...f(i/nu,j)); U.push(i/nu,j);} gridIdx(nu,1).forEach(k=>I.push(k+o)); };
    const A=u=>a-d+2*d*u; face((u,v)=>onC(r1,A(u),h0+(h1-h0)*v),n); face((u,v)=>onC(r0,A(1-u),h0+(h1-h0)*v),n); face((u,v)=>onC(r1+(r0-r1)*v,A(u),h1),n); face((u,v)=>onC(r1+(r0-r1)*u,A(1),h0+(h1-h0)*v),1); face((u,v)=>onC(r0+(r1-r0)*u,A(0),h0+(h1-h0)*v),1); add(geo(P,U,I),m); };
  const D=9.5*Math.PI/180; for(let k=0;k<10;k++){ const a=k*TAU/10; block(a,D,456,501,mM); block(a,D,501,516,mS);
    const loop=h=>{ const p=[]; for(let i=0;i<=5;i++) p.push(onC(94,a-D+2*D*i/5,h)); p.push(onC(82,a+D,h)); for(let i=5;i>=0;i--) p.push(onC(71,a-D+2*D*i/5,h)); p.push(onC(82,a-D,h)); return p; };
    line(loop(516),1.9,true); line(loop(501),1.6,true); for(const [r,s] of [[94,-1],[94,1],[71,-1],[71,1]]) line([onC(r,a+s*D,458),onC(r,a+s*D,487),onC(r,a+s*D,516)],1.9); }
  }); }); return b.done();
}
