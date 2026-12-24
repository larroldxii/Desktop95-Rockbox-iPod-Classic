"""Startup pictures for Rockbox, 320x98, the size of the logo it shows while it starts. usage: startup.py <rockbox source>  (after theme/build.py)"""
import os,sys,random
from PIL import Image,ImageDraw,ImageFont,BdfFontFile,ImageFilter
SRC=sys.argv[1]; H=os.path.dirname(os.path.abspath(__file__)); BUILD=os.path.join(H,"../../theme/build.py")
code=open(BUILD).read(); ns={"Image":Image,"ImageDraw":ImageDraw}
exec(code[code.index("TEAL="):code.index("# fonts:")],ns); exec(code[code.index("def raised"):code.index("# (icon, label")],ns)
raised,sunken,cd=[ns[k] for k in("raised","sunken","cd")]; TEAL,G,WH,DK,BK,NAVY=[ns[k] for k in("TEAL","G","WH","DK","BK","NAVY")]
OUT=os.path.join(H,"out"); os.makedirs(OUT,exist_ok=True); W,HT=320,98
def font(n):
    with open(os.path.join(SRC,"fonts",n+".bdf"),"rb") as f: BdfFontFile.BdfFontFile(f).save(os.path.join(H,"tmp"))
    f=ImageFont.load(os.path.join(H,"tmp.pil"))
    for e in("pil","pbm"): os.remove(os.path.join(H,"tmp."+e))
    return f
F=font("15-Adobe-Helvetica"); FB=font("14-Adobe-Helvetica-Bold"); BIG=font("27-Adobe-Helvetica-Bold"); T=font("16-Terminus")
def player(d,x,y,k): # the app's little music player, k pixels per dot
    R=lambda a,b,c,e,f:d.rectangle((x+a*k,y+b*k,x+(c+1)*k-1,y+(e+1)*k-1),fill=f)
    R(1,0,18,29,BK); R(0,1,19,28,BK); R(1,1,18,28,G); R(1,1,1,27,WH); R(1,1,17,1,WH); R(18,2,18,28,DK); R(2,28,18,28,DK)
    R(3,3,16,13,BK); R(4,4,15,12,(160,224,200)); R(5,6,12,6,(0,64,64)); R(5,8,14,8,NAVY); R(5,10,10,10,(0,64,64))
    d.ellipse((x+4*k,y+15*k,x+16*k-1,y+27*k-1),fill=WH,outline=DK); d.ellipse((x+8*k,y+19*k,x+12*k-1,y+23*k-1),fill=G,outline=DK)
def sky():
    im=Image.new("RGB",(W,HT)); p=im.load()
    for y in range(HT):
        t=y/(HT-1)
        for x in range(W): p[x,y]=(int(48+130*t),int(120+90*t),int(208+40*t))
    m=Image.new("L",(W,HT),0); d=ImageDraw.Draw(m); random.seed(95)
    for cx,cy,s in((30,24,1),(112,70,1.3),(210,18,.9),(292,60,1.3),(18,86,1)):
        for _ in range(16):
            a,b=random.gauss(0,22*s),random.gauss(0,5*s); r=random.uniform(5,11)*s; d.ellipse((cx+a-r*1.5,cy+b-r*.7,cx+a+r*1.5,cy+b+r*.7),fill=random.randint(150,235))
    im.paste(WH,(0,0),m.filter(ImageFilter.GaussianBlur(3.2)))
    d=ImageDraw.Draw(im); player(d,52,14,2)
    for dx,dy,c in((2,2,(24,56,120)),(0,0,WH)): d.text((112+dx,22+dy),"Desktop",font=BIG,fill=c)
    x=112+int(BIG.getlength("Desktop"))+5
    for dx,dy,c in((2,2,(24,56,120)),(0,0,(255,224,64))): d.text((x+dx,22+dy),"95",font=BIG,fill=c)
    d.text((114,53),"for iPod",font=FB,fill=NAVY)
    for x in range(W):                                        # the moving strip at the bottom, standing still
        t=abs(x/W-.5)*2; d.line((x,90,x,97),fill=(int(24+190*(1-t)),int(64+170*(1-t)),int(160+90*(1-t))))
    return im
def window():
    im=Image.new("RGB",(W,HT),TEAL); d=ImageDraw.Draw(im); raised(d,34,8,285,89)
    for x in range(37,283): t=(x-37)/245; d.line((x,11,x,28),fill=(int(16*t),int(132*t),int(128+80*t)))
    d.text((42,13),"Starting iPod",font=FB,fill=WH); cd(d,46,37,13)
    d.text((84,36),"Please wait while your music",font=F,fill=BK); d.text((84,51),"gets ready.",font=F,fill=BK)
    sunken(d,45,70,274,83)
    for x in range(48,200,9): d.rectangle((x,73,x+6,80),fill=NAVY)
    return im
def prompt():
    im=Image.new("RGB",(W,HT),BK); d=ImageDraw.Draw(im)
    for i,l in enumerate(("Starting Desktop 95...","","MUSIC.SYS loaded.","SPEAKER.DRV loaded.","","C:\\>play")): d.text((8,1+i*16),l,font=T,fill=G)
    d.rectangle((8+8*8,94,8+8*8+7,95),fill=G); return im
for n,f in(("sky",sky),("window",window),("prompt",prompt)): f().save(os.path.join(OUT,n+".png"))
