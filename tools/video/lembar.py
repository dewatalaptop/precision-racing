import sys,glob,os
from PIL import Image
d,o=sys.argv[1:3]; ids=sorted({os.path.basename(f)[:2] for f in glob.glob(d+'/??-?.jpg')}); ids=[i for i in ids if len(sys.argv)<4 or i in sys.argv[3].split(',')]; W,H=216,384; K=4
im=Image.new('RGB',(K*(3*W+10),-(-len(ids)//K)*(H+6)),'white')
for n,i in enumerate(ids):
    for j in range(3): im.paste(Image.open(f'{d}/{i}-{j}.jpg').resize((W,H)),(n%K*(3*W+10)+j*W,n//K*(H+6)))
im.save(o); print(ids)
