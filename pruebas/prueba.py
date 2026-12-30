# Prueba el puente nativo con un móvil simulado: python3 pruebas/prueba.py
import subprocess, os, http.server, threading, functools, json
from playwright.sync_api import sync_playwright
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
subprocess.run(['node','scripts/build.mjs'],check=True,env={**os.environ,'FALSO':'1'})
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',8199),functools.partial(Q,directory='www-prueba'));threading.Thread(target=s.serve_forever,daemon=True).start()
mal=0
def ve(n,c):
    global mal
    print('ok ' if c else 'MAL',n);mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    def abre(ini=''):
        cx=b.new_context(viewport={'width':390,'height':844},locale='en-US');pg=cx.new_page();er=[];pg.on('pageerror',lambda e:er.append(str(e)[:200]));pg.add_init_script('window.fijo=1;window.requestAnimationFrame=()=>0;'+ini);pg.goto('http://127.0.0.1:8199/index.html');pg.wait_for_function('window.isla&&APP.precio',timeout=60000);pg.wait_for_timeout(300);return pg,er
    ev=lambda x:pg.evaluate(x)
    pg,er=abre()
    ve('no pide nada al abrir',not set(ev('FALSO.reg'))&{'consentimiento','att','pideAvisos'});ve('idioma del móvil',pg.inner_text('#jug')=='Play')
    pg.click('#cofI');pg.click('#coA');pg.wait_for_timeout(200);ve('pide avisos al abrir el cofre','pideAvisos' in ev('FALSO.reg'))
    ev('Math.random=()=>.3');ev('isla.meta.cf.t=0;isla.pintaCof()');m=ev('isla.meta.mon');pg.click('#coA');pg.wait_for_timeout(200);m1=ev('isla.meta.mon');pg.click('#coB');pg.wait_for_timeout(900);ve('anuncio visto duplica',ev('isla.meta.mon')-m1==m1-m>0)
    r=ev('FALSO.reg');ve('orden: consentimiento, ATT, AdMob',r.index('consentimiento')<r.index('formulario')<r.index('att')<r.index('admob')<r.index('carga'))
    for a,t in(('no','anuncio cerrado antes no da premio'),('sin','sin anuncios avisa')):
        ev(f"FALSO.ad='{a}';isla.meta.cf.t=0;isla.pintaCof()");pg.click('#coA');pg.wait_for_timeout(200);m1=ev('isla.meta.mon');pg.click('#coB');pg.wait_for_timeout(900)
        if a=='sin': pg.click('#coB');pg.wait_for_timeout(700)
        ve(t,ev('isla.meta.mon')==m1 and (a=='no' or 'No ads' in pg.inner_text('#tos')))
    pg.click('#coX');pg.click('#idi');ve('opciones de privacidad visibles',pg.is_visible('#priv'));pg.click('#priv');ve('abre privacidad','privacidad' in ev('FALSO.reg'));pg.click('[data-x=idP]')
    pg.click('#abre');pg.click('#sinB');ve('precio de Apple','4,49' in pg.inner_text('#siC'))
    ev("FALSO.compra='Purchase cancelled'");pg.click('#siC');pg.wait_for_timeout(200);ve('cancelar no compra',not ev('isla.meta.pro'))
    ev("FALSO.compra='boom'");pg.click('#siC');pg.wait_for_timeout(200);ve('error avisa',"couldn't" in pg.inner_text('#siT'))
    pg.click('#siR');pg.wait_for_timeout(200);ve('restaurar sin compra','no purchase' in pg.inner_text('#siT'))
    ev("FALSO.compra='si'");pg.click('#siC');pg.wait_for_timeout(200);ve('compra da Premium',ev('isla.meta.pro')==1 and ev('isla.meta.cap')=='real' and not pg.is_visible('#siC'))
    pg.wait_for_timeout(1500);ev('isla.meta.rr={n:4,u:isla.hoyN()-1,p:-9,m:4};FALSO.estado(false)');pg.wait_for_timeout(300);av=ev('FALSO.avisos.map(a=>a.title)');print('   avisos:',av);ve('programa aviso de cofre','Your chest is ready' in av)
    ev('FALSO.estado(true)');pg.wait_for_timeout(100);ve('al volver los quita',ev('FALSO.avisos.length')==0)
    d=ev('FALSO.pref.partida');mon=ev('isla.meta.mon');ve('sin errores',not er);print('  ',er)
    pg,er=abre('window.FALSO={reg:[],ad:"si",compra:"si",premium:true,pref:{partida:'+json.dumps(d)+'},avisos:[]};')
    ve('recupera la partida si iOS borra los datos',ev('isla.meta.mon')==mon and ev('isla.meta.pro')==1)
    pg,er=abre('window.FALSO={reg:[],ad:"si",compra:"si",premium:false,restaura:true,pref:{partida:'+json.dumps(d)+'},avisos:[]};')
    ve('reembolso quita Premium',ev('isla.meta.pro')==0);pg.click('#abre');pg.click('#sinB');pg.click('#siR');pg.wait_for_timeout(200);ve('restaura la compra',ev('isla.meta.pro')==1)
    pg.click('[data-x=sin]');pg.click('#cierra');pg.click('#dia');pg.click('#rb');ev('isla.meta.ret.real.fin=1;isla.meta.ret.real.p=12');ev('isla.comparte()');pg.wait_for_timeout(1500);pg.click('#csh');pg.wait_for_timeout(500);ve('comparte la imagen',ev('FALSO.img')and ev('FALSO.img')>50000);ve('sin errores',not er);print('  ',er)
    b.close()
raise SystemExit(mal)
