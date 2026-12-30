# Pantalla de carga de iOS: python3 recursos/portada.py <carpeta con entera.png y rotulo.png>
import sys
import numpy as np
from PIL import Image
L=sys.argv[1].rstrip('/')+'/'
S=__file__.rsplit('/',2)[0]+'/ios/App/App/Assets.xcassets/Splash.imageset/'
N=2732
yy,xx=np.mgrid[0:N,0:N];d=np.clip(np.hypot(xx-N/2,yy-N*.42)/(N*.42),0,1)[...,None]
f=Image.fromarray((np.array([0xb7,0x9c,0xf5])*(1-d)+np.array([0x54,0x30,0xb8])*d).astype('uint8')).convert('RGBA')
def pon(n,w):
    p=Image.open(L+n).convert('RGBA');p=p.crop(p.getbbox());return p.resize((w,round(w*p.height/p.width)),3)
p=pon('entera.png',780);t=pon('rotulo.png',1000)
y=(N-p.height-58-t.height)//2
f.alpha_composite(p,((N-p.width)//2,y));f.alpha_composite(t,((N-t.width)//2,y+p.height+58))
for z in('','-1','-2'):f.convert('RGB').save(S+f'splash-2732x2732{z}.png',optimize=True)
