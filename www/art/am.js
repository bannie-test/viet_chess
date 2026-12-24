/* Âm thanh bàn cờ: tổng hợp trực tiếp bằng Web Audio, không dùng tệp thu sẵn.
   Mỗi tiếng là một hàm (c: ngữ cảnh, o: đầu ra, t: lúc phát) */
const rng=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const kho=new WeakMap(),nhieu=c=>{ let b=kho.get(c); if(!b){ b=c.createBuffer(1,c.sampleRate*2,c.sampleRate); const d=b.getChannelData(0),r=rng(77); for(let i=0;i<d.length;i++) d[i]=r()*2-1; kho.set(c,b); } return b; };
const G=(c,o,t,a,v,d)=>{ const g=c.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+a); g.gain.exponentialRampToValueAtTime(Math.max(1e-4,v*.001),t+a+d); g.connect(o); return g; };
const doc=(p,t,L)=>{ L.forEach(([s,v],i)=>i?p.exponentialRampToValueAtTime(v,t+s):p.setValueAtTime(v,t+s)); };
// một nốt: tần số theo các mốc [giây, Hz]
const not=(c,o,t,L,v,d,k='sine',a=.003)=>{ const s=c.createOscillator(); s.type=k; doc(s.frequency,t,L); s.connect(G(c,o,t,a,v,d)); s.start(t); s.stop(t+a+d+.05); return s; };
// tiếng gió, tiếng nổ: nhiễu qua bộ lọc
const gio=(c,o,t,kind,L,q,v,a,d,off=0)=>{ const s=c.createBufferSource(); s.buffer=nhieu(c); s.loop=true; const f=c.createBiquadFilter(); f.type=kind; f.Q.value=q; doc(f.frequency,t,L); s.connect(f).connect(G(c,o,t,a,v,d)); s.start(t,off); s.stop(t+a+d+.05); };
const mo=(c,o,t,f,v)=>{ not(c,o,t,[[0,f*1.12],[.02,f]],v,.11); not(c,o,t,[[0,f*2.42]],v*.35,.05); gio(c,o,t,'bandpass',[[0,f*3]],2,v*.5,.001,.025); };
const chuong=(c,o,t,f,L,v,d,a=.004)=>L.forEach(([k,g,e])=>not(c,o,t,[[0,f*k*1.004],[.05,f*k]],v*g,d*e,'sine',a));
const tranh=(c,o,t,f,v)=>{ not(c,o,t,[[0,f*1.02],[.03,f]],v,.75,'triangle',.002); not(c,o,t,[[0,f*2.003]],v*.4,.4,'sine',.002); not(c,o,t,[[0,f*3.01]],v*.18,.22,'sine',.002); };
// giọng thú: nguồn giàu hoạ âm, rung cao độ và rung độ to, qua hai vòm cộng hưởng
const giong=(c,o,t,{L,d,v,rung,sau,run,am,vom,tho,k='sawtooth'})=>{ const s=c.createOscillator(),g=c.createGain(),tr=c.createGain(),e=c.createGain(); s.type=k; doc(s.frequency,t,L); const l=c.createOscillator(),lg=c.createGain(); doc(l.frequency,t,rung); lg.gain.value=sau; l.connect(lg).connect(s.detune); const l2=c.createOscillator(),g2=c.createGain(); doc(l2.frequency,t,run); g2.gain.value=am; tr.gain.value=1-am; l2.connect(g2).connect(tr.gain); s.connect(tr);
  const hoi=c.createBufferSource(),hg=c.createGain(); hoi.buffer=nhieu(c); hoi.loop=true; hg.gain.value=tho; hoi.connect(hg).connect(tr); e.gain.setValueAtTime(0,t); e.gain.linearRampToValueAtTime(v,t+.05); e.gain.setValueAtTime(v,t+d*.55); e.gain.linearRampToValueAtTime(0,t+d);
  for(const [f,q,m] of vom){ const b=c.createBiquadFilter(),n=c.createGain(); b.type='bandpass'; doc(b.frequency,t,Array.isArray(f)?f:[[0,f]]); b.Q.value=q; n.gain.value=m; tr.connect(b).connect(n).connect(e); } e.connect(o); for(const x of [s,l,l2,hoi]){ x.start(t); x.stop(t+d+.05); } };
export const TIENG={
  dat:(c,o,t)=>{ mo(c,o,t,430,.95); not(c,o,t,[[0,190],[.05,110]],.8,.13); },
  nhac:(c,o,t)=>mo(c,o,t,760,.34),
  truot:(c,o,t)=>gio(c,o,t,'bandpass',[[0,300],[.25,700],[.5,340]],1.2,.32,.12,.36),
  chieu:(c,o,t)=>chuong(c,o,t,196,[[1,.5,1],[2.01,.34,.7],[2.98,.2,.5],[4.1,.12,.3]],1,1.9),
  phong:(c,o,t)=>[587,698,784,880,1047,1175].forEach((f,i)=>tranh(c,o,t+i*.06,f,.24)),
  trong:(c,o,t)=>{ not(c,o,t,[[0,175],[.05,92],[.4,68]],1,.62); not(c,o,t,[[0,290],[.05,176]],.34,.24); gio(c,o,t,'lowpass',[[0,2600],[.08,400]],.7,.55,.001,.10); },
  trongnho:(c,o,t)=>{ not(c,o,t,[[0,240],[.04,140]],.5,.22); gio(c,o,t,'lowpass',[[0,2200],[.05,500]],.7,.3,.001,.06); },
  dam:(c,o,t)=>{ gio(c,o,t-.0,'bandpass',[[0,700],[.10,2600],[.2,900]],1.4,.42,.06,.16); },
  hi:(c,o,t)=>{ giong(c,o,t,{L:[[0,620],[.10,1180],[.30,1020],[.62,760],[1.0,430]],d:1.05,v:.55,rung:[[0,9],[1,14]],sau:95,run:[[0,11],[1,17]],am:.42,vom:[[[[0,1300],[1,900]],2.2,1.1],[2700,3.5,.6],[620,1.6,.5]],tho:.30}); },
  vo_ngua:(c,o,t)=>{ for(const [d,v] of [[0,.9],[.045,.65]]){ not(c,o,t+d,[[0,150],[.05,58]],v,.22); mo(c,o,t+d,300,v*.35); gio(c,o,t+d,'lowpass',[[0,900],[.1,180]],.7,v*.6,.002,.16); } },
  bui:(c,o,t)=>gio(c,o,t,'lowpass',[[0,1500],[.12,700],[.6,220]],.6,.42,.02,.62),
  rong_voi:(c,o,t)=>{ giong(c,o,t,{L:[[0,300],[.09,520],[.35,640],[.55,560],[.82,330]],d:.86,v:.62,rung:[[0,23],[.8,31]],sau:55,run:[[0,29],[.8,37]],am:.30,vom:[[[[0,700],[.3,1250],[.8,800]],1.5,1.1],[2300,2.4,.65],[430,1.2,.7]],tho:.22}); not(c,o,t,[[0,150],[.4,190],[.8,110]],.16,.8,'sawtooth',.06); },
  giam:(c,o,t)=>{ not(c,o,t,[[0,105],[.08,42]],.95,.34); gio(c,o,t,'lowpass',[[0,520],[.2,110]],.8,.6,.003,.24); },
  hich:(c,o,t)=>{ not(c,o,t,[[0,130],[.10,48]],1,.36); mo(c,o,t,260,.6); gio(c,o,t,'lowpass',[[0,1800],[.2,240]],.7,.6,.002,.26); },
  bay:(c,o,t)=>gio(c,o,t,'bandpass',[[0,420],[.2,1300],[.45,380]],1.6,.36,.14,.30),
  ngoi:(c,o,t)=>gio(c,o,t,'highpass',[[0,3800],[.32,5600]],.7,.26,.03,.30),
  no:(c,o,t)=>{ not(c,o,t,[[0,120],[.12,44],[.6,30]],1,.8); gio(c,o,t,'lowpass',[[0,5200],[.08,900],[.8,90]],.5,1.05,.001,.85); gio(c,o,t+.05,'bandpass',[[0,300],[.9,110]],.8,.4,.05,1.0,.7); },
  kiem:(c,o,t)=>{ gio(c,o,t,'bandpass',[[0,2600],[.16,6800]],2.5,.32,.05,.16); chuong(c,o,t+.10,1865,[[1,.5,1],[1.62,.36,.8],[2.41,.28,.6],[3.3,.16,.4]],.26,1.1); },
  giang:(c,o,t)=>{ gio(c,o,t,'bandpass',[[0,3800],[.22,700]],1.3,.55,.10,.16); },
  cam:(c,o,t)=>{ const r=rng(9); for(let i=0;i<6;i++) chuong(c,o,t+i*.018,1300+r()*1500,[[1,.5,1],[1.71,.35,.6],[2.6,.2,.4]],.17,.42,.001); not(c,o,t,[[0,170],[.06,70]],.7,.26); },
  sen:(c,o,t)=>[1175,1047,880,784,698,587,523,440].forEach((f,i)=>tranh(c,o,t+i*.048,f,.27-.012*i)),
  long:(c,o,t)=>{ giong(c,o,t,{L:[[0,62],[.35,98],[1.1,70]],d:1.15,v:.55,rung:[[0,6],[1,8]],sau:60,run:[[0,17],[1,24]],am:.35,vom:[[[[0,260],[.5,620],[1.1,300]],1.6,1.2],[1150,2.2,.35],[120,1,.9]],tho:.35}); gio(c,o,t,'bandpass',[[0,260],[.5,1500],[1.1,420]],1.1,.30,.4,.75); },
  muc:(c,o,t)=>{ gio(c,o,t,'bandpass',[[0,500],[.09,2400],[.34,600]],1.0,.62,.04,.34); not(c,o,t,[[0,150],[.09,60]],.75,.3); chuong(c,o,t+.02,147,[[1,.6,1],[2.02,.3,.6]],.34,.8); },
  vo:(c,o,t)=>{ const r=rng(31); gio(c,o,t,'highpass',[[0,1800],[.2,900]],.7,.34,.001,.16); not(c,o,t,[[0,210],[.06,90]],.5,.16); for(let i=0;i<20;i++){ const d=.36*r()*r(),f=700+2600*r(),v=.20*(1-d*1.6); not(c,o,t+d,[[0,f*1.03],[.02,f]],v,.05+.09*r(),r()<.5?'sine':'triangle',.001); if(i%4===0) mo(c,o,t+d,340+260*r(),v*.9); } },
  mu:(c,o,t)=>{ for(const [d,v,f] of [[0,.5,360],[.22,.28,410],[.31,.14,450]]){ mo(c,o,t+d,f,v); chuong(c,o,t+d,2350,[[1,.4,.5],[1.5,.3,.35]],v*.28,.4,.001); } },
  cong:(c,o,t)=>{ chuong(c,o,t,98,[[1,.6,1],[1.51,.30,.8],[2.02,.34,.7],[2.74,.2,.55],[3.42,.15,.4],[4.6,.08,.3]],.8,2.8,.02); not(c,o,t,[[0,130],[.08,75]],.4,.3); },
  dau:(c,o,t)=>{ not(c,o,t,[[0,190],[.05,66]],1,.26); mo(c,o,t,240,.5); gio(c,o,t,'lowpass',[[0,1400],[.08,260]],.7,.5,.001,.10); } };
TIENG.hoi=(c,o,t)=>{ [0,.17,.31,.42,.51,.58,.64,.69].forEach((d,i)=>{ const g=c.createGain(); g.gain.value=.45+.07*i; g.connect(o); TIENG[i===7?'trong':'trongnho'](c,g,t+d); }); };
/* lịch tiếng của từng đòn, tính theo giây trong đòn; N lấy từ bảng DON */
export function lich(ta,N){ const H=.08,{tr,vo,ve}=N,L={ tot:[[.38,'dam'],[tr-.02,'trong'],[tr,'dam',.6]], ma:[[.34,'hi'],[tr,'vo_ngua'],[tr+.02,'bui']], tuong:[[.14,'rong_voi'],[.42,'giam',.7],[.62,'giam',.8],[tr,'hich'],[tr+.02,'bui',.8],[tr+.14,'bay']], xe:[[.58,'ngoi'],[N.phao,'no',.8],[tr+.02,'trong',.8]], hau:[[.20,'kiem'],[.36,'bay',.5],[1.06,'giang'],[tr,'cam'],[tr+.03,'sen']], vua:[[.26,'long'],[tr-.06,'muc']] }[ta];
  return [...L,[vo+H,'vo'],[vo+ve,'dat',.45],[N.khoi[0]+H+.02,'dat',.9]].sort((a,b)=>a[0]-b[0]); }
export const LICH_HET=kc=>[[.42,...({hau:['kiem'],ma:['hi'],tuong:['rong_voi'],xe:['ngoi',1.4],tot:['trong',.8]}[kc]||['trong'])],[1.72,'truot'],[2.5,'cong'],[2.56,{hau:'sen',ma:'bui',tuong:'bui'}[kc]||'trong',.8],[3.17,'mu'],[3.35,'dau'],[3.75,'hoi']];
// trộn chung: nén nhẹ để nhiều tiếng chồng nhau không vỡ, thêm vang ngắn như trong đình gỗ
export function ban(c){ const vao=c.createGain(),nen=c.createDynamicsCompressor(),ra=c.createGain(),vang=c.createConvolver(),vg=c.createGain(),n=Math.round(c.sampleRate*.9),b=c.createBuffer(2,n,c.sampleRate); for(let k=0;k<2;k++){ const d=b.getChannelData(k),r=rng(5+k*8); let l=0; for(let i=0;i<n;i++){ l+=((r()*2-1)-l)*.35; d[i]=l*Math.pow(1-i/n,3.2); } } vang.buffer=b; vg.gain.value=.22; nen.threshold.value=-14; nen.ratio.value=5; nen.attack.value=.003; nen.release.value=.16; ra.gain.value=.62; vao.connect(nen); vao.connect(vang).connect(vg).connect(nen); const chan=c.createWaveShaper(),q=new Float32Array(2049); for(let i=0;i<2049;i++){ const x=(i/1024-1)*2,m=Math.abs(x); q[i]=Math.sign(x)*(m<.6?m:.6+.32*Math.tanh((m-.6)/.32)); } chan.curve=q; const nua=c.createGain(); nua.gain.value=.5; nen.connect(ra).connect(nua).connect(chan).connect(c.destination); return {vao,ra}; }
