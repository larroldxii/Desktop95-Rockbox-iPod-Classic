"""Builds the "Desktop 95" Rockbox theme for iPod Classic (320x240).
usage: build.py <rockbox source folder>   (uses its fonts/ and tools/convbdf)"""
import os, shutil, subprocess, sys, zipfile
from PIL import Image, ImageDraw, ImageFont, BdfFontFile
HERE=os.path.dirname(os.path.abspath(__file__)); SRC=sys.argv[1]
NAME="Desktop95"; OUT=os.path.join(HERE,"out"+("-roles" if os.environ.get("D95_ROLES") else "")+("-"+os.environ["D95_LOOK"] if os.environ.get("D95_LOOK","95")!="95" else "")); RB=os.path.join(OUT,".rockbox"); W=os.path.join(RB,"wps",NAME)
shutil.rmtree(OUT,ignore_errors=True)
for d in (W,os.path.join(RB,"themes"),os.path.join(RB,"fonts")): os.makedirs(d)
TEAL=(0,128,128); G=(192,192,192); WH=(255,255,255); DK=(128,128,128); BK=(0,0,0); NAVY=(0,0,128); LG=(223,223,223)
YE=(255,255,0); OL=(128,128,0); RED=(255,0,0); GR=(0,160,0); BL=(0,0,255); KEY=(255,0,255)
hx=lambda c:"%02X%02X%02X"%c
# The parts a color scheme can change. With D95_ROLES set, pictures and skins get a stand-in color for each part instead of the
# real one; the editor swaps those for the user's scheme. 201 to 203 as red can't come out of LUT below, so they are never art.
ROLES=bool(os.environ.get("D95_ROLES"))
PARTS=dict(FACE=(192,192,192),LIGHT=(223,223,223),HI=(255,255,255),SHADE=(128,128,128),EDGE=(0,0,0),INK=(0,0,0),PAPER=(255,255,255),DIM=(64,64,64),T1=(0,0,128),ACC=(0,0,192),TIME=(0,0,128),OFF=(128,128,128))
if ROLES: PARTS={k:(202,i+1,0) for i,k in enumerate(PARTS)}
FACE,LIGHT,HI,SHADE,EDGE,INK,PAPER,DIM,T1,ACC,TIME,OFF=PARTS.values()
def bar(t): # the title bar, from left (0) to right (1)
    q=round(t*65535); return (201,q>>8,q&255) if ROLES else (int(16*t),int(132*t),int(128+80*t))
def banner(t): # the strip beside the start menu, from top (0) to bottom (1)
    q=round(t*65535); return (203,q>>8,q&255) if ROLES else (0,0,int(200-88*t))
# Other looks for the same screens: D95_LOOK draws the windows, buttons and taskbar like 31, 98, xp or mac instead of 95. Everything
# stays in the same place. face, paper, ink, t1, t2, highlight and desktop are the look's own color scheme.
LOOK=os.environ.get("D95_LOOK","95"); SUF=("-roles" if ROLES else "")+("" if LOOK=="95" else "-"+LOOK)
LOOKS={"31":("Windows 3.1","c0c0c0","ffffff","000000","000080","000080","000080","606880"),"98":("Windows 98","d4d0c8","ffffff","000000","0a246a","a6caf0","0a246a","3a6ea5"),
    "xp":("Windows XP","ece9d8","ffffff","000000","0054e3","3d95ff","316ac5","5a7edc"),"mac":("Classic Mac","dddddd","ffffff","000000","000000","666666","000000","66669a")}
if LOOK!="95" and not ROLES: # without the editor, the look's own colors
    f_,p_,i_,a_,b_=[tuple(bytes.fromhex(c)) for c in LOOKS[LOOK][1:6]]; m_=lambda a,b,k:tuple(int(v+(w-v)*k+1e-6) for v,w in zip(a,b))
    FACE,LIGHT,HI,SHADE,EDGE,INK,PAPER,DIM,T1=f_,m_(f_,WH,.5),WH,m_(f_,BK,1/3),BK,i_,p_,m_(i_,f_,1/3),a_
    def bar(t): return m_(a_,b_,t)
    def banner(t): return tuple(min(255,int(c*(200-88*t)/128)) for c in a_)
OLD=LOOK in("31","mac")                                          # flat windows with a black edge and a title in the middle
TASK,TASKI=(T1,WH) if LOOK=="xp" else (FACE,INK)                 # the taskbar and what is written on it
CAP,CAPI=(FACE,INK) if LOOK=="mac" else (T1,WH)                  # the title bar behind live text
# Rockbox dithers bitmaps down to 16-bit colour. These values land exactly on one 16-bit level, so flat
# areas stay flat and match the colours Rockbox paints behind text.
def exact(bits):
    m=(1<<bits)-1; sh=8-bits
    lut=[next(v for v in range(256) if ((m*v+(v>>sh))>>8)==n and ((m*v+(v>>sh)+127)>>8)==n) if n<m else 255 for n in range(m+1)]
    return [lut[v>>sh] for v in range(256)]
LUT=exact(5)+exact(6)+exact(5)
def level(im):
    im=im.convert("RGB"); out=im.point(LUT)
    if ROLES: out.paste(im,mask=im.getchannel("R").point(lambda v:255 if v in(201,202,203) else 0))
    return out
def save(im,n): level(im).save(os.path.join(W,n),"BMP")

# fonts: Adobe Helvetica bitmaps that ship with Rockbox, packed here so the theme needs nothing else
def font(n):
    b=os.path.join(SRC,"fonts",n+".bdf"); subprocess.run([os.path.join(SRC,"tools","convbdf"),"-f","-o",os.path.join(RB,"fonts",n+".fnt"),b],check=True,stdout=subprocess.DEVNULL)
    with open(b,"rb") as f: BdfFontFile.BdfFontFile(f).save(os.path.join(HERE,"tmp"+SUF))
    return ImageFont.load(os.path.join(HERE,"tmp"+SUF+".pil"))
F=font("15-Adobe-Helvetica"); FS=font("12-Adobe-Helvetica"); FB=font("16-Adobe-Helvetica-Bold")
tw=lambda f,t:round(f.getlength(t))

# ---- 95 style edges
def raised(d,x0,y0,x1,y1,fill=FACE):
    if LOOK!="95": return raised_(d,x0,y0,x1,y1,fill)
    d.rectangle((x0,y0,x1,y1),fill=fill)
    d.line((x0,y1,x0,y0,x1,y0),fill=HI); d.line((x0,y1,x1,y1,x1,y0),fill=EDGE)
    d.line((x0+1,y1-1,x1-1,y1-1,x1-1,y0+1),fill=SHADE)
def sunken(d,x0,y0,x1,y1,fill=PAPER):
    if LOOK!="95": return sunken_(d,x0,y0,x1,y1,fill)
    d.rectangle((x0,y0,x1,y1),fill=fill)
    d.line((x0,y1,x0,y0,x1,y0),fill=SHADE); d.line((x0+1,y1-1,x0+1,y0+1,x1-1,y0+1),fill=EDGE)
    d.line((x0+1,y1,x1,y1,x1,y0+1),fill=HI); d.line((x0+2,y1-1,x1-1,y1-1,x1-1,y0+2),fill=LIGHT)
def thin(d,x0,y0,x1,y1):
    if LOOK not in("95","98"): return sunken_(d,x0,y0,x1,y1,FACE)
    d.rectangle((x0,y0,x1,y1),fill=FACE); d.line((x0,y1,x0,y0,x1,y0),fill=SHADE); d.line((x0+1,y1,x1,y1,x1,y0+1),fill=HI)

# ---- the same parts in the other looks
def raised_(d,x0,y0,x1,y1,fill):
    if x1-x0>200 and y1-y0>40:                                   # a window
        if LOOK=="xp":
            for y in range(y0,y1+1):
                i=(5,3,2,1,1)[y-y0] if y-y0<5 else 0; d.line((x0+i,y,x1-i,y),fill=T1)
            d.line((x0,y0+5,x0,y1),fill=banner(1)); d.line((x1,y0+5,x1,y1),fill=banner(1)); d.line((x0,y1,x1,y1),fill=banner(1)); d.rectangle((x0+3,y0+3,x1-3,y1-3),fill=fill)
        else:
            d.rectangle((x0,y0,x1,y1),fill=fill,outline=EDGE)
            if LOOK=="31": d.rectangle((x0+2,y0+2,x1-2,y1-2),outline=EDGE)
            else: d.line((x0+1,y1-1,x0+1,y0+1,x1-1,y0+1),fill=HI); d.line((x0+1,y1-1,x1-1,y1-1,x1-1,y0+1),fill=SHADE)
        return
    if LOOK=="98":                                               # softer buttons, with one thin line around them
        d.rectangle((x0,y0,x1,y1),fill=fill); d.line((x0,y1,x0,y0,x1,y0),fill=HI); d.line((x0,y1,x1,y1,x1,y0),fill=SHADE); return
    edge=(0,60,116) if LOOK=="xp" else EDGE
    d.rectangle((x0+1,y0+1,x1-1,y1-1),fill=fill)
    d.line((x0+1,y1-1,x0+1,y0+1,x1-1,y0+1),fill=HI); d.line((x0+2,y1-1,x1-1,y1-1),fill=SHADE)
    if LOOK=="xp": d.line((x0+1,y0+2,x1-1,y0+2),fill=HI)
    else: d.line((x1-1,y1-1,x1-1,y0+2),fill=SHADE)
    if LOOK=="31" and y1-y0>16: d.line((x0+3,y1-2,x1-2,y1-2,x1-2,y0+3),fill=SHADE)
    d.line((x0+1,y0,x1-1,y0),fill=edge); d.line((x0+1,y1,x1-1,y1),fill=edge); d.line((x0,y0+1,x0,y1-1),fill=edge); d.line((x1,y0+1,x1,y1-1),fill=edge)
def sunken_(d,x0,y0,x1,y1,fill):
    d.rectangle((x0,y0,x1,y1),fill=fill,outline=(127,157,185) if LOOK=="xp" else EDGE)
    if LOOK=="98": d.line((x0,y1,x0,y0,x1,y0),fill=SHADE); d.line((x0+1,y1,x1,y1,x1,y0+1),fill=HI)
def square(d,x,y,s,f=None): d.rectangle((x,y,x+s,y+s),fill=f or FACE,outline=INK)
def caption(d,x0,y0,x1,y1,flat=0):
    """the title bar; up to flat it has one color, for live text"""
    if LOOK=="xp":                                               # over the window's rounded top, lighter above and darker below
        for y in range(y0-3,y1+1):
            n=y-y0+3; i=(5,3,2,1,1)[n] if n<5 else 0; d.line((x0-3+i,y,x1+3-i,y),fill=[bar(.45),bar(.8),bar(.45),bar(.2)][n] if n<4 else banner(1) if y==y1 else T1)
        d.line((x0-3,y1+1,x1+3,y1+1),fill=banner(1)); return
    if LOOK=="mac":
        d.rectangle((x0-1,y0-1,x1+1,y1),fill=FACE); d.line((x0-3,y1+1,x1+3,y1+1),fill=EDGE)
        for y in range(y0+3,y1-2,2): d.line((x0,y,x1,y),fill=INK)
        d.rectangle((x0+4,y0+2,x0+17,y1-2),fill=FACE); square(d,x0+6,y0+3,10); return
    for x in range(max(x0,flat),x1+1): t=(x-max(x0,flat))/(x1-max(x0,flat)); d.line((x,y0,x,y1),fill=T1 if LOOK=="31" else bar(t))
    if flat: d.rectangle((x0,y0,flat,y1),fill=T1)
    if LOOK=="31":
        d.line((x0-1,y1+1,x1+1,y1+1),fill=EDGE); d.rectangle((x0,y0,x0+17,y1),fill=FACE); d.line((x0+18,y0,x0+18,y1),fill=EDGE); d.rectangle((x0+3,y0+7,x0+14,y0+10),fill=WH,outline=BK); d.line((x0+4,y0+11,x0+15,y0+11,x0+15,y0+8),fill=SHADE)
def capbuttons(d,x1,y0):
    """the buttons at the right end of a title bar that ends at x1; False if they are the usual ones"""
    if LOOK in("95","98"): return False
    if LOOK=="mac": d.rectangle((x1-17,y0+2,x1-4,y0+15),fill=FACE); square(d,x1-16,y0+3,10); d.rectangle((x1-16,y0+3,x1-10,y0+9),outline=INK)
    if LOOK=="31":
        for n,x in enumerate((x1-36,x1-17)):
            d.line((x-1,y0,x-1,y0+17),fill=EDGE); d.rectangle((x,y0,x+17,y0+17),fill=FACE); d.line((x,y0+16,x,y0,x+16,y0),fill=HI); d.line((x,y0+17,x+17,y0+17,x+17,y0),fill=SHADE); d.line((x+1,y0+16,x+16,y0+16,x+16,y0+1),fill=SHADE)
            for i in range(4): y=y0+(10-i if n==0 else 6+i); d.line((x+8-i,y,x+8+i,y),fill=INK)
    if LOOK=="xp":
        for n,x in enumerate((x1-48,x1-32,x1-16)):
            c=(224,72,48) if n==2 else bar(.35); d.rectangle((x+1,y0+1,x+13,y0+13),fill=c); d.line((x+1,y0+2,x+12,y0+2),fill=(248,144,120) if n==2 else bar(.9))
            for l in((x+1,y0,x+13,y0),(x+1,y0+14,x+13,y0+14),(x,y0+1,x,y0+13),(x+14,y0+1,x+14,y0+13)): d.line(l,fill=WH)
            if n==0: d.rectangle((x+3,y0+10,x+7,y0+11),fill=WH)
            if n==1: d.rectangle((x+3,y0+4,x+11,y0+11),outline=WH); d.line((x+3,y0+5,x+11,y0+5),fill=WH)
            if n==2: [d.line((x+3+o,y0+4,x+10+o,y0+11),fill=WH) or d.line((x+10+o,y0+4,x+3+o,y0+11),fill=WH) for o in(0,1)]
    return True
def captitle(d,x,y,t,font,x0,x1):
    """the title: at x, or in the middle between x0 and x1"""
    if OLD: w=round(font.getlength(t)); x=(x0+x1-w)//2+1; d.rectangle((x-7,y-1,x+w+5,y+14),fill=CAP)
    d.text((x,y),t,font=font,fill=CAPI)

# ---- icons, 32x32, drawn for this theme
def cd(d,x,y,r):
    d.ellipse((x,y,x+2*r,y+2*r),fill=G,outline=BK)
    d.pieslice((x+1,y+1,x+2*r-1,y+2*r-1),200,235,fill=YE); d.pieslice((x+1,y+1,x+2*r-1,y+2*r-1),235,262,fill=(0,255,0))
    d.pieslice((x+1,y+1,x+2*r-1,y+2*r-1),20,55,fill=(0,255,255)); d.pieslice((x+1,y+1,x+2*r-1,y+2*r-1),55,82,fill=WH)
    q=max(1,r//3); d.ellipse((x+r-q,y+r-q,x+r+q,y+r+q),fill=WH,outline=DK)
    if q>1: d.point((x+r,y+r),fill=BK)
def ic(k):
    im=Image.new("RGB",(32,32),KEY); d=ImageDraw.Draw(im); P=lambda p,f,o=BK:d.polygon(p,fill=f,outline=o); R=lambda *a,f=G,o=BK:d.rectangle(a,fill=f,outline=o)
    if k=="Files":                      # open folder with sheets
        P([(3,9),(5,6),(13,6),(15,9),(27,9),(27,27),(3,27)],(224,200,64)); R(8,3,20,18,f=WH); d.line((13,6,18,6),fill=BL)
        for y in(9,12): d.line((10,y,18,y),fill=DK)
        R(14,6,26,20,f=WH); 
        for y in(10,13): d.line((16,y,24,y),fill=NAVY)
        P([(3,28),(8,15),(31,15),(27,28)],(255,232,112)); d.line((9,16,29,16),fill=WH)
    if k=="Database":                   # filing cabinet
        P([(5,5),(9,1),(28,1),(24,5)],LG); P([(24,5),(28,1),(28,27),(24,31)],DK); R(5,5,24,31)
        for y in(7,15,23): R(7,y,22,y+6,f=LG,o=DK); R(12,y+2,17,y+3,f=BK); d.line((7,y,22,y),fill=WH)
    if k=="Playing":                    # loudspeaker and notes
        P([(3,6),(6,3),(6,27),(3,30)],DK); R(5,3,21,30,f=(40,40,40)); d.ellipse((7,13,19,25),fill=DK,outline=G); d.ellipse((10,16,16,22),fill=BK,outline=G); d.ellipse((11,6,15,10),fill=G)
        for x,y in((25,3),(27,14)): d.line((x+2,y,x+2,y+7),fill=BK); d.line((x+2,y,x+4,y+2),fill=BK); d.ellipse((x-1,y+6,x+2,y+8),fill=BK)
    if k=="Settings":                   # panel with sliders and a cog
        R(3,2,22,25); d.line((4,3,21,3),fill=WH); d.line((4,3,4,24),fill=WH)
        for x,y in((8,8),(13,14),(18,6)): d.line((x,6,x,21),fill=BK); R(x-2,y,x+2,y+3,f=LG)
        import math
        c=(21,21); pts=[]
        for i in range(32):
            r=10 if (i//2)%2 else 7; a=math.pi*2*i/32; pts.append((round(c[0]+r*math.cos(a)),round(c[1]+r*math.sin(a))))
        P(pts,(224,200,0)); d.ellipse((17,17,25,25),fill=G,outline=BK)
    if k=="Recording":                  # microphone and cassette
        R(9,2,31,17); d.line((10,3,30,3),fill=WH); R(12,5,28,11,f=WH); d.ellipse((13,5,19,11),fill=DK,outline=BK); d.ellipse((21,5,27,11),fill=DK,outline=BK); d.line((14,15,26,15),fill=DK); d.line((12,4,28,4),fill=RED)
        d.line((7,17,17,29),fill=BK,width=4); d.line((7,17,17,29),fill=G,width=2); d.ellipse((1,10,11,20),fill=OL,outline=BK)
        for i in range(3,10,2): d.line((i,12,i,18),fill=YE)
        d.arc((14,24,26,34),200,340,fill=BK)
    if k=="Playlists":                  # sheet with a disc
        P([(8,1),(23,1),(28,6),(28,30),(8,30)],WH); P([(23,1),(23,6),(28,6)],G)
        for y in(6,9,12): d.line((12,y,20,y),fill=DK)
        cd(d,2,13,8)
    if k=="Plugins":                    # building blocks
        def cube(x,y,c,t,s): P([(x,y+4),(x+5,y),(x+15,y),(x+10,y+4)],t); P([(x+10,y+4),(x+15,y),(x+15,y+10),(x+10,y+14)],s); R(x,y+4,x+10,y+14,f=c); d.line((x+1,y+5,x+9,y+5),fill=WH)
        cube(1,16,(0,0,224),(128,128,255),NAVY); cube(15,16,(224,0,0),(255,144,144),(128,0,0)); cube(8,1,(240,208,0),(255,255,160),OL)
    if k=="System":                     # the player itself
        d.rounded_rectangle((8,1,25,30),3,fill=DK,outline=BK); d.rounded_rectangle((6,1,23,30),3,fill=LG,outline=BK); R(9,4,20,13,f=(160,216,200)); d.line((11,7,18,7),fill=BK); d.line((11,10,16,10),fill=BK)
        d.ellipse((9,16,20,27),fill=WH,outline=DK); d.ellipse((13,20,16,23),fill=G,outline=DK)
    if k=="Shortcuts":
        R(3,3,28,28,f=WH); P([(15,7),(25,7),(25,17),(22,14),(17,19),(14,25),(8,25),(9,18),(14,13),(18,10)],BK)
    if k=="Radio":                      # portable radio
        d.line((7,10,25,1),fill=BK,width=2); d.ellipse((24,0,27,3),fill=G,outline=BK); R(1,10,30,29,f=(192,64,32)); d.line((2,11,29,11),fill=(255,160,112)); d.line((2,11,2,28),fill=(255,160,112))
        d.ellipse((4,14,15,25),fill=(64,64,64),outline=BK); [d.line((6,y,13,y),fill=G) for y in(17,20,23)]
        R(18,14,28,19,f=WH); d.line((20,17,26,17),fill=BK); d.line((24,15,24,18),fill=RED); d.ellipse((18,22,22,26),fill=G,outline=BK); d.ellipse((24,22,28,26),fill=G,outline=BK)
    if k=="Bookmarks":
        P([(4,5),(9,2),(28,2),(28,26),(23,30),(4,30)],(0,0,160)); R(4,5,23,30,f=(64,96,224)); d.line((9,3,26,3),fill=WH); P([(12,5),(18,5),(18,20),(15,17),(12,20)],RED)
    if k=="Item": P([(7,2),(20,2),(26,8),(26,29),(7,29)],WH); P([(20,2),(20,8),(26,8)],G)
    return im
# (icon, label, Rockbox icon numbers that main menu rows carry)
CW,CH=64,66
ITEMS=[("Files","Files"),("Database","Database"),("Playing","Playing"),("Playing","Resume"),("Settings","Settings"),("Recording","Recording"),("Playlists","Playlists"),("Plugins","Plugins"),("System","System"),("Shortcuts","Shortcuts"),("Item","Open"),("Radio","FM Radio")]   # only the 5th gen iPod has the radio
# every icon is its own 32x32 file and pink (FF00FF) is see-through, so each can be swapped by hand
ICONS=list(dict.fromkeys(k for k,_ in ITEMS))
for k in ICONS: save(ic(k),f"icon-{k.lower()}.bmp")
# the pictures of icons that the editor can add to the main menu
def more(k):
    if k=="marks": return ic("Bookmarks")
    if k=="page": return ic("Item")
    im=Image.new("RGB",(32,32),KEY); d=ImageDraw.Draw(im); P=lambda p,f,o=BK:d.polygon(p,fill=f,outline=o); R=lambda *a,f=G,o=BK:d.rectangle(a,fill=f,outline=o)
    if k=="folder": P([(2,8),(4,5),(12,5),(14,8),(28,8),(28,27),(2,27)],(255,232,112)); d.line((3,11,27,11),fill=WH); d.line((3,26,27,26),fill=(176,152,32)); d.line((27,11,27,26),fill=(176,152,32))
    if k=="disc": cd(d,2,2,13)
    if k=="game":                       # joystick
        P([(3,22),(8,17),(29,17),(24,22)],LG); P([(24,22),(29,17),(29,25),(24,30)],DK); R(3,22,24,30); d.line((4,23,23,23),fill=WH); d.ellipse((19,18,25,21),fill=RED,outline=BK)
        d.line((13,19,13,8),fill=BK,width=4); d.line((13,18,13,8),fill=G,width=2); d.ellipse((8,1,18,11),fill=RED,outline=BK); d.line((11,4,12,3),fill=WH)
    if k=="song":                       # sheet with a note
        P([(5,1),(21,1),(27,7),(27,30),(5,30)],WH); P([(21,1),(21,7),(27,7)],G); d.line((13,11,13,22),fill=NAVY,width=2); d.line((21,9,21,20),fill=NAVY,width=2); P([(12,11),(22,8),(22,11),(12,14)],NAVY,NAVY); d.ellipse((8,20,14,25),fill=NAVY); d.ellipse((16,18,22,23),fill=NAVY)
    if k=="clock":
        d.ellipse((3,3,29,29),fill=NAVY,outline=BK); d.ellipse((5,5,27,27),fill=WH,outline=DK)
        for x,y in((16,7),(16,24),(7,16),(24,16)): d.rectangle((x,y,x+1,y+1),fill=BK)
        d.line((16,16,16,10),fill=BK,width=2); d.line((16,16,21,19),fill=RED,width=2)
    if k=="power":                      # a switch with the power sign
        R(3,3,28,28); d.line((4,4,27,4),fill=WH); d.line((4,4,4,27),fill=WH); d.line((5,27,27,27),fill=DK); d.line((27,5,27,27),fill=DK)
        d.arc((8,9,23,24),-55,235,fill=RED,width=3); d.line((16,6,16,15),fill=RED,width=3)
    return im
os.makedirs(os.path.join(W,"../../../added"),exist_ok=True)
for k in("marks","folder","disc","game","song","page","clock","power"): save(more(k),f"../../../added/{k}.bmp")
save(Image.new("RGB",(320,240),TEAL),"wallpaper.bmp")
# ---- the picture on the USB screen: the theme has the first one, the editor gets all of them
import usb
os.makedirs(os.path.join(W,"../../../usb"),exist_ok=True)
for k,f in usb.DESIGNS.items(): save(f(),f"../../../usb/{k}.bmp")
save(usb.DESIGNS["plug"](),"usb.bmp")

# Live text is painted on its own flat colour, and images are cut so none lies under anything that changes:
# Rockbox can repaint an image without the things on top of it.
def cut(im,name,ox,oy,holes):
    """returns (image lines, viewport lines) that draw im at ox,oy around the holes (screen x,y,w,h)"""
    x1,y1=ox+im.width,oy+im.height; ys=sorted({oy,y1}|{v for h in holes for v in(h[1],h[1]+h[3]) if oy<v<y1}); out=[]
    for a,b in zip(ys,ys[1:]):
        x=ox; row=[]
        for h in sorted(h for h in holes if h[1]<=a and h[1]+h[3]>=b): 
            if h[0]>x: row.append((x,h[0]))
            x=h[0]+h[2]
        if x<x1: row.append((x,x1))
        out+=[[l,a,r-l,b-a] for l,r in row]
    L=D=""
    for n,(x,y,w,h) in enumerate(out):
        f=f"{name}-{n+1:02d}"; save(im.crop((x-ox,y-oy,x-ox+w,y-oy+h)),f+".bmp"); L+=f"%xl({f},{f}.bmp,0,0)\n"; D+=f"%V({x},{y},{w},{h},-)\n%xd({f})\n"
    return L,D
TRAY=[(208,221,34,15),(242,221,26,15),(271,221,43,15)]
# ---- taskbar
def taskbar(d,y=216):
    if LOOK=="xp":
        d.rectangle((0,y,319,y+23),fill=T1); d.line((0,y,319,y),fill=bar(.5)); d.line((0,y+1,319,y+1),fill=bar(.9)); d.line((0,y+2,319,y+2),fill=bar(.4)); d.line((0,y+23,319,y+23),fill=banner(1))
        d.line((206,y+3,206,y+22),fill=banner(1)); d.line((207,y+3,207,y+22),fill=bar(.7)); return
    if OLD:
        d.rectangle((0,y,319,y+23),fill=FACE); d.line((0,y,319,y),fill=EDGE); d.line((0,y+1,319,y+1),fill=HI); d.line((268,y+1,268,y+23),fill=EDGE); d.line((206,y+1,206,y+23),fill=EDGE); return
    if LOOK=="98":
        d.rectangle((0,y,319,y+23),fill=FACE)
        for x in(2,206): d.line((x,y+4,x,y+20),fill=HI); d.line((x+1,y+4,x+1,y+20),fill=SHADE)
    if LOOK=="95": d.rectangle((0,y,319,239),fill=FACE)
    d.line((0,y+1,319,y+1),fill=HI); thin(d,268,y+4,316,y+20)
tb=Image.new("RGB",(320,24)); taskbar(ImageDraw.Draw(tb),0); 
BARL,BARD=cut(tb,"bar",0,216,[(8,221,196,15)]+TRAY)
fr=[]
for i in range(12):
    f=Image.new("RGB",(20,11),TASK); d=ImageDraw.Draw(f); d.rectangle((0,1,16,9),fill=(64,64,64),outline=TASKI); d.rectangle((17,3,18,7),fill=TASKI)
    n=14 if i==11 else round(14*i/10); c=RED if i<=2 else ((255,200,0) if i==11 else (0,192,0)); hi=tuple(min(255,v+110) for v in c)
    if n: d.rectangle((2,3,1+n,7),fill=c); d.line((2,3,1+n,3),fill=hi)
    if i==11: d.line((10,1,6,5,10,5,6,9),fill=BK)
    fr.append(f)
b=Image.new("RGB",(20,132)); [b.paste(f,(0,11*i)) for i,f in enumerate(fr)]; b=Image.new("RGB",(26,180),TASK); [b.paste(f,(3,15*i+2)) for i,f in enumerate(fr)]; save(b,"battery-bar.bmp")

# ---- CD Player window over the desktop
bg=Image.new("RGB",(320,240),KEY); d=ImageDraw.Draw(bg); taskbar(d)
raised(d,47,23,273,197)
if LOOK=="95": d.rectangle((48,24,271,195),outline=LIGHT); d.line((48,195,271,195,271,24),fill=SHADE)
if LOOK!="95": caption(d,50,26,270,43)
else:
  for x in range(50,271): d.line((x,26,x,43),fill=bar((x-50)/220) if ROLES else (round(16*(x-50)/220),round(132*(x-50)/220),round(128+80*(x-50)/220)))
if not OLD: cd(d,52,27,7)
captitle(d,70,27,"CD Player",FB,50,270)
for i,x in enumerate(() if capbuttons(d,270,26) else (224,240,255)):
    raised(d,x,28,x+14,41)
    if i==0: d.rectangle((x+3,37,x+8,38),fill=INK)
    if i==1: d.rectangle((x+3,31,x+10,37),outline=INK); d.line((x+3,32,x+10,32),fill=INK)
    if i==2:
        for o in(0,1): d.line((x+3+o,31,x+9+o,37),fill=INK); d.line((x+9+o,31,x+3+o,37),fill=INK)
x=57
for t in("Disc","View","Options","Help"):
    d.text((x,47),t,font=F,fill=INK); d.line((x,60,x+tw(F,t[0])-1,60),fill=INK); x+=tw(F,t)+13
def btn(x,y,w=24,h=22): raised(d,x,y,x+w-1,y+h-1); return x+w//2-1,y+h//2-1
c=btn(58,68); d.rectangle((c[0]-5,c[1],c[0]+6,c[1]+1),fill=INK); d.rectangle((c[0],c[1]-5,c[0]+1,c[1]+6),fill=INK)
c=btn(58,95); d.rectangle((c[0]-6,c[1],c[0]+7,c[1]+1),fill=INK)
sunken(d,84,68,91,116,FACE); sunken(d,94,68,143,116,DK)
btn(147,68,72); btn(219,68); btn(243,68)
def tri(cx,cy,s,dirn): 
    for i in range(s): d.line((cx+dirn*i,cy-(s-1-i),cx+dirn*i,cy+(s-1-i)),fill=INK)
for n in range(5):
    x,y=btn(147+24*n,95)
    if n==0: d.rectangle((x-6,y-4,x-5,y+4),fill=INK); tri(x,y,5,-1); tri(x+5,y,5,-1)
    if n==1: tri(x,y,5,-1); tri(x+5,y,5,-1)
    if n==2: tri(x-4,y,5,1); tri(x+1,y,5,1)
    if n==3: tri(x-5,y,5,1); tri(x,y,5,1); d.rectangle((x+5,y-4,x+6,y+4),fill=INK)
def heart(d,x,y,c): d.polygon([(x,y+5),(x-5,y),(x-5,y-3),(x-3,y-5),(x-1,y-5),(x,y-3),(x+1,y-5),(x+3,y-5),(x+5,y-3),(x+5,y)],fill=c)
heart(d,254,105,INK)
for t,y in(("Artist:",122),("Title:",147)):
    d.text((84-tw(F,t),y+3),t,font=F,fill=INK); 
    if t[0]=="A": d.line((84-tw(F,t),y+16,84-tw(F,t)+8,y+16),fill=INK)
    sunken(d,88,y,266,y+20); raised(d,249,y+2,264,y+18)
    for i in range(4): d.line((253+i,y+9+i,260-i,y+9+i),fill=INK)
sunken(d,88,172,239,189,SHADE)
# speaker and volume groove in the taskbar
d.polygon([(5,225),(8,225),(13,220),(13,235),(8,230),(5,230)],fill=YE,outline=INK)
for r in(4,8): d.arc((13-r,228-r,13+r,228+r),-50,50,fill=TASKI)
sunken(d,30,220,131,236,SHADE)

HOLES=[(96,70,45,45),(173,73,20,11),(219,68,24,22),(243,68,24,22),(249,100,12,11),(86,70,4,45),(92,125,155,15),(92,150,155,15),(52,173,34,15),(241,173,30,15),(90,174,148,14)]
WINL,WIND=cut(bg.crop((47,23,274,198)),"window",47,23,HOLES)
PBL,PBD=cut(bg.crop((0,216,320,240)),"playerbar",0,216,[(32,222,98,13),(138,221,68,15)]+TRAY)
save(Image.new("RGB",(148,14),SHADE),"trough-song.bmp"); save(Image.new("RGB",(98,13),SHADE),"trough-vol.bmp"); save(Image.new("RGB",(4,45),FACE),"trough-side.bmp")
# moving parts
def thumb(w,h): im=Image.new("RGB",(w,h),FACE); raised(ImageDraw.Draw(im),0,0,w-1,h-1); return im
save(thumb(10,14),"thumb-song.bmp"); save(thumb(10,13),"thumb-vol.bmp")
save(Image.new("RGB",(148,14),FACE),"fill-song.bmp"); save(Image.new("RGB",(98,13),FACE),"fill-vol.bmp")
save(Image.new("RGB",(4,45),T1),"fill-side.bmp")
# play button face: stop, play, pause, ff, rew
s=Image.new("RGB",(20,55),FACE); d=ImageDraw.Draw(s)
for i in range(5):
    y=11*i+5
    if i==0: d.rectangle((6,y-4,14,y+4),fill=INK)
    if i==1: tri(8,y,5,1); d.line((7,y-5,7,y+5),fill=INK); d.line((8,y-4,8,y+4),fill=INK)
    if i==2: d.rectangle((6,y-4,8,y+4),fill=INK); d.rectangle((11,y-4,13,y+4),fill=INK)
    if i==3: tri(4,y,5,1); tri(9,y,5,1)
    if i==4: tri(9,y,5,-1); tri(14,y,5,-1)
save(s,"state.bmp")
# toggles, 24x22 each: off, on (pushed in). Repeat has off, all, one
def toggle(on):
    im=Image.new("RGB",(24,22),FACE); d=ImageDraw.Draw(im)
    if on:
        d.rectangle((0,0,23,21),fill=LIGHT); d.line((0,21,0,0,23,0),fill=EDGE); d.line((1,20,1,1,22,1),fill=SHADE); d.line((0,21,23,21,23,0),fill=HI)
    else: raised(d,0,0,23,21)
    return im,d
def shuf(on):
    im,d=toggle(on); c=INK if on else OFF; o=on
    for a,b_ in((6,14),(14,6)):
        d.line((4+o,a+o,7+o,a+o,14+o,b_+o,17+o,b_+o),fill=c); d.line((4+o,a+1+o,7+o,a+1+o,14+o,b_+1+o,17+o,b_+1+o),fill=c)
        d.polygon([(17+o,b_-2+o),(20+o,b_+o),(17+o,b_+3+o)],fill=c)
    return im
def rep(m):
    on=m>0; im,d=toggle(on); c=INK if on else OFF; o=int(on)
    d.arc((5+o,4+o,17+o,15+o),120,60,fill=c,width=2); d.polygon([(10+o,12+o),(14+o,16+o),(10+o,19+o)],fill=c) 
    if m==2: d.line((11+o,7+o,11+o,11+o),fill=c); d.point((10+o,8+o),fill=c)
    return im
s=Image.new("RGB",(24,44)); s.paste(shuf(0),(0,0)); s.paste(shuf(1),(0,22)); save(s,"shuffle.bmp")
s=Image.new("RGB",(24,66)); [s.paste(rep(i),(0,22*i)) for i in range(3)]; save(s,"repeat.bmp")
n=Image.new("RGB",(45,45),DK); dd=ImageDraw.Draw(n); cd(dd,5,5,17); save(n,"noart.bmp")
s=Image.new("RGB",(12,22),FACE); dd=ImageDraw.Draw(s); heart(dd,5,5,INK); heart(dd,5,16,RED); save(s,"heart.bmp")

U="15-Adobe-Helvetica.fnt"; HL=hx(NAVY)
clock="%?cc<%?St(time format)<%cH:%cM|%cl:%cM>>"
batdraw="%?bc<%xd(Bl)|%?bl<%xd(Ba)|%xd(Ba)|%xd(Bb)|%xd(Bc)|%xd(Bd)|%xd(Be)|%xd(Bf)|%xd(Bg)|%xd(Bh)|%xd(Bi)|%xd(Bj)|%xd(Bk)>>"
on=lambda bg,fg=INK:f"%Vs(gradient)%Vg({hx(bg)},{hx(bg)},{hx(fg)})"      # text on a flat colour, over any wallpaper
tray=f"""%V(208,221,34,15,2)
{on(TASK,TASKI)}%ar%bl%%
%V(242,221,26,15,-)
{batdraw}
%V(271,221,43,15,2)
{on(TASK,TASKI)}%ac{clock}
"""
loads="".join(f"%xl(icon-{k.lower()},icon-{k.lower()}.bmp,16,0)\n" for k in ICONS)
# what shows around the CD Player window: n, clip width and height
def behind():
    o=""
    for n,i in enumerate((0,1,2,4,5,6)):
        k,l=ITEMS[i]; x,y=64*(n%5),12+66*(n//5); clip=n in(1,2,3)
        o+=f"%V({x},{y},{64},{11 if clip else 32},-)\n%xd(icon-{k.lower()})\n"
        if not clip: o+=f"%V({x},{y+32},64,15,2)%Vf({hx(WH)})\n%ac{l}\n"
    return o
wps=f"""# Desktop 95 - CD Player, 320x240
%wd
%X(wallpaper.bmp)
%Fl(2,{U})
{loads}%xl(B,battery-bar.bmp,0,0,12)
%xl(P,state.bmp,0,0,5)
%xl(S,shuffle.bmp,0,0,2)
%xl(R,repeat.bmp,0,0,3)
%xl(N,noart.bmp,0,0)
%xl(H,heart.bmp,0,0,2)
%xl(T,thumb-song.bmp,0,0)
%xl(V,thumb-vol.bmp,0,0)
%xl(X,trough-song.bmp,0,0)
%xl(Y,trough-vol.bmp,0,0)
%xl(Z,trough-side.bmp,0,0)
{WINL}{PBL}# desktop icons and their names, as seen behind the window
{behind()}# the window and taskbar
{WIND}{PBD}# album art, or a disc
%?C<%Vd(a)|%Vd(b)>
%Vl(a,96,70,45,45,-)
%Cl(0,0,45,45,c,c)
%Cd
%Vl(b,96,70,45,45,-)
%xd(N)
# play button, shuffle, repeat, rating heart
%V(173,73,20,11,-)
%?mp<%xd(Pa)|%xd(Pb)|%xd(Pc)|%xd(Pd)|%xd(Pe)>
%V(219,68,24,22,-)
%?ps<%xd(Sb)|%xd(Sa)>
%V(243,68,24,22,-)
%?mm<%xd(Ra)|%xd(Rb)|%xd(Rc)|%xd(Rb)|%xd(Rb)>
%V(249,100,12,11,-)
%?rr<%xd(Ha)|{"|".join(["%xd(Hb)"]*10)}>
# volume, by the buttons
%V(86,70,4,45,-)
%pv(0,0,4,45,fill-side.bmp,vertical,backdrop,Z)
# track
%V(92,125,155,15,2)
{on(PAPER)}%s%?ia<%ia|%?iA<%iA|Unknown artist>>
%V(92,150,155,15,2)
{on(PAPER)}%s%?it<%it|%fn>
%V(52,173,34,15,2)
{on(FACE)}%ar%pc
%V(241,173,30,15,2)
{on(FACE)}%al%pt
%V(90,174,148,14,-)
%pb(0,0,148,14,fill-song.bmp,slider,T,backdrop,X)
# taskbar
%V(32,222,98,13,-)
%pv(0,0,98,13,fill-vol.bmp,slider,V,backdrop,Y)
%V(138,221,68,15,2)
{on(TASK,TASKI)}%?mh<Hold|%?mv(2)<%pv dB|%pp of %pe>>
{tray}"""
# icon number carried by each main menu row in Rockbox 4.0 -> picture. %?LI starts at 1; the last slot is icon 0 (Database)
M={29:0,28:11,20:4,21:5,2:6,9:7,24:8,10:9}
def pick(f): return "%?LI<"+"|".join([f"%?mp<{f(3)}|{f(2)}|{f(2)}|{f(2)}|{f(2)}>" if i==25 else f(M.get(i,10)) for i in range(1,32)]+[f(1)])+">"
# ---- the Quick Screen (hold Menu): a window with the four settings, each beside the button that changes it
def quick():
    im=Image.new("RGB",(272,169),KEY); d=ImageDraw.Draw(im); fb=font("14-Adobe-Helvetica-Bold"); os.remove(os.path.join(RB,"fonts","14-Adobe-Helvetica-Bold.fnt"))
    raised(d,0,0,271,168); caption(d,3,3,268,20); captitle(d,8 if LOOK!="31" else 24,4,"Quick Settings",fb,3,268)
    for i,(dx,dy) in enumerate(((0,-1),(-1,0),(1,0),(0,1))):
        y=30+i*30; raised(d,10,y,31,y+19); cx,cy=20,y+9
        for j in range(5): a,b=cx+dx*(2-j),cy+dy*(2-j); d.line((a-j*abs(dy),b-j*abs(dx),a+j*abs(dy),b+j*abs(dx)),fill=INK)
        sunken(d,142,y-1,260,y+20); raised(d,242,y+1,258,y+18)
        for j in range(4): d.line((247+j,y+8+j,253-j,y+8+j),fill=INK)
    d.text((10,148),"Press Select to close.",font=F,fill=INK); return im
save(quick(),"quick.bmp")
# ---- Rockbox's questions and messages as small windows. Only the custom build of Rockbox draws them, and the editor packs these pictures
# for it, so they stay out of the theme. Each has a part above the text, one line that is repeated, and a part below: see POPS.
# picture: [rows above, rows below, columns before the one that is repeated (0: the width is fixed), left and top of the text, space right of it]
POPS=dict(ask=[68,36,0,54,32,10],line=[68,32,0,54,32,10],say=[66,8,0,54,30,10],tray=[27,17,34,32,10,12])
def popups():
    out=os.path.join(RB,"../popups"); os.makedirs(out,exist_ok=True); fb=font("14-Adobe-Helvetica-Bold"); os.remove(os.path.join(RB,"fonts","14-Adobe-Helvetica-Bold.fnt")); BLUE=(0,0,192)
    def bubble(d,x,y):
        d.ellipse((x,y,x+29,y+26),fill=WH,outline=BK); d.polygon([(x+12,y+25),(x+20,y+25),(x+20,y+32)],fill=WH,outline=BK); d.line((x+13,y+25,x+19,y+25),fill=WH)
    for k,w in(("ask",240),("line",240),("say",224)):
        T,B=POPS[k][:2]; h=T+1+B; im=Image.new("RGB",(w,h),KEY); d=ImageDraw.Draw(im); raised(d,0,0,w-1,h-1); caption(d,3,3,w-4,20); captitle(d,8 if LOOK!="31" else 24,4,"iPod",fb,3,w-4)
        if k=="say": bubble(d,12,30); d.rectangle((25,35,28,38),fill=BLUE); d.rectangle((24,41,28,50),fill=BLUE); d.rectangle((23,50,30,51),fill=BLUE)
        else: bubble(d,12,32); d.arc((21,36,32,47),180,70,fill=BLUE,width=3); d.rectangle((25,46,28,49),fill=BLUE); d.rectangle((25,52,28,54),fill=BLUE)
        if k=="ask":
            d.rectangle((18,T+4,117,T+27),outline=INK)
            for x,t in((19,"Yes  (Select)"),(124,"No  (any other)")): raised(d,x,T+5,x+97,T+26); d.text((x+(98-round(F.getlength(t)))//2,T+8),t,font=F,fill=INK)
        if k=="line":
            d.line((8,T+3,w-9,T+3),fill=SHADE); d.line((8,T+4,w-9,T+4),fill=HI); t="Any Other = No"; d.text((12,T+10),"SELECT = Yes",font=F,fill=INK); d.text((w-12-round(F.getlength(t)),T+10),t,font=F,fill=INK)
        im.save(os.path.join(out,f"pop-{k}.bmp"))
    T,B=POPS["tray"][:2]; h=T+1+B; im=Image.new("RGB",(68,h),KEY); d=ImageDraw.Draw(im); Y=(255,255,224); y=h-12          # the balloon over the clock
    d.rounded_rectangle((0,0,67,y),5,fill=Y,outline=BK); d.polygon([(38,y),(50,y),(50,y+11)],fill=Y); d.line((38,y,50,y+11),fill=BK); d.line((50,y,50,y+11),fill=BK); d.line((39,y,49,y),fill=Y)
    d.ellipse((9,9,24,24),fill=BLUE); d.rectangle((16,12,17,13),fill=WH); d.rectangle((16,15,17,21),fill=WH); im.save(os.path.join(out,"pop-tray.bmp"))
popups()
# ---- the letter wheel and the windows for track info and Properties, for the custom build of Rockbox too. It writes the letters and
# values, so the places here are also in popups.c, and in the editor's preview.
def boxes():
    out=os.path.join(RB,"../popups"); W_,H_=314,210; fb=FB
    def new(w,h,t=None):
        im=Image.new("RGB",(w,h),FACE); d=ImageDraw.Draw(im)
        if t: d.rectangle((0,0,w,h),fill=KEY); raised(d,0,0,w-1,h-1); caption(d,3,3,w-4,20); captitle(d,8 if LOOK!="31" else 24,4,t,fb,3,w-4)
        return im,d
    mid=lambda d,x,y,w,t:d.text((x+(w-round(F.getlength(t)))//2,y),t,font=F,fill=INK)
    right=lambda d,x,y,t:d.text((x-round(F.getlength(t)),y),t,font=F,fill=INK)
    done=lambda im,n:im.save(os.path.join(out,f"pop-{n}.bmp"))
    im,d=new(280,150,"Enter a name"); sunken(d,10,26,269,46); sunken(d,10,54,269,95)
    for i,t in enumerate(("abc","ABC","123","\u00e9\u00fc&","Move")): raised(d,10+i*52,101,61+i*52-2,122); mid(d,10+i*52,104,50,t)
    d.text((12,129),"Back = Delete",font=F,fill=INK); mid(d,0,129,284,"Play = OK"); right(d,268,129,"Next = More"); done(im,"keys")
    def sheet(d,x0,y0,x1,y1): # the page behind the tabs, with the edge of a button
        if LOOK=="95": return raised(d,x0,y0,x1,y1)
        d.rectangle((x0,y0,x1,y1),fill=FACE,outline=(0,60,116) if LOOK=="xp" else HI if LOOK=="98" else EDGE)
        if LOOK=="98": d.line((x0,y1,x1,y1,x1,y0),fill=SHADE)
    # the tabs: the whole window with the first one in front, then only the strip of tabs with the second one in front, and with one tab
    def strip(im,names,on):
        d=ImageDraw.Draw(im); d.rectangle((8,24,305,51),fill=FACE); page=Image.new("RGB",(298,133),FACE); sheet(ImageDraw.Draw(page),0,0,297,132); im.paste(page.crop((0,0,298,10)),(8,46)); x=8
        for i,t in enumerate(names):
            y=26 if i==on else 29; tab=Image.new("RGB",(70,40),FACE); raised(ImageDraw.Draw(tab),0,0,69,39); im.paste(tab.crop((0,0,70,(48 if i==on else 46)-y)),(x,y)); mid(d,x,y+3,70,t); x+=70
    im,d=new(W_,H_,"Properties"); sheet(d,8,46,305,178)
    strip(im,("Song","File"),0)
    d.polygon([(20,54),(38,54),(45,61),(45,85),(20,85)],fill=WH,outline=BK); d.line((38,54,38,61,45,61),fill=BK); c=(0,0,192)
    d.ellipse((25,75,31,80),fill=c); d.ellipse((34,73,40,78),fill=c); d.line((31,77,31,66,40,64,40,75),fill=c,width=2)
    d.line((18,91,295,91),fill=SHADE); d.line((18,92,295,92),fill=HI); d.text((12,187),"Back = Close",font=F,fill=INK); done(im,"tabs")
    strip(im,("Song","File"),1); done(im.crop((8,24,306,52)),"tab2"); strip(im,("General",),0); done(im.crop((8,24,306,52)),"tab1")
    im,d=new(W_,H_,"Track Info"); sunken(d,10,27,119,136); d.line((10,144,303,144),fill=SHADE); d.line((10,145,303,145),fill=HI)
    for i,t in enumerate(("Title","Artist","Album")): d.text((128,24+i*37),t,font=F,fill=INK); sunken(d,127,39+i*37,303,59+i*37)
    d.text((12,189),"Back = Close",font=F,fill=INK); right(d,301,189,"Select = Whole text"); done(im,"art")
    im=Image.new("RGB",(106,106),DK); d=ImageDraw.Draw(im); cd(d,13,13,40); done(im,"disc")
    im,d=new(W_,H_,"Properties"); sunken(d,6,24,307,184); raised(d,8,26,98,43); raised(d,99,26,291,43); d.text((14,27),"Property",font=F,fill=INK); d.text((105,27),"Value",font=F,fill=INK)
    raised(d,292,26,305,40); raised(d,292,168,305,182); d.rectangle((292,41,305,167),fill=LIGHT)
    for i in range(4): d.line((298-i,31+i,298+i,31+i),fill=INK); d.line((298-i,177-i,298+i,177-i),fill=INK)
    d.text((12,189),"Back = Close",font=F,fill=INK); right(d,301,189,"Select = Whole text"); done(im,"table")
boxes()
# Rockbox's own screens, such as the USB screen, wipe themselves back to the backdrop. So the paper of the lists is painted
# on the backdrop (%VB) and not only over it. Without paper, the USB screen (21) gets a window instead.
SCREEN="%?if(%cs, =, 21)<Connected to PC|%?if(%cs, =, 10)<Quick Screen|%?if(%cs, =, 3)<Recording| >>>"     # their title, where a list has its own
# Showing and hiding (%Vd) has to stay out of the %VB viewports: Rockbox would go on drawing there with the wrong source.
# the window the USB screen gets, as rectangles in 314x210; the editor's preview draws it from this too
FRAME=[["EDGE",0,0,314,210],["FACE",1,1,312,208]] if OLD else [["T1",0,0,314,210],["FACE",2,2,310,206]] if LOOK=="xp" else [["EDGE",0,0,314,210],["LIGHT",0,0,313,209],["SHADE",1,1,312,208],["HI",1,1,311,207],["FACE",2,2,310,206]]
def backdrop(area,paper,ink,bar=18,hl=HL):
    x,y,w,h=area; dr=lambda *a:"%dr("+",".join(map(str,a))+")"
    if paper: label="paper"; ui=""; art=f"%Vl(paper,{x},{y},{w},{h},-)%VB\n{dr(0,0,w,h,paper)}\n"; show="%?if(%cs, =, 1)<|%?if(%cs, =, 10)<%VI(quick)%Vd(quick)|%Vd(paper)%?if(%cs, =, 21)<%VI(usb)%Vd(usb)>>>"
    else:
        x,y,w,h=8,bar+10,304,198-bar; ink=hx(INK); paper=hx(FACE)
        art=(f"%Vl(window,3,3,314,210,-)%VB\n{"".join(dr(*r,hx(dict(EDGE=EDGE,LIGHT=LIGHT,SHADE=SHADE,HI=HI,FACE=FACE,T1=T1)[k])) for k,*r in FRAME)}{dr(3,3,308,bar,hl)}\n")
        ui=""; show="%?if(%cs, =, 1)<|%?if(%cs, =, 21)<%Vd(window)%VI(usb)%Vd(usb)|%?if(%cs, =, 10)<%VI(quick)%Vd(quick)>>>"
    # The USB screen's area is one pixel high and lies on a line. Rockbox's own cable picture is cut down to that line, the
    # keypad mode it writes comes out right below it, and the theme's picture (200x64) goes above, against the right edge.
    # The editor changes the picture's name in the note, and the first number to center the pictures that need it.
    # The Quick Screen's area is one pixel high too, and Rockbox writes in the color of the window there. The theme writes
    # the names and values itself; they are ERR when a button has no setting.
    face,q,QX,QY=hx(FACE),"",24,28
    for i,k in enumerate("TLRB"):
        for x_,w_,bg,t,none in((40,98,FACE,k,"Not set"),(147,92,PAPER,k.lower()," ")): q+=f"%Vl(quick,{QX+x_},{QY+33+i*30},{w_},15,2)\n%Vs(gradient)%Vg({hx(bg)},{hx(bg)},{hx(INK)})%s%?if(%Q{k}, =, ERR)<{none}|%Q{t}>\n"
    q=(f"%Vl(quick,{QX+16},{QY+164},240,3,-)%VB\n%dr(0,0,240,3,{face})\n%Vi(quick,{QX+16},{QY+165},240,1,2)%Vf({face})%Vb({face})\n"
       f"%Vl(quick,{QX},{QY},272,169,-)\n%x(quick,quick.bmp,0,0)\n"+q)
    line=y+h-20; top=y+36; py=(line-top-64)//2
    return (f"# backdrop: the wallpaper, and what Rockbox's own screens are drawn on\n# USB picture: plug\n{show}\n%V(0,0,320,240,-)%VB\n%x(wall,wallpaper.bmp,0,0)\n{ui}{art}"
        f"%Vl(usb,{x},{y+6},{w},30,2)%VB%Vb({paper})%Vf({ink})\n%acEject the iPod on your PC\n%acbefore you unplug it.\n"
        f"%Vl(usb,{x+4},{line},{w-8},1,-)%VB\n%dr(0,0,{w-8},1,808080)\n%Vi(usb,{x+4},{line},{w-8},1,2)%Vf({ink})\n"
        f"%Vl(usb,{x},{top},{w},{line-top},-)\n%x(cable,usb.bmp,{w-200},{py})\n{q}# end of backdrop\n")
sbs=f"""# Desktop 95 - desktop, lists and taskbar, 320x240
# HIGHLIGHT COLOR: replace every {HL} in this file with your color.
# ICON NAMES: they are in the long line below "names under the icons".
%wd
%Fl(2,{U})
{loads}%xl(B,battery-bar.bmp,0,0,12)
{BARL}{BARD}# main menu: icons on the desktop. Quick Screen (10): only its window. everything else: a plain list
%?if(%cs, =, 10)<|%?if(%cs, =, 1)<%VI(desk)%Lb(icon,{CW},{CH},tile)|%VI(list)%Lb(row,320,15)%Vd(t)>>
{backdrop((0,24,320,192),None,None)}%Vi(desk,0,4,320,212,2)%Vf({hx(WH)})
%Vi(list,0,24,320,192,2)%Vf({hx(WH)})
%Vl(icon,0,8,{CW},32,-)
{pick(lambda i:f"%xd(icon-{ITEMS[i][0].lower()})")}
# names under the icons
%Vl(icon,0,41,{CW},15,2)%Vf({hx(WH)})
%?Lc<{on(NAVY,WH)}|>%ac{pick(lambda i:ITEMS[i][1])}
%Vl(row,0,0,320,15,2)%Vf({hx(WH)})
%?Lc<{on(NAVY,WH)}%s %LT| %LT>
%Vl(t,0,8,320,15,2)%Vf({hx(WH)})
%s%?Lt< %Lt|  {SCREEN}>
# taskbar
%V(8,221,196,15,2)
{on(TASK,TASKI)}%?mp< |%s%?ia<%ia - >%?it<%it|%fn>|%s%?ia<%ia - >%?it<%it|%fn>|%s%?it<%it|%fn>|%s%?it<%it|%fn>>
{tray}"""
open(os.path.join(RB,"wps",NAME+".wps"),"w").write(wps); open(os.path.join(RB,"wps",NAME+".sbs"),"w").write(sbs)
open(os.path.join(RB,"themes",NAME+".cfg"),"w").write(f"""# Desktop 95 theme for iPod Classic
wps: /.rockbox/wps/{NAME}.wps
sbs: /.rockbox/wps/{NAME}.sbs
font: /.rockbox/fonts/{U}
statusbar: off
scrollbar: off
show icons: on
iconset: -
backdrop: -
foreground color: {hx(WH)}
background color: {hx(TEAL)}
selector type: bar (color)
line selector start color: {hx(NAVY)}
line selector end color: {hx(NAVY)}
line selector text color: {hx(WH)}
filetype colours: -
ui viewport: -
""")
for x in("12-Adobe-Helvetica.fnt","16-Adobe-Helvetica-Bold.fnt"): os.remove(os.path.join(RB,"fonts",x))
for x in(".pil",".pbm"): os.remove(os.path.join(HERE,"tmp"+SUF+x))
os.makedirs(os.path.join(RB,"docs"))
with open(os.path.join(SRC,"fonts","15-Adobe-Helvetica.bdf"),errors="replace") as f, open(os.path.join(RB,"docs",NAME+"-font-notice.txt"),"w") as o:
    o.write("Font notice for 15-Adobe-Helvetica.fnt, from the Rockbox source:\n\n"+"".join(l.split(" ",1)[1] if " " in l else "\n" for l in f if l.startswith(("COMMENT","COPYRIGHT","NOTICE"))))
with open(os.path.join(RB,"docs",NAME+"-customize.txt"),"w",newline="\r\n") as o: o.write(f"""DESKTOP 95 - CHANGING IT BY HAND

Keep a copy of any file before you change it. Everything is inside the .rockbox folder on the iPod.
When you are done, eject the iPod and pick the theme again:
Settings > Theme Settings > Browse Theme Files > Desktop95.

WALLPAPER
  File:  wps/Desktop95/wallpaper.bmp
  Make your picture exactly 320 x 240 pixels and save it over this file as a 24-bit bitmap (.bmp).
  The bottom 24 pixels are covered by the taskbar. Names are white, so darker pictures read best.

ICONS
  Files: wps/Desktop95/icon-files.bmp, icon-database.bmp, icon-playing.bmp, icon-settings.bmp,
         icon-recording.bmp, icon-playlists.bmp, icon-plugins.bmp, icon-system.bmp, icon-shortcuts.bmp
  Each is 32 x 32 pixels, 24-bit bitmap. Paint the see-through parts pure pink: red 255, green 0, blue 255.

USB PICTURE
  File:  wps/Desktop95/usb.bmp, 200 x 64 pixels, 24-bit bitmap, with the same pure pink for the see-through parts.

HIGHLIGHT COLOR
  Open wps/Desktop95.sbs in Notepad. Use Replace All to change {HL} to your color, for example C04000.
  Do the same in themes/Desktop95.cfg, which covers the few screens Rockbox draws itself.
  Use a six-digit web color without the #.

ICON NAMES
  Open wps/Desktop95.sbs in Notepad and find the line under "names under the icons".
  Change the word only, for example |Files| to |My Music|. Keep every | < > % and ; as it is.
  "Resume" shows when nothing is playing and "Playing" shows when something is.
  About 10 letters fit. Do not use the characters , ( ) % < > | ; # in a name.
  The names seen behind the CD Player window are in wps/Desktop95.wps, on the lines that start with %ac.
""")
if not SUF:
    z=os.path.join(HERE,NAME+"-theme.zip")
    with zipfile.ZipFile(z,"w",zipfile.ZIP_DEFLATED) as f:
        for r,_,fs in os.walk(RB):
            for x in fs: q=os.path.join(r,x); f.write(q,os.path.relpath(q,OUT))
    print(z,os.path.getsize(z),{l:tw(F,l) for _,l in ITEMS})
