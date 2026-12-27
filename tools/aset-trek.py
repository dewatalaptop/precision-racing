# Aset trek hutan & savana (CC0 Poly Haven) -> assets/<trek>/ + atlas daun. python tools/aset-trek.py
import re,os,json,numpy as np,random,math
from PIL import Image,ImageFilter
src=open('tools/aset.py',encoding='utf8').read()
kepala=src[:src.index("H=hdr(R+'sky.hdr')")]; badan=src[src.index("H=hdr(R+'sky.hdr')"):src.index("tex('gravelly_sand'")]
def trek(nama,sky,tn,rm,ganti={}):
    os.makedirs('assets/'+nama,exist_ok=True); g={}; exec(kepala,g); g['O']=f'assets/{nama}/'; b=badan.replace("R+'sky.hdr'",f"R+'{sky}'")
    # 4k -> 2k supaya ukuran sama dengan langkah asal
    b=b.replace('h,w,_=H.shape','H=H[:len(H)//2*2].reshape(len(H)//2,2,-1,2,3).mean((1,3)) if len(H)>2048 else H\nh,w,_=H.shape',1)
    for a,c in ganti.items(): assert a in b,a; b=b.replace(a,c)
    exec(b,g); g['tex'](tn,'tanah',1024,76); rm and g['tex'](rm,'rumput',1024,70)
import sys
if 'drift' in sys.argv:   # jalan pegunungan: rumput memakai berkas milik hutan
    trek('drift','sky_drift.hdr','asphalt_04',None,{"up=sh[0]":"sd[1]=.50;sd/=np.linalg.norm(sd)\nup=sh[0]"}); sys.exit()
if 'daun' not in sys.argv:
    trek('savana','sky_savana.hdr','red_dirt_mud_01','withered_grass')
    # hutan: matahari tertutup dahan, jadi arahnya ditetapkan ke celah paling terang & kekuatannya disetel
    trek('hutan','sky_hutan.hdr','forest_ground_04','forest_leaves_03',{"up=sh[0]":"sd=np.array([.52,.74,-.43]);sd/=np.linalg.norm(sd);sunE=np.array([1.,.9,.72])*float((sky@np.array([.2126,.7152,.0722],np.float32)*dO).sum())*1.15\nup=sh[0]"})
def potong(n,boks,rot=0):
    d=Image.open(f'assets/raw/{n}_d.jpg').convert('RGB');a=Image.open(f'assets/raw/{n}_a.png').convert('L').resize(d.size);d.putalpha(a);k=d.size[0]/400;return d.crop([int(v*k) for v in boks]).rotate(rot,expand=True,resample=Image.BICUBIC)
S=512;SS=2
def kanvas(): return Image.new('RGBA',(S*SS,S*SS),(0,0,0,0))
def tempel(c,im,x,y,skala,rot,terang=1,pusat=(.5,.5)):
    w,h=[max(2,int(v*skala)) for v in im.size]; i=im.resize((w,h),Image.LANCZOS); px,py=pusat[0]*w,pusat[1]*h; big=Image.new('RGBA',(2*max(w,h)+4,)*2); m=big.size[0]//2; big.paste(i,(int(m-px),int(m-py))); big=big.rotate(rot,resample=Image.BICUBIC)
    if terang!=1: r,g,b,a=big.split(); big=Image.merge('RGBA',[q.point(lambda v:min(255,int(v*terang))) for q in (r,g,b)]+[a])
    c.alpha_composite(big,(0,0)) if False else c.paste(Image.alpha_composite(c.crop((int(x-m),int(y-m),int(x-m)+big.size[0],int(y-m)+big.size[1])),big),(int(x-m),int(y-m)))
rnd=random.Random(4)
P=['jaka']; daunB=[potong('pulau',b) for b in [(5,5,60,162),(66,5,136,158),(143,8,196,140),(206,14,262,146),(278,5,328,166),(5,248,74,398),(86,230,142,398),(168,238,226,398)]]
sirip=[potong('jaka',(62,8,396,190)),potong('jaka',(96,234,400,398)),potong('jaka',(0,128,172,282))]
pak=[potong('pakis',b) for b in [(38,40,96,384),(126,6,186,312),(216,6,264,204),(208,204,264,392),(286,40,336,384)]]
smk=[potong('semak',b) for b in [(50,36,94,130),(210,26,250,156),(170,152,218,252),(238,150,284,236),(14,284,64,380),(90,252,142,366),(146,272,196,374),(216,268,262,360)]]
C=S*SS
def gugus(L,n,sk,r0,ranting=(92,74,52)):
    c=kanvas(); from PIL import ImageDraw; d=ImageDraw.Draw(c)
    cab=[]
    for i in range(9): 
        a=-math.pi/2+(i-4)*.36+rnd.uniform(-.1,.1);l=C*rnd.uniform(.3,.44);x0,y0=C/2,C*.93;x1,y1=C/2+math.cos(a)*l*1.02,C*.9+math.sin(a)*l*1.75;cab.append((x0,y0,x1,y1));d.line((x0,y0,x1,y1),fill=ranting+(255,),width=7)
    pts=[]
    for i in range(n):
        q=cab[i%9];t=rnd.uniform(.22,1.0);pts.append((q[0]+(q[2]-q[0])*t+rnd.uniform(-1,1)*C*.07,q[1]+(q[3]-q[1])*t+rnd.uniform(-1,1)*C*.06,math.degrees(math.atan2(-(q[3]-q[1]),q[2]-q[0]))))
    for i,(x,y,a) in enumerate(pts): tempel(c,rnd.choice(L),x,y,sk*rnd.uniform(.75,1.15),a+r0+rnd.uniform(-75,75),.55+.6*i/n)
    return c
A=[gugus(daunB,170,.40,-90),None,None,gugus(smk,150,.52,-90,(96,66,52))]
c=kanvas()
from PIL import ImageDraw
for i in range(26):
    a=rnd.uniform(15,165);l=rnd.uniform(.05,.36)*C;x=C/2+math.cos(math.radians(a))*l*1.05;y=C*.86-math.sin(math.radians(a))*l*1.75;im=sirip[i%3];ImageDraw.Draw(c).line((C/2,C*.95,x,y),fill=(96,80,58,255),width=6);tempel(c,im if i%3!=1 else im.transpose(Image.FLIP_LEFT_RIGHT),x,y,rnd.uniform(.42,.6),a+rnd.uniform(-40,40),.62+.5*i/26,(.1,.5))
A[1]=c; c=kanvas()
for i,a in enumerate([-80,82,-62,64,-44,46,-28,30,-12,14,0,-52,54,-20,22]): im=pak[i%5]; tempel(c,im,C/2,C*.95,rnd.uniform(.9,1.12)*C*.86/im.size[1]*(.78 if abs(a)>60 else 1),-a,.6+.5*i/15,(.5,1.))
A[2]=c
at=Image.new('RGBA',(1024,1024))
for i,c in enumerate(A): at.paste(c.resize((S,S),Image.LANCZOS),((i%2)*S,(i//2)*S))
# warna di luar daun dilebarkan supaya mip tidak bertepi gelap
q=np.asarray(at).astype(float);al=q[...,3:]/255;rgb=q[...,:3]*al;w=al.copy();o=np.zeros_like(rgb);ow=np.zeros_like(w)
def kabur(a,r): return np.asarray(Image.fromarray(np.clip(a,0,255).astype(np.uint8)).filter(ImageFilter.BoxBlur(r))).astype(float)
for r in (0,2,6,18,50):
    if r: B=np.dstack([kabur(rgb[...,k],r) for k in range(3)]);Wb=kabur(w[...,0]*255,r)[...,None]/255
    else: B,Wb=rgb,w
    t=np.clip(1-ow,0,1)*(Wb>.02);o+=t*B/np.maximum(Wb,1e-4);ow+=t
o=np.where(ow>0,o,70);im=Image.fromarray(np.dstack([np.clip(o,0,255),q[...,3]]).astype(np.uint8));im.save('assets/daun.webp',quality=72,alpha_quality=70,method=6,exact=True);print('daun',os.path.getsize('assets/daun.webp')//1024)
bk=Image.open('assets/raw/bark_brown_02_Diffuse.jpg').convert('RGB').resize((512,512),Image.LANCZOS);ao=np.asarray(Image.open('assets/raw/bark_brown_02_AO.jpg').convert('L').resize((512,512)))/255.;Image.fromarray((np.asarray(bk)*(.3+.7*ao[...,None])).astype(np.uint8)).save('assets/kulit.webp',quality=70,method=6);print('kulit',os.path.getsize('assets/kulit.webp')//1024)
v=Image.new('RGB',(1024,1024),(150,180,220));v.paste(im,(0,0),im);v.save('uji-foto/k/atlas.png')
