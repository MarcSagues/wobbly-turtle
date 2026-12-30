// Reglas de la isla. Sin gráficos: el estado S es JSON plano y se puede simular con Node.
(function(root){
const R=4;               // radio útil de la isla
const LIMITE=16.5;       // fuerza de giro con la que vuelca
const MIEDO=2.5;         // distancia a la que el elefante huye del ratón
const TIPOS={
 oveja:   {n:'Oveja',   d:'Se va con el grupo más grande',      peso:1.6,r:.52,pasos:1.7,desde:0},
 elefante:{n:'Elefante',d:'Pesa muchísimo y huye de los ratones',peso:4, r:.8, pasos:2.2,desde:0},
 pinguino:{n:'Pingüino',d:'Resbala hacia el lado que baja',     peso:1.5,r:.45,pasos:1.8,desde:3},
 cabra:   {n:'Cabra',   d:'Trepa hacia el lado más alto',       peso:1.8,r:.52,pasos:1.8,desde:9},
 raton:   {n:'Ratón',   d:'No pesa nada, pero asusta al elefante',peso:.3,r:.32,pasos:0,desde:19},
 canguro: {n:'Canguro', d:'Si alguien cae a su lado, salta al otro extremo',peso:1.7,r:.5,pasos:0,desde:26},
 cerdo:   {n:'Cerdo',   d:'Camina siempre hacia el centro',       peso:2,  r:.52,pasos:1.5},
 oso:     {n:'Oso',     d:'Abraza: los que toca no se mueven',    peso:3,  r:.64,pasos:0},
 leon:    {n:'León',    d:'Ahuyenta a los que tiene cerca',       peso:2.3,r:.6, pasos:0},
 cangrejo:{n:'Cangrejo',d:'Anda de lado, sin subir ni bajar',     peso:1.1,r:.5, pasos:2},
 flamenco:{n:'Flamenco',d:'Busca sitio lejos de los demás',       peso:1.2,r:.4, pasos:1.7},
 hipopotamo:{n:'Hipopótamo',d:'Al caer empuja a los que tiene cerca',peso:3.4,r:.78,pasos:0},
 gallina: {n:'Gallina', d:'Pone una moneda por cada turno a bordo',peso:.8,r:.38,pasos:0},
 camaleon:{n:'Camaleón',d:'Vale como cualquier animal en un trío',peso:.9,r:.45,pasos:0}};
const GOLPE=2.3;
// mejoras permanentes que se compran; no cuentan en el reto del día
const TALLER={vigia:{n:'Vigía',d:n=>n<2?'Ves qué animal viene después':'Ves los dos animales que vienen',p:[250,1200]},cap:{n:'Caparazón curtido',d:n=>`Aguanta un ${n*3} % más de peso`,p:[200,600,1500,3500,8000]},hucha:{n:'Hucha',d:n=>`Ganas un ${n*10} % más de monedas`,p:[150,500,1200,3000,7000]},brillo:{n:'Imán de oro',d:n=>`Salen un ${n*3} % más de animales dorados`,p:[600,2000,6000]},mercader:{n:'Buen mercader',d:()=>'Eliges entre cuatro mejoras en cada puerto',p:[4000]},veterana:{n:'Tortuga veterana',d:()=>'Eliges una mejora antes de zarpar',p:[9000]}};
const per=(S,k)=>S.per?.[k]||0;
const BASE=['oveja','elefante','pinguino','cabra','raton','canguro'],SALE=[0,0,3,9,18,25,32]; // turno en que aparece cada uno de la tripulación
const RUGIDO=2.1,SUELTO={leon:1.2};
const abrazado=(S,a)=>a.k!=='oso'&&S.as.some(b=>b.k==='oso'&&Math.hypot(b.x-a.x,b.z-a.z)<TIPOS.oso.r+TIPOS[a.k].r+.3);
// hacia dónde hay más sitio libre: se aleja de los vecinos y un poco del borde
const solo=(S,a)=>{let x=0,z=0,c=0;for(const b of S.as)if(b!==a){const dx=a.x-b.x,dz=a.z-b.z,d=Math.hypot(dx,dz)||.01;if(d<2.1){x+=dx/d/d;z+=dz/d/d;c++}}if(!c)return null;const h=Math.hypot(a.x,a.z);if(h>2.6){x-=a.x/h*.5;z-=a.z/h*.5}const m=Math.hypot(x,z);return m>.18?[x/m,z/m]:null};
const rugen=(S,a)=>{if(a.k==='leon')return null;let x=0,z=0;for(const b of S.as)if(b.k==='leon'){const dx=a.x-b.x,dz=a.z-b.z,d=Math.hypot(dx,dz)||.01;if(d<RUGIDO){x+=dx/d;z+=dz/d}}const m=Math.hypot(x,z);return m>.05?[x/m,z/m]:null};
const CERCA=1.9;         // distancia a la que el canguro se asusta
// El viaje: cada tramo tiene un paisaje con su propia regla.
const VIAJE={playa:{n:'Playa',d:'Mar en calma'},nieve:{n:'Mar helado',d:'Todos patinan un poco'},selva:{n:'Selva',d:'Calma antes de lo que venga'},tormenta:{n:'Tormenta',d:'El viento empuja, y cambia cada turno'},
 coral:{n:'Arrecife',d:'La marea empuja a un lado y luego al otro'},pantano:{n:'Manglar',d:'El barro frena: todos se mueven la mitad'},noche:{n:'Noche',d:'Está oscuro: no se ven flechas ni marcas'},volcan:{n:'Volcán',d:'Cada tres turnos tiembla y todos se mueven'}};
const LARGO=[8,10,12,13];
// La ruta empieza en la playa y el resto sale barajado. No repite hasta haber pasado por todos.
function ruta(S,i){const L=Object.keys(VIAJE);while(S.ruta.length<=i){const v=S.ruta.length/8|0,l=L.filter(k=>v||k!=='playa'),o=v?[]:['playa'];for(let q=0;l.length;q++){let c=l.map((k,j)=>j);
   if(!v&&q===0)c=c.filter(j=>!['tormenta','volcan'].includes(l[j]));else if(v&&q===0&&S.ruta.length)c=c.filter(j=>l[j]!==S.ruta[S.ruta.length-1]);o.push(l.splice(c[Math.floor(azar(S,v*16+q,6)*c.length)],1)[0])}S.ruta.push(...o)}return S.ruta[i]}
// Reto del día: cada día toca una regla especial, la misma para todos
const RETOS={hielo:{n:'Todo es hielo',d:'Todos patinan en todo el viaje.',id:'nieve'},oro:{n:'Fiebre del oro',d:'Todos los animales son dorados.'},viento:{n:'Temporal',d:'Hay tormenta y viento desde el principio.',id:'tormenta'},
 granja:{n:'Día de granja',d:'Solo ovejas, cerdos, gallinas, cabras y elefantes.',trip:['oveja','elefante','cerdo','gallina','cabra'],f:.68},ojo:{n:'A ojo',d:'Sin flechas, sin marcas y sin nivel.'},salvaje:{n:'Ley de la selva',d:'Leones, osos, hipopótamos y compañía.',trip:['elefante','leon','flamenco','oso','hipopotamo','cangrejo'],f:1.35},
 cansada:{n:'Tortuga cansada',d:'Aguanta un 25 % menos, pero los puntos valen doble.',f:.75},raton:{n:'Elefantes y ratones',d:'Nadie más a bordo. Suerte.',trip:['elefante','raton']},saltos:{n:'Locura de saltos',d:'Canguros por todas partes.',trip:['elefante','canguro','oveja','pinguino'],f:1.35}};
const retoDe=dia=>Object.keys(RETOS)[((dia%9)+9)%9];
const tramo=S=>{const id=RETOS[S.reto]?.id||ruta(S,S.tramo),i=S.tramo;return{id,...VIAJE[id],largo:(LARGO[i]||Math.min(22,12+Math.round(i*.6)))-2*(S.mej.atajo||0)}};
const IDS=Object.keys(TIPOS);
// Azar que solo depende de la semilla y del número de orden: en el reto del día sale igual para todos.
function azar(S,n,canal){let t=Math.imul((S.sem^Math.imul(n+1,0x9E3779B1))+canal*0x6D2B79F5|0,0x85EBCA6B);t^=t>>>15;t=Math.imul(t,0xC2B2AE35);t^=t>>>13;t=Math.imul(t,0x27D4EB2F);return((t^t>>>16)>>>0)/4294967296}
// Mejoras: al llegar a puerto eliges una de tres y dura toda la partida.
const MEJORAS={
 firme:{n:'Caparazón firme',d:'Aguanta un 15 % más de peso',max:4},
 ancla:{n:'Ancla',d:'Te salva de un vuelco',max:9,rara:1},
 iman:{n:'Imán de tríos',d:'Los tríos se forman desde más lejos',max:2},
 crampones:{n:'Crampones',d:'Pingüinos y hielo resbalan la mitad',max:1},
 amigos:{n:'Ratones amigos',d:'Los elefantes ya no les tienen miedo',max:1},
 botin:{n:'Botín doble',d:'Ganas el doble de monedas',max:1},
 atajo:{n:'Atajo',d:'Cada tramo es 2 animales más corto',max:2},
 polvo:{n:'Polvo de oro',d:'Salen muchos más animales dorados',max:1},
 quilla:{n:'Quilla pesada',d:'La isla se mece más despacio y sin rebotes',max:1},
 cesta:{n:'Cesta doble',d:'Puedes guardar o cambiar dos veces por turno',max:1},
 dieta:{n:'Dieta sana',d:'Los elefantes pesan un 25 % menos',max:2},
 paraguas:{n:'Paraguas',d:'El viento empuja la mitad',max:1},
 catalejo:{n:'Catalejo',d:'Ves un animal más de los que vienen',max:1},
 ritmo:{n:'En racha',d:'El multiplicador sube cada 2 sueltas perfectas',max:1},
 nervios:{n:'Nervios de acero',d:'Salvarte por los pelos da 8 puntos y 5 monedas más',max:1},
 parejas:{n:'Amor de elefante',d:'Dos elefantes juntos ya se van volando',max:1,rara:1},
 descanso:{n:'Siesta de tortuga',d:'Se cansa la mitad en cada tramo',max:1,rara:1}};
const tiene=(S,k)=>S.mej[k]||0;
function oferta(S){const l=Object.keys(MEJORAS).filter(k=>tiene(S,k)<MEJORAS[k].max),o=[];for(let i=0;o.length<3+per(S,'mercader')&&l.length;i++){const w=l.map(k=>MEJORAS[k].rara?.45:1);let a=azar(S,S.tramo*16+i+(S.otra||0)*8,2)*w.reduce((x,y)=>x+y),j=0;while((a-=w[j])>0&&j<l.length-1)j++;o.push(l.splice(j,1)[0])}return o}
const peso=(S,k)=>TIPOS[k].peso*(k==='elefante'?1-.25*tiene(S,'dieta'):1);
function elige(S,k){S.mej[k]=tiene(S,k)+1;S.otra=0;if(k==='catalejo')mete(S);zarpar(S)}
const multi=S=>(S.reto==='cansada'?2:1)*(1+Math.min(4,Math.floor(S.racha/(tiene(S,'ritmo')?2:3)))); // cada 3 sueltas perfectas seguidas, más puntos
const oroV=S=>S.reto==='oro'?2:10;
const paga=(S,n)=>{S.fr+=n*(tiene(S,'botin')?2:1)*(1+.1*per(S,'hucha'));const e=Math.floor(S.fr+1e-6);S.fr-=e;S.mon+=e};
function sacar(S){const k=S.sacados++;const x=azar(S,k,0),i0=SALE.indexOf(k);
 if(k===0)return'elefante';if(k>0&&i0>0&&S.trip[i0])return S.trip[i0];
 const l=S.trip.filter((_,i)=>SALE[i]<=k),p=l.map(i=>i==='elefante'?.8:i==='raton'?.7:i==='canguro'?.8:i==='hipopotamo'?.5:1),s=p.reduce((a,b)=>a+b);
 let a=x*s;for(let i=0;i<l.length;i++)if((a-=p[i])<0)return l[i];return l[0]}
// Mete el siguiente animal en la cola. Algunos son dorados.
function mete(S){const k=S.sacados;S.cola.push(sacar(S));S.colaO.push(S.reto==='oro'||k>4&&azar(S,k,3)<(tiene(S,'polvo')?.26:.09)+.03*per(S,'brillo')?1:0)}
function soplar(S){const a=azar(S,S.turno,1)*6.283,f=azar(S,S.turno,4),id=tramo(S).id,m=S.turno%4<2?1:-1;S.viento=id==='tormenta'&&f>.2?{x:Math.cos(a)*(1.5+f*2.5),z:Math.sin(a)*(1.5+f*2.5)}:id==='coral'?{x:m*3.1,z:0,marea:1}:null}
// cuántos de los siguientes se ven: hay que comprarlo o cogerlo en un puerto. En el reto todos ven uno
const ve=S=>Math.min(3,S.reto?1:per(S,'vigia')+tiene(S,'catalejo'));
const ciego=S=>S.reto==='ojo'||tramo(S).id==='noche';
// en cada puerto se puede elegir entre dos destinos; el que no eliges sale más adelante
const rumbos=S=>{const i=S.tramo+1;ruta(S,i);const j=Math.min((i/8|0)*8+7,i+2);return j>i?[S.ruta[i],S.ruta[j]]:[S.ruta[i]]};
const vira=S=>{const i=S.tramo+1,j=Math.min((i/8|0)*8+7,i+2);[S.ruta[i],S.ruta[j]]=[S.ruta[j],S.ruta[i]]};
// estrellas de la postal: llegar, y llegar con muchos a bordo
const PIDE=id=>id==='playa'?[5,8]:[8,11],estrellas=(id,n)=>n>=PIDE(id)[1]?3:n>=PIDE(id)[0]?2:1;
const tiembla=S=>tramo(S).id==='volcan'&&S.van%3===2; // el próximo que caiga hará temblar la isla
const sacude=(S,a)=>{const g=azar(S,a.id+S.turno*40,5)*6.283;return[Math.cos(g),Math.sin(g)]};
function nueva(semilla,trip=BASE,ini={},pe={},reto=''){trip=RETOS[reto]?.trip||trip;const S={ruta:[],reto,per:pe,fr:0,trip:['oveja','elefante'].filter(k=>trip.includes(k)).concat(trip.filter(k=>k!=='oveja'&&k!=='elefante')),v:3,sem:semilla|0,mej:{...ini},mon:0,cob:0,racha:0,colaO:[],guardadoO:0,tramo:0,van:0,guardado:null,usado:false,combo:0,pico:0,sacados:0,turno:0,puntos:0,trios:0,cola:[],as:[],id:1,tx:0,tz:0,vx:0,vz:0,viento:null,fase:'elige',t:0,rescate:!reto,maxT:0};
 while(S.cola.length<3)mete(S);return S}
const aguante=S=>LIMITE*Math.max(.45,1-(tiene(S,'descanso')?.0475:.095)*S.tramo)*(1+.15*tiene(S,'firme'))*(1+.03*per(S,'cap'))*(RETOS[S.reto]?.f||1); // la tortuga se cansa
function fuerza(S,extra){const vi=S.viento?(tiene(S,'paraguas')?.5:1):0;let x=vi&&S.viento.x*vi,z=vi&&S.viento.z*vi;
 for(const a of S.as){x+=peso(S,a.k)*a.x;z+=peso(S,a.k)*a.z}
 if(extra){x+=peso(S,extra.k)*extra.x;z+=peso(S,extra.k)*extra.z}
 const L=aguante(S);return{x:x/L,z:z/L}}
function dentro(a){const m=R-TIPOS[a.k].r*.75,d=Math.hypot(a.x,a.z);if(d>m){a.x*=m/d;a.z*=m/d;return true}return false}
// Guarda el animal de ahora para luego, o lo cambia por el guardado. Una vez por turno.
function cambiar(S){if(S.usado||S.fase!=='elige')return false;const k=S.cola[0],o=S.colaO[0];if(S.guardado){S.cola[0]=S.guardado;S.colaO[0]=S.guardadoO}else{S.cola.shift();S.colaO.shift();mete(S)}S.guardado=k;S.guardadoO=o;S.usos=(S.usos||0)+1;S.usado=S.usos>=(tiene(S,'cesta')?2:1);return true}
// Qué animales se moverían, y hacia dónde, si se suelta aquí. Para pintar las flechas.
// Lo que haría cada uno si sueltas aquí: adónde va, cuánto y por qué. No cuenta las reacciones en cadena.
function grupo(S,o){let mejor=null,mv=-1;for(const b of S.as)if(b!==o){let v=0;for(const c of S.as)if(c!==o&&Math.hypot(c.x-b.x,c.z-b.z)<1.7)v++;v-=Math.hypot(b.x-o.x,b.z-o.z)*.12;if(v>mv){mv=v;mejor=b}}return mejor}
function avisos(S,x,z){const k=S.cola[0],yo={id:0,k,x,z},f=fuerza(S,yo),i=Math.hypot(f.x,f.z),T={as:[...S.as,yo],mej:S.mej},l=[],fijos=[],tie=tiembla(S),barro=tramo(S).id==='pantano'?.5:1;yo.id=S.id;
 for(const a of T.as){const T0=TIPOS[a.k],n=Math.hypot(a.x,a.z);let v=null,d=0,tipo='anda';
  if(a.k==='canguro'&&a!==yo&&Math.hypot(a.x-x,a.z-z)<CERCA){l.push({id:a.id,k:a.k,x0:a.x,z0:a.z,x1:-a.x,z1:-a.z,tipo:'salto'});continue}
  if(k==='hipopotamo'&&a!==yo){const g=Math.hypot(a.x-x,a.z-z)||.01;if(g<GOLPE&&!abrazado(T,a)){v=[(a.x-x)/g,(a.z-z)/g];d=.8;tipo='empuje'}}
  if(!v){if(abrazado(T,a)){fijos.push(a.id);continue}
   v=rugen(T,a);if(v){d=1.2;tipo='huye'}
   else if(a.k==='pinguino'&&i>.12){v=[f.x/i,f.z/i];d=1.8*(tiene(S,'crampones')?.5:1);tipo='resbala'}
   else if(a.k==='cabra'&&i>.12){v=[-f.x/i,-f.z/i];d=1.8}
   else if(a.k==='cangrejo'&&i>.12){v=[-f.z/i,f.x/i];d=2}
   else if(a.k==='cerdo'&&n>.4){v=[-a.x/n,-a.z/n];d=Math.min(T0.pasos,n-.3)}
   else if(a.k==='flamenco'){v=solo(T,a);d=1.1}
   else if(a.k==='oveja'){const b=grupo(T,a);if(b){const dx=b.x-a.x,dz=b.z-a.z,g=Math.hypot(dx,dz)||.01;d=Math.min(T0.pasos,g-T0.r-TIPOS[b.k].r-.12);v=[dx/g,dz/g]}}
   else if(a.k==='elefante'&&!tiene(S,'amigos')){let vx=0,vz=0,c=9;for(const b of T.as)if(b.k==='raton'){const g=Math.hypot(a.x-b.x,a.z-b.z)||.01;if(g<MIEDO){vx+=(a.x-b.x)/g;vz+=(a.z-b.z)/g;c=Math.min(c,g)}}const g=Math.hypot(vx,vz);if(g>.05){v=[vx/g,vz/g];d=Math.min(T0.pasos,MIEDO-c+.1);tipo='huye'}}}
  if((!v||d<.2)&&i>.12&&a.k!=='elefante'&&tramo(S).id==='nieve'&&!abrazado(T,a)){v=[f.x/i,f.z/i];d=tiene(S,'crampones')?.25:.5;tipo='patina'}
  if(tipo==='anda'||tipo==='resbala'||tipo==='huye')d*=barro;if(tie&&!(v&&tipo==='empuje')&&!abrazado(T,a)){const g=sacude(S,a);v=[(v?v[0]*d:0)+g[0]*.6,(v?v[1]*d:0)+g[1]*.6];d=Math.hypot(...v)||.01;v=[v[0]/d,v[1]/d];tipo='tiembla'}
  if(!v||d<.2)continue;const p={k:a.k,x:a.x+v[0]*d,z:a.z+v[1]*d};dentro(p);if(Math.hypot(p.x-a.x,p.z-a.z)>.2)l.push({id:a.id,k:a.k,x0:a.x,z0:a.z,x1:p.x,z1:p.z,tipo})}
 const g=trio(T);yo.id=0;for(const q of l)if(q.id===S.id)q.id=0;return{l,fijos,trio:g&&g.includes(yo)?g.map(a=>a.id):null}}
// En el reto no hay mejoras: se sigue sin parar
function zarpar(S){S.tramo++;S.van=0;S.as=[];S.tx=S.tz=S.vx=S.vz=0;S.viento=null;S.fase='elige';soplar(S)}
function soltar(S,x,z){const tie=tiembla(S),tu=S.turno,barro=tramo(S).id==='pantano'?.5:1;S.usado=false;S.usos=0;S.combo=0;S.pico=0;S.van++;const k=S.cola.shift(),o=S.colaO.shift();mete(S);const a={id:S.id++,k,x,z,q:0,o};dentro(a);S.as.push(a);
 for(const b of S.as)if(b!==a&&b.k==='canguro'&&Math.hypot(b.x-a.x,b.z-a.z)<CERCA)b.salto={x0:b.x,z0:b.z,x1:-b.x,z1:-b.z,t:-.35};
 const hielo=tramo(S).id==='nieve';for(const b of S.as)b.h=hielo&&b.k!=='elefante'?(tiene(S,'crampones')?.25:.5):0;for(const b of S.as){b.l=SUELTO.leon*barro;b.e=0;if(tie&&!abrazado(S,b)){const g=sacude({sem:S.sem,turno:tu},b);b.e=.6;b.ex=g[0];b.ez=g[1]}if(k==='hipopotamo'&&b!==a){const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||.01;if(d<GOLPE&&!S.as.some(o=>o.k==='oso'&&o!==b&&Math.hypot(o.x-b.x,o.z-b.z)<TIPOS.oso.r+TIPOS[b.k].r+.3)){b.e=.8;b.ex=dx/d;b.ez=dz/d}}}
 for(const b of S.as)b.q=TIPOS[b.k].pasos*barro*(b.k==='pinguino'&&tiene(S,'crampones')?.5:1); // cuánto puede moverse este turno
 // cada oveja decide a qué grupo va
 for(const o of S.as)if(o.k==='oveja'){const b=grupo(S,o);o.meta=b?b.id:0}
 S.tembló=tie;S.fase='reacciona';S.t=0;S.turno++;return a}
function trio(S){for(const k of IDS){const l=S.as.filter(a=>a.k===k||a.k==='camaleon');const visto=new Set();
  for(const a of l.filter(a=>a.k===k)){if(visto.has(a.id))continue;const g=[a];visto.add(a.id);
   for(let i=0;i<g.length;i++)for(const b of l)if(!visto.has(b.id)&&Math.hypot(b.x-g[i].x,b.z-g[i].z)<TIPOS[b.k].r+TIPOS[g[i].k].r+.3+.45*tiene(S,'iman')){visto.add(b.id);g.push(b)}
   if(g.length>=(k==='elefante'&&tiene(S,'parejas')?2:3))return g}}return null}
// Un paso de tiempo. Devuelve lo que ha pasado para que los gráficos lo cuenten.
function paso(S,dt){const ev=[];if(S.fase==='fin')return ev;
 const f=fuerza(S),fre=tiene(S,'quilla')?9.5:5.2;S.vx+=((f.x-S.tx)*20-S.vx*fre)*dt;S.vz+=((f.z-S.tz)*20-S.vz*fre)*dt;S.tx+=S.vx*dt;S.tz+=S.vz*dt;
 const inc=Math.hypot(S.tx,S.tz);S.maxT=Math.max(S.maxT,inc);S.pico=Math.max(S.pico,inc);
 if(inc>1&&tiene(S,'ancla')){S.mej.ancla--;const g=[];S.as.sort((a,b)=>TIPOS[a.k].peso*(a.x*S.tx+a.z*S.tz)-TIPOS[b.k].peso*(b.x*S.tx+b.z*S.tz));do g.push(S.as.pop());while(S.as.length&&Math.hypot(fuerza(S).x,fuerza(S).z)>.6);
  S.tx*=.8;S.tz*=.8;S.vx=-S.tx*2;S.vz=-S.tz*2;for(const a of S.as)a.q=a.h=a.l=a.e=0;ev.push({e:'ancla',g});return ev}
 if(inc>1){S.fase='fin';ev.push({e:'vuelca'});return ev}
 if(S.fase!=='reacciona')return ev;
 S.t+=dt;let vivo=false;
 if(S.tembló&&S.t>.6){S.tembló=false;ev.push({e:'tiembla'})}
 if(S.t>.62)for(const a of S.as){a.mv=0;
  if(a.e>0){const v=3.4*dt;a.x+=a.ex*v;a.z+=a.ez*v;a.e-=v;if(dentro(a))a.e-=v;vivo=true;continue}
  if(a.salto){const j=a.salto;j.t+=dt/.75;vivo=true;if(j.t>=0){if(!j.y){j.y=1;ev.push({e:'salto',id:a.id})}const u=Math.min(1,j.t);a.x=j.x0+(j.x1-j.x0)*u;a.z=j.z0+(j.z1-j.z0)*u;if(u>=1)delete a.salto}continue}
  if(abrazado(S,a)){a.q=a.h=a.l=a.e=0;continue}
  if(a.l>0){const u=rugen(S,a);if(u){if(!a.susto){a.susto=1;ev.push({e:'susto',id:a.id})}a.x+=u[0]*2.4*dt;a.z+=u[1]*2.4*dt;a.l-=2.4*dt;a.mv=2.4;a.dx=u[0];a.dz=u[1];if(dentro(a))a.l-=2.4*dt;vivo=true;continue}}
  if(a.h>0&&inc>.1){const v=.6+inc*1.4;a.x+=S.tx/inc*v*dt;a.z+=S.tz/inc*v*dt;a.h-=v*dt;dentro(a);vivo=true}
  if(a.q<=0)continue;let vx=0,vz=0;
  if(a.k==='pinguino'&&inc>.1){const v=1.2+3*inc;vx=S.tx/inc*v;vz=S.tz/inc*v}
  else if(a.k==='cangrejo'&&inc>.1){vx=-S.tz/inc*1.9;vz=S.tx/inc*1.9}
  else if(a.k==='cerdo'){const d=Math.hypot(a.x,a.z);if(d>.3){vx=-a.x/d*1.6;vz=-a.z/d*1.6}}
  else if(a.k==='flamenco'){const u=solo(S,a);if(u){vx=u[0]*1.7;vz=u[1]*1.7}}
  else if(a.k==='cabra'&&inc>.1){vx=-S.tx/inc*1.7;vz=-S.tz/inc*1.7}
  else if(a.k==='oveja'&&a.meta){const b=S.as.find(q=>q.id===a.meta);if(b){const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d>TIPOS[a.k].r+TIPOS[b.k].r+.12){vx=dx/d*1.6;vz=dz/d*1.6}}}
  else if(a.k==='elefante'&&!tiene(S,'amigos')){for(const b of S.as)if(b.k==='raton'){let dx=a.x-b.x,dz=a.z-b.z,d=Math.hypot(dx,dz)||.01;if(d<MIEDO){if(d<.02)dx=.01;vx+=dx/d;vz+=dz/d}}
   const m=Math.hypot(vx,vz);if(m>.05){vx*=2.6/m;vz*=2.6/m;if(!a.susto){a.susto=1;ev.push({e:'susto',id:a.id})}}else vx=vz=0}
  const v=Math.hypot(vx,vz);if(v){a.mv=v;a.q-=v*dt;const px=a.x,pz=a.z;a.x+=vx*dt;a.z+=vz*dt;dentro(a);if(Math.hypot(a.x-px,a.z-pz)<v*dt*.15)a.q-=dt*2;else{a.dx=vx;a.dz=vz}vivo=true}}
 for(let n=0;n<2;n++)for(let i=0;i<S.as.length;i++)for(let j=i+1;j<S.as.length;j++){const a=S.as[i],b=S.as[j];if(a.salto||b.salto)continue;const A=TIPOS[a.k],B=TIPOS[b.k];let dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);const s=A.r+B.r-d;if(s>0){if(d<.01){dx=.01;dz=.006;d=.012}const w=A.peso+B.peso,p=Math.min(s,5*dt);dx/=d;dz/=d;a.x-=dx*p*B.peso/w;a.z-=dz*p*B.peso/w;b.x+=dx*p*A.peso/w;b.z+=dz*p*A.peso/w;dentro(a);dentro(b)}}
 if((!vivo&&S.t>1&&Math.hypot(S.vx,S.vz)<.06)||S.t>4.5){
  const g=trio(S);for(const a of S.as){a.mv=0;a.susto=0}
  if(g){S.as=S.as.filter(a=>!g.includes(a));S.puntos+=g.length*multi(S);S.trios++;paga(S,S.combo*2+2+g.filter(a=>a.o).length*oroV(S));S.t=.4;for(const a of S.as)a.q=a.h=a.l=a.e=0;S.combo++;S.puntos+=(S.combo-1)*3;ev.push({e:'trio',g,combo:S.combo});return ev}
  const bien=Math.hypot(S.tx,S.tz)<.3;if(bien&&S.turno>1)S.racha++;else if(!bien)S.racha=0;S.puntos+=multi(S);{const h=S.as.filter(a=>a.k==='gallina');if(h.length){paga(S,h.length);ev.push({e:'huevo',ids:h.map(a=>a.id)})}}if(S.pico>.84){const ne=tiene(S,'nervios');S.puntos+=ne?10:2;if(ne)paga(S,5);ev.push({e:'pelos',n:ne?10:2})}
  if(S.van>=tramo(S).largo){S.fase='puerto';S.oros=S.as.filter(a=>a.o).length;S.puntos+=S.as.length*multi(S);paga(S,S.as.length+S.oros*oroV(S));ev.push({e:'puerto'});return ev}
  soplar(S);S.fase='elige';ev.push({e:'aguanta',bien})}
 return ev}
// Rescate: se van los que más fuerza hacen hacia fuera.
function rescatar(S){S.as.sort((a,b)=>TIPOS[b.k].peso*Math.hypot(b.x,b.z)-TIPOS[a.k].peso*Math.hypot(a.x,a.z));const g=S.as.splice(0,Math.max(3,Math.ceil(S.as.length*.4)));
 // y el resto se recoloca más cerca del centro
 S.viento=null;for(const a of S.as)delete a.salto;const f=fuerza(S),m=Math.hypot(f.x,f.z);if(m>.45){let W=0;for(const a of S.as)W+=TIPOS[a.k].peso;for(const a of S.as){a.x-=f.x*aguante(S)/W;a.z-=f.z*aguante(S)/W;dentro(a)}}
 S.tx=S.tz=S.vx=S.vz=0;S.fase='elige';S.rescate=false;return g}
root.J={R,RETOS,retoDe,oroV,CERCA,LIMITE,MIEDO,RUGIDO,GOLPE,TALLER,BASE,TIPOS,IDS,VIAJE,tramo,tiembla,ve,ciego,rumbos,vira,PIDE,estrellas,ruta,cambiar,avisos,zarpar,MEJORAS,oferta,elige,multi,tiene,nueva,fuerza,soltar,paso,rescatar};
})(typeof module!=='undefined'?module.exports:window);
