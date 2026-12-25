# Three dark, compact players with a dancing spectrum, drawn from scratch. players.py runs this file with its own names in place.
# They look the same in every look and color scheme: only the monochrome slider changes them.
import random
DEMO.update(fk="44.1",cH="21",cM="23")
# the time in digits like an old alarm clock: a font of our own
SEG={"0":"abcdef","1":"bc","2":"abged","3":"abgcd","4":"fgbc","5":"afgcd","6":"afgedc","7":"abc","8":"abcdefg","9":"abcdfg","-":"g"}
def digit(ch,w,h,t):
    im=Image.new("1",(w,h)); d=ImageDraw.Draw(im); m=h//2
    def bar(x0,y0,x1,y1,hor):
        for i in range(t):
            k=abs(i-(t-1)/2)+.5; k=int(k)
            if hor: d.line((x0+1+k,y0+i,x1-1-k,y0+i),fill=1)
            else: d.line((x0+i,y0+1+k,x0+i,y1-1-k),fill=1)
    for s in SEG.get(ch,""):
        if s=="a": bar(0,0,w-1,0,1)
        if s=="g": bar(0,m-t//2,w-1,0,1)
        if s=="d": bar(0,h-t,w-1,0,1)
        if s=="f": bar(0,0,0,m,0)
        if s=="b": bar(w-t,0,0,m,0)
        if s=="e": bar(0,m,0,h-1,0)
        if s=="c": bar(w-t,m,0,h-1,0)
    if ch==":":
        for y in(h//3-t//2,2*h//3-t//2): d.rectangle((1,y,t,y+t-1),fill=1)
    return im
def led(name,w,h,t):
    o=f"STARTFONT 2.1\nFONT -{name}-\nSIZE {h} 75 75\nFONTBOUNDINGBOX {w+3} {h} 0 0\nSTARTPROPERTIES 3\nFONT_ASCENT {h}\nFONT_DESCENT 0\nDEFAULT_CHAR 32\nENDPROPERTIES\nCHARS 13\n"
    for c in " -0123456789:":
        cw=t+2 if c==":" else w; im=digit(c,cw,h,t); o+=f"STARTCHAR c{ord(c)}\nENCODING {ord(c)}\nSWIDTH 500 0\nDWIDTH {cw+3} 0\nBBX {cw} {h} 0 0\nBITMAP\n"
        nb=(cw+7)//8
        for y in range(h): o+="%0*X\n"%(nb*2,sum(1<<(nb*8-1-x) for x in range(cw) if im.getpixel((x,y))))
        o+="ENDCHAR\n"
    p=os.path.join(OUT,name+".bdf"); open(p,"w").write(o+"ENDFONT\n"); subprocess.run([os.path.join(SRC,"tools/convbdf"),"-f","-o",os.path.join(FD,name+".fnt"),p],check=True,stdout=subprocess.DEVNULL)
led("26-Led",13,26,3); led("40-Led",21,40,5)
SCR=(8,12,10); LIME=(40,232,72); DIMG=(20,72,36); AMBER=(255,184,40); TXT="28E848"
mixc=lambda a,b,t:tuple(round(x+(y-x)*t) for x,y in zip(a,b))
TOP,BOT=(74,78,104),(38,40,58)
def panel(d,x0,y0,x1,y1):
    for y in range(y0,y1+1): d.line((x0,y,x1,y),fill=mixc(TOP,BOT,(y-y0)/(y1-y0)))
    d.line((x0,y1,x0,y0,x1,y0),fill=(136,142,172)); d.line((x0,y1,x1,y1,x1,y0),fill=(12,12,20)); d.line((x0+1,y1-1,x1-1,y1-1,x1-1,y0+1),fill=(26,28,42))
def head(d,x0,y0,x1,t):
    w=round(FB.getlength(t)); m=(x0+x1-w)//2
    d.rectangle((x0+2,y0+2,x1-2,y0+15),fill=(28,30,46))
    for y in(y0+6,y0+8,y0+10): d.line((x0+7,y,m-7,y),fill=AMBER if y!=y0+8 else (150,104,24)); d.line((m+w+6,y,x1-7,y),fill=AMBER if y!=y0+8 else (150,104,24))
    d.text((m,y0+2),t,font=FB,fill=(232,236,248))
def screen(d,x0,y0,x1,y1):
    d.rectangle((x0,y0,x1,y1),fill=SCR); d.line((x0-1,y1+1,x0-1,y0-1,x1+1,y0-1),fill=(12,12,20)); d.line((x0-1,y1+1,x1+1,y1+1,x1+1,y0-1),fill=(120,126,156))
def key(d,x,y,w,h):
    for i in range(h): d.line((x,y+i,x+w-1,y+i),fill=mixc((190,194,210),(112,116,138),i/h))
    d.line((x,y+h-1,x,y,x+w-1,y),fill=(236,240,250)); d.line((x,y+h-1,x+w-1,y+h-1,x+w-1,y),fill=(12,12,20))
def glyph(d,k,x,y,c=(16,18,30)):
    tri=lambda x,s=1:d.polygon([(x,y),(x,y+8),(x+4*s,y+4)],fill=c)
    if k=="prev": d.rectangle((x,y,x+1,y+8),fill=c); tri(x+6,-1); tri(x+11,-1)
    if k=="next": tri(x); tri(x+5); d.rectangle((x+10,y,x+11,y+8),fill=c)
    if k=="play": d.polygon([(x+2,y),(x+2,y+8),(x+9,y+4)],fill=c)
    if k=="pause": d.rectangle((x+1,y,x+3,y+8),fill=c); d.rectangle((x+7,y,x+9,y+8),fill=c)
    if k=="stop": d.rectangle((x+2,y,x+10,y+8),fill=c)
def keys(s,d,x,y,w=26,h=20):
    for i,k in enumerate(("prev","play","pause","stop","next")):
        key(d,x+i*(w+2),y,w,h); glyph(d,k,x+i*(w+2)+(w-12)//2,y+(h-9)//2)
def heat(y,h): t=1-y/h; return (240,56,24) if t>.86 else mixc((248,200,32),(240,120,24),(t-.58)/.28) if t>.58 else mixc((24,176,56),(200,224,48),t/.58)
def spectrum(s,d,x,y,n,bw,gap,h,seed=95):
    """bars that all follow the loudness of their side, each with a height of its own that changes five times a second"""
    # Rockbox wipes the line of text that carries the bars. Empty lines before it push it out of the viewport, and the bars stay.
    W_=n*(bw+gap)-gap; back=Image.new("RGB",(bw+gap,h),SCR); b=back.copy(); q=ImageDraw.Draw(b)   # with the gap in the picture, no wallpaper shows between the bars
    for i in range(h): q.line((0,i,bw-1,i),fill=SCR if i%3==2 else heat(i,h))
    s.pic(back,"specback"); s.pic(b,"spec"); r=random.Random(seed); fr=[]; ks=[]
    for f in range(5):
        o=""; ks.append([])
        for i in range(n):
            base=1.1-.5*(i/(n-1))**1.5; k=max(4,min(h,round(h*base*(.6+.4*r.random())))); k-=k%3; ks[-1].append(k)
            o+=f"%p{'L' if i%2==0 else 'R'}({i*(bw+gap)},{h-k},{bw+gap},{k},image,spec{k},vertical,backdrop,specback)"+(f"%p{'L' if i%2==0 else 'R'}({i*(bw+gap)},0,{bw+gap},{h-k},nobar,vertical,backdrop,specback)" if k<h else "")
            if f"spec{k}," not in s.load: s.pic(b.crop((0,h-k,bw+gap,h)),f"spec{k}")
        fr.append("%t(0.2)"+o)
    s.part(x,y,W_+gap,h,"\n"*(h//15+1)+";".join(fr)); s.m["spec"]=[x,y,bw,gap,h,ks]
def slide(s,x,y,w,h,tag,id,c,at):
    back=Image.new("RGB",(w,h),(14,16,24)); q=ImageDraw.Draw(back); q.line((0,h-1,w,h-1),fill=(96,100,128)); a=back.copy(); ImageDraw.Draw(a).rectangle((1,2,w,h-3),fill=c)
    t=Image.new("RGB",(18,h)); key(ImageDraw.Draw(t),0,0,18,h); q=ImageDraw.Draw(t); q.line((8,2,8,h-3),fill=(40,42,60)); q.line((10,2,10,h-3),fill=(40,42,60))
    s.pic(back,id+"-back"); s.pic(t,id+"-thumb"); s.save(a,id+"-fill"); s.m["bars"].append([id+"-back",id+"-fill",x,y,at,id+"-thumb"]); s.part(x,y,w,h,f"%{tag}(0,0,{w},{h},{id}-fill.bmp,slider,{id}-thumb,backdrop,{id}-back)")
S_=hx(SCR); led_=lambda s,x,y,w,h,f,t,fg=TXT:s.text(x,y,w,h,f,t,S_,fg)
FT=((3,"26-Led"),(4,"14-Adobe-Helvetica-Bold"))
def readout(s,d,y): # the display: time and spectrum, song, kbps and kHz, volume
    screen(d,12,y,117,y+61); led_(s,18,y+4,94,26,3,"%ar%pc"); spectrum(s,d,18,y+33,20,4,1,27)
    screen(d,126,y,307,y+17); led_(s,130,y+1,174,15,2,"%s"+ARTIST+" - "+TITLE); LT=(200,206,226)
    screen(d,126,y+23,158,y+38); led_(s,128,y+23,28,15,2,"%ar%fb"); d.text((162,y+23),"kbps",font=F,fill=LT)
    screen(d,200,y+23,224,y+38); led_(s,202,y+23,21,15,2,"%ar%fk"); d.text((228,y+23),"kHz",font=F,fill=LT); screen(d,264,y+23,307,y+38); led_(s,266,y+23,40,15,2,"%ac%fc")
    d.text((126,y+46),"Vol",font=F,fill=LT); slide(s,150,y+48,157,12,"pv","ampvol",(40,150,62),.74)
def tail(s,d,y,dy=26): # the place in the song, and the keys
    slide(s,12,y,296,12,"pb","amppos",(70,76,110),.41); y+=dy-8; keys(s,d,12,y); INK_=(16,18,30)
    key(d,158,y,73,20); d.text((177,y+3),"Shuffle",font=F,fill=INK_); key(d,235,y,73,20); d.text((254,y+3),"Repeat",font=F,fill=INK_)
    im=Image.new("RGB",(6,14),(60,66,60)); ImageDraw.Draw(im).rectangle((0,7,5,13),fill=LIME); s.pic(im,"J",2); s.m["show"]+=[["p-j",0,2,x,y+7] for x in(165,242)]
    s.part(165,y+7,6,7,"%?ps<%xd(Jb)|%xd(Ja)>"); s.part(242,y+7,6,7,"%?mm<%xd(Ja)|%xd(Jb)|%xd(Jb)|%xd(Jb)|%xd(Jb)>")
def foot(s,d,y):
    c=hx((24,160,56)); screen(d,12,y,307,y+16); led_(s,17,y+1,120,15,2,"Song %pp of %pe",c); led_(s,150,y+1,152,15,2,"%ar%?mv(2)<Volume %pv dB|%bl%%    %?cc<%cH:%cM| >>",c)
# 1: the player, and under it the songs that come next
im,d=new(); s=Skin("amplist","Amp Playlist",im,FT,bar=False)
panel(d,4,2,315,126); head(d,4,2,315,"Desktop 95 Amp"); readout(s,d,21); tail(s,d,87,23)
panel(d,4,128,315,237); head(d,4,128,315,"Playlist"); screen(d,12,147,307,211)
s.live+=f"%V(17,149,286,60,2)\n%dr(0,0,286,60,{S_})%Vp(0,{on(S_,TXT)}%s%pp. %?it<%it|%fn>%ar%pt)\n"; s.holes.append((17,149,286,60))
s.m["texts"]+=[[17,149+i*15,286,15,s.face[2],S_,TXT,[["l",f"{i+1}. {n}"],["r",t]]] for i,(n,t) in enumerate((("Low Tide","3:37"),("Ferry Window","4:02"),("Breakwater","2:58"),("Lamplight","3:21")))]
foot(s,d,216); s.done()
# 2: the player with a cover beside it
im,d=new(); s=Skin("ampcover","Amp Cover",im,FT,bar=False)
panel(d,4,2,315,126); head(d,4,2,315,"Desktop 95 Amp"); readout(s,d,21); tail(s,d,87,23)
panel(d,4,128,315,237); head(d,4,128,315,"Now playing"); screen(d,12,147,97,232); s.art(13,148,84,bg=SCR); screen(d,106,147,307,211)
for i,(f,t,c) in enumerate(((4,"%s"+TITLE,"FFFFFF"),(2,"%s"+ARTIST,TXT),(2,"%s"+ALBUM,TXT),(2,"%s%?It<Next: %It|Last song>",hx((24,160,56))))): led_(s,112,149+i*15,190,14 if f==4 else 15,f,t,c)
c=hx((24,160,56)); screen(d,106,216,307,232); led_(s,112,217,60,15,2,"%pp of %pe",c); led_(s,172,217,130,15,2,"%ar%?mv(2)<Volume %pv dB|%bl%%    %?cc<%cH:%cM| >>",c); s.done()
# 3: one large player with a wide spectrum
im,d=new(); s=Skin("ampwide","Amp Large",im,((3,"40-Led"),(4,"14-Adobe-Helvetica-Bold")),bar=False)
panel(d,4,2,315,237); head(d,4,2,315,"Desktop 95 Amp"); screen(d,12,22,307,150); led_(s,16,29,136,40,3,"%ar%pc")
led_(s,164,27,138,14,4,"%s"+TITLE,"FFFFFF"); led_(s,164,43,138,15,2,"%s"+ARTIST); led_(s,164,59,138,15,2,"%fb kbps  %fk kHz",hx((24,160,56))); spectrum(s,d,18,79,36,7,1,69)
d.text((12,157),"Vol",font=F,fill=(200,206,226)); slide(s,38,159,269,12,"pv","ampvol",(40,150,62),.74); tail(s,d,176,25); foot(s,d,218); s.done()
