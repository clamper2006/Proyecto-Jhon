
import sys,json,os,math,time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from render_orbit import *
OUT=os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','assets','hero'))+os.sep; os.makedirs(OUT,exist_ok=True)
N=48
CFG={'d':dict(W=1280,H=720,fov=40,D0=1645,D1=1300,cx0=.745,cx1=.56,cy0=.53,cy1=.55,th1=22,al1=-78),
     'm':dict(W=576,H=1280,fov=40,D0=3400,D1=1750,cx0=.5,cx1=.5,cy0=.83,cy1=.60,th1=22,al1=-70)}
def params(kind,t):
    c=CFG[kind]; F=(c['H']/2)/math.tan(math.radians(c['fov']/2))
    e=sm(t); a=sm((t-.14)/.86)
    theta=90-(90-c['th1'])*(sm(t*1.0)*0.55+sm((t-.2)/.8)*0.45)
    return dict(W=c['W'],H=c['H'],theta=theta,alpha=c['al1']*a,D=c['D0']+(c['D1']-c['D0'])*sm((t-.3)/.7),F=F,cx=c['W']*(c['cx0']+(c['cx1']-c['cx0'])*sm((t-.1)/.9)),cy=c['H']*(c['cy0']+(c['cy1']-c['cy0'])*sm((t-.1)/.9)))
if __name__=='__main__':
    kinds=sys.argv[1].split(',') ; only=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else range(N)
    meta=json.load(open(OUT+'meta.json')) if os.path.exists(OUT+'meta.json') else {}
    for k in kinds:
        t0=time.time()
        for i in only:
            t=i/(N-1); p=params(k,t); img,cam=render(**p)
            img.save(OUT+f'{k}-{i:02d}.webp','WEBP',quality=72,method=6)
            if i==0:
                sx,sy,sc=screen_ship(cam,2); meta[k]=dict(w=p['W'],h=p['H'],n=N,cx=round(sx,1),cy=round(sy,1),s=round(sc,4))
        print(k,'ok',round(time.time()-t0,1),'s')
    json.dump(meta,open(OUT+'meta.json','w'))
    open(os.path.join(OUT,'..','..','js','hero-meta.js'),'w').write('/* Generado por tools/hero-render/gen_frames.py */\nwindow.HERO_META='+json.dumps(meta)+';\n')
