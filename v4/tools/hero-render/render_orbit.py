"""Render offline (PIL+numpy) de la secuencia de cámara: cenital -> costado -> popa. Salida: WebP por cuadro."""
import numpy as np, math, random, sys, json, os
from PIL import Image, ImageDraw, ImageFilter
L_DIR=np.array([-0.38,-0.52,0.76]); L_DIR/=np.linalg.norm(L_DIR)
def clamp(x,a=0.,b=1.): return max(a,min(b,x))
def sm(x): x=clamp(x); return x*x*(3-2*x)
def unit(v): v=np.asarray(v,float); return v/np.linalg.norm(v)
def lit(col,k): return tuple(int(clamp(c*k,0,255)) for c in col)
def hexc(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
# ------------------------------------------------------------------ BARCO
L=500
def hw(x):
    if x<=-L+8: return 66
    if x<=250: return 75
    t=clamp((x-250)/(L-250)); return 75*(1-t**2.1)**.72
def flare(x):
    t=clamp((x-120)/330); return 1-0.16*(t*t*(3-2*t))
def build_ship():
    F=[]
    def add(pts,col,hint,bias=0,k=None):
        p=np.array(pts,float); n=unit(np.cross(p[1]-p[0],p[2]-p[0]))
        if np.dot(n,hint)<0: n=-n
        kk=0.42+0.58*max(0,np.dot(n,L_DIR)) if k is None else k
        F.append(dict(p=p,n=n,c=p.mean(0),col=lit(col,kk),bias=bias))
    def box(x0,x1,y0,y1,z0,z1,col,bias=0):
        P=lambda x,y,z:(x,y,z)
        for q,h in [([P(x0,y0,z1),P(x1,y0,z1),P(x1,y1,z1),P(x0,y1,z1)],(0,0,1)),([P(x0,y0,z0),P(x1,y0,z0),P(x1,y0,z1),P(x0,y0,z1)],(0,-1,0)),([P(x0,y1,z0),P(x1,y1,z0),P(x1,y1,z1),P(x0,y1,z1)],(0,1,0)),([P(x1,y0,z0),P(x1,y1,z0),P(x1,y1,z1),P(x1,y0,z1)],(1,0,0)),([P(x0,y0,z0),P(x0,y1,z0),P(x0,y1,z1),P(x0,y0,z1)],(-1,0,0))]:
            add(q,col,h,bias)
    HZ=70
    NAVY=hexc('#1b2f55'); RED=hexc('#b3302a'); STRIPE=hexc('#f2f5f9'); RIM=hexc('#40608f')
    xs=[-L+8,-L+30,120,250]+[250+(L-250)*(i/14) for i in range(1,15)]
    for sgn in (-1,1):
        pts=[(x,sgn*hw(x)) for x in xs]
        for (xa,ya),(xb,yb) in zip(pts[:-1],pts[1:]):
            fa,fb=flare(xa),flare(xb)
            for z0,z1,col in [(0,16,RED),(16,19,STRIPE),(19,HZ-6,NAVY),(HZ-6,HZ,RIM)]:
                yy=lambda y,f,z: y*f+(y-y*f)*(z/HZ)
                add([(xa,yy(ya,fa,z0),z0),(xb,yy(yb,fb,z0),z0),(xb,yy(yb,fb,z1),z1),(xa,yy(ya,fa,z1),z1)],col,(0,sgn,0))
    for z0,z1,col in [(0,16,RED),(16,19,STRIPE),(19,HZ,NAVY)]:
        add([(-L+8,-66,z0),(-L+8,66,z0),(-L+8,66,z1),(-L+8,-66,z1)],col,(-1,0,0))
    # franja del nombre en el espejo de popa
    add([(-L+7.5,-48,36),(-L+7.5,48,36),(-L+7.5,48,50),(-L+7.5,-48,50)],hexc('#e8eef5'),(-1,0,0),bias=-3,k=.95)
    for k in range(7):
        xx=-L+7.2; y0=-44+k*13
        add([(xx,y0,39),(xx,y0+7,39),(xx,y0+7,47),(xx,y0,47)],hexc('#1b2f55'),(-1,0,0),bias=-5,k=.9)
    deck=[(x,hw(x),HZ) for x in xs]+[(L,0,HZ)]+[(x,-hw(x),HZ) for x in reversed(xs)]
    add(deck,hexc('#566a88'),(0,0,1),bias=0)
    rng=random.Random(11)
    pal=['#c0392b','#e67e22','#2e86c1','#1e8449','#d4ac0d','#7f8c8d','#8e44ad','#d35400','#2471a3','#138d75','#a93226','#5d6d7e']
    for bi,x0 in enumerate(range(-250,290,47)):
        for gi in range(4):
            y0=-66+gi*33.5; y1=y0+31
            tiers=rng.choice([3,4,4,5]) if bi<8 else rng.choice([2,3,3])
            if x0>200: tiers=max(2,tiers-1)
            col=hexc(rng.choice(pal))
            for t in range(tiers):
                z0=HZ+2+t*24
                c=col if t%2==0 else hexc(rng.choice(pal+[ '#'+'%02x%02x%02x'%col ]*2))
                box(x0,x0+43,y0,y1,z0,z0+23,c)
    W=hexc('#eef2f7')
    box(-455,-330,-56,56,HZ,HZ+120,W); box(-460,-322,-72,72,HZ+120,HZ+140,hexc('#f7f9fc')); box(-455,-330,-56,56,HZ+140,HZ+150,hexc('#d5dde8'))
    box(-410,-380,-26,26,HZ+150,HZ+158,hexc('#c9d3e0')); box(-398,-394,-2,2,HZ+158,HZ+205,hexc('#b9c4d4'))
    box(-318,-262,-24,24,HZ,HZ+170,hexc('#b5322c')); box(-318,-262,-24,24,HZ+118,HZ+136,hexc('#00bfa5')); box(-322,-258,-26,26,HZ+170,HZ+178,hexc('#2b2f3a'))
    WIN=hexc('#17335e')
    for row in range(5):
        z0=HZ+10+row*21
        for sg in (-1,1): add([(-445,sg*56.4,z0),(-340,sg*56.4,z0),(-340,sg*56.4,z0+8),(-445,sg*56.4,z0+8)],WIN,(0,sg,0),bias=-6,k=.9)
        add([(-329.6,-46,z0),(-329.6,46,z0),(-329.6,46,z0+8),(-329.6,-46,z0+8)],WIN,(1,0,0),bias=-6,k=.9)
        for k in range(6):   # ventanas en la cara trasera de la superestructura
            y0=-48+k*16.5; add([(-455.5,y0,z0),(-455.5,y0+10,z0),(-455.5,y0+10,z0+8),(-455.5,y0,z0+8)],WIN,(-1,0,0),bias=-6,k=.9)
    for sg in (-1,1): add([(-452,sg*72.4,HZ+124),(-330,sg*72.4,HZ+124),(-330,sg*72.4,HZ+135),(-452,sg*72.4,HZ+135)],WIN,(0,sg,0),bias=-6,k=.9)
    add([(-321.6,-64,HZ+124),(-321.6,64,HZ+124),(-321.6,64,HZ+135),(-321.6,-64,HZ+135)],WIN,(1,0,0),bias=-6,k=.9)
    add([(-460.6,-64,HZ+124),(-460.6,64,HZ+124),(-460.6,64,HZ+135),(-460.6,-64,HZ+135)],WIN,(-1,0,0),bias=-6,k=.9)
    box(300,312,-6,6,HZ,HZ+36,hexc('#c9d3e0')); box(380,396,-18,18,HZ,HZ+10,hexc('#2a3850'))
    return F
SHIP=build_ship()
SV=np.concatenate([f['p'] for f in SHIP]); SOFF=np.cumsum([0]+[len(f['p']) for f in SHIP])
SN=np.array([f['n'] for f in SHIP]); SC=np.array([f['c'] for f in SHIP]); SB=np.array([f['bias'] for f in SHIP])
# ------------------------------------------------------------------ AGUA
def water_mesh(Ng=44,R=2700,seed=5):
    rnd=np.random.RandomState(seed)
    u=np.linspace(-1,1,Ng+1); c=np.sign(u)*(0.42*np.abs(u)+0.58*np.abs(u)**2.3)*R
    X,Y=np.meshgrid(c,c)
    r=np.sqrt((X/640)**2+(Y/170)**2); damp=np.clip((r-1.0)/1.3,0,1); damp=damp*damp*(3-2*damp)
    Z=(7*np.sin(X/210+.7)*np.cos(Y/260)+5*np.sin((X+Y)/150+2)+3.5*np.sin(X/95-Y/70)+rnd.uniform(-2.2,2.2,X.shape))*damp
    V=np.stack([X,Y,Z],-1)
    tri=[]
    for i in range(Ng):
        for j in range(Ng):
            a,b,c_,d=V[i,j],V[i,j+1],V[i+1,j+1],V[i+1,j]
            if (i+j)%2==0: tri+= [(a,b,c_),(a,c_,d)]
            else: tri+= [(a,b,d),(b,c_,d)]
    T=np.array(tri)                        # (n,3,3)
    n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); n/=np.linalg.norm(n,axis=1)[:,None]; n[n[:,2]<0]*=-1
    return T,n,T.mean(1)
WT,WN,WC=water_mesh()
SUN=unit((0.55,0.35,0.6))
# ------------------------------------------------------------------ CÁMARA
class Cam:
    def __init__(s,theta,alpha,D,F,cx,cy,T=(0,0,70)):
        th=math.radians(theta); a=math.radians(alpha)
        h=np.array([math.sin(a),-math.cos(a)]); T=np.array(T,float)
        s.eye=T+D*np.array([math.cos(th)*h[0],math.cos(th)*h[1],math.sin(th)])
        s.r=np.array([math.cos(a),math.sin(a),0.]); s.f=-np.array([math.cos(th)*h[0],math.cos(th)*h[1],math.sin(th)])
        s.u=np.cross(s.r,s.f); s.F=F; s.cx=cx; s.cy=cy; s.theta=theta; s.alpha=alpha
    def proj(s,P):
        rel=P-s.eye; x=rel@s.r; y=rel@s.u; z=rel@s.f
        z=np.maximum(z,1e-3)
        return np.stack([s.cx+s.F*x/z, s.cy-s.F*y/z, z],-1)
HORIZON=np.array([196,225,243]); SKY_TOP=np.array([74,152,222])
def render(W,H,theta,alpha,D,F,cx,cy,SS=2,seed=1):
    cam=Cam(theta,alpha,D,F,cx*SS,cy*SS); cam.F=F*SS
    w,h=W*SS,H*SS
    yh=cam.cy-cam.F*math.tan(math.radians(theta)) if theta<89.9 else -1e9
    # fondo: cielo + color de horizonte
    img=np.empty((h,w,3),np.uint8); ys=np.arange(h)[:,None]
    t=np.clip((yh-ys)/(h*0.85),0,1)[:,:,None] if yh>-1e8 else np.zeros((h,1,1))
    sky=(HORIZON*(1-t)+SKY_TOP*t)
    img[:]=np.where(ys[:,:,None]<yh,sky,HORIZON).astype(np.uint8)
    im=Image.fromarray(img,'RGB').convert('RGBA'); d=ImageDraw.Draw(im)
    # sol + nubes (solo si se ve el cielo)
    if yh>-1e8 and yh>0:
        ov=Image.new('RGBA',(w,h),(0,0,0,0)); od=ImageDraw.Draw(ov)
        rnd=random.Random(3)
        for k in range(9):
            phi=math.radians(-150+k*38+rnd.uniform(-10,10)); e=math.radians(rnd.uniform(6,24))
            dirv=np.array([math.cos(phi)*math.cos(e),math.sin(phi)*math.cos(e),math.sin(e)])
            x=dirv@cam.r; y=dirv@cam.u; z=dirv@cam.f
            if z<=0.15: continue
            sx=cam.cx+cam.F*x/z; sy=cam.cy-cam.F*y/z; sw=cam.F*rnd.uniform(.16,.3); sh=sw*.28
            for q in range(5):
                od.ellipse([sx-sw*(1-q*.12)+rnd.uniform(-sw,sw)*.5,sy-sh*(1-q*.1),sx+sw*(1-q*.12)+rnd.uniform(-sw,sw)*.5,sy+sh*(1-q*.1)],fill=(255,255,255,70))
        sunv=unit((0.55,0.35,0.6)); x=sunv@cam.r; y=sunv@cam.u; z=sunv@cam.f
        if z>0.1:
            sx=cam.cx+cam.F*x/z; sy=cam.cy-cam.F*y/z
            for rad,al in [(cam.F*.55,16),(cam.F*.32,30),(cam.F*.16,70),(cam.F*.07,200)]: od.ellipse([sx-rad,sy-rad,sx+rad,sy+rad],fill=(255,250,225,al))
        ov=ov.filter(ImageFilter.GaussianBlur(5*SS)); im.alpha_composite(ov); d=ImageDraw.Draw(im)
    # agua
    P=cam.proj(WT.reshape(-1,3)).reshape(-1,3,3)
    dist=np.linalg.norm(WC-cam.eye,axis=1)
    vis=(P[:,:,2].min(1)>5)&(np.einsum('ij,ij->i',WN,cam.eye-WC)>0)
    v=unit_rows(cam.eye-WC); hh=unit_rows(v+SUN); spec=np.clip(np.einsum('ij,ij->i',WN,hh),0,1)**60
    diff=0.5+0.5*np.clip(WN@L_DIR,0,1)
    deep=np.array([8,62,118]); mid=np.array([18,106,176]); light=np.array([62,156,212])
    tt=np.clip((diff-.5)/.5*0.9+ (1-WN[:,2])*6,0,1)[:,None]
    col=deep*(1-tt)+mid*tt; col=col*(0.86+0.2*diff[:,None]); col+= (light-col)*np.clip(spec*2.2,0,.6)[:,None]
    hd=np.linalg.norm(WC[:,:2]-cam.eye[:2],axis=1)
    fog=(np.clip((hd-1500)/2400,0,1)*sm((82-theta)/30))[:,None]**1.05
    col=col*(1-fog)+HORIZON*fog
    order=np.argsort(-P[:,:,2].mean(1))
    for i in order:
        if not vis[i]: continue
        c=tuple(int(x) for x in col[i]); pts=[(P[i,k,0],P[i,k,1]) for k in range(3)]
        d.polygon(pts,fill=c,outline=c)
    # estela, espuma y sombra (capa translúcida sobre el agua)
    ov=Image.new('RGBA',(w,h),(0,0,0,0)); od=ImageDraw.Draw(ov)
    def wpoly(pts,al,col=(255,255,255),z=1.0):
        q=cam.proj(np.array([(x,y,z) for x,y in pts],float)); 
        if (q[:,2]<=5).any(): return
        od.polygon([(a,b) for a,b,_ in q],fill=col+(int(al),))
    wpoly([(x+12,hw(x)*1.0+16) for x in range(-480,500,40)]+[(L+30,14)]+[(x+12,-(hw(x))-16) for x in range(500,-480,-40)],70,(4,30,66),0.6)
    ringp=[(x,hw(x)*1.22+14) for x in range(-490,500,35)]+[(L+34,0)]+[(x,-(hw(x)*1.22+14)) for x in range(500,-490,-35)]
    wpoly(ringp,120,(255,255,255),0.8)
    rn=random.Random(seed)
    segs=34
    for k in range(segs):
        x0=-L-36*k; x1=-L-36*(k+1); w0=58+9*k; w1=58+9*(k+1)
        al=170*(1-k/segs)**1.4
        wpoly([(x0,-w0),(x1,-w1),(x1,w1),(x0,w0)],al*.72,(255,255,255),0.9)
        for q in range(3):
            cxq=x0-rn.uniform(0,36); cyq=rn.uniform(-w0,w0)*0.9; rr=rn.uniform(14,34)
            wpoly([(cxq+rr*math.cos(a),cyq+rr*0.6*math.sin(a)) for a in np.linspace(0,6.28,9)],al*0.9,(255,255,255),1.0)
    for sgn in (1,-1):   # V de la estela y ola de proa
        wpoly([(-L+10,sgn*70),(-L-760,sgn*330),(-L-790,sgn*300),(-L-20,sgn*58)],46,(255,255,255),0.9)
        wpoly([(L-30,sgn*30),(L-300,sgn*(hw(L-300)+42)),(L-520,sgn*(hw(L-520)+62)),(L-470,sgn*(hw(L-470)+10))],150,(255,255,255),0.9)
        wpoly([(L-300,sgn*(hw(L-300)+30)),(L-520,sgn*(hw(L-520)+60)),(L-760,sgn*(hw(L-760)+120)),(L-700,sgn*(hw(L-700)+40))],90,(255,255,255),0.9)
    im.alpha_composite(ov); d=ImageDraw.Draw(im)
    # barco
    Q=cam.proj(SV)
    vis=np.einsum('ij,ij->i',SN,cam.eye-SC)>0.5
    depth=np.linalg.norm(SC-cam.eye,axis=1)+SB
    for i in sorted(np.where(vis)[0],key=lambda i:-depth[i]):
        q=Q[SOFF[i]:SOFF[i+1]]
        if (q[:,2]<=5).any(): continue
        c=SHIP[i]['col']; d.polygon([(a,b) for a,b,_ in q],fill=c,outline=c)
    out=im.convert('RGB').resize((W,H),Image.LANCZOS)
    return out,cam
def unit_rows(a): return a/np.linalg.norm(a,axis=1)[:,None]
def screen_ship(cam,SS=1):
    """posición en pantalla (px del cuadro) del centro del barco, escala px/unidad"""
    p=cam.proj(np.array([[0,0,0.]])); return p[0,0]/SS,p[0,1]/SS,cam.F/p[0,2]/SS
if __name__=='__main__':
    t=float(sys.argv[1]) if len(sys.argv)>1 else 0
    img,cam=render(1024,576,90-66*t,-78*sm((t-.15)/.85),1840-780*sm(t),942,1024*(0.70-0.15*t),576*(0.53+0.09*t))
    img.save(f'/home/claude/build4/test_{int(t*100)}.png'); print(screen_ship(cam,2))
