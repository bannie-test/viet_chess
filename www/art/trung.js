// ba hiệu ứng trúng đòn: trống đồng, hoa sen, nét mực. ve(p,cam,u giây sau khi trúng, cỡ)
import { THREE, Builder, PAL, TAU, ink, SP, NHOM, goiVai, laNhe } from './core.js';
const cl=x=>Math.max(0,Math.min(1,x)),out=x=>1-Math.pow(1-cl(x),3),vao=x=>cl(x)*cl(x),back=x=>{ x=cl(x)-1; return 1+2.4*x*x*x+1.4*x*x; };
const rng=s=>()=>(s=(s*16807)%2147483647)/2147483647;
// đĩa in: tô lan từ tâm ra rồi rỗng dần từ tâm, mép rung như ván khắc
let NET='#1d1714';
function dia(kho,ve){ const c=document.createElement('canvas'); c.width=c.height=kho; const g=c.getContext('2d'); g.translate(kho/2,kho/2); g.scale(kho/200,kho/200); g.lineJoin=g.lineCap='round'; ve(g); const t=goiVai(c,laNhe()&&768); t.anisotropy=8;
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{t:{value:t},a:{value:0},b:{value:1},k:{value:new THREE.Color(NET).convertLinearToSRGB()}},vertexShader:'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:'uniform sampler2D t; uniform float a,b; uniform vec3 k; varying vec2 v; void main(){ vec2 p=(v-.5)*2.; float g=atan(p.y,p.x),r=length(p)+.022*sin(g*9.+1.)+.014*sin(g*23.)+.008*sin(g*47.); if(r<a||r>b) discard; vec4 c=texture2D(t,v); if(c.a<.02) discard; float n=(a>.02&&r<a+.022)||(b<.98&&r>b-.022)?1.:0.; gl_FragColor=vec4(mix(c.rgb,k,n),c.a); }'});
  const n=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m); return n; }
const vong=(g,r,f,w,K)=>{ g.beginPath(); g.arc(0,0,r,0,TAU); if(f){ g.fillStyle=f; g.fill(); } if(w){ g.lineWidth=w; g.strokeStyle=K; g.stroke(); } };
const lac=(g,C)=>{ // chim Lạc bay, mỏ dài, cánh xoè
  g.beginPath(); g.moveTo(-15,-1); g.quadraticCurveTo(-8,-5,-3,-3); g.lineTo(3,-10); g.lineTo(6,-2.5); g.quadraticCurveTo(11,-2,16,-6); g.lineTo(14,3); g.quadraticCurveTo(8,3,5,2.5); g.lineTo(1,9); g.lineTo(-2,2); g.quadraticCurveTo(-7,2,-15,-1); g.closePath(); g.fillStyle=C.C; g.fill(); g.lineWidth=1.5; g.strokeStyle=C.K; g.stroke(); };
export function trung(phe){ const C=PAL[phe]; NET=C.K; const kh={dongho:[.976,.925,.808,.905,.795,.598,.70,.52,.32,.47,.31,.18],gom:[.975,.985,.975,.80,.87,.93,.52,.64,.79,.20,.32,.56],sonmai:[.965,.86,.62,.87,.69,.40,.55,.35,.17,.27,.14,.08]}[NHOM[phe]],mk=[0,3,6,9].map(i=>new THREE.Vector3(...kh.slice(i,i+3))); const G=new THREE.Group(),R=rng(41),bo={};
  const khoi=(fn)=>{ const b=new Builder(phe,91); fn(b); return b.done(); };
  const nhom=k=>{ const g=new THREE.Group(); G.add(g); return bo[k]=g; };
  const hat=(g,mau,n,r)=>{ const M=mau.map(c=>khoi(b=>b.ell([0,0,0],[r,r*1.35,r],b.F(c),{hull:1.1,seg:14}))); return Array.from({length:n},(_,i)=>{ const m=M[i%M.length].clone(); m.userData={a:(i+.7*R())/n*TAU,v:.75+.6*R(),s:.55+.75*R()}; g.add(m); return m; }); };
  const tung=(L,u,d,x)=>{ for(const m of L){ const h=m.userData,q=u/d; m.visible=q>0&&q<1; if(!m.visible) continue; const r=x*h.v*out(q); m.position.set(r*Math.sin(h.a),r*Math.cos(h.a)-150*q*q,6); m.rotation.z=-h.a; m.scale.setScalar(Math.max(.01,h.s*Math.min(1,q*8)*(1-vao((q-.4)/.6)))); } };
  // 1. mặt trống đồng Đông Sơn ngân lên
  { const g=nhom('trong'),mat=dia(1024,g=>{ vong(g,97,C.S,3.4,C.K); vong(g,88,C.M,2,C.K);
      for(let i=0;i<48;i++){ g.save(); g.rotate(i/48*TAU); g.beginPath(); g.moveTo(-5,-88.5); g.lineTo(0,-96); g.lineTo(5,-88.5); g.closePath(); g.fillStyle=C.K; g.fill(); g.restore(); }
      for(let i=0;i<8;i++){ g.save(); g.rotate(i/8*TAU); g.translate(0,-73); g.scale(1.3,1.3); lac(g,C); g.restore(); }
      vong(g,58,C.S,2.6,C.K); for(let i=0;i<30;i++){ const a=i/30*TAU; g.save(); g.rotate(a); g.translate(0,-51.5); vong(g,3.5,C.C,1.4,C.K); g.restore(); } vong(g,45,C.M,2.2,C.K);
      g.beginPath(); for(let i=0;i<28;i++){ const a=i/28*TAU,r=i%2?17:42; g[i?'lineTo':'moveTo'](r*Math.sin(a),-r*Math.cos(a)); } g.closePath(); g.fillStyle=C.C; g.fill(); g.lineWidth=2.2; g.strokeStyle=C.K; g.stroke(); vong(g,7,C.S,2,C.K); });
    const s1=dia(1024,g=>{ for(let i=0;i<40;i++){ g.save(); g.rotate(i/40*TAU); g.beginPath(); g.moveTo(-6.3,-86); g.lineTo(0,-98); g.lineTo(6.3,-86); g.closePath(); g.fillStyle=i%2?C.M:C.S; g.fill(); g.lineWidth=1.5; g.strokeStyle=C.K; g.stroke(); g.restore(); } g.beginPath(); g.arc(0,0,84,0,TAU); g.lineWidth=6; g.strokeStyle=C.K; g.stroke(); g.lineWidth=3; g.strokeStyle=C.C; g.stroke(); });
    s1.position.z=-10; g.add(s1,mat); const h=hat(g,['S','M'],12,9);
    g.ve=u=>{ const q=u/.44; mat.visible=q>0&&q<1; mat.scale.setScalar(150*(.45+.55*back(q/.32))+26*cl(q)); mat.rotation.z=.5*(1-out(q)); mat.material.uniforms.a.value=1.05*vao((q-.26)/.74); s1.visible=q>.14&&q<1; s1.scale.setScalar(110+155*out((q-.14)/.86)); s1.rotation.z=-.3*q; s1.material.uniforms.a.value=.8+.2*vao((q-.55)/.45); tung(h,u-.03,.42,270); }; g.dai=.46; }
  // 2. hoa sen nở bung rồi rụng cánh
  { const g=nhom('sen'),d=r=>{ const p=[],n=14; for(let i=0;i<=n;i++){ const t=i/n; p.push([r*.30*Math.pow(Math.sin(Math.PI*Math.pow(t,.8)),.85),-r*t]); } for(let i=n-1;i>0;i--) p.push([-p[i][0],p[i][1]]); return p; };
    const canh=(r,m,v)=>khoi(b=>{ b.slab(d(r),7,b.F(m),{ox:0,oy:0,bevel:0,hull:1.4}); b.slab(d(r*.62).map(([x,y])=>[x*.8,y-r*.10]),9,b.F(v),{ox:0,oy:0,bevel:0,hull:.6}); });
    const P=[[13,canh(168,'P','C'),0,-14,1],[11,canh(122,'C','P'),.3,0,.8]].map(([n,m,l,z,k])=>Array.from({length:n},(_,i)=>{ const c=m.clone(); c.userData={a:i/n*TAU+l,z,k,x:(R()-.5)*5,r:.7+.6*R(),t:R()}; g.add(c); return c; })).flat();
    const nhuy=khoi(b=>{ const o=(r,z,c)=>b.at([0,0,z],[0,0,0],()=>b.slab(Array.from({length:28},(_,i)=>[r*Math.cos(i/28*TAU),r*Math.sin(i/28*TAU)]),8,b.F(c),{ox:0,oy:0,bevel:0,hull:1.2})); o(38,10,'S'); o(27,16,'A'); for(let i=0;i<7;i++) b.ell(i?[17*Math.cos(i/6*TAU),17*Math.sin(i/6*TAU),21]:[0,0,21],[4.6,4.6,3],b.F('C'),{hull:.7,seg:12}); }); g.add(nhuy); const h=hat(g,['S'],14,7);
    g.ve=u=>{ const q=u/.62,mo=back(q/.28); for(const c of P){ const o=c.userData,f=cl((q-.30-.10*o.t)/(.60)); const e=out(f)*150*o.r; c.visible=q>0&&f<1; c.position.set((10+e)*Math.sin(o.a),(10+e)*Math.cos(o.a)-210*f*f,o.z); c.rotation.set(.9*(1-cl(q/.24))+o.x*f*.7,o.x*f*.5,-o.a+o.x*f*.5); c.scale.setScalar(Math.max(.01,(.35+.65*mo)*(1-vao((f-.45)/.55)))); } const n=back(q/.22)*(1-vao((q-.42)/.2)); nhuy.visible=q>0&&n>.02; nhuy.scale.setScalar(Math.max(.01,n)); tung(h,u-.06,.5,250); }; g.dai=.64; }
  // 3. nét mực tàu quật tròn, mực bắn ra
  { const g=nhom('muc'),mat=dia(1024,g=>{ const r0=rng(23),blob=(n,r,a,w,f)=>{ const P=Array.from({length:n},(_,i)=>{ const t=i/n*TAU,q=r+(i%2?-a*(.5+.5*r0()):a*r0()); return [q*Math.sin(t),-q*Math.cos(t)]; }); g.beginPath(); for(let i=0;i<=n;i++){ const p=P[i%n],q=P[(i+1)%n],m=[(p[0]+q[0])/2,(p[1]+q[1])/2]; i?g.quadraticCurveTo(...p,...m):g.moveTo(...m); } g.closePath(); g.fillStyle=f; g.fill(); if(w){ g.lineWidth=w; g.strokeStyle=C.K; g.stroke(); } };
      for(let i=0;i<9;i++){ const t=i/9*TAU+.3*r0(),q=80+10*r0(),z=3+4*r0(); g.beginPath(); g.ellipse(q*Math.sin(t),-q*Math.cos(t),z,z*1.7,t,0,TAU); g.fillStyle=C.K; g.fill(); }
      blob(26,63,15,0,C.K); blob(18,45,6,0,C.C); blob(16,38,4,0,C.M);
      g.beginPath(); for(let i=0;i<=70;i++){ const t=i/70,a=t*TAU*1.9,r=3+27*t; g[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a)); } g.lineWidth=6; g.strokeStyle=C.C; g.stroke(); });
    const but=dia(1400,g=>{ const r0=rng(77); g.lineCap='butt'; for(let j=0;j<34;j++){ const t=j/33,r=70+25*t,a0=-.5+.35*r0(),l=TAU*(.70+.24*r0())*(t>.3&&t<.7?1.04:.95),w=1.0+.75*r0(); for(let i=0;i<70;i++){ const u=i/69,k=u>.55&&r0()<(u-.55)*.75; if(k) continue; g.beginPath(); g.arc(0,0,r+1.2*Math.sin(u*9+j),a0+l*u,a0+l*(u+1/62)); g.lineWidth=w*(1.15-.55*u); g.strokeStyle=C.K; g.stroke(); } } });
    but.position.z=-8; g.add(but,mat); const h=hat(g,['K','M','K'],20,11); const vet=[...Array(7)].map((_,i)=>{ const m=khoi(b=>b.slab([[-7,0],[-3,-60],[0,-92],[4,-58],[8,0],[0,9]],5,b.F('K'),{ox:0,oy:0,bevel:0,hull:0})); m.userData.a=i/7*TAU+.35*R(); m.userData.s=.7+.6*R(); g.add(m); return m; });
    g.ve=u=>{ const q=u/.42; mat.visible=q>0&&q<.9; mat.scale.setScalar(165*(.35+.65*back(q/.26))+20*cl(q)); mat.rotation.z=.25-.3*out(q); mat.material.uniforms.a.value=1.1*vao((q-.26)/.6); but.visible=q>.06&&q<1; but.scale.setScalar(125+140*out((q-.06)/.94)); but.rotation.z=1.6-2.6*out(q); but.material.uniforms.a.value=.6+.45*vao((q-.5)/.5); for(const m of vet){ const e=out(q/.7),o=m.userData; m.visible=q>0&&q<.8; const r=90+150*e; m.position.set(r*Math.sin(o.a),r*Math.cos(o.a),-4); m.rotation.z=-o.a; m.scale.set(o.s*(1-vao(q/.8))+.01,o.s*(.4+.9*e),1); } tung(h,u-.02,.42,300); }; g.dai=.44; }
  // 4. bụi khói: mỗi đám là một khối liền, viền mực chỉ chạy mép ngoài, sáng tối ba bậc, thủng dần rồi tan
  { const g=nhom('bui'); g.userData.san=1; const N=26,geo=new THREE.PlaneGeometry(2,2);
    const dam=(cs)=>{ const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{c:{value:Array.from({length:N},()=>new THREE.Vector3())},R:{value:300},t:{value:0},tan:{value:0},mo:{value:1},hat:{value:cs},ma:{value:mk[0]},mo_:{value:mk[1]},md:{value:mk[2]},mn:{value:mk[3]}},vertexShader:'varying vec2 v; uniform float R; void main(){ v=position.xy*R; gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy*R,0.,1.); }',
      fragmentShader:`uniform vec3 c[${N}]; uniform float t,tan,mo,hat; uniform vec3 ma,mo_,md,mn; varying vec2 v;
float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.31); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float f(vec2 p){ return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15; }
void main(){ vec2 q=v+vec2(0.,-t*70.)+hat; vec2 p=v+16.*(vec2(n(q*.014),n(q*.014+40.))-.5);
 float m=1e4,b=1e-4,s=0.; for(int i=0;i<${N};i++){ if(c[i].z<1.) continue; vec2 d=p-c[i].xy; float r=c[i].z,l=length(d); float k=clamp(.5+.5*(m-(l-r))/5.,0.,1.); m=mix(m,l-r,k)-5.*k*(1.-k); float e=1.-l/r; if(e>0.){ float z=sqrt(max(0.,r*r-l*l))+c[i].y*-.12; float W=exp((z-60.)*.11); b+=W; s+=W*dot(d/r,vec2(-.45,.8)); } }
 s/=b; if(m>0.) discard; float g=f(q*.022+13.); float th=tan*1.05-.12+.25*smoothstep(-50.,0.,m)*tan; float an=smoothstep(th,th+.10,g)*smoothstep(0.,-7.,m); if(an<.02) discard;
 s+=.42*(g-.5); vec3 a=ma,o=mo_,d=md; vec3 C=mix(d,o,smoothstep(-.75,-.12,s)); C=mix(C,a,smoothstep(-.05,.5,s));
 float w=3.2*smoothstep(.34,.62,n(v*.021+hat))+.4; float ink=max(smoothstep(-w-1.2,-w,m),0.); C=mix(C,mn,ink*.85);
 an*=mix(.86,1.,smoothstep(-3.,-26.,m)); gl_FragColor=vec4(C,mo*an); }`}); const o=new THREE.Mesh(geo,m); o.frustumCulled=false; g.add(o); return o; };
    const rai=n=>Array.from({length:n},(_,i)=>({i,e:i/(n-1),a:i*2.39996+R()*.5,v:.7+.6*R(),h:R(),s:.75+.5*R(),t:R()*.06}));
    const no=[dam(0),rai(14)],truoc=[dam(300),rai(14)],sau=[dam(700),rai(14)],cot=[dam(1100),rai(12)],vo=[dam(1500),rai(8)],vo2=[dam(1900),rai(9)],dap=[dam(2300),rai(12)];
    const x=new THREE.Vector3(),y=new THREE.Vector3(),z=new THREE.Vector3(),w=new THREE.Vector3();
    // neo: tâm đám bụi trong thế giới; f(o,q,e) -> [dx,dy,dz,bán kính] tính từ neo
    const cuon=([m,L],u,d,R0,neo,gan,f)=>{ const q=u/d; m.visible=q>0&&q<1; if(!m.visible) return; const U=m.material.uniforms; m.position.set(...neo).addScaledVector(z,gan); U.R.value=R0; U.t.value=u; U.tan.value=vao((q-.30)/.70)*1.02; U.mo.value=.97-.45*vao((q-.4)/.6); U.c.value.forEach((c,j)=>{ const n=L.length,i=j%n,o=j<n*2?L[i]:null,con=j>=n; if(!o) return c.set(0,0,0); const k=cl((u-o.t)/(d-o.t)),r=f(o,k,out(k*1.15)); w.set(r[0],r[1],r[2]); const rr=r[3]*o.s*(.3+.7*out(k*2.6)),X=w.dot(x),Y=w.dot(y); if(!con) c.set(X,Y,rr); else { const t=o.a*1.7+k*1.6*(i%2?1:-1); c.set(X+rr*.86*Math.cos(t),Y+rr*.80*Math.abs(Math.sin(t)),rr*(.42+.22*o.h)*(1+.25*k)); } }); };
    const da=(c=>Array.from({length:9},(_,i)=>{ const m=c[i%2].clone(); m.userData={a:i/9*TAU+R()*.4,v:.6+.7*R(),h:.6+.8*R(),s:.5+.8*R()}; g.add(m); return m; }))(['K','P'].map((k,i)=>khoi(b=>b.slab([[-9,-4],[-2,-9],[8,-5],[9,4],[0,8],[-8,5]],9,i?b.flat('#8a5a30'):b.F('K'),{ox:0,oy:0,bevel:0,hull:1}))));
    // f(o,q) -> [x,y,z]; phồng nhanh, tan chậm
    g.canh=(p,cam,u,s,c)=>{ const {a,D,hx,vo:VO,tr,khoi:K,ta,V:N0}=c,voi=ta==='tuong'; x.set(1,0,0).applyQuaternion(cam.quaternion); y.set(0,1,0).applyQuaternion(cam.quaternion); z.set(0,0,1).applyQuaternion(cam.quaternion); for(const q of [no,truoc,sau,cot,vo,vo2,dap]) q[0].quaternion.copy(cam.quaternion);
      // chỗ vó đạp: bung đầy từ tâm, bốc lên
      cuon(no,u,.66,420,[p.x+22,p.y-(voi?40:95),p.z],0,(o,q,e)=>{ const r=140*Math.sqrt(o.e)*e*(.85+.15*o.v),X=Math.sin(o.a)*r,Y=Math.cos(o.a)*r*.8+54*q; return [x.x*X+26*e,Y,x.z*X,56-18*o.e]; });
      // bụi sàn cuộn ra trước và sau quân địch
      cuon(truoc,a-tr,.92,520,[D,30,0],150,(o,q,e)=>{ const X=(o.i/13*2-1)*(70+190*e); return [x.x*X,-8+34*o.h*e+(1-Math.abs(o.i/6.5-1))*22*e,x.z*X,44+14*e-16*Math.abs(o.i/6.5-1)]; });
      cuon(sau,a-tr,1.0,560,[D,40,0],-150,(o,q,e)=>{ const X=(o.i/13*2-1)*(80+215*e); return [x.x*X,30+(1-Math.abs(o.i/6.5-1))*150*e*(.5+.5*o.h)+50*q,x.z*X,56+16*e-14*Math.abs(o.i/6.5-1)]; });
      // lúc địch vỡ: khói bốc phía sau mảnh
      cuon(cot,a-VO,.74,520,voi?[N0[0],N0[1]+60,N0[2]]:[D+30,130,0],voi?60:-120,(o,q,e)=>{ const r=130*Math.sqrt(o.e)*e,X=Math.sin(o.a)*r*1.1; return [x.x*X,Math.cos(o.a)*r+40+150*e*o.h+60*q,x.z*X,74-14*o.e]; });
      // vó sau tung bụi lúc dựng người và lúc lao tới
      cuon(vo,a-(voi?.40:.14),.62,300,voi?[-D+40,26,70]:[-D-70,26,0],60,(o,q,e)=>[-150*o.e*e,(16+66*o.e*o.h)*e,40*Math.sin(o.a),34-6*o.e]);
      cuon(vo2,a-(tr-.2),.66,360,[-D-50,26,0],60,(o,q,e)=>[-200*o.e*e,(14+84*o.e*o.h)*e,46*Math.sin(o.a),40-8*o.e]);
      cuon(dap,a-K[0],.34,380,[D,18,0],140,(o,q,e)=>{ const X=(o.i/11*2-1)*(110+70*e); return [x.x*X,16*o.h*e,x.z*X,30-8*Math.abs(o.i/5.5-1)]; });
      for(const m of da){ const o=m.userData,q=u/.6; m.visible=q>0&&q<1; if(!m.visible) continue; const r=230*o.v*out(q); m.position.set(p.x+r*Math.sin(o.a),Math.max(8,p.y+260*o.h*q-560*q*q),p.z+r*Math.cos(o.a)); m.rotation.set(q*9*o.v,q*7,o.a); m.scale.setScalar(o.s*(1-vao((q-.6)/.4))+.01); } }; }
  return { G, ve(k,p,cam,u,s,c){ for(const n in bo){ const g=bo[n]; if(g.userData.san){ g.visible=n===k; if(g.visible) g.canh(p,cam,u,s,c); continue; } g.visible=n===k&&u>=0&&u<g.dai; if(!g.visible) continue; g.position.copy(p); g.quaternion.copy(cam.quaternion); g.scale.setScalar(s); g.ve(u+.012); } } }; }
