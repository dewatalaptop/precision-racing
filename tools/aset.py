# Mengolah aset mentah CC0 (Poly Haven) -> assets/ yang ringan. Jalankan: python tools/aset.py
import numpy as np, json, os
from PIL import Image
R='assets/raw/';O='assets/'
def hdr(fn):
    b=open(fn,'rb').read();i=b.index(b'\n\n')+2;j=b.index(b'\n',i);h,w=int(b[i:j].split()[1]),int(b[i:j].split()[3]);p=j+1
    a=np.empty((h,4,w),np.uint8)
    for y in range(h):
        p+=4
        for c in range(4):
            x=0;row=bytearray()
            while x<w:
                n=b[p]
                if n>128: row+=b[p+1:p+2]*(n-128);x+=n-128;p+=2
                else: row+=b[p+1:p+1+n];x+=n;p+=1+n
            a[y,c]=np.frombuffer(bytes(row),np.uint8)
    e=np.ldexp(1.0,a[:,3].astype(int)-136).astype(np.float32)
    return a[:,:3].transpose(0,2,1)*e[...,None]
H=hdr(R+'sky.hdr');h,w,_=H.shape
th=(np.arange(h)+.5)/h*np.pi; ph=((np.arange(w)+.5)/w-.5)*2*np.pi
dO=(np.pi/h)*(2*np.pi/w)*np.sin(th)[:,None]
D=np.stack([np.sin(th)[:,None]*np.cos(ph)[None],np.repeat(np.cos(th)[:,None],w,1),np.sin(th)[:,None]*np.sin(ph)[None]],-1).astype(np.float32)
L=H@np.array([.2126,.7152,.0722],np.float32)
clip=12*np.median(L[:h//2]);m=L>clip
sunE=((H*m[...,None])*dO[...,None]).sum((0,1)); sd=(D*(L*m*dO)[...,None]).sum((0,1));sd/=np.linalg.norm(sd)
sky=np.minimum(H,H*(clip/np.maximum(L,1e-6))[...,None])
# SH irradiance (L2) dari langit tanpa matahari
x,y,z=D[...,0],D[...,1],D[...,2]
B=[.282095+0*x,.488603*y,.488603*z,.488603*x,1.092548*x*y,1.092548*y*z,.315392*(3*z*z-1),1.092548*x*z,.546274*(x*x-y*y)]
A=[np.pi]+[2*np.pi/3]*3+[np.pi/4]*5
sh=[ (sky*(b*dO)[...,None]).sum((0,1))*a for b,a in zip(B,A)]
up=sh[0]*.282095+sh[1]*.488603-sh[6]*.315392-0*sh[8]
EX=1.0/((up+sunE*sd[1]).mean()/np.pi)   # putih datar = 1.0
print('sun',sd,'elev',np.degrees(np.arcsin(sd[1])),'sunE*ex/pi',sunE*EX/np.pi,'sky up/pi',up*EX/np.pi,'EX',EX)
json.dump(dict(sun=[float(v) for v in sd],sunE=[float(v) for v in sunE*EX/np.pi],sh=[[float(v) for v in s*EX/np.pi] for s in sh]),open(O+'cahaya.json','w'))
def aces(x): 
    x=x*.62; return np.clip(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0,1)
def srgb(x): return np.where(x<.0031308,x*12.92,1.055*np.power(np.maximum(x,1e-8),1/2.4)-.055)
def save(a,fn,**k): Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(O+fn,**k);print(fn,os.path.getsize(O+fn)//1024,'KB')
# langit: elevasi -11.25..90, 4096x1152
top=srgb(aces(H*EX*1.45)); save(top[:int(h*(101.25/180))],'langit.webp',quality=82,method=6)
env=sky.reshape(256,h//256,512,w//512,3).mean((1,3))*EX; save(np.sqrt(np.clip(env/6,0,1)),'env.webp',quality=90,method=6)
def tex(n,out,s,q):
    a=Image.open(R+n+'_Diffuse.jpg').convert('RGB').resize((s,s),Image.LANCZOS)
    ao=np.asarray(Image.open(R+n+'_AO.jpg').convert('L').resize((s,s),Image.LANCZOS))/255.
    d=np.asarray(a)/255.; d=d*(.45+.55*ao[...,None]); print(n,'rata',d.mean((0,1)))
    save(d,out+'.webp',quality=q,method=6)
    nn=np.asarray(Image.open(R+n+'_nor_gl.jpg').convert('RGB').resize((s,s),Image.LANCZOS))/255.
    hh=np.asarray(Image.open(R+n+'_Displacement.jpg').convert('L').resize((s,s),Image.LANCZOS))/255.; hh=(hh-hh.min())/(np.ptp(hh))
    save(np.dstack([nn[...,0],nn[...,1],hh]),out+'_n.jpg',quality=q,subsampling=0,optimize=True)
tex('gravelly_sand','tanah',1024,78); tex('forrest_ground_01','rumput',1024,72); tex('rock_face_03','batu',512,74)
