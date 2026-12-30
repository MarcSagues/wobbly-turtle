// Todo el sonido del juego, generado con Web Audio: música que cambia con el paisaje, voces y efectos.
window.SONIDO=(ac,opc={})=>{
const sal=ac.createDynamicsCompressor();sal.threshold.value=-14;sal.ratio.value=5;sal.attack.value=.004;sal.release.value=.2;const fin=ac.createGain();fin.gain.value=.9;sal.connect(fin).connect(ac.destination);
const G=(v,d=sal)=>{const g=ac.createGain();g.gain.value=v;g.connect(d);return g},F=(t,f,q,d)=>{const n=ac.createBiquadFilter();n.type=t;n.frequency.value=f;n.Q.value=q;if(d)n.connect(d);return n};
const azar=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},rn=azar(9);
// eco de espacio abierto
const rev=ac.createConvolver();{const n=ac.sampleRate*1.8|0,b=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const a=b.getChannelData(c);let l=0;for(let i=0;i<n;i++){l+=((rn()*2-1)-l)*.35;a[i]=l*(1-i/n)**3}}rev.buffer=b}rev.connect(G(.5));
const mus=G(.62),mfil=F('lowpass',5200,.2,mus),efe=G(1.05);{const e=G(.35,rev);mus.connect(e);const f=G(.16,rev);efe.connect(f)}
const boca=F('lowpass',3000,.3,G(.6,efe));
// ruido rosa en bucle
const rosa=ac.createBuffer(2,ac.sampleRate*7,ac.sampleRate);for(let c=0;c<2;c++){const a=rosa.getChannelData(c);let b0=0,b1=0,b2=0;const N=a.length,M=ac.sampleRate*.5|0,t=new Float32Array(N+M);for(let i=0;i<N+M;i++){const w=rn()*2-1;b0=.997*b0+w*.099;b1=.963*b1+w*.2965;b2=.57*b2+w*1.0527;t[i]=(b0+b1+b2+w*.1848)*.12}for(let i=0;i<N;i++)a[i]=i<M?t[i]*Math.sqrt(i/M)+t[N+i]*Math.sqrt(1-i/M):t[i]}
// ---- notas
const env=(g,t,v,a,d)=>{g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)};
function osc(tipo,f,t,d,v,a,des){const o=ac.createOscillator(),g=ac.createGain();o.type=tipo;o.frequency.setValueAtTime(f,t);env(g,t,v,a,d);o.connect(g).connect(des);o.start(t);o.stop(t+a+d+.05);return o}
const marimba=(f,t,v,des)=>{osc('sine',f,t,.55,v,.003,des);osc('sine',f*3.93,t,.12,v*.32,.002,des);osc('sine',f*9.2,t,.04,v*.12,.001,des)};
const campana=(f,t,v,des)=>{osc('sine',f,t,1.8,v*.7,.004,des);osc('sine',f*2.76,t,.9,v*.22,.003,des);osc('sine',f*5.4,t,.35,v*.1,.002,des)};
const pulsada={};function cuerda(f,t,v,des){const k=Math.round(f);let b=pulsada[k];if(!b){const sr=ac.sampleRate,n=sr*1.3|0,N=Math.round(sr/f),q=new Float32Array(N);b=ac.createBuffer(1,n,sr);const a=b.getChannelData(0);let l=0;for(let i=0;i<N;i++){l+=((rn()*2-1)-l)*.45;q[i]=l}for(let i=0;i<n;i++){const j=i%N,s=q[j];a[i]=s*Math.min(1,(n-i)/2000);q[j]=(s+q[(j+1)%N])*.4972}pulsada[k]=b}const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;g.gain.value=v*1.6;s.connect(g).connect(des);s.start(t)}
const bajo=(f,t,d,v,des)=>{osc('sine',f,t,d,v,.012,des);osc('triangle',f*2,t,d*.5,v*.16,.008,des)};
const colchon=(f,t,d,v,des)=>{for(const x of[.997,1.004]){const o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.value=f*x;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+d*.35);g.gain.linearRampToValueAtTime(.0001,t+d);o.connect(g).connect(des);o.start(t);o.stop(t+d+.05)}};
function soplo(t,d,v,tipo,f,q,des=efe,f2=f){const s=ac.createBufferSource(),g=ac.createGain(),n=F(tipo,f,q,g);s.buffer=rosa;n.frequency.setValueAtTime(f,t);n.frequency.exponentialRampToValueAtTime(f2,t+d);env(g,t,v*3,.004,d);s.connect(n);g.connect(des);s.start(t,rn()*5,d+.1)}
// ---- música: cuatro temas escritos nota a nota. ac = bajo y acorde de cada compás; mel = [pulso, nota, duración]
const hz=n=>440*2**((n-69)/12);
const TEMA={
 playa:{bpm:86,sw:.16,ac:[[48,[59,62,64,67]],[45,[60,62,64,67]],[50,[57,60,64,65]],[43,[59,62,64,69]]],ins:'piano',arp:'cuerda',mel:[
  [[0,79,1.5],[1.5,76,.5],[2,74,2]],[[.5,72,.5],[1,74,.5],[1.5,76,1.5],[3,72,1]],[[0,77,1.5],[1.5,76,.5],[2,74,1],[3,72,1]],[[0,74,3]],
  [[0,79,1.5],[1.5,81,.5],[2,79,1],[3,76,1]],[[.5,76,.5],[1,74,.5],[1.5,72,2.5]],[[0,69,1],[1,72,1],[2,74,1],[3,76,1]],[[0,74,1],[1,71,3]]]},
 nieve:{bpm:66,sw:0,ac:[[53,[57,60,64,67]],[52,[55,59,62,66]],[50,[57,60,64,65]],[45,[55,60,64,67]]],ins:'cajita',arp:'piano',mel:[
  [[0,76,3]],[[0,74,1.5],[1.5,71,2.5]],[[0,72,2],[2,69,2]],[[0,67,4]],[[0,76,2],[2,79,2]],[[0,74,3.5]],[[0,72,1.5],[1.5,74,.5],[2,76,2]],[[0,69,4]]]},
 selva:{bpm:94,sw:.12,perc:1,ac:[[50,[57,60,64,65]],[43,[59,62,64,69]],[50,[57,60,64,65]],[48,[55,59,62,64]]],ins:'kalimba',arp:'cuerda',mel:[
  [[0,69,.5],[.5,72,1],[1.5,74,1.5],[3,72,1]],[[0,71,1.5],[1.5,69,.5],[2,67,2]],[[.5,69,.5],[1,72,.5],[1.5,74,.5],[2,77,1],[3,76,1]],[[0,74,3]],
  [[0,69,.5],[.5,72,1],[1.5,74,1.5],[3,79,1]],[[0,77,1],[1,74,1],[2,71,2]],[[0,72,1],[1,69,1],[2,67,1],[3,65,1]],[[0,67,3]]]},
 tormenta:{bpm:76,sw:0,ac:[[45,[57,60,64,71]],[41,[57,60,64,69]],[50,[57,60,65,69]],[40,[56,59,62,64]]],ins:'piano',arp:'cuerda',mel:[
  [[0,69,2],[2,71,1],[3,72,1]],[[0,76,3]],[[0,74,1.5],[1.5,72,.5],[2,69,2]],[[0,68,3]],[[0,69,2],[2,72,2]],[[0,76,2],[2,77,1],[3,76,1]],[[0,74,2],[2,72,2]],[[0,71,3]]]}};
// piano eléctrico blando, kalimba y cajita de música
const INS={piano:(n,t,d,v)=>{const f=hz(n);osc('sine',f,t,d*.9+.5,v,.012,mfil);osc('sine',f*2,t,.5,v*.16,.006,mfil);osc('sine',f*3,t,.12,v*.05,.004,mfil)},
 kalimba:(n,t,d,v)=>{const f=hz(n);osc('sine',f,t,.7,v,.004,mfil);osc('sine',f*2.99,t,.09,v*.12,.002,mfil)},
 cajita:(n,t,d,v)=>{const f=hz(n);osc('sine',f,t,2.2,v*.75,.006,mfil);osc('sine',f*3.01,t,.5,v*.07,.004,mfil)},
 cuerda:(n,t,d,v)=>cuerda(hz(n),t,v,mfil)};
// los biomas nuevos comparten instrumentos con los de siempre, pero en otro tono y a otro ritmo
const otro=(b,m,x)=>({...TEMA[b],...x,ac:TEMA[b].ac.map(([n,v])=>[n+m,v.map(q=>q+m)]),mel:TEMA[b].mel.map(c=>c.map(([p,n,d])=>[p,n+m,d]))});Object.assign(TEMA,{coral:otro('playa',2,{bpm:94,ins:'kalimba'}),pantano:otro('selva',-3,{bpm:74}),noche:otro('nieve',-2,{bpm:58}),volcan:otro('tormenta',-2,{bpm:88,perc:1})});
let tema='playa',sig=0,paso=0,cal=0;
// se toca por corcheas; cada vuelta son 8 compases y va cambiando quién suena
function dieciseis(t,q){const T=TEMA[tema],c=q>>3,i=q&7,b=60/T.bpm,co=b/2,vu=(c>>3)%4,bar=c&7,[ba,vo]=T.ac[c&3];if(i&1)t+=co*T.sw;t=Math.max(0,t+(rn()-.5)*.012);
 const abre=vu===0;
 if(i===0){bajo(hz(ba),t,b*2.4,.17,mfil);vo.forEach((n,k)=>INS.piano(n,t+k*.018,b*3,.042));if(vu>1||tema!=='playa')vo.slice(1).forEach(n=>colchon(hz(n),t,b*4.2,.012,mfil))}
 if(i===5&&tema!=='nieve'){bajo(hz(ba),t,b*.8,.1,mfil);if(tema!=='tormenta')vo.slice(1).forEach((n,k)=>INS.piano(n,t+k*.012,b,.028))}
 const o=[0,2,1,3,2,1,3,2][i];if(i>0&&(!abre||i%2===0)&&!(tema==='nieve'&&i%2))INS[T.arp](vo[o]+(T.arp==='cuerda'?0:12),t,b,T.arp==='cuerda'?.045:.022);
 if(!abre&&tema!=='nieve'&&i%2===1)soplo(t,.05,.006,'bandpass',4200,.7,mfil);
 if(T.perc&&!abre){const p={0:[98,.13],3:[147,.07],5:[131,.08],6:[196,.05]}[i];if(p)osc('sine',p[0]*1.25,t,.2,p[1],.004,mfil).frequency.exponentialRampToValueAtTime(p[0],t+.07)}
 // melodía en dos de cada cuatro vueltas, y en la otra solo un eco lejano
 if(vu===1||vu===2){for(const[p,n,d]of T.mel[bar])if(Math.floor(p*2+1e-6)===i){INS[T.ins](n,t,d*b,.105);if(vu===2&&d>=1)INS.piano(n-(tema==='playa'||tema==='selva'?12:12),t+.02,d*b,.03)}}
 else if(vu===3&&i===4&&bar%2===0)INS[T.ins](vo[3]+12,t,b*2,.05)}
function programa(a,b){const d=()=>60/TEMA[tema].bpm/2;if(sig<a)sig=a+.05;while(sig<b){dieciseis(sig,paso++);sig+=d()}}
// ---- voces: una cuerda vocal (sierra + aire) que pasa por la forma de la boca (formantes)
function grito(t,{f,d,fo,ru=.15,vib=[0,0],am=[0,0],v=.5,tipo='sawtooth',at=.03,sucio=0}){const o=ac.createOscillator(),g=ac.createGain(),en=ac.createGain(),k=.95+rn()*.1;o.type=tipo;f.forEach(([x,h],i)=>i?o.frequency.linearRampToValueAtTime(h*k,t+x*d):o.frequency.setValueAtTime(h*k,t));
 if(vib[0]){const l=ac.createOscillator(),q=ac.createGain();l.frequency.value=vib[0];q.gain.value=vib[1];l.connect(q).connect(o.frequency);l.start(t);l.stop(t+d+.1)}
 const s=ac.createBufferSource(),sg=ac.createGain();s.buffer=rosa;sg.gain.value=ru*3;s.connect(sg).connect(g);let e=o;if(sucio){const w=ac.createWaveShaper(),c=new Float32Array(257);for(let i=0;i<257;i++)c[i]=Math.tanh((i/128-1)*sucio);w.curve=c;o.connect(w);e=w}e.connect(g);
 if(am[0]){g.gain.value=1-am[1]/2;const l=ac.createOscillator(),q=ac.createGain();l.type=am[2]||'sine';l.frequency.value=am[0]*k;q.gain.value=am[1]/2;l.connect(q).connect(g.gain);l.start(t);l.stop(t+d+.1)}
 for(const[x,q,z]of fo){const b=F('bandpass',x*k,q,G2(z,en));g.connect(b)}en.gain.setValueAtTime(.0001,t);en.gain.linearRampToValueAtTime(v,t+at);en.gain.setValueAtTime(v,t+d*.6);en.gain.exponentialRampToValueAtTime(.0001,t+d);en.connect(boca);o.start(t);o.stop(t+d+.05);s.start(t,rn()*5,d+.1)}
const G2=(v,d)=>{const g=ac.createGain();g.gain.value=v;g.connect(d);return g};
const chas=(t,v,f)=>{soplo(t,.03,v,'bandpass',f,4);osc('sine',f*.8,t,.02,v*.4,.001,efe)};
const VOZ={
 oveja:(t,a)=>grito(t,{f:[[0,300*a],[.2,350*a],[1,285*a]],d:.8,fo:[[750,5,1.2],[1500,7,.8],[2700,8,.35]],am:[7.5,.55],vib:[8.5,14],v:.75,ru:.12}),
 cabra:(t,a)=>grito(t,{f:[[0,430*a],[.15,520*a],[1,400*a]],d:.7,fo:[[980,6,1.2],[1900,7,.9],[3000,8,.4]],am:[11,.6],vib:[12.5,24],v:.65,ru:.1}),
 elefante:(t,a)=>{a=1+(a-1)*.4;grito(t,{f:[[0,175*a],[.3,262*a],[.7,247*a],[1,196*a]],d:.62,fo:[[430,1.6,1.3],[900,2.2,.5]],vib:[6,4],v:.42,ru:.05,tipo:'triangle',at:.09})},
 pinguino:(t,a)=>{for(let i=0;i<3;i++)grito(t+i*.17,{f:[[0,300*a],[.4,370*a],[1,270*a]],d:.15,fo:[[1050,4,1.1],[2200,6,.7]],am:[40,.5],v:.8,ru:.2,at:.012})},
 raton:(t,a)=>{for(let i=0;i<3;i++){const o=osc('sine',2300*a,t+i*.085,.05,.06,.008,efe);o.frequency.linearRampToValueAtTime((2700+i*120)*a,t+i*.085+.045)}},
 canguro:(t,a)=>{for(let i=0;i<3;i++)chas(t+i*.09,.4,1250*a);grito(t+.3,{f:[[0,150*a],[1,105*a]],d:.2,fo:[[420,3,1.2],[1100,4,.4]],v:.6,ru:.5})},
 cerdo:(t,a)=>{for(let i=0;i<2;i++)grito(t+i*.24,{f:[[0,125*a],[.35,185*a],[1,115*a]],d:.2,fo:[[520,3,1.3],[1350,4,.9],[2400,5,.35]],am:[30,.6],v:.75,ru:.7,at:.015})},
 oso:(t,a)=>grito(t,{f:[[0,72*a],[.3,96*a],[1,60*a]],d:1,fo:[[330,2.5,1.6],[760,3,1],[1300,4,.15]],am:[19,.45],v:.5,ru:.4,sucio:1.2,at:.1}),
 leon:(t,a)=>grito(t,{f:[[0,85*a],[.22,135*a],[1,58*a]],d:1,fo:[[360,2,1.6],[800,2.5,.8],[1500,3,.2]],am:[24,.4],v:.5,ru:.6,sucio:1.4,at:.12}),
 flamenco:(t,a)=>{for(let i=0;i<2;i++)grito(t+i*.2,{f:[[0,290*a],[.5,330*a],[1,260*a]],d:.17,fo:[[850,3.5,1],[1700,5,.4]],v:.55,ru:.12,tipo:'triangle',at:.02})},
 hipopotamo:(t,a)=>{for(let i=0;i<3;i++)grito(t+i*.19,{f:[[0,82*a],[.4,98*a],[1,70*a]],d:.17,fo:[[300,2,1.6],[650,3,.6]],v:.6,ru:.25,at:.03})},
 gallina:(t,a)=>{for(const[i,x]of[0,.13,.26].entries())grito(t+x,{f:[[0,(i===2?520:400)*a],[.4,(i===2?700:440)*a],[1,380*a]],d:i===2?.26:.09,fo:[[900,4,1],[1900,6,.4]],v:.45,ru:.1,tipo:'triangle',at:.012})},
 camaleon:(t,a)=>{const o=osc('sine',300*a,t,.3,.1,.03,efe);o.frequency.linearRampToValueAtTime(760*a,t+.28)},
 cangrejo:(t,a)=>{for(const[i,x]of[0,.07,.2,.26,.33].entries())chas(t+x,.5,(1900+i%2*700)*a)}};
const ahora=()=>ac.currentTime+.005;
const FX={
 cae:p=>{const t=ahora();osc('sine',p>2.5?95:p>1?150:260,t,p>2.5?.34:.16,p>2.5?.85:.4,.002,efe).frequency.exponentialRampToValueAtTime(p>2.5?38:70,t+.16);soplo(t,p>2.5?.22:.12,p>2.5?.35:.16,'lowpass',p>2.5?700:1500,.4)},
 chof:(c=0)=>{const t=ahora()+c;soplo(t,.5,.5,'bandpass',1400,.6,efe,420);soplo(t+.05,.7,.16,'highpass',3000,.5);osc('sine',260,t,.18,.3,.003,efe).frequency.exponentialRampToValueAtTime(90,t+.14);for(let i=0;i<4;i++){const u=t+.18+i*.07+rn()*.05,f=500+rn()*700;osc('sine',f,u,.05,.07,.003,efe).frequency.exponentialRampToValueAtTime(f*1.8,u+.05)}},
 globo:(c=0)=>{const t=ahora()+c,o=osc('triangle',480,t,.32,.13,.02,efe);o.frequency.exponentialRampToValueAtTime(1100,t+.3)},
 moneda:(n=1)=>{const t=ahora();for(let i=0;i<Math.min(4,n);i++){osc('square',1318*(1+i*.06),t+i*.07,.06,.05,.001,efe);osc('sine',1976*(1+i*.06),t+i*.07+.05,.28,.15,.002,efe)}},
 cruje:v=>{const t=ahora();for(let i=0;i<7;i++){const u=t+i*.032+rn()*.014;soplo(u,.022,.24*v,'bandpass',340+rn()*260+i*24,9)}},
 vuelca:()=>{const t=ahora();osc('sine',560,t,1,.13,.03,efe).frequency.exponentialRampToValueAtTime(110,t+.95);soplo(t+.1,1.2,.3,'lowpass',300,.5,efe,1300);for(let i=0;i<3;i++)FX.chof(.75+i*.16)},
 rayo:()=>{const t=ahora();osc('sine',110,t,.5,.3,.004,efe).frequency.exponentialRampToValueAtTime(48,t+.35)},
 gaviota:()=>{const t=ahora();for(let i=0;i<2+(rn()*2|0);i++)grito(t+i*.34,{f:[[0,1050],[.25,1500],[1,900]],d:.28,fo:[[1500,4,.8],[2900,5,.2]],v:.045,ru:.05})},
 pajaro:()=>{const t=ahora(),b=1900+rn()*1300;for(let i=0;i<3+(rn()*4|0);i++){const u=t+i*.11,o=osc('sine',b*(1+rn()*.3),u,.07,.014,.01,efe);o.frequency.linearRampToValueAtTime(b*(1+rn()*.5),u+.06)}},
 puerto:()=>{const t=ahora();[[0,60,64,67],[.18,64,67,72],[.36,67,72,76],[.62,72,76,79]].forEach(([x,...n])=>n.forEach(k=>{marimba(hz(k),t+x,.11,efe);cuerda(hz(k-12),t+x,.07,efe)}))},
 compra:()=>{const t=ahora();[72,76,79,84].forEach((n,i)=>campana(hz(n),t+i*.075,.16,efe))},
 toca:()=>{const t=ahora();osc('sine',620,t,.05,.16,.002,efe).frequency.exponentialRampToValueAtTime(880,t+.045)}};
// ---- estado que manda el juego
let uv=-9,modo=0,ult={},prox=4,cru=0;const sube=(p,v,s=.6)=>p.setTargetAtTime(v,ac.currentTime,s);
function aplica(){sube(mus.gain,modo===0?.62:0,.15);sube(efe.gain,modo<2?1.05:0,.05);}
function estado(e){const t=ac.currentTime;if(e.pais!==ult.pais){if(ult.pais){tema=e.pais;paso=0;sig=t+.6}else tema=e.pais}
 // cuanto más peligro, más apagada la música y más cruje el caparazón
 const x=e.fin?1:Math.max(0,(e.inc-.55)/.45);sube(mfil.frequency,e.fin?420:4500*(1-Math.min(1,x))**1.5+700,.5);if(e.inc>.6&&!e.fin&&t>cru&&modo<2){FX.cruje(Math.min(1,e.inc));cru=t+1.3+rn()*.8}
 if(t>prox&&modo<2){prox=t+16+rn()*18;if(e.pais==='playa')FX.gaviota();if(e.pais==='selva'){FX.pajaro();prox=t+5+rn()*9}}ult={...e}}
let rel;function arranca(){clearInterval(rel);rel=setInterval(()=>{if(ac.state==='running'&&modo===0)programa(ac.currentTime,ac.currentTime+.35)},90)}
if(!opc.prueba)arranca();
return{ac,FX,voz:(k,a=1)=>{const t=ahora();if(a>1&&t-uv<1.1)return;uv=t;VOZ[k](t,a)},VOZ,nota:(f,v=.12,c=0)=>marimba(f,ahora()+c,v*1.7,efe),modo:m=>{modo=m;aplica()},estado,programa,pon:k=>{tema=k;paso=8*8;}}};
