# Hand corrections over the paintings of the expansions. Run ONCE, from the folder that holds
# out/, right after gen.py and before finish.py. The model cannot paint a given hour, and in
# "Turno de guardia" the hour is the story: 3:14 in the rooms, 3:15 in the last scene.
import math
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter

# Two enemies came with a pale frame around the green screen.
for name in ('diving_bell', 'lamprey_mother'):
    f = f'out/enemies/{name}.png'; im = Image.open(f).convert('RGB'); w, h = im.size
    im.crop((round(w * .035), round(h * .035), round(w * .965), round(h * .965))).save(f)

# Repaints the clock of the last scene so that it reads a quarter past three, like the text does.
F='out/scenes/victory_bucle.png'
im=Image.open(F).convert('RGB'); b=(1091,86,1290,311); K=5
c=im.crop(b).resize((199*K,225*K),Image.LANCZOS)
O=np.array([464,748]); U=np.array([250,-27]); V=np.array([-5,290])
pt=lambda a,r:tuple(O+math.sin(a)*r*U-math.cos(a)*r*V)
face=Image.new('L',c.size,0); ImageDraw.Draw(face).polygon([pt(i*math.pi/60,1.10) for i in range(120)],fill=255)
a=np.asarray(c).astype(np.float32); m=np.asarray(face)>0
# Smooth light of the empty face: fit a quadratic surface through its brighter pixels.
yy,xx=np.nonzero(m); lum=a[yy,xx].sum(1); keep=lum>np.percentile(lum,45)
X=(xx-464)/300; Y=(yy-748)/300; B=np.stack([np.ones_like(X),X,Y,X*Y,X*X,Y*Y],1)
out=a.copy(); rng=np.random.default_rng(3)
for k in range(3):
    w=np.linalg.lstsq(B[keep],a[yy[keep],xx[keep],k],rcond=None)[0]; out[yy,xx,k]=B@w
grain=cv2.GaussianBlur(rng.normal(0,1,m.shape).astype(np.float32),(0,0),9)*26
out+=grain[...,None]*m[...,None]
soft=np.asarray(face.filter(ImageFilter.GaussianBlur(6))).astype(np.float32)[...,None]/255
res=Image.fromarray(np.clip(a*(1-soft)+out*soft,0,255).astype(np.uint8))
ink=Image.new('L',c.size,0); d=ImageDraw.Draw(ink)
for i in range(60):
    t=i*math.pi/30; big=i%15==0; h=i%5==0
    d.line([pt(t,1.03),pt(t,.80 if big else .88 if h else .98)],fill=225 if h else 130,width=19 if big else 12 if h else 5)
def hand(t,l,w,back=.16): d.line([pt(t+math.pi,back),pt(t,l)],fill=250,width=w)
hand(math.radians(97.5),.60,27); hand(math.radians(90),.90,15)
x,y=O; d.ellipse([x-22,y-22,x+22,y+22],fill=255)
shade=ink.filter(ImageFilter.GaussianBlur(9)); sh=Image.new('L',c.size,0); sh.paste(shade,(9,12))
res=Image.composite(Image.new('RGB',c.size,(70,52,40)),res,sh.point(lambda v:int(v*.35)))
res=Image.composite(Image.new('RGB',c.size,(27,25,25)),res,ink.filter(ImageFilter.GaussianBlur(3)))
small=res.resize((199,225),Image.LANCZOS); mask=face.filter(ImageFilter.MaxFilter(9)).resize((199,225),Image.LANCZOS).filter(ImageFilter.GaussianBlur(1))
patch=im.crop(b); patch.paste(small,(0,0),mask); im.paste(patch,b[:2]); im.save(F)

# The two rooms where it is still 3:14.
P='out/'
def fix(f,box,O,U,V,clear,wh,wm,ink):
    im=Image.open(P+f).convert('RGB'); w=box[2]-box[0]; h=box[3]-box[1]; c=im.crop(box).resize((720,720),3)
    pt=lambda deg,r:(O[0]+math.sin(math.radians(deg))*r*U[0]-math.cos(math.radians(deg))*r*V[0], O[1]+math.sin(math.radians(deg))*r*U[1]-math.cos(math.radians(deg))*r*V[1])
    m=Image.new('L',c.size,0); ImageDraw.Draw(m).polygon([pt(i*3,clear) for i in range(120)],fill=255)
    a=np.asarray(c)[np.asarray(m)>0]; l=a.sum(1); col=tuple(int(v) for v in np.median(a[l>np.percentile(l,50)],0))
    c=Image.composite(Image.new('RGB',c.size,col),c,m.filter(ImageFilter.GaussianBlur(5)))
    k=Image.new('L',c.size,0); d=ImageDraw.Draw(k)
    for deg,L,t in((97,.5,wh),(84,.76,wm)): d.line([pt(deg+180,.14),pt(deg,L)],fill=245,width=t)
    r=wh*.75; d.ellipse([O[0]-r,O[1]-r,O[0]+r,O[1]+r],fill=250)
    c=Image.composite(Image.new('RGB',c.size,ink),c,k.filter(ImageFilter.GaussianBlur(3)))
    im.paste(c.resize((w,h),Image.LANCZOS),box[:2]); im.save(P+f)
fix('sectors/sector_21.png',(682,260,802,380),(377,372),(228,2),(0,228),.70,24,15,(32,44,46))
fix('events/canteen_coffee.png',(986,58,1087,159),(355,352),(135,-4),(-4,150),.68,26,16,(38,42,46))
