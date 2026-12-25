"""CD Player variations for Desktop95. usage: players.py <rockbox source>  (run after theme/build.py). Each becomes a theme of its own in out/"""
import os,shutil,subprocess,sys,re,json
from PIL import Image,ImageDraw,ImageFont,BdfFontFile
SRC=sys.argv[1]; H=os.path.dirname(os.path.abspath(__file__)); LOOK=os.environ.get("D95_LOOK","95"); ROLES=("-roles" if os.environ.get("D95_ROLES") else "")+("" if LOOK=="95" else "-"+LOOK); THEME=os.path.join(H,"../../theme"); BASE=os.path.join(THEME,"out"+ROLES,".rockbox"); OUT=os.path.join(H,"out"+ROLES)
shutil.rmtree(OUT,ignore_errors=True); shutil.copytree(BASE,OUT)
code=open(os.path.join(THEME,"build.py")).read()
ns={"os":os,"Image":Image,"ImageDraw":ImageDraw}; exec(code[code.index("TEAL="):code.index("# fonts:")],ns); exec(code[code.index("def raised"):code.index("# (icon, label")],ns)
level,raised,sunken,thin,cd,ic,caption,captitle,capbuttons,OLD=[ns[k] for k in("level","raised","sunken","thin","cd","ic","caption","captitle","capbuttons","OLD")]; G,WH,DK,BK,NAVY,LG,KEY=[ns[k] for k in("G","WH","DK","BK","NAVY","LG","KEY")]
FD=os.path.join(OUT,"fonts")
def font(n):
    b=os.path.join(SRC,"fonts",n+".bdf"); subprocess.run([os.path.join(SRC,"tools/convbdf"),"-f","-o",os.path.join(FD,n+".fnt"),b],check=True,stdout=subprocess.DEVNULL)
    with open(b,"rb") as f: BdfFontFile.BdfFontFile(f).save(os.path.join(H,"tmp"+ROLES))
    return ImageFont.load(os.path.join(H,"tmp"+ROLES+".pil"))
F=font("15-Adobe-Helvetica"); FB=font("14-Adobe-Helvetica-Bold"); T16=font("16-Terminus")
for f in("16-Adobe-Helvetica-Bold","27-Adobe-Helvetica-Bold","16-Terminus-Bold"): font(f)
hx=ns["hx"]; FACE,LIGHT,HI,SHADE,INK,PAPER,DIM,ACC,TIME=[ns[k] for k in("FACE","LIGHT","HI","SHADE","INK","PAPER","DIM","ACC","TIME")]; INKH=hx(INK)
on=lambda bg,fg=INKH:f"%Vs(gradient)%Vg({bg},{bg},{fg})"
TITLE="%?it<%it|%fn>"; ARTIST="%?ia<%ia|%?iA<%iA|Unknown artist>>"; ALBUM="%?id<%id| >"
STATE="%?mp<%xd(Pa)|%xd(Pb)|%xd(Pc)|%xd(Pd)|%xd(Pe)>"; HEART="%?rr<%xd(Ha)|"+"|".join(["%xd(Hb)"]*10)+">"
SHUF="%?ps<%xd(Sb)|%xd(Sa)>"; REP="%?mm<%xd(Ra)|%xd(Rb)|%xd(Rc)|%xd(Rb)|%xd(Rb)>"
def mask(c,seen): return Image.eval(Image.merge("RGB",[Image.eval(ch,(lambda v,k=k:255 if v!=k else 0)) for ch,k in zip(c.split(),KEY)]).convert("L"),lambda v:255 if v else 0)
META={}
# What the live parts look like in the editor's preview: a playing song, worked out from the skin's own tags
DEMO={"it":"Low Tide","ia":"Paper Lanterns","id":"Harbour Lights","It":"Ferry Window","pc":"1:30","pt":"3:37","pr":"2:07","px":"41","fb":"128","fc":"MP3","pp":"1","pe":"4","bl":"89","s":""}
PICK={"mp":1,"mv(2)":1}
def demo(t):
    """returns [[align, text]...]"""
    def ev(t):
        o="";i=0
        while i<len(t):
            if t[i]!="%": o+=t[i]; i+=1; continue
            if t[i+1]=="?":
                j=t.index("<",i); tag=t[i+2:j]; n=0; k=j+1; parts=[""]
                while True:
                    c=t[k]
                    if c=="%" and t[k+1] in "<>|%": parts[-1]+=t[k:k+2]; k+=2; continue
                    if c==">" and n==0: break
                    n+=(c=="<")-(c==">")
                    if c=="|" and n==0: parts.append("")
                    else: parts[-1]+=c
                    k+=1
                o+=ev(parts[PICK.get(tag,0)]); i=k+1
            elif t[i+1] in "%<>|": o+=t[i+1]; i+=2
            elif t[i+1:i+3] in("ar","ac"): o+="\0"+t[i+2]; i+=3
            elif t[i+1:i+3] in DEMO: o+=DEMO[t[i+1:i+3]]; i+=3
            elif t[i+1]=="s": i+=2
            else: raise ValueError(t[i:])
        return o
    return [[x[0],x[1:]] for x in ("\0l"+ev(t)).split("\0")[1:] if x[1:].strip()]
FRAMES={STATE:["state",1,5],SHUF:["shuffle",0,2],REP:["repeat",0,3],HEART:["heart",0,2]}
class Skin:
    """frame: full-screen picture (pink = see through). Live parts are holes in it: Rockbox can repaint a picture over what lies on top."""
    def __init__(s,name,label,frame,fonts=(),bar=True):
        s.name,s.label,s.im,s.fonts,s.bar=name,label,frame,fonts,bar; s.holes=[]; s.live=""; s.load=""; s.head=""; s.m=META[name]=dict(label=label,bar=bar,fonts=[f for _,f in fonts],frame=[],show=[],texts=[],bars=[],fill=None); s.face={2:"15-Adobe-Helvetica",**dict(fonts)}
        s.d=os.path.join(OUT,"wps",name); shutil.copytree(os.path.join(BASE,"wps/Desktop95"),s.d)
    def save(s,im,n): level(im).save(os.path.join(s.d,n+".bmp"),"BMP")
    def pic(s,im,id,frames=0): s.save(im,id.lower() if len(id)>1 else "p-"+id.lower()); n=id.lower() if len(id)>1 else "p-"+id.lower(); s.load+=f"%xl({id},{n}.bmp,0,0{','+str(frames) if frames else ''})\n"
    def text(s,x,y,w,h,f,t,bg=None,fg=INKH):
        s.m["texts"].append([x,y,w,h,s.face[f],bg and bg.replace("000080","{{HL}}"),fg.replace("000080","{{HL}}"),demo(t)])
        if bg: s.holes.append((x,y,w,h))
        s.live+=f"%V({x},{y},{w},{h},{f}){'' if bg else f'%Vf({fg})'}\n{on(bg,fg) if bg else ''}{t}\n"
    def part(s,x,y,w,h,t):
        if t in FRAMES: s.m["show"].append([*FRAMES[t],x,y])
        s.holes.append((x,y,w,h)); s.live+=f"%V({x},{y},{w},{h},-)\n{t}\n"
    def art(s,x,y,w,h=None,bg=DK):
        h=h or w; s.holes.append((x,y,w,h)); n=Image.new("RGB",(w,h),bg); r=int(w*.36); cd(ImageDraw.Draw(n),w//2-r,h//2-r,r); s.pic(n,"noart2"); s.m["art"]=[x,y,w,h]; s.head+="%?C<%Vd(a)|%Vd(b)>\n"
        s.live+=f"%Vl(a,{x},{y},{w},{h},-)\n%dr(0,0,{w},{h},{hx(bg)})%Cl(0,0,{w},{h},c,c)%Cd\n%Vl(b,{x},{y},{w},{h},-)\n%xd(noart2)\n"
    def bar_(s,x,y,w,h,color,trough,blocks=0,tag="pb",id="f"):
        a=Image.new("RGB",(w,h),color); 
        if blocks:
            q=ImageDraw.Draw(a)
            for i in range(blocks-2,w,blocks): q.rectangle((i,0,i+1,h),fill=trough)
        s.pic(Image.new("RGB",(w,h),trough),id+"-back"); s.save(a,id+"-fill"); s.m["bars"].append([id+"-back",id+"-fill",x,y,.41]); s.m["fill"]=[id+"-fill",w,h,blocks] if color==NAVY else s.m["fill"]; s.part(x,y,w,h,f"%{tag}(0,0,{w},{h},{id}-fill.bmp,backdrop,{id}-back)")
    def done(s):
        w=open(os.path.join(BASE,"wps/Desktop95.wps")).read(); bottom=216 if s.bar else 240; L=D=""; n=0
        ys=sorted({0,bottom}|{v for h in s.holes for v in(h[1],h[1]+h[3]) if 0<v<bottom})
        for a,b in zip(ys,ys[1:]):
            x=0; spans=[]
            for h in sorted(h for h in s.holes if h[1]<=a and h[1]+h[3]>=b):
                if h[0]>x: spans.append((x,h[0]))
                x=max(x,h[0]+h[2])
            if x<320: spans.append((x,320))
            for l,r in spans:
                c=s.im.crop((l,a,r,b)); bb=mask(c,0).getbbox()
                if not bb: continue
                n+=1; c=c.crop(bb); s.save(c,f"player-{n:02d}"); s.m["frame"].append([f"player-{n:02d}",l+bb[0],a+bb[1]]); L+=f"%xl(player-{n:02d},player-{n:02d}.bmp,0,0)\n"; D+=f"%V({l+bb[0]},{a+bb[1]},{c.width},{c.height},-)\n%xd(player-{n:02d})\n"
        fl="%Fl(2,15-Adobe-Helvetica.fnt)\n"+"".join(f"%Fl({i},{f}.fnt)\n" for i,f in s.fonts)
        o=f"# Desktop 95 - CD Player ({s.label}), 320x240\n%wd\n%X(wallpaper.bmp)\n"+fl
        o+="".join(l+"\n" for l in w.split("\n") if re.match(r"%xl\((B|P|S|R|H|V|Y|playerbar-\d+),",l))+s.load+L+s.head+D
        if s.bar: a=w.index("%V(0,216,"); o+=w[a:w.index("# album art")]
        o+=s.live+(w[w.index("# taskbar\n"):] if s.bar else "")
        open(os.path.join(OUT,"wps",s.name+".wps"),"w").write(o); s.m["wps"]=o.replace("000080","{{HL}}")
        shutil.copy(os.path.join(BASE,"wps/Desktop95.sbs"),os.path.join(OUT,"wps",s.name+".sbs"))
        c=open(os.path.join(BASE,"themes/Desktop95.cfg")).read().replace("Desktop95.",s.name+"."); open(os.path.join(OUT,"themes",s.name+".cfg"),"w").write(c)
def new(): im=Image.new("RGB",(320,240),KEY); return im,ImageDraw.Draw(im)
def buttons(d,x,y):
    if capbuttons(d,x+50,y-2): return
    for i,k in enumerate("_ox"):
        bx=x+i*16+(2 if k=="x" else 0); raised(d,bx,y,bx+15,y+13)
        if k=="_": d.rectangle((bx+4,y+9,bx+9,y+10),fill=INK)
        if k=="o": d.rectangle((bx+3,y+2,bx+11,y+10),outline=INK); d.line((bx+3,y+3,bx+11,y+3),fill=INK)
        if k=="x":
            for j in(0,1): d.line((bx+4+j,y+3,bx+10+j,y+9),fill=INK); d.line((bx+4+j,y+9,bx+10+j,y+3),fill=INK)
def window(x0,y0,x1,y1,title):
    im,d=new(); raised(d,x0,y0,x1,y1)
    caption(d,x0+3,y0+3,x1-3,y0+20)
    if not OLD: cd(d,x0+6,y0+5,7)
    captitle(d,x0+25,y0+4,title,FB,x0+3,x1-3); buttons(d,x1-53,y0+5); return im,d
def tool(d,x,y,w=24,h=22): raised(d,x,y,x+w-1,y+h-1)
GREY=hx(FACE); BLUE=(0,0,192)
# Album: a medium cover with the song beside it
im,d=window(3,4,316,211,"CD Player"); s=Skin("album","Album",im,((3,"16-Adobe-Helvetica-Bold"),))
sunken(d,11,33,130,152,FACE); s.art(13,35,116)
s.text(142,35,166,16,3,"%s"+TITLE,GREY); s.text(142,55,166,15,2,"%s"+ARTIST,GREY); s.text(142,73,166,15,2,"%s"+ALBUM,GREY)
d.line((142,94,308,94),fill=SHADE); d.line((142,95,308,95),fill=HI)
s.text(142,102,166,15,2,"%s%?It<Next: %It|Last song>",GREY)
tool(d,142,130,75); s.part(170,135,20,11,STATE); s.part(222,130,24,22,SHUF); s.part(251,130,24,22,REP); tool(d,280,130,29); s.part(289,135,12,11,HEART)
sunken(d,11,164,308,181,PAPER); s.bar_(14,167,292,12,NAVY,PAPER,9)
s.text(11,187,140,15,2,"%pc",GREY); s.text(168,187,140,15,2,"%ar%pt",GREY); s.done()
# Rockbox measures the music before the volume is applied. So a bar's longest length follows the volume: %?pv picks one of these, from
# mute to 0 dB and louder. The second bar only wipes the rest; its blocks line up, because every length is a whole number of them.
def meter(t):
    back=f"backdrop,meter-back-{t.lower()}"; o=[f"%p{t}(0,0,280,12,nobar,{back})"]
    for i in range(20): w=7*max(1,round(40*i/19)); o.append(f"%p{t}(0,0,{w},12,image,meter,{back})"+(f"%p{t}({w},0,{280-w},12,nobar,{back})" if w<280 else ""))
    return "%?pv<"+"|".join(o+o[-1:])+">"
# Hi-Fi: a grey display field, big time in the highlight color, level meters
im,d=window(3,4,316,211,"Hi-Fi"); s=Skin("hifi","Hi-Fi",im,((3,"27-Adobe-Helvetica-Bold"),(4,"14-Adobe-Helvetica-Bold")))
sunken(d,10,29,309,122,FACE); s.art(14,33,86)
s.text(108,33,110,27,3,"%pc",GREY,hx(TIME)); s.text(222,34,82,15,2,"%ar%?mp<Stopped|Playing|Paused|Forward|Rewind>",GREY); s.text(222,50,82,15,2,"%ar%pp of %pe",GREY,hx(DIM))
s.text(108,67,196,14,4,"%s"+TITLE,GREY); s.text(108,84,196,15,2,"%s"+ARTIST,GREY); s.text(108,102,196,15,2,"%?fb<%fb kbps| >  %fc",GREY,hx(DIM))
for i,(t,y) in enumerate((("L",131),("R",149))):
    d.text((13,y-2),t,font=FB,fill=INK); sunken(d,26,y-3,309,y+12,PAPER)
    m=Image.new("RGB",(280,12),PAPER); back=Image.new("RGB",(280,12),PAPER); q=ImageDraw.Draw(m); r=ImageDraw.Draw(back)
    for x in range(1,280,7):
        c=(0,192,0) if x<92 else (248,160,0) if x<190 else (240,32,0); q.rectangle((x,1,x+4,10),fill=c); r.rectangle((x,1,x+4,10),fill=LIGHT)
    s.pic(back,f"meter-back-{t.lower()}"); i or s.pic(m,"meter"); s.part(28,y-1,280,12,meter(t)); s.m["bars"].append([f"meter-back-{t.lower()}","meter",28,y-1,(.88-.12*i)*.74])
tool(d,10,176,45); s.part(23,181,20,11,STATE); s.part(58,176,24,22,SHUF); s.part(84,176,24,22,REP); tool(d,110,176,23); s.part(116,181,12,11,HEART)
sunken(d,140,178,309,195,PAPER); s.bar_(143,181,164,12,NAVY,PAPER,9); s.done()
# File Copy: sheets of music fly from the cover to the loudspeaker
im,d=window(3,4,316,211,"Playing..."); s=Skin("filecopy","File Copy",im,((3,"16-Adobe-Helvetica-Bold"),))
sunken(d,11,33,86,108,FACE); s.art(13,35,72)
spk=ic("Playing"); lone=spk.copy(); ImageDraw.Draw(lone).rectangle((22,0,31,31),fill=KEY); lone=lone.resize((64,64),0)
sheet=Image.new("RGB",(20,24),KEY); q=ImageDraw.Draw(sheet); q.polygon([(0,0),(13,0),(19,6),(19,23),(0,23)],fill=WH,outline=BK); q.line((13,0,13,6,19,6),fill=BK)
q.line((8,9,8,17),fill=BLUE); q.rectangle((8,9,14,10),fill=BLUE); q.line((14,9,14,16),fill=BLUE); q.rectangle((5,17,8,19),fill=BLUE); q.rectangle((11,16,14,18),fill=BLUE)
N=6; FW,FH=218,76; fly=Image.new("RGB",(FW,FH*N),FACE)
for i in range(N):
    fr=Image.new("RGB",(FW,FH),FACE)
    for k in range(3):
        t=(k+i/N)/3; x=int(2+t*142); y=int(46-4*42*t*(1-t)); fr.paste(sheet,(x,y),mask(sheet,0))
    fr.paste(lone,(140,6),mask(lone,0)); q=ImageDraw.Draw(fr)
    for j in range(1+i//2):                              # sound waves, one more every other frame
        r=8+7*j; q.arc((184-r,44-r,184+r,44+r),-48,48,fill=ACC,width=2)
    fly.paste(fr,(0,FH*i))
s.pic(fly,"F",N); s.m["show"].append(["p-f",3,N,90,33]); s.part(90,33,FW,FH,";".join(f"%t(0.2)%?mp<%xd(Fa)|%xd(F{c})|%xd(Fa)|%xd(F{c})|%xd(F{c})>" for c in "abcdef"))
s.text(12,115,296,16,3,"%s"+TITLE,GREY); s.text(12,133,296,15,2,"%s"+ARTIST,GREY); s.text(12,150,296,15,2,"%sFrom '%?id<%id|iPod>' to 'Headphones'",GREY)
sunken(d,11,169,233,186,PAPER); s.bar_(14,172,217,12,NAVY,PAPER,9)
raised(d,241,167,308,188); s.text(246,170,58,15,2,"%ac%?mp<Play|Pause|Play|Pause|Pause>",GREY)
s.text(12,191,150,15,2,"%pr remaining",GREY); s.text(163,191,70,15,2,"%ar%px%%",GREY); s.done()
# Desktop: straight on the wallpaper, the song named like a selected icon
im,d=new(); s=Skin("desktop","Desktop",im,((3,"16-Adobe-Helvetica-Bold"),))
for y in range(24,168):
    for x in range(20,166):
        if (x+y)%2 and (x>159 or y>161): d.point((x,y),fill=BK)          # dithered shadow
raised(d,14,18,159,161+2); sunken(d,17,21,156,160,FACE); s.art(19,23,136)
s.text(174,20,136,16,3,"%s"+TITLE,"000080","FFFFFF"); s.text(174,42,136,15,2,"%s"+ARTIST,None,"FFFFFF"); s.text(174,60,136,15,2,"%s"+ALBUM,None,"FFFFFF")
tool(d,174,84,52); s.part(191,89,20,11,STATE); s.part(229,84,24,22,SHUF); s.part(256,84,24,22,REP); tool(d,283,84,27); s.part(291,89,12,11,HEART)
sh=ic("Playlists"); im.paste(sh,(174,122),mask(sh,0))
s.text(212,122,98,15,2,"%?It<Next:|Last song>",None,"FFFFFF"); s.text(212,139,98,15,2,"%s%?It<%It| >",None,"FFFFFF")
raised(d,8,176,311,207); s.text(14,184,40,15,2,"%ac%pc",GREY); s.text(265,184,40,15,2,"%ac%pt",GREY)
sunken(d,57,183,262,200,PAPER); s.bar_(60,186,200,12,NAVY,PAPER,9); s.done()
# Fatal Tune: the crash message, on the wallpaper with the cover
im,d=new(); s=Skin("fataltune","Fatal Tune",im,((3,"16-Terminus"),(4,"16-Terminus-Bold")),False); W="FFFFFF"
d.rectangle((100,9,219,26),fill=G); d.text((108,10),"iPod Classic",font=T16,fill=NAVY)
raised(d,14,38,131,155); sunken(d,16,40,129,153,FACE); s.art(18,42,110)
def line(x,y,t,f=3): s.text(x,y,306-x,16,f,t,None,W)
line(142,40,"A fatal tune has"); line(142,56,"occurred in"); line(142,80,"%s"+TITLE,4); line(142,98,"%sby "+ARTIST); line(142,116,"%son %?id<%id|this iPod>"); line(142,138,"%?It<Next:| >%s %It")
line(14,163,"* %?mp<Nothing is playing.|Press Play to pause it.|Press Play to resume it.|Skipping forward.|Skipping back.>")
line(14,179,"* Press Menu. No music will be lost.")
sunken(d,14,200,305,214,PAPER); s.bar_(17,203,286,9,NAVY,PAPER,9)
s.text(14,219,292,16,3,"%pc / %pt   %?mv(2)<Volume %pv dB|Song %pp of %pe>%ar%bl%%",None,W); s.done()
exec(open(os.path.join(H,"amp.py")).read())
for x in(".pil",".pbm"): os.remove(os.path.join(H,"tmp"+ROLES+x))
json.dump(META,open(os.path.join(H,"players"+ROLES+".json"),"w"),indent=1)
