"""Startup pictures for Rockbox: 320x98, the size of its own logo, and 320x240 (-full) for the custom build. usage: startup.py <rockbox source>  (after theme/build.py)"""
import os,sys,random,types
from PIL import Image,ImageDraw,ImageFont,BdfFontFile,ImageFilter
SRC=sys.argv[1]; H=os.path.dirname(os.path.abspath(__file__)); BUILD=os.path.join(H,"../../theme/build.py")
LOOK=os.environ.get("D95_LOOK","95"); code=open(BUILD).read(); ns={"Image":Image,"ImageDraw":ImageDraw,"os":types.SimpleNamespace(environ={"D95_LOOK":LOOK})}   # without D95_ROLES: no color scheme here
exec(code[code.index("TEAL="):code.index("# fonts:")],ns); exec(code[code.index("def raised"):code.index("# (icon, label")],ns)
raised,sunken,cd,caption,captitle,OLD,FACE,HILITE=[ns[k] for k in("raised","sunken","cd","caption","captitle","OLD","FACE","T1")]; TEAL,G,WH,DK,BK,NAVY=[ns[k] for k in("TEAL","G","WH","DK","BK","NAVY")]; DESK=TEAL
if LOOK!="95": HILITE=tuple(bytes.fromhex(ns["LOOKS"][LOOK][6])); DESK=tuple(bytes.fromhex(ns["LOOKS"][LOOK][7]))
OUT=os.path.join(H,"out" if LOOK=="95" else "out-"+LOOK); os.makedirs(OUT,exist_ok=True); W,HT,FULL=320,98,240
def font(n):
    with open(os.path.join(SRC,"fonts",n+".bdf"),"rb") as f: BdfFontFile.BdfFontFile(f).save(os.path.join(H,"tmp"+LOOK))
    f=ImageFont.load(os.path.join(H,"tmp"+LOOK+".pil"))
    for e in("pil","pbm"): os.remove(os.path.join(H,"tmp"+LOOK+"."+e))
    return f
F=font("15-Adobe-Helvetica"); FB=font("14-Adobe-Helvetica-Bold"); BIG=font("27-Adobe-Helvetica-Bold"); MID=font("18-Adobe-Helvetica-Bold"); T=font("16-Terminus")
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
BLUE=(24,56,120)
def words(d,x,y,parts,f,rim=False): # white words with a blue shadow; rim adds a blue edge, so they stay readable on any picture
    for t,c in parts:
        if rim:
            for a in(-1,0,1,2):
                for b in(-1,0,1,2): d.text((x+a,y+b),t,font=f,fill=BLUE)
        else: d.text((x+2,y+2),t,font=f,fill=BLUE)
        x+=int(f.getlength(t))+5
    x-=sum(int(f.getlength(t))+5 for t,_ in parts)
    for t,c in parts: d.text((x,y),t,font=f,fill=c); x+=int(f.getlength(t))+5
NAME=(("Desktop",WH),("95",(255,224,64)))
def forpod(d,x,y,rim): words(d,x,y,(("for iPod",WH),),FB,True) if rim else d.text((x,y),"for iPod",font=FB,fill=NAVY)
def strip(d,y0,y1):                                           # the moving strip at the bottom, standing still
    for x in range(W): t=abs(x/W-.5)*2; d.line((x,y0,x,y1),fill=(int(24+190*(1-t)),int(64+170*(1-t)),int(160+90*(1-t))))
# ---- backgrounds
def sky():
    im=clouds(HT,((30,24,1),(112,70,1.3),(210,18,.9),(292,60,1.3),(18,86,1))); strip(ImageDraw.Draw(im),90,97); return im
def sky_full():
    im=clouds(FULL,((40,30,1.4),(150,14,1.1),(272,44,1.5),(20,120,1.3),(300,128,1.4),(120,200,1.7),(236,206,1.3),(24,214,1))); strip(ImageDraw.Draw(im),226,239); return im
def window(): return Image.new("RGB",(W,HT),DESK)
def window_full():
    im=Image.new("RGB",(W,FULL),DESK); d=ImageDraw.Draw(im)
    if LOOK=="95": d.rectangle((0,216,319,239),fill=G); d.line((0,217,319,217),fill=WH)
    else: ns["taskbar"](d)
    return im
def prompt(): return typed(HT,1,("Starting Desktop 95...","","MUSIC.SYS loaded.","SPEAKER.DRV loaded.","","C:\\>play"))
def prompt_full(): return typed(FULL,6,("Starting Desktop 95...","","HEADPHONES.SYS loaded.","CLICKWHEEL.DRV loaded.","MUSIC.SYS loaded.","SPEAKER.DRV loaded.","","C:\\>cd music","","C:\\MUSIC>play"))
def prompt_less(): return Image.new("RGB",(W,HT),BK)          # with something laid over it, the prompt has less to say
def prompt_less_full(): return typed(FULL,200,("Starting Desktop 95...","C:\\MUSIC>play"))
def typed(h,y,lines):
    im=Image.new("RGB",(W,h),BK); d=ImageDraw.Draw(im)
    for i,l in enumerate(lines): d.text((8,y+i*16),l,font=T,fill=G)
    x=8+8*len(lines[-1]); y+=16*len(lines)-3; d.rectangle((x,y,x+7,y+1),fill=G); return im
# ---- what can be laid over any background: the logo and the "Starting iPod" window, alone or together
def dialog(d,y,small=False):
    h=45 if small else 81; raised(d,34,y,285,y+h)
    if LOOK=="95":
        for x in range(37,283): t=(x-37)/245; d.line((x,y+3,x,y+20),fill=(int(16*t),int(132*t),int(128+80*t)))
    else: caption(d,37,y+3,282,y+20)
    captitle(d,42,y+5,"Starting iPod",FB,37,282)
    if not small: cd(d,46,y+29,13); d.text((84,y+28),"Please wait while your music",font=F,fill=BK); d.text((84,y+43),"gets ready.",font=F,fill=BK)
    y+=h-19; sunken(d,45,y,274,y+13)
    if y<100:                                             # on the full screen, the custom Rockbox fills the bar itself
        for x in range(48,200,9): d.rectangle((x,y+3,x+6,y+10),fill=HILITE)
def wide(d,y,rim): player(d,52,y,2); words(d,112,y+8,NAME,BIG,rim); forpod(d,114,y+39,rim)
def tall(d,rim): player(d,130,28,3); words(d,86,130,NAME,BIG,rim); forpod(d,(W-int(FB.getlength("for iPod")))//2,163,rim)
def tiny(d,rim): player(d,88,6,1); words(d,118,9,NAME,MID,rim)
def layer(h,draw):
    # pink first, then see-through; drawn without smoothing, so the edges are clean
    im=Image.new("RGB",(W,h),(255,0,255)); d=ImageDraw.Draw(im); d.fontmode="1"; draw(d); im=im.convert("RGBA")
    im.putdata([(0,0,0,0) if p[:3]==(255,0,255) else p for p in im.getdata()]); return im
LAYERS={"win":(HT,lambda d:dialog(d,8)),"win-full":(FULL,lambda d:dialog(d,68)),"win-both":(HT,lambda d:dialog(d,42,True)),"win-both-full":(FULL,lambda d:dialog(d,108))}
for r in(False,True):                                         # logo-*: with the edge; sky-logo-*: the softer one for the sky
    n="logo" if r else "sky-logo"
    LAYERS.update({n:(HT,lambda d,r=r:wide(d,14,r)),n+"-full":(FULL,lambda d,r=r:tall(d,r)),n+"-both":(HT,lambda d,r=r:tiny(d,r)),n+"-both-full":(FULL,lambda d,r=r:wide(d,30,r))})
if __name__=="__main__":
    exec(code[code.index("def taskbar"):code.index("tb=Image")],ns)
    if LOOK!="95": LAYERS={k:v for k,v in LAYERS.items() if k.startswith("win")}
    for f in(window,window_full) if LOOK!="95" else(sky,window,prompt,prompt_less,sky_full,window_full,prompt_full,prompt_less_full): f().save(os.path.join(OUT,f.__name__.replace("_","-")+".png"))
    for n,(h,f) in LAYERS.items(): layer(h,f).save(os.path.join(OUT,n+".png"))
