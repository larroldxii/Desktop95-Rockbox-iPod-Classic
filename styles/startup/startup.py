"""Startup pictures for Rockbox: 320x98, the size of its own logo, and 320x240 (-full) for the custom build. usage: startup.py <rockbox source>  (after theme/build.py)"""
import os,sys,random
from PIL import Image,ImageDraw,ImageFont,BdfFontFile,ImageFilter
SRC=sys.argv[1]; H=os.path.dirname(os.path.abspath(__file__)); BUILD=os.path.join(H,"../../theme/build.py")
code=open(BUILD).read(); ns={"Image":Image,"ImageDraw":ImageDraw}
exec(code[code.index("TEAL="):code.index("# fonts:")],ns); exec(code[code.index("def raised"):code.index("# (icon, label")],ns)
raised,sunken,cd=[ns[k] for k in("raised","sunken","cd")]; TEAL,G,WH,DK,BK,NAVY=[ns[k] for k in("TEAL","G","WH","DK","BK","NAVY")]
OUT=os.path.join(H,"out"); os.makedirs(OUT,exist_ok=True); W,HT,FULL=320,98,240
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
def clouds(h,spots):
    im=Image.new("RGB",(W,h)); p=im.load()
    for y in range(h):
        t=y/(h-1)
        for x in range(W): p[x,y]=(int(48+130*t),int(120+90*t),int(208+40*t))
    m=Image.new("L",(W,h),0); d=ImageDraw.Draw(m); random.seed(95)
    for cx,cy,s in spots:
        for _ in range(16):
            a,b=random.gauss(0,22*s),random.gauss(0,5*s); r=random.uniform(5,11)*s; d.ellipse((cx+a-r*1.5,cy+b-r*.7,cx+a+r*1.5,cy+b+r*.7),fill=random.randint(150,235))
    im.paste(WH,(0,0),m.filter(ImageFilter.GaussianBlur(3.2))); return im
def title(d,x,y,f):
    d.text((x+2,y+2),"Desktop",font=f,fill=(24,56,120)); d.text((x,y),"Desktop",font=f,fill=WH)
    x+=int(f.getlength("Desktop"))+5; d.text((x+2,y+2),"95",font=f,fill=(24,56,120)); d.text((x,y),"95",font=f,fill=(255,224,64))
def strip(d,y0,y1):                                           # the moving strip at the bottom, standing still
    for x in range(W): t=abs(x/W-.5)*2; d.line((x,y0,x,y1),fill=(int(24+190*(1-t)),int(64+170*(1-t)),int(160+90*(1-t))))
def sky():
    im=clouds(HT,((30,24,1),(112,70,1.3),(210,18,.9),(292,60,1.3),(18,86,1))); d=ImageDraw.Draw(im)
    player(d,52,14,2); title(d,112,22,BIG); d.text((114,53),"for iPod",font=FB,fill=NAVY); strip(d,90,97); return im
def sky_full():
    im=clouds(FULL,((40,30,1.4),(150,14,1.1),(272,44,1.5),(20,120,1.3),(300,128,1.4),(120,200,1.7),(236,206,1.3),(24,214,1))); d=ImageDraw.Draw(im)
    player(d,130,28,3); title(d,86,130,BIG); t="for iPod"; d.text(((W-int(FB.getlength(t)))//2,163),t,font=FB,fill=NAVY); strip(d,226,239); return im
def dialog(d,y):
    raised(d,34,y,285,y+81)
    for x in range(37,283): t=(x-37)/245; d.line((x,y+3,x,y+20),fill=(int(16*t),int(132*t),int(128+80*t)))
    d.text((42,y+5),"Starting iPod",font=FB,fill=WH); cd(d,46,y+29,13)
    d.text((84,y+28),"Please wait while your music",font=F,fill=BK); d.text((84,y+43),"gets ready.",font=F,fill=BK)
    sunken(d,45,y+62,274,y+75)
    for x in range(48,200,9): d.rectangle((x,y+65,x+6,y+72),fill=NAVY)
def window(): im=Image.new("RGB",(W,HT),TEAL); dialog(ImageDraw.Draw(im),8); return im
def window_full():
    im=Image.new("RGB",(W,FULL),TEAL); d=ImageDraw.Draw(im); dialog(d,68)
    d.rectangle((0,216,319,239),fill=G); d.line((0,217,319,217),fill=WH); return im
def prompt(): return typed(HT,1,("Starting Desktop 95...","","MUSIC.SYS loaded.","SPEAKER.DRV loaded.","","C:\\>play"))
def prompt_full(): return typed(FULL,6,("Starting Desktop 95...","","HEADPHONES.SYS loaded.","CLICKWHEEL.DRV loaded.","MUSIC.SYS loaded.","SPEAKER.DRV loaded.","","C:\\>cd music","","C:\\MUSIC>play"))
def typed(h,y,lines):
    im=Image.new("RGB",(W,h),BK); d=ImageDraw.Draw(im)
    for i,l in enumerate(lines): d.text((8,y+i*16),l,font=T,fill=G)
    x=8+8*len(lines[-1]); y+=16*len(lines)-3; d.rectangle((x,y,x+7,y+1),fill=G); return im
for f in(sky,window,prompt,sky_full,window_full,prompt_full): f().save(os.path.join(OUT,f.__name__.replace("_","-")+".png"))
