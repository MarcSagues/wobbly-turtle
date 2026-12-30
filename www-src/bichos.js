// Animales esculpidos (modelos.js) con piel y ojos brillantes.
(function(){
const T=THREE,lee=(b,C)=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new C(u.buffer)};
function geo(o){const g=new T.BufferGeometry(),v=lee(o.v,Int16Array),c=lee(o.c,Uint8Array),p=new Float32Array(v.length),k=new Float32Array(c.length);for(let i=0;i<v.length;i++){p[i]=v[i]/32767*o.e;k[i]=(c[i]/255)**2}
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(lee(o.N,Int8Array),3,true));g.setAttribute('color',new T.BufferAttribute(k,3));g.setAttribute('aX',new T.BufferAttribute(lee(o.x,Uint8Array),2,true));g.setIndex(new T.BufferAttribute(lee(o.i,Uint16Array),1));return g}
const G={};for(const k in MODELOS)G[k]=geo(MODELOS[k]);
// piezas simples para el decorado, con color por vértice
function pieza(g,color,p=[0,0,0],s=[1,1,1],r=[0,0,0]){
 g=g.index?g.toNonIndexed():g.clone();g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),new T.Vector3(...s)));
 const c=new T.Color(color),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}g.setAttribute('color',new T.BufferAttribute(a,3));return g}
function une(l){let n=0;for(const g of l)n+=g.attributes.position.count;const o=new T.BufferGeometry();for(const k of['position','normal','color']){const a=new Float32Array(n*3);let i=0;for(const g of l){a.set(g.attributes[k].array,i);i+=g.attributes[k].array.length}o.setAttribute(k,new T.BufferAttribute(a,3))}return o}
// textura de detalle: R escamas, G arrugas, B ruido. Se proyecta desde tres lados, sin UV
const det=new T.TextureLoader().load('detalle.png');det.wrapS=det.wrapT=T.RepeatWrapping;det.anisotropy=4;
const mats=[];
// Movimiento en la tarjeta gráfica: patas, cabeza, trompa, orejas, cola. uA = fase del paso, cuánto camina, tiempo, susto
const COM=`uniform vec4 uA;vec3 gira(vec3 p,vec3 c,float yw,float pt,float w){p-=c;float a=pt*w,s=sin(a),k=cos(a);p.yz=vec2(p.y*k-p.z*s,p.y*s+p.z*k);a=yw*w;s=sin(a);k=cos(a);p.xz=vec2(p.x*k+p.z*s,-p.x*s+p.z*k);return p+c;}
vec3 patas(vec3 p,float yh,float zc,float zm,float am){float l=smoothstep(yh,yh*.3,p.y)*step(p.z,zm)*smoothstep(.015,.085,abs(p.x))*smoothstep(0.,.1,abs(p.z-zc));float f=uA.x+(p.x*(p.z-zc)>0.?0.:3.1416);p.z+=sin(f)*am*uA.y*l;p.y+=max(0.,cos(f))*am*.7*uA.y*l;return p;}
vec3 ala(vec3 p,vec2 h,float x0,float x1,float an){float s=sign(p.x),w=smoothstep(x0,x1,abs(p.x))*smoothstep(h.y+.06,h.y-.08,p.y);vec2 d=vec2(abs(p.x)-h.x,p.y-h.y);float a=an*w,c=cos(a),n=sin(a);d=vec2(d.x*c-d.y*n,d.x*n+d.y*c);p.x=s*(d.x+h.x);p.y=d.y+h.y;return p;}
float vista(){return sin(uA.z*.5)*.35+sin(uA.z*.23+2.)*.3;}float pasta(){return smoothstep(.55,.8,sin(uA.z*.37))*(1.-uA.y)*(1.-uA.w);}`;
const MOV={
 elefante:`p=patas(p,.53,-.42,.4,.2);float t=uA.z;{float k=pow(max(0.,1.38-p.y),1.4)*smoothstep(.5,.68,p.z);p.x+=sin(t*1.1)*.16*k;p.z+=sin(t*.8+1.)*.1*k+uA.w*.34*k;p.y+=uA.w*.3*k;}float e=max(0.,abs(p.x)-.4)*smoothstep(.72,1.02,p.y)*smoothstep(-.14,.05,p.z);p.z+=(sin(t*2.1)*.4+uA.w*.45)*e;p=gira(p,vec3(0.,1.3,.1),vista()*.45,sin(t*.9)*.05,smoothstep(.05,.5,p.z)*max(smoothstep(.7,1.,p.y),smoothstep(.5,.6,p.z)));p.x+=sin(t*1.9)*.25*smoothstep(-1.13,-1.35,p.z);`,
 oveja:`p=patas(p,.36,-.05,1.,.15);p=gira(p,vec3(0.,.95,.28),vista()*.8,pasta()*.75+sin(uA.z*3.)*.03,smoothstep(.27,.5,p.z)*smoothstep(.5,.68,p.y));`,
 cabra:`p=patas(p,.47,-.05,1.,.19);p=gira(p,vec3(0.,.98,.3),vista()*.9,pasta()*.85+sin(uA.z*2.6)*.03-uA.w*.15,max(smoothstep(.27,.52,p.z)*smoothstep(.72,.95,p.y),smoothstep(1.08,1.36,p.y)));p.x+=sin(uA.z*6.)*.1*smoothstep(-.55,-.66,p.z);`,
 pinguino:`float ag=max(uA.w,uA.y);p=ala(p,vec2(.25,.95),.26,.46,.06+.05*sin(uA.z*2.)+ag*(.42+.24*sin(uA.z*13.)));float f=uA.x+(p.x>0.?0.:3.1416);p.y+=max(0.,sin(f))*.08*uA.y*smoothstep(.2,.06,p.y)*smoothstep(.01,.08,abs(p.x));p=gira(p,vec3(0.,1.12,0.),vista()*1.3,sin(uA.z*.8)*.12,smoothstep(1.02,1.25,p.y));`,
 canguro:`p.x+=sin(uA.z*1.2)*.16*smoothstep(-.45,-1.15,p.z);float e=max(0.,p.y-1.6);p.x+=sin(uA.z*1.7+sign(p.x)*1.3)*.14*e;p=gira(p,vec3(0.,1.35,.28),vista()*1.1,sin(uA.z*1.1)*.08,max(smoothstep(1.3,1.5,p.y),smoothstep(.36,.5,p.z)*smoothstep(1.16,1.27,p.y)));`,
 cerdo:`p=patas(p,.2,-.05,1.,.13);p=gira(p,vec3(0.,.62,.22),vista()*.8,pasta()*.5+sin(uA.z*4.)*.03,smoothstep(.2,.45,p.z)*smoothstep(.3,.5,p.y));p.x+=sin(uA.z*7.)*.12*smoothstep(-.52,-.66,p.z);`,
 oso:`p=patas(p,.3,-.08,5.,.15);p=gira(p,vec3(0.,.95,.3),vista()*.9,sin(uA.z*.9)*.1,smoothstep(.3,.6,p.z)*smoothstep(.6,.85,p.y));`,
 leon:`p=patas(p,.42,-.1,.5,.18);p=gira(p,vec3(0.,.95,.2),vista()*.9,sin(uA.z*1.1)*.06,smoothstep(.12,.42,p.z)*smoothstep(.4,.8,p.y));p.x+=sin(uA.z*2.2)*.22*smoothstep(-.7,-1.12,p.z);`,
 cangrejo:`float pt=max(0.,abs(p.x)-.36)*step(p.z,.24);p.y+=max(0.,sin(uA.x*1.6+p.z*14.+sign(p.x)))*.35*uA.y*pt;float pz=smoothstep(.3,.6,p.z);p.y+=pz*(.05+.05*sin(uA.z*1.8+sign(p.x)*1.2)+uA.w*.22);p.x+=sign(p.x)*pz*uA.w*.1;`,
 flamenco:`p=patas(p,.62,-.6,2.,.17);p=gira(p,vec3(0.,.95,.2),vista()*.55,pasta()*.5+sin(uA.z*1.3)*.07-uA.w*.12,smoothstep(1.,1.5,p.y));p.x+=sin(uA.z*2.4)*.05*smoothstep(-.3,-.5,p.z);`,
 hipopotamo:`p=patas(p,.24,-.13,5.,.12);p=gira(p,vec3(0.,.8,.4),vista()*.55,sin(uA.z*.8)*.05-uA.w*.2,smoothstep(.35,.75,p.z)*smoothstep(.3,.55,p.y));p.x+=sin(uA.z*5.)*.08*smoothstep(-.8,-.92,p.z);`,
 gallina:`p=patas(p,.2,-.6,2.,.09);float ag=max(uA.w,uA.y*.4);p=ala(p,vec2(.2,.68),.22,.33,ag*(.4+.3*sin(uA.z*17.)));float pi=smoothstep(.75,.95,sin(uA.z*1.1))*(1.-uA.y)*(1.-uA.w);p=gira(p,vec3(0.,.62,.12),vista()*1.2,pi*(.9+.25*sin(uA.z*14.)),smoothstep(.7,.98,p.y)*smoothstep(-.12,.08,p.z));`,
 camaleon:`p=patas(p,.32,.0,2.,.09);p=gira(p,vec3(0.,.6,.35),vista()*.5,sin(uA.z*.7)*.08,smoothstep(.38,.65,p.z));p.x+=sin(uA.z*1.1)*.12*smoothstep(-.5,-1.,p.z);`,
 raton:`p=patas(p,.075,-.02,.4,.07);p=gira(p,vec3(0.,.3,.1),vista()*.9,sin(uA.z*9.)*.05,smoothstep(.1,.3,p.z));p.x+=sin(uA.z*3.+p.z*5.)*.14*smoothstep(-.42,-.9,p.z);`};
const mueve=k=>k?COM+`vec3 mueve(vec3 p){${MOV[k]}return p;}`:'';
const PIELES={},rgb=c=>new T.Color(c).toArray().map(v=>v.toFixed(4)).join();
function piel({tin=null,mov='',borde='',uA=null,canal='g',esc=1,bulto=.5,tono=.25,rug=.8,...o}={}){const m=new T.MeshStandardMaterial({vertexColors:true,roughness:rug,...o});
 m.onBeforeCompile=x=>{x.uniforms.det={value:det};if(mov)x.uniforms.uA=uA;
  x.vertexShader=x.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aX;varying vec3 vO,vNo;varying float vB;'+mueve(mov)).replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vNo=normal;vB=aX.y;'+(mov?'transformed=mueve(transformed);':''));
  x.fragmentShader=x.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D det;varying vec3 vO,vNo;varying float vB;
float tri(){vec3 w=pow(abs(normalize(vNo)),vec3(4.));w/=w.x+w.y+w.z;vec3 p=vO*${esc.toFixed(3)};return ${canal==='-'?'.55':`texture2D(det,p.zy).${canal}*w.x+texture2D(det,p.xz).${canal}*w.y+texture2D(det,p.xy).${canal}*w.z`};}float tri2(){vec3 w=abs(normalize(vNo));vec3 p=vO*.9;return (texture2D(det,p.zy).b*w.x+texture2D(det,p.xz).b*w.y+texture2D(det,p.xy).b*w.z)/(w.x+w.y+w.z);}`)
  .replace('#include <color_fragment>',`#include <color_fragment>\n${tin?`{float lu=sqrt(dot(diffuseColor.rgb,vec3(.3,.6,.1)));diffuseColor.rgb=mix(mix(vec3(${rgb(tin[0])}),vec3(${rgb(tin[1])}),smoothstep(.08,.78,lu)),diffuseColor.rgb,vB);}`:''}float hD=${canal==='-'?'.55':'tri()'};${borde?`float zo=tri2();diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${new T.Color(borde).toArray().map(v=>v.toFixed(4)).join()})*(.5+zo),smoothstep(.12,.5,hD)*(1.-vB)*smoothstep(-.75,-.05,vNo.y+.25));`:`diffuseColor.rgb*=mix(1.,.45+hD,${tono.toFixed(2)}*(1.-vB)*1.6);`}`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.08,vB);')
  .replace('#include <normal_fragment_maps>',canal==='-'?'':`{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);float k=${bulto.toFixed(3)}*(1.-vB);vec3 g=sign(dt)*(dFdx(hD)*k*r1+dFdy(hD)*k*r2);normal=normalize(abs(dt)*normal-g);}`)};
 m.customProgramCacheKey=()=>[canal,esc,bulto,tono,mov,borde,tin].join();return m}
const OP={pinguino:{canal:'-',rug:.45}},OPP={canal:'-',rug:.72};
const viento={value:0};
const bicho=(k0,o0)=>{const uA={value:new T.Vector4(0,0,0,0)},pm={},m=new T.Mesh(G[k0]);m.castShadow=m.receiveShadow=true;
 m.pon=(q,o)=>{const tin=!o&&PIELES[q]||null,id=q+(o?'*':'')+(tin||'');if(m.userData.id===id)return m;m.geometry=G[q];m.material=pm[id]??=piel({...(OP[q]||OPP),...(o?{color:'#ffc83a',emissive:'#8a5200',emissiveIntensity:.75,metalness:.55,rug:.28}:{}),mov:q,uA,tin});m.userData.id=id;m.userData.k=q;return m};m.uA=uA.value;m.tira=()=>{for(const o of Object.values(pm))o.dispose()};return m.pon(k0,o0)};
window.BICHOS={PIELES,G,mueve,pieza,une,piel,bicho,viento,det};
})();
