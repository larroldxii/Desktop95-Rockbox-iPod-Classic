"""Lock screens for Desktop95, shown while the iPod's hold switch is on. usage: locks.py <rockbox source>  (run after theme/build.py, with
D95_ROLES=1 for the editor). Writes the pictures to out/ and what the editor needs to locks.json."""
import os,sys,re,json,shutil
from PIL import Image,ImageDraw
H=os.path.dirname(os.path.abspath(__file__)); PLAYERS=os.path.join(H,"../players/players.py")
# The CD Player styles already know how to cut a picture around live text, so the lock screens are made the same way.
code=open(PLAYERS).read(); __file__=PLAYERS; exec(code[:code.index("# Album:")].replace("H=os.path.dirname(os.path.abspath(__file__))","H="+repr(H)))
FD=os.path.join(OUT,"fonts"); BIG="35-Adobe-Helvetica-Bold"; font(BIG)
CLOCK="%?cc<%?St(time format)<%cH:%cM|%cl:%cM>|Locked>"; DATE="%?cc<%ca %cb %ce| >"
SONG="%?mp<Nothing is playing|%?it<%it|%fn>|%?it<%it|%fn>|%?it<%it|%fn>|%?it<%it|%fn>>"
SHOWN={CLOCK:"21:23",DATE:"Fri Dec 25",SONG:"Low Tide"}
def demo(t): # what the preview shows for a line of live text
    at="c" if t.startswith("%ac") else "l"; return [[at,SHOWN.get(t.replace("%ac","").replace("%s",""),t.replace("%ac",""))]]
def padlock(d,x,y): # 32x32
    d.arc((x+8,y+1,x+23,y+20),180,0,fill=BK,width=5); d.arc((x+9,y+2,x+22,y+20),180,0,fill=LG,width=3)
    for l in(x+8,x+19): d.rectangle((l,y+10,l+4,y+15),fill=BK); d.rectangle((l+1,y+10,l+3,y+15),fill=LG)
    d.rectangle((x+4,y+14,x+27,y+30),fill=(255,216,64),outline=BK); d.line((x+5,y+15,x+26,y+15),fill=(255,255,176)); d.line((x+5,y+15,x+5,y+29),fill=(255,255,176)); d.line((x+6,y+29,x+26,y+29),fill=OL_); d.line((x+26,y+16,x+26,y+29),fill=OL_)
    d.ellipse((x+13,y+18,x+18,y+23),fill=BK); d.rectangle((x+15,y+22,x+16,y+27),fill=BK)
OL_=(160,128,0)
def dialog(x0,y0,x1,y1,title): # a window with a small padlock in its title bar
    im,d=new(); raised(d,x0,y0,x1,y1)
    for x in range(x0+3,x1-2): t=(x-x0-3)/(x1-x0-6); d.line((x,y0+3,x,y0+20),fill=ns['bar'](t))
    d.arc((x0+9,y0+5,x0+16,y0+14),180,0,fill=WH,width=2); d.rectangle((x0+8,y0+10,x0+17,y0+17),fill=(255,216,64),outline=BK); d.line((x0+12,y0+13,x0+12,y0+14),fill=BK); d.line((x0+13,y0+13,x0+13,y0+14),fill=BK)
    d.text((x0+25,y0+4),title,font=FB,fill=WH); return im,d
# Window: a message with the song that is playing
im,d=dialog(34,44,285,177,"iPod Locked"); s=Skin("window","Window",im,bar=False); padlock(d,48,76)
d.text((94,74),"This iPod is locked.",font=F,fill=INK); d.text((94,91),"Slide the hold switch to unlock it.",font=F,fill=INK)
sunken(d,44,121,275,143); s.text(50,125,219,15,2,"%s"+SONG,hx(PAPER))
d.line((44,150,275,150),fill=SHADE); d.line((44,151,275,151),fill=HI); s.text(44,156,120,15,2,DATE,GREY); s.text(196,156,80,15,2,"%ac"+CLOCK,GREY); thin(d,195,154,276,172); s.done()
# Clock: the time in large digits
im,d=dialog(34,34,285,187,"Date/Time"); s=Skin("clock","Clock",im,((9,BIG),),bar=False)
sunken(d,44,62,275,113); s.text(50,70,219,35,9,"%ac"+CLOCK,hx(PAPER)); s.text(50,120,219,15,2,"%ac"+DATE,GREY)
d.line((44,142,275,142),fill=SHADE); d.line((44,143,275,143),fill=HI); padlock(d,48,149); d.text((92,150),"iPod locked. Slide the",font=F,fill=INK); d.text((92,166),"hold switch to unlock it.",font=F,fill=INK); s.done()
# Screen Saver: the time on black, in a new place every ten seconds
im,d=new(); s=Skin("saver","Screen Saver",im,((9,BIG),),bar=False)
import random; random.seed(95)
stars="".join(f"%dr({random.randrange(4,314)},{y+random.randrange(0,5)},{z},{z},{random.choice(('FFFFFF','C0C0C0','808080'))})" for y in(2,47,92,137,182) for z in(1,2,1,2,1,1))
s.live="%V(0,0,320,240,-)\n%dr(0,0,320,240,000000)"+stars+"\n"
at=[("c",1),("l",3),("r",0),("c",4),("r",2),("l",1)]   # one for each ten seconds: side and row
for r in range(5):
    t=" "
    for i,(a,row) in reversed(list(enumerate(at))):
        if row==r: t=f"%?and(%if(%cS, >=, {i*10}), %if(%cS, <, {i*10+10}))<%a{a}{CLOCK}|{t}>"
    s.live+=f"%V(20,{9+45*r},280,35,9)%Vf(FFFFFF)\n{on('000000','FFFFFF')}{t}\n"
s.m["texts"].append([20,54,280,35,BIG,None,"DDDDDD",[["c","21:23"]]])
s.text(0,222,320,15,2,"%acLocked. Slide the hold switch to unlock.","000000","A0A0A0"); s.m["black"]=True; s.done()
os.remove(os.path.join(FD,"14-Adobe-Helvetica-Bold.fnt")) if os.path.exists(os.path.join(FD,"14-Adobe-Helvetica-Bold.fnt")) else 0
# What goes into a theme: the pictures, how to load them, and the viewports, all shown and hidden together under one name.
for n,m in META.items():
    w=m.pop("wps"); i=re.search(r"^%V",w,re.M).start(); D=os.path.join(OUT,"wps",n)
    fix=lambda t:t.replace("player-","lock-")
    m["load"]=fix("".join(l+"\n" for l in w[:i].split("\n") if re.match(r"%(xl\(player-|Fl\(9)",l))); m["skin"]=fix((("" if m.get("black") else "%V(0,0,320,240,-)\n")+w[i:]).replace("%V(","%Vl(lock,").rstrip("\n")+"\n")
    m["frame"]=[[fix(k),x,y] for k,x,y in m["frame"]]
    for f in os.listdir(D): os.rename(os.path.join(D,f),os.path.join(D,fix(f))) if f.startswith("player-") else os.remove(os.path.join(D,f))
json.dump(META,open(os.path.join(H,"locks"+ROLES+".json"),"w"),indent=1); print({k:len(m["frame"]) for k,m in META.items()})
