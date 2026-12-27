import json,struct,numpy as np,math
from PIL import Image,ImageDraw
b=open('assets/satwa.bin','rb').read();n=struct.unpack('<I',b[:4])[0];H=json.loads(b[4:4+n]);o0=4+n;im=Image.new('RGB',(1800,1000),(150,170,190));d=ImageDraw.Draw(im)
L=np.array([.4,.75,.5]);L/=np.linalg.norm(L)
for i,h in enumerate(H):
    of,nv,ni=h['lod'][0];a=np.frombuffer(b,np.int16,nv*10,o0+of).reshape(-1,10);P=a[:,:3]*h['sk'];f=a[:,3]/160;B=np.frombuffer(b,np.uint8,nv*20,o0+of).reshape(-1,20);N=np.frombuffer(b,np.int8,nv*20,o0+of).reshape(-1,20)[:,8:11]/127.;C=B[:,12:15]/255.*(B[:,15:16]/255);I=np.frombuffer(b,np.uint16,ni,o0+of+nv*20).reshape(-1,3)
    if h['pola'] in(1,3):
        s=np.sin(f*6.283);m=(f>-90)&(s>(.1 if h['pola']==1 else .55));C=np.where(m[:,None],C*.12,C)
    for k,(ya,off) in enumerate([(math.pi/2+.0,0),(.7,1)]):
        c,s=math.cos(ya),math.sin(ya);x=P[:,0]*c+P[:,2]*s*1.;z=-P[:,0]*s+P[:,2]*c;top=P[:,1].max();sc=200/max(top,h['L']*1.1);cx=(i%4)*450+(130 if k==0 else 340);cy=(i//4)*500+(240 if k==0 else 470)
        X=np.stack([cx+(x if k==0 else x*.9)*sc*.95-(20 if k==0 else 0),cy-P[:,1]*sc],1);tri=I[np.argsort(z[I].mean(1))]
        for t in tri:
            nn=N[t].mean(0);l=.35+.75*max(0,nn@L);q=C[t].mean(0)*l;p=X[t]
            if (p[1,0]-p[0,0])*(p[2,1]-p[0,1])-(p[1,1]-p[0,1])*(p[2,0]-p[0,0])>0: continue
            d.polygon([tuple(v) for v in p],fill=tuple(int(min(1,v)**.8*255) for v in q))
    d.text(((i%4)*450+10,(i//4)*500+5),h['nama'],fill='black')
im.save('uji-foto/satwa.png')
