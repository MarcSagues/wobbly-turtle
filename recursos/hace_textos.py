import json,re
LS='es en ca fr de it pt nl tr ja ko zh'.split();NOM=['Español','English','Català','Français','Deutsch','Italiano','Português','Nederlands','Türkçe','日本語','한국어','简体中文']
T=[];mal=0;v=set()
try:L=open('textos.txt').read().split('\n')
except FileNotFoundError:L=[]
for n,l in enumerate(L,1):
    if not l.strip() or l.startswith('//'):continue
    f=[x.strip() for x in l.split('|')]
    if len(f)!=len(LS):print('línea',n,'tiene',len(f),l[:60]);mal=1;continue
    if f[0] in v:print('repetida',f[0]);continue
    v.add(f[0])
    for k,x in zip(LS,f):
        for c in '#%':
            if len(re.findall(re.escape(c)+r'(?!\d)' if False else re.escape(c),x))!=f[0].count(c) and not(c=='%' and ' %' in x):print('ojo',n,k,c,x[:60])
    T.append(f)
s=open('idioma_motor.js').read().replace('__LS__',json.dumps(LS)).replace('__T__',json.dumps(T,ensure_ascii=False,separators=(',',':'))).replace('__NOM__',json.dumps(NOM,ensure_ascii=False))
open('textos.js','w').write(s);print(len(T),'textos',len(s)//1024,'KB')
