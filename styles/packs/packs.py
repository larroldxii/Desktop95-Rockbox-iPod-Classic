"""Ready-made icon packs for the app: 32x32 PNGs with hard edges, because the iPod has no half see-through pixels. usage: packs.py  (after theme/build.py)"""
import os,math
from PIL import Image,ImageDraw,ImageChops
H=os.path.dirname(os.path.abspath(__file__)); STOCK=os.path.join(H,"../../theme/out/.rockbox/wps/Desktop95"); OUT=os.path.join(H,"out")
KEYS="files database playing settings recording playlists plugins system shortcuts radio item".split()
Z=16   # symbols are drawn this much bigger
def symbol(k):
    im=Image.new("L",(32*Z,32*Z)); d=ImageDraw.Draw(im); s=lambda *a:[v*Z for v in a]
    R=lambda x,y,x1,y1,f=255,r=0:d.rounded_rectangle(s(x,y,x1,y1),r*Z,fill=f); C=lambda x,y,r,f=255:d.ellipse(s(x-r,y-r,x+r,y+r),fill=f)
    P=lambda *p,f=255:d.polygon([(x*Z,y*Z) for x,y in p],fill=f); L=lambda x,y,x1,y1,w=2,f=255:d.line(s(x,y,x1,y1),fill=f,width=round(w*Z))
    if k=="files": R(6,8,14,14,r=1.5); R(6,10,26,24,r=1.5); R(6,13,26,14.3,f=0)
    if k=="database":
        for y in(7,13.5,20): R(7,y,25,y+5,r=1.2); R(13,y+1.8,19,y+3.2,f=0)
    if k=="playing": R(12,7,24,10); L(13,8,13,22,2); L(23,8,23,20,2); C(10.8,22,3.2); C(20.8,20,3.2)
    if k=="settings":
        for i in range(8):
            a=math.pi*i/4; b=.24; P(*[(16+r*math.cos(a+t),16+r*math.sin(a+t)) for r,t in((7,-.42),(10.6,-b),(10.6,b),(7,.42))])
        C(16,16,7.8); C(16,16,3.4,0)
    if k=="recording":
        R(12.5,5,19.5,18,r=3.5); d.arc(s(8.5,8,23.5,22.5),0,180,fill=255,width=2*Z); L(16,22,16,26); R(11,25,21,27)
    if k=="playlists":
        for y in(8,13.5,19): R(6,y,19 if y<19 else 14,y+2.6)
        L(24,9,24,22,2); P((24,8),(28,11),(28,14),(24,11.5)); C(21.6,22.4,3)
    if k=="plugins": R(6,6,14.8,14.8,r=1); R(17.2,17.2,26,26,r=1); R(6,17.2,14.8,26,r=1); P((21.6,4.6),(27.4,10.4),(21.6,16.2),(15.8,10.4))
    if k=="system": R(9,4.5,23,27.5,r=2.5); R(11.2,7,20.8,14,f=0); C(16,20.6,4.6,0); C(16,20.6,1.7)
    if k=="shortcuts": P((15,6),(26,6),(26,17),(22.4,13.4),(17,18.8),(13.2,15),(18.6,9.6)); P((13.2,15),(17,18.8),(13,23),(11,26),(6,26),(7.5,20.5))
    if k=="radio": L(9,11,22,5.5,1.8); R(5.5,11,26.5,25,r=2); C(12,18,4,0); C(12,18,1.6); R(18,14,24,16.2,f=0); C(21,20.5,1.7,0)
    if k=="item": P((8,5),(19,5),(24,10),(24,27),(8,27)); P((18,5),(18,11),(24,11),(24,10),(19,5),f=0); P((19.6,6),(19.6,9.4),(23,9.4))
    return im
def shape(im,size,hard=False):
    """The symbol at a size, in the middle of the icon."""
    a=im.crop((4*Z,4*Z,28*Z,28*Z)).resize((size,size),Image.LANCZOS); o=Image.new("L",(32,32)); o.paste(a,((32-size)//2,)*2)
    return o.point(lambda v:255 if v>115 else 0) if hard else o
def tile(top,bottom,edge,r=6):
    big=Image.new("L",(32*Z,32*Z)); ImageDraw.Draw(big).rounded_rectangle((1*Z,1*Z,31*Z-1,31*Z-1),r*Z,fill=255); m=big.resize((32,32),Image.BOX).point(lambda v:255 if v>127 else 0)
    c=Image.new("RGB",(32,32)); [c.paste(tuple(round(a+(b-a)*y/31) for a,b in zip(top,bottom)),(0,y,32,y+1)) for y in range(32)]
    inner=m
    for dx,dy in((1,0),(-1,0),(0,1),(0,-1)): inner=ImageChops.darker(inner,ImageChops.offset(m,dx,dy))
    o=Image.new("RGBA",(32,32)); o.paste(edge,mask=m); o.paste(c,mask=inner); return o
HUES=dict(files=(240,170,40),database=(60,130,210),playing=(225,70,90),settings=(110,120,135),recording=(215,60,50),playlists=(140,90,205),plugins=(45,160,95),system=(70,90,120),shortcuts=(30,160,180),radio=(230,120,40),item=(130,140,150))
def tiles(k,sym):
    c=HUES[k]; o=tile(tuple(min(255,v+28) for v in c),tuple(int(v*.82) for v in c),tuple(int(v*.55) for v in c)); o.paste((255,255,255),mask=shape(sym,21)); return o
def dark(k,sym):
    o=tile((58,62,70),(28,30,36),(12,12,14)); o.paste((225,232,240),mask=shape(sym,21)); return o
def symbols(k,sym):
    m=shape(sym,27,True); o=Image.new("RGBA",(32,32))
    for dx in(-1,0,1):
        for dy in(-1,0,1): o.paste((0,0,0),mask=ImageChops.offset(m,dx,dy))
    o.paste((255,255,255),mask=m); return o
def green(k,sym):
    o=tile((6,20,8),(6,20,8),(40,170,70),2); o.paste((70,240,110),mask=shape(sym,23,True)); return o
def paper(k,sym):    # the theme's own icons in black and white, like the first computers with a mouse
    im=Image.open(os.path.join(STOCK,f"icon-{k}.bmp")).convert("RGB"); o=Image.new("RGBA",(32,32)); a,b=im.load(),o.load()
    see=lambda x,y:0<=x<32 and 0<=y<32 and not(a[x,y][0]>250 and a[x,y][1]<9 and a[x,y][2]>250)
    for y in range(32):
        for x in range(32):
            if not see(x,y): continue
            r,g,bl=a[x,y]; v=.299*r+.587*g+.114*bl; rim=not all(see(x+i,y+j) for i,j in((1,0),(-1,0),(0,1),(0,-1)))
            b[x,y]=((0,0,0) if rim or v<70 or v<150 and (x+y)%2 else (255,255,255))+(255,)
    return o
PACKS=dict(tiles=tiles,dark=dark,symbols=symbols,paper=paper,green=green)
if __name__=="__main__":
    for n,f in PACKS.items():
        os.makedirs(os.path.join(OUT,n),exist_ok=True)
        for k in KEYS: f(k,symbol(k)).save(os.path.join(OUT,n,k+".png"))
