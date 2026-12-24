import * as THREE from 'three';
import { mergeVertices, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const PAL = {
  son: { M:'#D8432B', S:'#F0B02E', A:'#2F7A55', C:'#FBF3DC', P:'#F2A48C', K:'#1d1714', R:'#D8432B', V:'#2F7A55', W:'#A8301F' },
  cham:{ M:'#35689A', S:'#A5D0BC', A:'#D8432B', C:'#FBF3DC', P:'#E9C46A', K:'#1d1714', R:'#D8432B', V:'#2A5580', W:'#2A5580' },
  // gốm: lam = men trắng vẽ lam, nau = men nâu
  lam:{ M:'#F2F4EC', S:'#5D8CC4', A:'#234B94', C:'#FAFAF2', P:'#BFD4E8', K:'#1B3474', R:'#2F5FA6', V:'#3A6CB2', W:'#2A4F92' },
  nau:{ M:'#93501F', S:'#E2C48C', A:'#55301A', C:'#F6ECD4', P:'#D59E58', K:'#2B150B', R:'#B4632B', V:'#6A3A1B', W:'#4E2A15' },
  // sơn mài: do = đỏ son thếp vàng, den = đen then dát bạc; N = màu nét
  do:{ M:'#B3211A', S:'#D9A441', A:'#1E1613', C:'#F1E6CB', P:'#D9684A', K:'#1A0F0B', R:'#C7301F', V:'#1E1613', W:'#5E120E', N:'#E0AE4C' },
  den:{ M:'#1F1917', S:'#C9C5B8', A:'#9E1F18', C:'#F1E6CB', P:'#8A4326', K:'#120C0A', R:'#B3211A', V:'#8E1B15', W:'#3A1410', N:'#D6D1C2' } };
const SON={do:1,den:1}; let son=null,muc=0; const setMuc=v=>{ muc=v; }; const setSon=t=>{ son=SON[t]?PAL[t]:null; };
const GOM={lam:1,nau:1}; let gom=false; const setGom=v=>{ gom=!!v; };
const TAU = Math.PI*2; let DT=1; const setDetail=v=>{ DT=v; };
let seed = 7; const rnd = () => (seed = (seed*16807)%2147483647)/2147483647;
const wob = (x,s=0) => Math.sin(x*1.7+s*3.1)*.5+Math.sin(x*4.3+s*1.7)*.3+Math.sin(x*9.1+s)*.2;
const shaftR = h => { const t=(338-h)/206; return 54+30*Math.max(0,t)**2; }; // h = 600 - y của bản vẽ 2D

/* ---------- vải vẽ: mảng màu bẹt, nét than, vân gỗ ---------- */
function tex(w,h,draw,o={}) {
  // chế độ nhẹ: vẽ thẳng ở cỡ nhỏ, nét vẽ vẫn dùng toạ độ gốc
  const k=nhe&&!o.giu?Math.min(1,nhe/Math.max(w,h),o.nho?.5:1):1,c=document.createElement('canvas'); c.width=k<1?Math.max(4,Math.round(w*k)):w; c.height=k<1?Math.max(4,Math.round(h*k)):h; const g=c.getContext('2d',son?{willReadFrequently:true}:undefined); if(k<1){ g.scale(c.width/w,c.height/h); g.ti=k; }
  draw(g,w,h); return finish(c,g,w,h,o);
}
// máy ít bộ nhớ (điện thoại): thu ảnh vải về tối đa 1024 px, nạp xong thì trả lại vùng vẽ tạm
let nhe=0; export const setNhe=v=>{ nhe=+v||0; }, laNhe=()=>nhe; // cỡ tối đa, 0 là giữ nguyên
const thu=(c,k)=>{ const W=Math.max(4,Math.round(c.width*k)),H=Math.max(4,Math.round(c.height*k)); while(c.width>W){ const q=document.createElement('canvas'); q.width=Math.max(W,Math.ceil(c.width/2)); q.height=Math.max(H,Math.ceil(c.height/2)); const z=q.getContext('2d'); z.imageSmoothingEnabled=true; z.imageSmoothingQuality='high'; z.drawImage(c,0,0,q.width,q.height); c.width=c.height=0; c=q; } return c; };
// max: cỡ dài nhất của ảnh, chỉ áp dụng khi đang ở chế độ nhẹ
export function goiVai(c,max,sua){ if(nhe&&max){ const k=max/Math.max(c.width,c.height); if(k<1) c=thu(c,k); } const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.NoColorSpace; sua&&sua(t); if(nhe) t.onUpdate=()=>{ t.onUpdate=null; c.width=c.height=0; }; return t; }
function finish(c,g,w,h,{grain=1,nho=0,giu=0}={}) {
  g.globalAlpha=1;
  if(son) grain=0;
  if(gom){ for(let i=0;i<w*h/9000*grain;i++){ const x=rnd()*w,y=rnd()*h,r=20+rnd()*70,q=g.createRadialGradient(x,y,0,x,y,r); q.addColorStop(0,'rgba(255,255,255,.09)'); q.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=q; g.fillRect(x-r,y-r,2*r,2*r); } grain=0; }
  for (let i=0;i<w*h/2600*grain;i++){ g.globalAlpha=.10+rnd()*.16; g.fillStyle='#FBF3DC'; g.fillRect(rnd()*w,rnd()*h,20+rnd()*90,1+rnd()*1.3); }
  for (let k=0;k<w*h/60000*grain;k++){ const x=rnd()*w,y=rnd()*h; g.globalAlpha=.75; g.fillStyle='#FBF3DC';
    for(let i=0;i<9;i++){ g.beginPath(); g.arc(x+(rnd()-.5)*46,y+(rnd()-.5)*34,.6+rnd()*1.5,0,TAU); g.fill(); } }
  g.globalAlpha=1;
  return goiVai(c,giu?0:nho?Math.max(w,h)/2:nhe,t=>{ t.wrapS=THREE.RepeatWrapping; t.anisotropy=nhe?4:8; });
}
function ink(g,pts,w,col,closed) { // nét khắc: hơi run, dày mỏng không đều
  const P=[]; const q=closed?[...pts,pts[0]]:pts;
  for(let i=0;i<q.length-1;i++){ const [a,b]=q[i],[c,d]=q[i+1],n=Math.max(1,Math.ceil(Math.hypot(c-a,d-b)/7)); for(let k=0;k<n;k++) P.push([a+(c-a)*k/n,b+(d-b)*k/n]); }
  P.push(q[q.length-1]); const s=rnd()*50;
  if(son&&col===son.K){ let sang=0; for(let k=1;k<8;k++){ const q=P[Math.floor((P.length-1)*k/8)],ti=g.ti||1,d=g.getImageData(Math.max(0,Math.min(g.canvas.width-1,q[0]*ti|0)),Math.max(0,Math.min(g.canvas.height-1,q[1]*ti|0)),1,1).data; if(d[0]*.3+d[1]*.59+d[2]*.11>=135) sang++; } if(muc?muc>0:sang<3) col=son.N; }
  g.fillStyle=col;
  if(gom){ const ga=g.globalAlpha; for(const [k,al] of [[1.75,.26],[.94,.94]]){ g.beginPath(); P.forEach(([x,y],i)=>{ const j=P[Math.min(i+1,P.length-1)]; for(let u=0;u<1;u+=.34){ const m=i+u,X=x+(j[0]-x)*u+wob(m*.35,s)*w*.12,Y=y+(j[1]-y)*u+wob(m*.3,s+9)*w*.12,r=w/2*k*(1+.26*wob(m*.42,s+4)); g.moveTo(X+r,Y); g.arc(X,Y,r,0,TAU); } }); g.globalAlpha=ga*al; g.fill(); } g.globalAlpha=ga; return; }
  P.forEach(([x,y],i)=>{ const j=P[Math.min(i+1,P.length-1)]; for(let u=0;u<1;u+=.34){ const X=x+(j[0]-x)*u,Y=y+(j[1]-y)*u,m=i+u;
    g.beginPath(); g.arc(X+wob(m*.55,s)*w*.22,Y+wob(m*.5,s+9)*w*.22,w/2*(1+.22*wob(m*.8,s+4)),0,TAU); g.fill(); } });
}
const arc=(cx,cy,r,a0,a1,n=18,ry=r)=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return [cx+r*Math.cos(a),cy+ry*Math.sin(a)];});
const poly=(g,p,f)=>{ g.fillStyle=f; g.beginPath(); p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y)); g.closePath(); g.fill(); };
const star=(cx,cy,r,n)=>Array.from({length:n*2},(_,k)=>{const q=k%2?r*.42:r,a=k*Math.PI/n;return [cx+q*Math.sin(a),cy-q*Math.cos(a)];});

/* ---------- vật liệu: tô phẳng 2 sắc độ + viền mực ---------- */
const light=new THREE.Vector3(-.55,.62,.62).normalize();
// men gốm: sáng tối chuyển mềm, bóng nhẹ, rạn mảnh theo toạ độ khối
const glaze=(map,side)=>new THREE.ShaderMaterial({ side, defines:DT<1?{}:{RAN:1}, uniforms:{neo:{value:new THREE.Vector3()},map:{value:map},hoa:{value:null},hn:{value:0},hd:{value:Array.from({length:6},()=>new THREE.Vector4())},hb:{value:Array.from({length:6},()=>new THREE.Vector4())}},
  vertexShader:'uniform vec3 neo;varying vec2 vU;varying vec3 vN,vE,vP,vO;void main(){vU=uv;vP=position+neo;vO=normal;vec4 e=modelViewMatrix*vec4(position,1.);vE=e.xyz;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*e;}',
  fragmentShader:`uniform sampler2D map,hoa;uniform int hn;uniform vec4 hd[6],hb[6];varying vec2 vU;varying vec3 vN,vE,vP,vO;
    vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
    float ran(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(float(x),float(y),float(z));vec3 r=g+h3(i+g)-f;float d=length(r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return 1.-smoothstep(.0,.035,b-a);}
    void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 L=vec3(${light.toArray().map(v=>v.toFixed(3))}),V=normalize(-vE);
    float l=dot(n,L);vec3 c=texture2D(map,vU).rgb;
    if(hn>0){vec3 o=normalize(vO),c0=c;for(int i=0;i<6;i++){if(i>=hn)break;vec4 d=hd[i];float f=d.w<.5?abs(o.x):d.w<1.5?o.z:d.w<2.5?-o.z:(vP.z<0.?abs(o.z):0.);vec2 q=((d.w<.5?vec2(vP.z,vP.y):vec2(vP.x,vP.y))-d.xy)/d.z+.5;
      if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&f>.2){vec4 t=texture2D(hoa,vec2(q.x*.5+hb[i].w*.5,q.y));c=mix(c,t.rgb,t.a*smoothstep(.36,.58,f)*(1.-smoothstep(.10,.2,distance(c0,hb[i].rgb))));}}}
    #ifdef RAN
    c*=1.-.15*(1.-.86*step(268.,vP.y)*step(length(vP.xz),62.))*ran(vP/27.);
    #endif
    c*=mix(vec3(.56,.63,.74),vec3(1.),smoothstep(-.75,.55,l));
    float s=pow(max(dot(n,normalize(L+V)),0.),70.),e=pow(1.-max(dot(n,V),0.),3.);
    c=mix(c,vec3(1.),min(.62,.62*smoothstep(.25,.75,s)+.10*pow(max(dot(n,normalize(L+V)),0.),9.)));c=mix(c,c*vec3(.80,.88,.98),e*.6);
    gl_FragColor=vec4(c,1.);}` });
// sơn mài: bóng sâu, phản chiếu mềm; màu S và N thành kim loại, màu C thành vỏ trứng, màu M rắc vàng
const v3c=h=>new THREE.Vector3(...h.match(/\w\w/g).map(v=>parseInt(v,16)/255));
const ENV=`vec3 env(vec3 r){float y=r.y;vec3 e=mix(vec3(.10,.07,.06),vec3(.62,.56,.48),smoothstep(-.25,.55,y));e=mix(e,vec3(.30,.26,.23),smoothstep(.6,.95,y));return e;}
  float box(vec3 r,vec3 L){vec3 u=normalize(cross(L,vec3(0.,1.,0.))),w=cross(u,L);float d=dot(r,L);vec2 q=vec2(dot(r,u),dot(r,w))/max(d,.01);return d>0.?(1.-smoothstep(.20,.27,abs(q.x)))*(1.-smoothstep(.30,.38,abs(q.y))):0.;}`;
const LV=`vec3(${light.toArray().map(v=>v.toFixed(3))})`;
const lac=(map,side)=>new THREE.ShaderMaterial({ side, defines:DT<1?{}:{RAN:1}, uniforms:{neo:{value:new THREE.Vector3()},map:{value:map},cM:{value:v3c(son.M)},cS:{value:v3c(son.S)},cN:{value:v3c(son.N)},cC:{value:v3c(son.C)},hoa:{value:null},hn:{value:0},hd:{value:Array.from({length:6},()=>new THREE.Vector4())},hb:{value:Array.from({length:6},()=>new THREE.Vector4())}},
  vertexShader:'uniform vec3 neo;varying vec2 vU;varying vec3 vN,vE,vP,vO;void main(){vU=uv;vP=position+neo;vO=normal;vec4 e=modelViewMatrix*vec4(position,1.);vE=e.xyz;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*e;}',
  fragmentShader:`uniform sampler2D map,hoa;uniform int hn;uniform vec4 hd[6],hb[6];uniform vec3 cM,cS,cN,cC;varying vec2 vU;varying vec3 vN,vE,vP,vO;${ENV}
    vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
    float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0.,1.);return mix(mix(mix(h3(i).x,h3(i+e.yxx).x,f.x),mix(h3(i+e.xyx).x,h3(i+e.yyx).x,f.x),f.y),mix(mix(h3(i+e.xxy).x,h3(i+e.yxy).x,f.x),mix(h3(i+e.xyy).x,h3(i+e.yyy).x,f.x),f.y),f.z);}
    vec2 vor(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(float(x),float(y),float(z));vec3 h=h3(i+g),r=g+h-f;float d=length(r);if(d<a){b=a;a=d;id=h.z;}else if(d<b)b=d;}return vec2(b-a,id);}
    void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 L=${LV},V=normalize(-vE),r=reflect(-V,n);vec3 c=texture2D(map,vU).rgb;
    float isM=1.-smoothstep(.10,.2,distance(c,cM));float met=max(1.-smoothstep(.10,.2,distance(c,cS)),1.-smoothstep(.10,.2,distance(c,cN)));
    if(hn>0){vec3 o=normalize(vO),c0=c;for(int i=0;i<6;i++){if(i>=hn)break;vec4 d=hd[i];float f=d.w<.5?abs(o.x):d.w<1.5?o.z:d.w<2.5?-o.z:(vP.z<0.?abs(o.z):0.);vec2 q=((d.w<.5?vec2(vP.z,vP.y):vec2(vP.x,vP.y))-d.xy)/d.z+.5;
      if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&f>.2){float t=texture2D(hoa,q).a*smoothstep(.36,.58,f)*(1.-smoothstep(.10,.2,distance(c0,hb[i].rgb)));c=mix(c,cN,t);met=max(met,t);}}}
    float isC=1.-smoothstep(.06,.14,distance(c,cC));
    float mat=0.;if(vP.y>268.&&length(vP.xz)<62.){float da=step(.85,c.r)*step(.6,c.g)*step(.5,c.b);isC=max(isC,da);met*=1.-da;mat=isC;c*=mix(vec3(1.),vec3(1.09,1.03,.95),mat);} // má ửng hồng vẫn tính là vỏ trứng
    #ifdef RAN
    if(isC>.01){float mt=1.-.9*step(268.,vP.y)*step(length(vP.xz),62.);vec2 v=vor(vP/8.5);c=mix(c,c*mix(.86,1.03,v.y),isC*mt);c=mix(c,vec3(.36,.24,.17),isC*mt*.5*(1.-smoothstep(.02,.10,v.x)));}
    if(met<.5&&isC<.5){float k=vn(vP/38.)*.65+vn(vP/13.)*.35;c*=mix(.72,1.16,k);
      vec3 g=vP/4.2,i=floor(g),h=h3(i);float dn=smoothstep(.5,.8,vn(vP/52.+7.));float s=(1.-smoothstep(.10,.24,length(fract(g)-.25-.5*h)))*step(1.-.38*dn,h.y)*isM;c=mix(c,cN*.95,s*.85);met=max(met,s*.6);}
    if(met>.5)c*=.88+.22*vn(vP*vec3(.35,.9,.35));
    #endif
    float l=dot(n,L),nv=max(dot(n,V),0.),F=.05+.55*pow(1.-nv,4.);vec3 E=env(r);float B=box(r,normalize(L+vec3(0.,.05,.25)));
    vec3 d=c*mix(.50+.24*mat,mix(1.06,.98,isC),smoothstep(-.6,.7,l))+E*F*.75+vec3(1.,.97,.9)*B*mix(.42,.10,isC);
    vec3 m=c*(.40+.62*dot(E,vec3(.7))+.20*smoothstep(-.2,.8,l))+vec3(1.,.95,.8)*B*.35;
    gl_FragColor=vec4(mix(d,m,met),1.);}` });
const paint=(map,side=THREE.FrontSide)=>son?lac(map,side):gom?glaze(map,side):new THREE.ShaderMaterial({ side, uniforms:{map:{value:map}},
  vertexShader:'varying vec2 vU;varying vec3 vN;void main(){vU=uv;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D map;varying vec2 vU;varying vec3 vN;void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;
    float l=dot(n,vec3(${light.toArray().map(v=>v.toFixed(3))}));float s=mix(.70,.88,smoothstep(-.14,-.08,l));s=mix(s,1.,smoothstep(.26,.32,l));
    vec3 c=texture2D(map,vU).rgb;gl_FragColor=vec4(c*mix(vec3(s*.96,s*.93,s),vec3(1.),step(.999,s)),1.);}` });
// da người: hồng ấm, chỗ tối ngả nâu đào và chuyển mềm, không dùng xám
const DA={son:'#FDEBD0',cham:'#FDEBD0'};
const paintDa=map=>son||gom?paint(map):new THREE.ShaderMaterial({ uniforms:{map:{value:map}},
  vertexShader:'varying vec2 vU;varying vec3 vN;void main(){vU=uv;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D map;varying vec2 vU;varying vec3 vN;void main(){vec3 n=normalize(vN);float l=dot(n,vec3(${light.toArray().map(v=>v.toFixed(3))}));
    vec3 k=mix(vec3(.90,.74,.60),vec3(.965,.865,.765),smoothstep(-.42,-.22,l));k=mix(k,vec3(1.),smoothstep(-.02,.16,l));gl_FragColor=vec4(texture2D(map,vU).rgb*k,1.);}` });
// nét bút trên mặt: trơn, đầu nét thon, không run lem như nét khắc thân áo
function but(g,pts,w,col,[d0,d1]=[.55,.55]){ const L=[0]; for(let i=1;i<pts.length;i++) L.push(L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])); const T=L[L.length-1]||1,n=Math.max(2,Math.ceil(T/1.5)),s=rnd()*50; let j=0; const ve=(k,al)=>{ j=0; const o=g.globalAlpha; g.globalAlpha=o*al; g.fillStyle=col; g.beginPath(); for(let i=0;i<=n;i++){ const t=i/n,q=t*T; while(j<L.length-2&&L[j+1]<q) j++; const f=(q-L[j])/((L[j+1]-L[j])||1),x=pts[j][0]+(pts[j+1][0]-pts[j][0])*f,y=pts[j][1]+(pts[j+1][1]-pts[j][1])*f; const e=Math.min(1,d0+(1-d0)*Math.sin(Math.min(1,t/.35)*Math.PI/2),d1+(1-d1)*Math.sin(Math.min(1,(1-t)/.35)*Math.PI/2)),r=w/2*k*e*(1+.07*wob(t*6,s)); g.moveTo(x+r,y); g.arc(x,y,r,0,TAU); } g.fill(); g.globalAlpha=o; }; if(gom) ve(1.6,.24); ve(1,1); }
const inkMat=new THREE.MeshBasicMaterial({color:new THREE.Color().setHex(0x1d1714,THREE.LinearSRGBColorSpace)}); 
inkMat.toneMapped=false; inkMat.onBeforeCompile=s=>{ s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>',''); };
const hullMat=new THREE.ShaderMaterial({ side:THREE.BackSide,
  vertexShader:'void main(){float w=2.7*(1.+.28*sin(position.y*.21+position.x*.13)*cos(position.z*.17));gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*w,1.);}',
  fragmentShader:'void main(){gl_FragColor=vec4(.114,.09,.078,1.);}' });

// nét và viền của gốm lấy màu lam / nâu, mảnh hơn viền khắc gỗ
const GM={}; const gomMat=t=>GM[t]||(GM[t]=(()=>{ const c=PAL[t].K.match(/\w\w/g).map(v=>(parseInt(v,16)/255).toFixed(3)); const fs='void main(){gl_FragColor=vec4('+c+',1.);}';
  return { hull:new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'void main(){float w=2.0*(1.+.22*sin(position.y*.11+position.x*.07));gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*w,1.);}',fragmentShader:fs}), ink:new THREE.ShaderMaterial({vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:fs}) }; })());
// bông cúc dây: nửa trái nét lam/nâu, nửa phải nét trắng
const HOA={}; const hoaTex=t=>HOA[t]||(HOA[t]=(()=>{ const c=document.createElement('canvas'),N=384; c.width=N*2; c.height=N; const g=c.getContext('2d'); const og=gom; gom=true;
  [[PAL[t].K==='#1B3474'?'#2A57A4':PAL[t].S,PAL[t].K==='#1B3474'?'#A9C4E4':'#B97A3C'],[PAL[t].C,PAL[t].K==='#1B3474'?'#8FB2DC':'#B08A5A']].forEach(([n,w],i)=>{ g.save(); g.translate(i*N,0); const X=175,Y=165;
    const la=(x,y,a,l)=>{ const p=[]; for(let k=0;k<=12;k++){ const u=k/12; p.push([u*l,-Math.sin(u*Math.PI)*l*.27]); } for(let k=12;k>=0;k--){ const u=k/12; p.push([u*l,Math.sin(u*Math.PI)*l*.27]); } const q=p.map(([a0,b])=>[x+a0*Math.cos(a)-b*Math.sin(a),y+a0*Math.sin(a)+b*Math.cos(a)]); poly(g,q,w); ink(g,q,6,n,true); ink(g,[[x,y],[x+l*.8*Math.cos(a),y+l*.8*Math.sin(a)]],5,n); };
    ink(g,[[X,Y],[215,250],[268,300],[338,318]],9,n); ink(g,[[268,300],[300,262],[340,250]],6,n); ink(g,[[215,250],[160,300],[96,318]],7,n);
    la(268,300,.9,72); la(300,262,-.95,74); la(165,296,1.2,70); la(120,312,2.9,78);
    for(const [r0,r1,m,o] of [[62,112,12,0],[26,68,8,.3]]) for(let k=0;k<m;k++){ const a=o+k*TAU/m,s=Math.PI/m*.92,p=[]; for(let j=0;j<=10;j++){ const u=j/10*Math.PI; p.push([X+Math.cos(a-s*Math.cos(u))*(r0+(r1-r0)*Math.sin(u)),Y+Math.sin(a-s*Math.cos(u))*(r0+(r1-r0)*Math.sin(u))]); } poly(g,p,w); ink(g,p,6,n,true); }
    g.beginPath(); g.arc(X,Y,26,0,TAU); g.fillStyle=n; g.fill(); g.restore(); });
  gom=og; const x=new THREE.CanvasTexture(c); x.colorSpace=THREE.NoColorSpace; x.premultiplyAlpha=false; x.anisotropy=8; return x; })());
// [trục 0 bên, 1 trước, 2 sau; toạ độ ngang; cao; cỡ; màu nền; 0 nét đậm / 1 nét trắng]
const DECO={ vua:[[1,-66,172,64,'M',0],[1,66,172,64,'M',0],[2,-58,185,70,'M',0],[2,58,185,70,'M',0],[1,-94,232,58,'M',0],[1,94,232,58,'M',0]],
  hau:[[3,-62,165,78,'V',1],[3,62,165,78,'V',1],[3,0,128,60,'V',1]], tuong:[[0,-88,196,88,'M',0],[0,34,168,64,'M',0],[1,-52,512,56,'M',0],[1,52,512,56,'M',0],[2,0,512,62,'M',0]],
  ma:[[0,-84,226,84,'M',0],[0,52,300,72,'M',0],[1,0,282,64,'M',0]], tot:[[2,0,222,86,'M',0],[1,30,214,50,'M',0]], xe:[[1,-56,449,34,'M',0],[1,0,449,34,'M',0],[1,56,449,34,'M',0],[2,-56,449,34,'M',0],[2,0,449,34,'M',0],[2,56,449,34,'M',0]] };
const deco=(G,k,t)=>{ if(!GOM[t]&&!SON[t]) return G; const L=DECO[k]||[]; G.traverse(m=>{ const u=m.isMesh&&m.material.uniforms; if(!u||!u.hd) return; u.hoa.value=SON[t]?trucTex():hoaTex(t); u.hn.value=L.length; L.forEach(([a,x,y,s,b,w],i)=>{ u.hd.value[i].set(x,y,s,a); const c=PAL[t][b].match(/\w\w/g).map(v=>parseInt(v,16)/255); u.hb.value[i].set(...c,w); }); }); return G; };
const SM={}; const sonMat=t=>SM[t]||(SM[t]=new THREE.ShaderMaterial({uniforms:{c:{value:v3c(PAL[t].N)}},vertexShader:'varying vec3 vN,vE;void main(){vec4 e=modelViewMatrix*vec4(position,1.);vE=e.xyz;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*e;}',
  fragmentShader:`uniform vec3 c;varying vec3 vN,vE;${ENV}void main(){vec3 n=normalize(vN),r=reflect(normalize(vE),n);gl_FragColor=vec4(c*(.48+.66*dot(env(r),vec3(.7)))+.25*box(r,${LV}),1.);}`}));
// cành trúc thếp vàng / bạc
const TRUC={}; const trucTex=()=>TRUC.t||(TRUC.t=(()=>{ const N=384,c=document.createElement('canvas'); c.width=c.height=N; const g=c.getContext('2d'); const W='#fff';
  const la=(x,y,a,l)=>{ const p=[]; for(let k=0;k<=14;k++){ const u=k/14; p.push([u*l,-Math.pow(Math.sin(Math.PI*Math.pow(u,.7)),1.1)*l*.13]); } for(let k=14;k>=0;k--){ const u=k/14; p.push([u*l,Math.pow(Math.sin(Math.PI*Math.pow(u,.7)),1.1)*l*.13]); } poly(g,p.map(([q,b])=>[x+q*Math.cos(a)-b*Math.sin(a),y+q*Math.sin(a)+b*Math.cos(a)]),W); };
  const T=[[70,372],[98,290],[140,208],[196,136],[262,78]]; for(let i=0;i<4;i++){ const [a,b]=T[i],[x,y]=T[i+1],s=(9-i*1.3); g.lineWidth=s; g.strokeStyle=W; g.lineCap='butt'; g.beginPath(); g.moveTo(a+(x-a)*.04,b+(y-b)*.04); g.lineTo(a+(x-a)*.96,b+(y-b)*.96); g.stroke(); g.beginPath(); g.arc(x,y,s*.85,0,TAU); g.fillStyle=W; g.fill(); }
  for(const [x,y,L] of [[262,78,[[-.9,92],[-.25,100],[.45,104],[1.1,88]]],[196,136,[[-2.2,96],[-2.9,92],[.35,120],[.95,112],[1.5,92]]],[140,208,[[-2.5,104],[3.0,98],[.5,128],[1.05,108]]],[98,290,[[-2.75,86],[.15,122],[.75,112],[-.5,84]]]]) for(const [a,l] of L) la(x+Math.cos(a)*5,y+Math.sin(a)*5,a,l);
  const x=new THREE.CanvasTexture(c); x.colorSpace=THREE.NoColorSpace; x.anisotropy=8; return x; })());
const isHull=m=>m===hullMat||Object.values(GM).some(g=>g.hull===m);

function geo(pos,uv,idx){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
function gridIdx(nu,nv,flip){ const I=[]; for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){ const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1; flip?I.push(a,c,b,b,c,d):I.push(a,b,c,b,d,c);} return I; }
// khối tròn xoay: prof = [[bán kính, cao độ], ...] từ dưới lên, mặt trước ở u = .5
function revolve(prof,seg=96){ if(DT<1) seg=48; const P=[],U=[]; let L=[0]; for(let i=1;i<prof.length;i++) L.push(L[i-1]+Math.hypot(prof[i][0]-prof[i-1][0],prof[i][1]-prof[i-1][1]));
  prof.forEach(([r,h],j)=>{ for(let i=0;i<=seg;i++){ const a=-Math.PI+TAU*i/seg; P.push(r*Math.sin(a),h,r*Math.cos(a)); U.push(i/seg,L[j]/L[L.length-1]); } });
  const g=geo(P,U,gridIdx(seg,prof.length-1)); const n=g.attributes.normal; // nối liền pháp tuyến ở đường nối
  for(let j=0;j<prof.length;j++){ const a=j*(seg+1),b=a+seg; const v=new THREE.Vector3().fromBufferAttribute(n,a).add(new THREE.Vector3().fromBufferAttribute(n,b)).normalize(); n.setXYZ(a,v.x,v.y,v.z); n.setXYZ(b,v.x,v.y,v.z);} return g; }
function inkTube(pts,r=1.9,closed=false){ const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)),closed,'centripetal'); const n=Math.max(DT<1?5:10,Math.min(260,Math.round(c.getLength()/3.2*DT)));
  const g=new THREE.TubeGeometry(c,n,r,DT<1?4:6,closed); const p=g.attributes.position,s=rnd()*40; const o=c.getSpacedPoints(n);
  for(let i=0;i<=n;i++){ const k=1+.26*wob(closed?Math.sin(i/n*TAU)*9:i*.5,s); const q=c.getPointAt(i/n); const rs=DT<1?4:6; for(let j=0;j<=rs;j++){ const m=i*(rs+1)+j; p.setXYZ(m,q.x+(p.getX(m)-q.x)*k,q.y+(p.getY(m)-q.y)*k,q.z+(p.getZ(m)-q.z)*k);} } return g; }
const onC=(r,a,h)=>[r*Math.sin(a),h,r*Math.cos(a)];


/* ---------- bản khắc: vẽ lại đúng đường nét 2D (toạ độ SVG) lên vải, có thể bẻ theo mặt cong ---------- */
const NS='http://www.w3.org/2000/svg', pc={};
export function sub(d,step=2.5){ const key=d+step; if(pc[key]) return pc[key]; const out=[];
  for(const part of d.match(/M[^M]*/g)){ const e=document.createElementNS(NS,'path'); e.setAttribute('d',part); const L=e.getTotalLength(),n=Math.max(2,Math.ceil(L/step)),pts=[]; for(let i=0;i<=n;i++){ const q=e.getPointAtLength(L*i/n); pts.push([q.x,q.y]); } out.push({pts,closed:/z\s*$/i.test(part)}); }
  return pc[key]=out; }
export function art(g,C,map,k=1){ const P=(d,f,st,w=5,T)=>{ const m=T?new DOMMatrix(T.replace(/(translate|scale)\(([^)]*)\)/g,(_,a,b)=>`${a}(${b.trim().split(/[ ,]+/).map(v=>a==='translate'?v+'px':v).join(',')})`).replace(/rotate\(([^)]*)\)/g,'rotate($1deg)')):null;
    for(const {pts,closed} of sub(d)){ const q=pts.map(([x,y])=>{ if(m){ const X=m.a*x+m.c*y+m.e; y=m.b*x+m.d*y+m.f; x=X; } return map(x,y); }); if(f) poly(g,q,C[f]); if(st) ink(g,q,w*k,C[st],false); } }; 
  P.e=(x,y,rx,ry,f,st='K',w=5,T)=>P(`M${x-rx} ${y} a${rx} ${ry} 0 1 0 ${2*rx} 0 a${rx} ${ry} 0 1 0 ${-2*rx} 0 Z`,f,st,w,T); return P; }
export const spiralPts=(cx,cy,r,t=1.6,dir=1)=>Array.from({length:Math.round(40*t)+1},(_,i)=>{ const n=Math.round(40*t),a=dir*TAU*t*i/n,q=r*(1-i/n*.86); return [cx+q*Math.cos(a),cy+q*Math.sin(a)]; });
export const SP=(...a)=>'M'+spiralPts(...a).map(p=>p.map(v=>v.toFixed(1)).join(' ')).join(' L');
const V3=(a)=>new THREE.Vector3(...a);

export class Builder{
  constructor(team,s=7){ seed=s; gom=!!GOM[team]; setSon(team); this.C=PAL[team]; this.team=team; this.paints=new Map(); this.hulls=[]; this.inks=[]; this.mx=[new THREE.Matrix4()]; this.fc={}; }
  // khớp: P[tên]={r,t,hide}, xoay quanh điểm p
  // chế độ khớp sống: mỗi part thành một nhóm riêng, xoay được lúc chạy
  nut(k,p,fn){ const o=[this.paints,this.hulls,this.inks,this.mx,this.kids],base=this.m.clone().multiply(new THREE.Matrix4().makeTranslation(...p)); this.paints=new Map(); this.hulls=[]; this.inks=[]; this.kids=[]; this.mx=[new THREE.Matrix4().makeTranslation(-p[0],-p[1],-p[2])]; fn(); const J=this.done(),B=new THREE.Group(); J.userData.neo=p; base.decompose(B.position,B.quaternion,B.scale); B.add(J); [this.paints,this.hulls,this.inks,this.mx,this.kids]=o; this.kids.push(B); this.J[k]=J; }
  part(k,p,fn){ if(this.P&&this.P.song&&k!=='de'){ this.J=this.J||{}; this.kids=this.kids||[]; return this.nut(k,p,fn); } const q=this.P&&this.P[k]; if(!q) return fn(); if(q.hide) return; const m=new THREE.Matrix4().compose(V3(p).add(V3(q.t||[0,0,0])),new THREE.Quaternion().setFromEuler(new THREE.Euler(...(q.r||[0,0,0]))),V3(q.s||[1,1,1])).multiply(new THREE.Matrix4().makeTranslation(-p[0],-p[1],-p[2])); this.with(m,fn); }
  get m(){ return this.mx[this.mx.length-1]; }
  with(m,fn){ this.mx.push(this.m.clone().multiply(m)); fn(); this.mx.pop(); }
  at(p,rot,fn,sc=[1,1,1]){ const m=new THREE.Matrix4().compose(V3(p),new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),V3(sc)); this.with(m,fn); }
  both(fn){ fn(1); this.with(new THREE.Matrix4().makeScale(-1,1,1),()=>fn(-1)); }
  bake(g){ const q=g.clone(); q.applyMatrix4(this.m); if(this.m.determinant()<0){ const I=q.index.array; for(let i=0;i<I.length;i+=3){ const t=I[i]; I[i]=I[i+1]; I[i+1]=t; } } return q; }
  add(g,mat,hull=1){ const q=this.bake(g); if(!this.paints.has(mat)) this.paints.set(mat,[]); this.paints.get(mat).push(q);
    if(hull){ const h=new THREE.BufferGeometry(); h.setAttribute('position',q.attributes.position.clone()); h.setIndex(q.index.clone()); const w=mergeVertices(h,.01); w.computeVertexNormals(); const f=hull===true?1:hull,n=w.attributes.normal; if(f!==1) for(let i=0;i<n.count;i++) n.setXYZ(i,n.getX(i)*f,n.getY(i)*f,n.getZ(i)*f); this.hulls.push(w); } return g; }
  line(p,r,c){ this.inks.push(this.bake(inkTube(p,r,c))); }
  ring(r,h,w=2){ this.line(Array.from({length:40},(_,i)=>onC(r+.2,i/40*TAU,h+wob(Math.sin(i/40*TAU)*6,h)*.7)),w,true); }
  flat(f,w=512,h=128){ return this.fc[f]||(this.fc[f]=paint(tex(w,h,g=>{ g.fillStyle=f; g.fillRect(0,0,w,h); },{nho:1}))); }
  F(k){ return this.flat(this.C[k]); }
  get mda(){ return DA[this.team]?(this.sam?'#FADDB8':DA[this.team]):this.C.C; } // sam: da lính ấm hơn một chút
  da(){ const k='da'; return this.fc[k]||(this.fc[k]=paintDa(tex(256,64,g=>{ g.fillStyle=this.mda; g.fillRect(0,0,256,64); },{grain:.15}))); }
  tex(w,h,draw,o,side){ return paint(tex(w,h,draw,o),side); }
  // khối bao quanh trục đứng: [cao độ, bán kính ngang, bán kính sâu, lệch x, lệch z]
  loft(secs,mat,{seg=64,n=5,hull=1,e=2,caps=true,capMat}={}){ const K=secs.map(s=>[s[0],s[1],s[2],s[3]||0,s[4]||0]),R=[]; const cr=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
    for(let i=0;i<K.length-1;i++) for(let j=0;j<n;j++){ const t=j/n,A=K[Math.max(0,i-1)],B=K[i],Cc=K[i+1],Dd=K[Math.min(K.length-1,i+2)]; R.push(B.map((_,k)=>n===1?B[k]:cr(A[k],B[k],Cc[k],Dd[k],t))); } R.push(K[K.length-1]);
    const pt=(r,a)=>{ const s=Math.sin(a),c=Math.cos(a),f=e===2?1:Math.pow(Math.pow(Math.abs(s),e)+Math.pow(Math.abs(c),e),-1/e); return [r[3]+r[1]*s*f,r[0],r[4]+r[2]*c*f]; };
    const P=[],U=[]; let L=[0]; for(let j=1;j<R.length;j++) L.push(L[j-1]+Math.hypot(R[j][0]-R[j-1][0],R[j][1]-R[j-1][1])); R.forEach((r,j)=>{ for(let i=0;i<=seg;i++){ P.push(...pt(r,-Math.PI+TAU*i/seg)); U.push(i/seg,L[j]/L[L.length-1]); } });
    const g=geo(P,U,gridIdx(seg,R.length-1)); fixSeam(g,seg,R.length); this.add(g,mat,hull);
    if(caps) for(const [r,up] of [[R[0],0],[R[R.length-1],1]]){ if(r[1]<1) continue; const p=[r[3],r[0],r[4]],u=[.5,.5],I=[]; for(let i=0;i<=seg;i++){ p.push(...pt(r,TAU*i/seg)); u.push(.5,.5); if(i) up?I.push(0,i,i+1):I.push(0,i+1,i); } this.add(geo(p,u,I),capMat||mat,0); }
    const row=h=>{ let j=0; while(j<R.length-2&&R[j+1][0]<h) j++; const A=R[j],B=R[j+1],t=Math.max(0,Math.min(1,(h-A[0])/((B[0]-A[0])||1))); return A.map((v,k)=>v+(B[k]-v)*t); };
    return { at:(a,h,z=0)=>{ const r=row(h),p=pt([r[0],r[1]+z,r[2]+z,r[3],r[4]],a); return p; }, rho:(a,h)=>{ const r=row(h); return Math.hypot(r[1]*Math.cos(a),r[2]*Math.sin(a)); }, h0:R[0][0], h1:R[R.length-1][0], len:L[L.length-1] }; }
  // vòng mực / đai chạy quanh khối loft
  girdle(L,h,z=0,w=2){ this.line(Array.from({length:44},(_,i)=>L.at(i/44*TAU,h,z)),w,true); }
  // phù điêu áp lên khối loft; out = đường bao [x,y] quanh tâm (θ,h)
  relief(L,th,h0,out,z,mat,{rings=8,edge=2,hull=1}={}){ const n=out.length,P=[],U=[],xs=out.map(p=>p[0]),ys=out.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),zf=typeof z==='function'?z:()=>z;
    const A=(x,y)=>{ let a=th; const s=Math.sign(x),m=Math.abs(x),st=6; for(let i=0;i<st;i++) a+=s*m/st/L.rho(a,h0+y); return a; }; const at=(x,y,q)=>L.at(A(x,y),h0+y,q); const cx=(x0+x1)/2,cy=(y0+y1)/2; const K=[]; for(let k=0;k<=rings;k++) K.push([k/rings,zf(k/rings)]); K.push([1,-4]);
    K.forEach(([k,q])=>{ for(let i=0;i<=n;i++){ const p=out[i%n],x=cx+(p[0]-cx)*k,y=cy+(p[1]-cy)*k; P.push(...at(x,y,q)); U.push((x-x0)/(x1-x0),(y-y0)/(y1-y0)); } });
    let ar=0; for(let i=0;i<n;i++){ const a=out[i],b=out[(i+1)%n]; ar+=a[0]*b[1]-b[0]*a[1]; } this.add(geo(P,U,gridIdx(n,K.length-1,ar>0)),mat,hull); if(edge) this.line(out.filter((_,i)=>i%2===0).map(p=>at(p[0],p[1],zf(1))),edge,true); return at; }
  // ống có tiết diện đổi dần; s = hướng ngang chuẩn; u=.5 trên vải là phía T×s
  pipe(pts,rad,mat,{s=[1,0,0],n,seg=24,cap=[1,1],hull=1,closed}={}){ if(DT<1) seg=Math.max(8,Math.round(seg*.6)); const cv=new THREE.CatmullRomCurve3(pts.map(V3),false,'centripetal'),m=pts.length-1; n=DT<1?Math.max(m*3,Math.round((n||m*7)*.5)):n||m*7; const S0=V3(s),R=rad.map(r=>Array.isArray(r)?r:[r,r]),rows=[];
    const rr=t=>{ const x=t*m,i=Math.min(m-1,Math.floor(x)),f=x-i,q=f*f*(3-2*f)*.5+f*.5; return [0,1].map(k=>R[i][k]+(R[i+1][k]-R[i][k])*q); };
    const fr=t=>{ const c=cv.getPoint(t),T=cv.getTangent(t),up=T.clone().cross(S0).normalize(),sd=up.clone().cross(T).normalize(); return {c,T,up,sd}; };
    const f0=fr(0),f1=fr(1),q=5; if(cap[0]) for(let k=0;k<q;k++){ const a=k/q*Math.PI/2,r=rr(0); rows.push([{...f0,c:f0.c.clone().addScaledVector(f0.T,-Math.cos(a)*Math.min(...r)*cap[0])},r.map(v=>v*Math.sin(a)),0]); }
    for(let i=0;i<=n;i++) rows.push([fr(i/n),rr(i/n),i/n]); if(cap[1]) for(let k=q-1;k>=0;k--){ const a=k/q*Math.PI/2,r=rr(1); rows.push([{...f1,c:f1.c.clone().addScaledVector(f1.T,Math.cos(a)*Math.min(...r)*cap[1])},r.map(v=>v*Math.sin(a)),1]); }
    const pt=(f,r,a,z=0)=>f.c.clone().addScaledVector(f.sd,(r[0]+z)*Math.sin(a)).addScaledVector(f.up,(r[1]+z)*Math.cos(a)).toArray(); const P=[],U=[]; rows.forEach(([f,r,t])=>{ for(let i=0;i<=seg;i++){ P.push(...pt(f,r,-Math.PI+TAU*i/seg)); U.push(i/seg,t); } });
    const g=geo(P,U,gridIdx(seg,rows.length-1)); orient(g); fixSeam(g,seg,rows.length); this.add(g,mat,hull);
    for(const [k,j] of [[0,0],[1,rows.length-1]]) if(!cap[k]){ const [f,r]=rows[j],p=f.c.toArray(),u=[.5,k],I=[]; for(let i=0;i<=seg;i++){ p.push(...pt(f,r,TAU*i/seg)); u.push(.5,k); if(i) k?I.push(0,i+1,i):I.push(0,i,i+1); } const cg=geo(p,u,I); const nn=new THREE.Vector3().fromBufferAttribute(cg.attributes.normal,0); if(nn.dot(f.T)*(k?1:-1)<0){ const X=cg.index.array; for(let i=0;i<X.length;i+=3){ const t=X[i];X[i]=X[i+1];X[i+1]=t;} cg.computeVertexNormals(); } this.add(cg,(closed&&closed[k])||mat,0); }
    return { at:(t,a,z=0)=>pt(fr(t),rr(t),a,z), band:(t,z=0,w=2)=>this.line(Array.from({length:28},(_,i)=>pt(fr(t),rr(t),i/28*TAU,z)),w,true) }; }
  ell(c,r,mat,{rot=[0,0,0],hull=1,seg=32}={}){ if(DT<1) seg=Math.max(8,Math.round(seg*.6)); const g=new THREE.SphereGeometry(1,seg,Math.round(seg*.6),-Math.PI/2); g.scale(...r); const q=new THREE.Matrix4().compose(V3(c),new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),V3([1,1,1])); g.applyMatrix4(q); this.add(g,mat,hull); }
  // tấm khắc: cắt theo đường bao 2D, có bề dày; toạ độ vẽ (X,Y) -> (X-200, 600-Y)
  slab(d,depth,mat,{ox=200,oy=600,hull=1,bevel=1.5,bs=0}={}){ let p=(typeof d==='string'?sub(d,4)[0].pts:d).map(([x,y])=>new THREE.Vector2(x-ox,oy-y)); if(p[0].distanceTo(p[p.length-1])<.5) p=p.slice(0,-1); const g0=new THREE.ExtrudeGeometry(new THREE.Shape(p),{depth:depth-2*bevel,bevelEnabled:bevel>0,bevelSize:bs,bevelThickness:bevel,bevelSegments:1,curveSegments:1}); g0.translate(0,0,-depth/2+bevel); g0.computeBoundingBox(); const b=g0.boundingBox,q=g0.attributes.position,uv=g0.attributes.uv; for(let i=0;i<q.count;i++) uv.setXY(i,.006+.988*(q.getX(i)-b.min.x)/(b.max.x-b.min.x),.006+.988*(q.getY(i)-b.min.y)/(b.max.y-b.min.y)); g0.clearGroups(); this.add(mergeVertices(g0,.001),mat,hull); return b; }
  // vải khớp với tấm khắc: vẽ bằng chính toạ độ 2D gốc
  slabTex(d,f,draw,k=4,o){ const p=sub(d,4)[0].pts,xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),W=Math.max(8,Math.round((x1-x0)*k)),H=Math.max(8,Math.round((y1-y0)*k)); return this.tex(W,H,g=>{ g.fillStyle=this.C[f]; g.fillRect(0,0,W,H); if(draw) draw(art(g,this.C,(x,y)=>[(x-x0)*k,(y-y0)*k],k)); },o||{grain:.7}); }
  sheet(fn,nu,nv,mat,edge=2){ mat.side=THREE.DoubleSide; const P=[],U=[]; for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){ P.push(...fn(i/nu,j/nv)); U.push(i/nu,1-j/nv); } this.add(geo(P,U,gridIdx(nu,nv)),mat,0); if(edge){ const e=[]; for(let i=0;i<nu;i+=2) e.push(fn(i/nu,0)); for(let j=0;j<nv;j+=2) e.push(fn(1,j/nv)); for(let i=nu;i>0;i-=2) e.push(fn(i/nu,1)); for(let j=nv;j>0;j-=2) e.push(fn(0,j/nv)); this.line(e,edge,true); } }
  lotus(hw){ this.part('de',[0,0,0],()=>this.lotus0(hw)); }
  lotus0(hw){ const C=this.C,k=hw/116; const add=(g,m,h=1)=>this.add(g,m,h);
    add(revolve([[0,0],[128*k,0]],64),this.F('S'),0);
    add(revolve([[128*k,0],[122*k,22]]),this.tex(2048,64,(g,w,h)=>{g.fillStyle=C.S;g.fillRect(0,0,w,h); ink(g,Array.from({length:90},(_,i)=>[i*w/89,h*.42+Math.sin(i/89*TAU*5)*3]),5,C.K);}));
    add(revolve([[122*k,22],[90*k,22]]),this.F('S')); add(revolve([[98*k,22],[98*k,74]]),this.F('C'),0); this.ring(128*k,1,2.2); this.ring(122*k,22,2);
    const petal=(a0,f,vein,o)=>{ const nu=DT<1?6:10,nv=DT<1?8:16,P=[],U=[]; const at=(s,t)=>{ const w=o.w*k*Math.pow(Math.sin(Math.PI*Math.min(1,(t*.72+.28))),.8)*(t>.98?0:1); const r=o.r*k+o.out*k*Math.pow(t,1.7)-s*s*5*(1-t)+Math.sin(t*Math.PI)*5; return onC(r,a0+s*w/r,22+o.h*t); };
      for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){ P.push(...at(i/nu*2-1,j/nv)); U.push(i/nu,j/nv); }
      const key='petal'+f; const mat=this.fc[key]||(this.fc[key]=paint(tex(128,192,(g,w,h)=>{ g.fillStyle=f; g.fillRect(0,0,w,h); if(vein){ ink(g,[[w*.46,h*.92],[w*.44,h*.6],[w*.52,h*.3]],6,vein); ink(g,[[w*.68,h*.9],[w*.68,h*.68],[w*.63,h*.52]],5,vein);} },{grain:.5}),THREE.DoubleSide));
      add(geo(P,U,gridIdx(nu,nv)),mat,0); const e=[]; for(let j=0;j<=nv;j+=2) e.push(at(-1,j/nv)); for(let j=nv-2;j>=0;j-=2) e.push(at(1,j/nv)); this.line(e,1.8); };
    for(let i=0;i<16;i++) petal((i+.5)*TAU/16,C.C,null,{w:19,r:98,out:15,h:60}); for(let i=0;i<16;i++) petal(i*TAU/16,C.P,C.M,{w:23,r:104,out:19,h:55}); }
  // mặt gương sen cho quân đứng: sàn cao 78
  seat(hw){ this.part('de',[0,0,0],()=>this.seat0(hw)); }
  seat0(hw){ const k=hw/116; this.add(revolve([[98*k,72],[93*k,78],[0,78]]),this.F('C'),1); this.ring(93*k,78,1.8); }
  done(){ const G=new THREE.Group(); if(this.kids) this.kids.forEach(k=>G.add(k)); if(this.J) G.userData.J=this.J; const gm=GOM[this.team]&&gomMat(this.team); for(const [mat,gs] of this.paints) G.add(new THREE.Mesh(gs.length>1?mergeGeometries(gs.map(g=>strip(g))):strip(gs[0]),mat)); if(this.hulls.length&&!SON[this.team]) G.add(new THREE.Mesh(mergeGeometries(this.hulls.map(g=>strip(g,1))),gm?gm.hull:hullMat)); if(this.inks.length) G.add(new THREE.Mesh(mergeGeometries(this.inks.map(g=>strip(g,1))),SON[this.team]?sonMat(this.team):gm?gm.ink:inkMat)); return G; }
}
function strip(g,nouv){ const q=new THREE.BufferGeometry(); for(const k of nouv?['position','normal']:['position','normal','uv']) q.setAttribute(k,g.attributes[k]); q.setIndex(g.index); return q; }
function orient(g){ const p=g.attributes.position.array,I=g.index.array; let v=0; for(let i=0;i<I.length;i+=3){ const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3; v+=p[a]*(p[b+1]*p[c+2]-p[b+2]*p[c+1])-p[a+1]*(p[b]*p[c+2]-p[b+2]*p[c])+p[a+2]*(p[b]*p[c+1]-p[b+1]*p[c]); } if(v<0){ for(let i=0;i<I.length;i+=3){ const t=I[i];I[i]=I[i+1];I[i+1]=t; } g.computeVertexNormals(); } return g; }
function fixSeam(g,seg,rows){ const n=g.attributes.normal; for(let j=0;j<rows;j++){ const a=j*(seg+1),b=a+seg,v=new THREE.Vector3().fromBufferAttribute(n,a).add(new THREE.Vector3().fromBufferAttribute(n,b)).normalize(); n.setXYZ(a,v.x,v.y,v.z); n.setXYZ(b,v.x,v.y,v.z); } }
// các lưới dùng chung vật liệu nhưng khác gốc: đặt gốc ngay trước khi vẽ từng lưới
export const datNeo=(m,p)=>{ const u=m.isMesh&&m.material.uniforms; if(!u||!u.neo) return; m.onBeforeRender=()=>{ u.neo.value.set(p[0],p[1],p[2]); m.material.uniformsNeedUpdate=true; }; };
export const NHOM={ son:'dongho',cham:'dongho',lam:'gom',nau:'gom',do:'sonmai',den:'sonmai' }, DOI={ son:'cham',cham:'son',lam:'nau',nau:'lam',do:'den',den:'do' };
export { light, paintDa, DA, but, THREE, setMuc, deco, SON, setSon, GOM, setGom, isHull, setDetail, PAL, TAU, rnd, wob, shaftR, tex, ink, arc, poly, star, paint, geo, gridIdx, revolve, onC, V3, hullMat, inkMat, orient, fixSeam };
