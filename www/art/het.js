/* Cảnh chiếu hết: quân chiếu ra thế thắng, Vua rơi mũ miện rồi cúi đầu. Vua không vỡ, không ngã.
   Dựng đúng hình ở mọi thời điểm t (giây), nên bỏ qua hay tắt hoạt ảnh vẫn ra cùng một kết cục */
import { THREE, setDetail } from './core.js';
import { quan, DON } from './dien.js';
import { trung } from './trung.js';
const cl=x=>Math.max(0,Math.min(1,x)),io=t=>{ t=cl(t); return t*t*(3-2*t); },out=t=>1-(1-cl(t))**3,seg=(t,a,b,f=io)=>f((t-a)/(b-a)),mx=(a,b,u)=>a+(b-a)*u,TAU=Math.PI*2;
export const MOC={ toi:.75, lia:1.75, vua:2.45, roi:2.55, cham:3.17, dau:3.35, lui:4.9, het:5.6 };
const DINH={hau:.70,ma:.78,tuong:.66,xe:.80};
const HQ={tot:'trong',ma:'bui',tuong:'bui',xe:'trong',hau:'sen'};
// wv, wc: khung của Vua thua và quân chiếu; hv: Vua quay mặt về đâu; rv, rc: hướng ban đầu; mu: hướng mũ rơi; sau: chỗ đặt hiệu ứng
export function het({ wv,wc,phev,phec,kc,hv,hc,rv,rc,mu }){
  const L=quan('vua',phev,1),W=kc?quan(kc,phec,1):null,TG=kc?trung(phec):null,goc=new THREE.Group(); goc.add(L.G); wv.add(goc); wv.userData.p.visible=false; const M=L.J.mu,cho=new THREE.Object3D(); M.parent.add(cho); goc.add(M);
  const gc=new THREE.Group(); if(W){ gc.add(W.G); wc.add(gc); wc.userData.p.visible=false; } const H=W&&{...W,h:new THREE.Group()};
  const q0=new THREE.Quaternion(),q1=new THREE.Quaternion(),p0=new THREE.Vector3(),I=new THREE.Matrix4(),X=new THREE.Matrix4(),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(0,0,1),s0=new THREE.Vector3();
  const cui=t=>{ const r=seg(t,MOC.roi-.45,MOC.roi)*(t<MOC.roi?1:0),c=seg(t,MOC.roi+.1,MOC.dau+.15),g=out((t-MOC.roi)/.10)*(1-seg(t,MOC.roi+.1,MOC.roi+.5)); goc.rotation.y=mx(rv,hv,seg(t,.1,.9)); goc.position.x=Math.sin(t*95)*1.4*r;
    L.dat('than',[-.07*g+.09*c,0,0],[0,-10*c,0]); L.dat('dau',[-.14*g+.34*c,0,0],[0,0,4*c]); L.dat('chap'); };
  const muO=t=>{ goc.updateMatrixWorld(true); X.copy(I.copy(goc.matrixWorld).invert()).multiply(cho.matrixWorld); X.decompose(p0,q0,s0); };
  const dat=(t,cam)=>{ cui(Math.min(t,MOC.roi)); muO(); if(t>MOC.roi){ const a=mu-goc.rotation.y,u=cl((t-MOC.roi)/(MOC.cham-MOC.roi)),n=cl((t-MOC.cham)/.22),R=235; const x=R*Math.sin(a),z=R*Math.cos(a); M.position.set(mx(p0.x,x,u),mx(p0.y,58,u)+4*165*u*(1-u)+4*22*n*(1-n),mx(p0.z,z,u));
        q1.setFromAxisAngle(Y,a-Math.PI/2).multiply(new THREE.Quaternion().setFromAxisAngle(Z,-1.05-.10*Math.sin(Math.PI*n))); M.quaternion.copy(q0).slerp(q1,io(u*1.05)); cui(t); } else { M.position.copy(p0); M.quaternion.copy(q0); }
    if(H){ const A=DINH[kc],len=t<MOC.lia+.2?cl((t-.40)/(A||.5))*(A||1):0; let a=t<MOC.lia+.2?len:mx(A||1,0,seg(t,MOC.lia+.2,MOC.vua+.35)); if(t<.4) a=0;
      if(kc==='tot'){ const k=io(a); H.giao('chuan','gio',k); H.dat('than',[-.09*k,0,0],[0,5*Math.sin(Math.PI*cl(a*1.2)),0]); H.dat('dau',[-.10*k,0,0]); } else { DON[kc].dien(H,a,{D:0}); }
      gc.rotation.y=t<MOC.lui?mx(rc,hc,seg(t,.05,.6)):mx(hc,rc,seg(t,MOC.lui,MOC.het)); }
    if(TG&&cam){ const k=HQ[kc],u=(t-MOC.roi+.04)*(k==='bui'?.8:.62); wv.getWorldPosition(p0); TG.G.position.copy(p0); s0.set(0,0,k==='bui'?-90:-175).applyQuaternion(cam.quaternion); s0.y=(k==='bui'?250:330); TG.G.visible=u>0&&u<1.2; if(TG.G.visible) TG.ve(k,s0,cam,u,1.75,{a:u+1.3,D:0,hx:0,vo:99,tr:1.3,khoi:[99,100],ta:'ma',V:[0,0,0]}); } };
  return { dat, TG, L, W, rung:t=>t>MOC.roi&&t<MOC.roi+.28?6*(1-(t-MOC.roi)/.28):t>MOC.cham&&t<MOC.cham+.14?3*(1-(t-MOC.cham)/.14):0,
    thaChieu(){ if(W){ wc.remove(gc); wc.userData.p.visible=true; } } }; }
