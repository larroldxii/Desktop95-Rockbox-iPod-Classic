"""List view variations for Desktop95. usage: lists.py <rockbox source>  (run after theme/build.py). Each becomes a theme of its own in out/"""
import os,shutil,subprocess,sys,re
from PIL import Image,ImageDraw,ImageFont,BdfFontFile
SRC=sys.argv[1]; H=os.path.dirname(os.path.abspath(__file__)); LOOK=os.environ.get("D95_LOOK","95"); ROLES=("-roles" if os.environ.get("D95_ROLES") else "")+("" if LOOK=="95" else "-"+LOOK); THEME=os.path.join(H,"../../theme"); BASE=os.path.join(THEME,"out"+ROLES,".rockbox"); OUT=os.path.join(H,"out"+ROLES)
shutil.rmtree(OUT,ignore_errors=True); shutil.copytree(BASE,OUT)
code=open(os.path.join(THEME,"build.py")).read()
ns={"os":os}; exec(code[code.index("TEAL="):code.index("# fonts:")],ns); exec(code[code.index("SCREEN="):code.index("sbs=f")].replace("hl=HL","hl='000080'"),ns); exec(code[code.index("def raised"):code.index("# ---- icons, 32x32")],ns)
level,raised,sunken,bar,banner,caption,captitle,capbuttons,OLD=[ns[k] for k in("level","raised","sunken","bar","banner","caption","captitle","capbuttons","OLD")]; hx=ns["hx"]; FACE,LIGHT,HI,SHADE,INK,PAPER,T1=[ns[k] for k in("FACE","LIGHT","HI","SHADE","INK","PAPER","T1")]; G,WH,DK,BK,NAVY,LG,KEY=[ns[k] for k in("G","WH","DK","BK","NAVY","LG","KEY")]
FD=os.path.join(OUT,"fonts")
def font(n):
    b=os.path.join(SRC,"fonts",n+".bdf"); subprocess.run([os.path.join(SRC,"tools/convbdf"),"-f","-o",os.path.join(FD,n+".fnt"),b],check=True,stdout=subprocess.DEVNULL)
    with open(b,"rb") as f: BdfFontFile.BdfFontFile(f).save(os.path.join(H,"tmp"+ROLES))
    return ImageFont.load(os.path.join(H,"tmp"+ROLES+".pil"))
FB=font("14-Adobe-Helvetica-Bold"); font("16-Adobe-Helvetica-Bold"); font("18-Adobe-Helvetica"); font("16-Terminus"); BIG=font("18-Adobe-Helvetica-Bold")
# ---- 16x16 icons for rows
def small(k,light=False):
    im=Image.new("RGB",(16,16),KEY); d=ImageDraw.Draw(im)
    if k=="folder": d.polygon([(1,4),(2,3),(6,3),(7,4),(14,4),(14,13),(1,13)],fill=(255,224,96),outline=BK); d.line((2,5,13,5),fill=WH)
    ink,dot=(WH,(255,255,128)) if light else (INK,(0,0,192))
    if k=="note": d.line((6,2,6,11),fill=ink); d.line((12,2,12,10),fill=ink); d.rectangle((6,1,12,3),fill=ink); d.ellipse((2,10,6,13),fill=dot,outline=ink); d.ellipse((8,9,12,12),fill=dot,outline=ink)
    if k=="page": d.polygon([(3,1),(10,1),(13,4),(13,14),(3,14)],fill=WH,outline=BK); [d.line((5,y,11,y),fill=(0,0,192)) for y in(6,8,10,12)]
    if k=="plugin": d.rectangle((2,7,8,13),fill=(0,0,255),outline=BK); d.rectangle((8,7,14,13),fill=(224,0,0),outline=BK); d.rectangle((5,1,11,7),fill=(255,216,0),outline=BK)
    if k=="setting":
        d.rectangle((1,2,14,13),fill=G,outline=BK)
        for x,y in((4,8),(7,4),(11,7)): d.line((x,4,x,11),fill=DK); d.rectangle((x-1,y,x+1,y+2),fill=WH,outline=BK)
    return im
KIND=["folder","note","page","plugin","setting"]
mask=lambda i:Image.eval(Image.merge("RGB",[ch.point(lambda v,k=k:0 if v==k else 255) for ch,k in zip(i.split(),KEY)]).convert("L"),lambda v:255 if v else 0)
def pick(sel=False):
    m={0:"note",1:"folder",2:"page",4:"page",8:"setting",9:"plugin",10:"page",17:"setting",18:"setting",19:"folder",20:"folder"}
    f=lambda i:f"%xd({'S' if sel else 's'}-{m.get(i,'page')})"
    return "%?LI<"+"|".join(f(i) for i in range(1,32))+f"|{f(0)}>"
HL,NV="{{HL}}","{{NV}}"   # highlight, and the navy of the title bars; filled in by the editor, or below for a test build
META={}
INKH,FACEH,PAPERH=hx(INK),hx(FACE),hx(PAPER)
on=lambda bg,fg=INKH:f"%Vs(gradient)%Vg({bg},{bg},{fg})"
def grad(d,x0,y0,x1,y1):
    for x in range(x0,x1+1): t=(x-x0)/(x1-x0); d.line((x,y0,x,y1),fill=bar(t))
def theme(name,label,frame,holes,area,row,title,paper,fonts=(),extra="",more=None):
    """frame: full-screen picture (pink = see through). area: x,y,w,h of the list. paper: colour behind rows, None = wallpaper"""
    rowvps=rows(area[2],**row); small_icons=row.get("icon",True); fontlines="".join(f"%Fl({n},{f}.fnt)\n" for n,f in fonts); face={2:"15-Adobe-Helvetica",**dict(fonts)}
    tx,ty,tw_,th_=title["at"]; tb=title.get("bg"); titlevp=f"%Vl(t,{tx},{ty},{tw_},{th_},{title['f']})"+(f"\n{on(tb,title['fg'])}" if tb else f"%Vf({title['fg']})\n")+f"%s{'%ac' if title.get('mid') else ''}{title.get('pre','')}%?Lt<%Lt|{'  ' if not paper else ''}{ns['SCREEN']}>{title.get('post','').replace('>','%>')}\n"
    META[name]=m=dict(label=label,area=area,paper=paper and "%02X%02X%02X"%paper,row={**row,"font":face[row.get("f",2)]},title={**title,"font":face[title["f"]]},frame=[],fonts=[f for _,f in fonts],**(more or {}))
    d=os.path.join(OUT,"wps",name); shutil.copytree(os.path.join(BASE,"wps/Desktop95"),d)
    sv=lambda im,n: level(im).save(os.path.join(d,n+".bmp"),"BMP")
    L=D=""
    if frame:
        im=frame; ys=sorted({0,216}|{v for h in holes for v in(h[1],h[1]+h[3]) if 0<v<216}); n=0
        for a,b in zip(ys,ys[1:]):
            x=0; spans=[]
            for h in sorted(h for h in holes if h[1]<=a and h[1]+h[3]>=b):
                if h[0]>x: spans.append((x,h[0]))
                x=h[0]+h[2]
            if x<320: spans.append((x,320))
            for l,r in spans:
                c=im.crop((l,a,r,b)); bb=Image.eval(Image.merge("RGB",[Image.eval(ch,(lambda v,k=k:255 if v!=k else 0)) for ch,k in zip(c.split(),KEY)]).convert("L"),lambda v:255 if v else 0).getbbox()
                if not bb: continue
                n+=1; c=c.crop(bb); sv(c,f"list-{n:02d}"); m["frame"].append([f"list-{n:02d}",l+bb[0],a+bb[1]]); L+=f"%xl(list-{n:02d},list-{n:02d}.bmp,0,0)\n"; D+=f"%Vl(frame,{l+bb[0]},{a+bb[1]},{c.width},{c.height},-)\n%xd(list-{n:02d})\n"
    if small_icons:
        # Drawn on the row's own colour: Rockbox wipes an icon's place back to the wallpaper before it draws another one there.
        for k in KIND:
            for p,bg in(("s",paper or KEY),("S",tuple(bytes.fromhex("000080")))):
                i=small(k,p=="S" or not paper); o=Image.new("RGB",(16,16),bg); o.paste(i,(0,0),mask(i)); sv(o,("row-" if p=="s" else "sel-")+k); L+=f"%xl({p}-{k},{'row-' if p=='s' else 'sel-'}{k}.bmp,0,0)\n"
    ax,ay,aw,ah=area; row=row["h"]
    s=open(os.path.join(BASE,"wps/Desktop95.sbs")).read()
    s=s.replace("%xl(B,battery",fontlines+L+"%xl(B,battery").replace("000080",HL).replace("%VI(list)%Lb(row,320,15)%Vd(t)",f"%VI(list)%Lb(row,{aw},{row}){'%Vd(frame)' if frame else ''}%Vd(t)")
    ink={None:"FFFFFF",BK:GREY}.get(paper,INKH); back=ns["backdrop"](area,paper and "%02X%02X%02X"%paper,ink,22).replace("000080",HL)
    s=re.sub(r"%Vi\(list,.*\n",f"%Vi(list,{ax},{ay},{aw},{ah},2)%Vf({ink})\n",s); s=s[:s.index("# backdrop:")]+back+s[s.index("# end of backdrop\n")+18:]
    a=s.index("%Vl(row,0,0,320,15,2)"); b=s.index("# taskbar"); s=s[:a]+rowvps+D+titlevp+extra+s[b:]
    m["sbs"]=s; open(os.path.join(OUT,"wps",name+".sbs"),"w").write(s.replace(HL,"000080").replace(NV,"000080"))
    shutil.copy(os.path.join(BASE,"wps/Desktop95.wps"),os.path.join(OUT,"wps",name+".wps"))
    c=open(os.path.join(BASE,"themes/Desktop95.cfg")).read().replace("Desktop95.",name+"."); open(os.path.join(OUT,"themes",name+".cfg"),"w").write(c)
def new(): im=Image.new("RGB",(320,240),KEY); return im,ImageDraw.Draw(im)
def buttons(d,x,y):
    if capbuttons(d,x+50,y-2): return
    for i,k in enumerate("_ox"):
        bx=x+i*16+(2 if k=="x" else 0); raised(d,bx,y,bx+15,y+13)
        if k=="_": d.line((bx+4,y+10,bx+9,y+10),fill=INK); d.line((bx+4,y+9,bx+9,y+9),fill=INK)
        if k=="o": d.rectangle((bx+3,y+2,bx+11,y+10),outline=INK); d.line((bx+3,y+3,bx+11,y+3),fill=INK)
        if k=="x": [d.line((bx+4+j,y+3,bx+10+j,y+9),fill=INK) or d.line((bx+4+j,y+9,bx+10+j,y+3),fill=INK) for j in(0,1)]
def rows(w,h,x,ty,fg=INKH,bg=PAPERH,icon=True,f=2,th=15,sel="FFFFFF",hl=HL,ix=3):
    # a coloured strip over the whole row, the text on it, then the icon
    # (two strips, because one line of text is lower than the row)
    lh={2:15,3:th}[f]; c=lambda k:f"%Vs(gradient)%Vg({k},{k},{fg}) "
    pre="".join(f"%Vl(row,0,{y},{w},{lh},{f})%Vf({fg})\n%?Lc<{c(hl)}|{c(bg) if bg else ' '}>\n" for y in sorted({0,h-lh}))
    plain=on(bg,fg) if bg else f"%Vf({fg})"
    t=f"%Vl(row,{x},{ty},{w-x-3},{th},{f})%Vf({fg})\n%?Lc<{on(hl,sel)}%s%LT|{plain if bg else ''}%LT>\n"
    return pre+t+(f"%Vl(row,{ix},{(h-16)//2},16,16,-)\n%?Lc<{pick(True)}|{pick()}>\n" if icon else "")
B14=((3,"14-Adobe-Helvetica-Bold"),); GREY="C0C0C0"; WT="FFFFFF"
def window(icon=True,fill=PAPER):
    im,d=new(); raised(d,3,3,316,212); caption(d,6,6,313,23,200)
    if icon and not OLD: im.paste(small("folder"),(8,7),mask(small("folder")))
    buttons(d,263,8); sunken(d,6,26,313,209,fill); return im,d
BAR=dict(at=(28,8,172,14),f=3,fg=WT,bg=NV)
if OLD: BAR=dict(at=(60,8,200,14),f=3,fg=INKH if LOOK=="mac" else WT,bg=FACEH if LOOK=="mac" else NV,mid=True)
# Explorer: a window with small icons
im,d=window(); A=(8,28,304,180)
theme("explorer","Explorer",im,[BAR["at"],A],A,dict(h=18,x=24,ty=1),BAR,PAPER,B14)
# Start menu: banner on the left, taller rows
im,d=new(); raised(d,0,2,250,215)
for y in range(5,213): t=(y-5)/207; d.line((3,y,25,y),fill=banner(t))
ban=Image.new("L",(130,24),0); bd=ImageDraw.Draw(ban); bd.text((2,2),"iPod",fill=255,font=BIG); bd.text((2+int(BIG.getlength("iPod"))+3,2),"Classic",fill=170,font=BIG); ban=ban.rotate(90,expand=True); im.paste(Image.new("RGB",ban.size,WH),(3,80),ban)
d.line((29,25,246,25),fill=SHADE); d.line((29,26,246,26),fill=HI)
A=(27,29,221,184); T=dict(at=(32,7,212,15),f=3,fg=INKH,bg=FACEH)
theme("startmenu","Start Menu",im,[T["at"],A],A,dict(h=23,x=28,ty=4,bg=FACEH,ix=6),T,FACE,((3,"16-Adobe-Helvetica-Bold"),))
# Large print: big text and icons straight on the wallpaper
A=(0,34,320,182)
theme("largeprint","Large Print",None,[],A,dict(h=26,x=30,ty=4,fg=WT,bg=None,f=3,th=18,ix=7),dict(at=(7,8,306,20),f=4,fg=WT),None,((3,"18-Adobe-Helvetica"),(4,"18-Adobe-Helvetica-Bold")))
# Command prompt
im,d=window(False,BK); captitle(d,28,7,"Command Prompt",FB,6,313)
if not OLD: d.rectangle((9,8,22,20),fill=BK,outline=G); d.line((11,11,13,13),fill=WH); d.line((13,13,11,15),fill=WH); d.line((15,16,19,16),fill=WH)
A=(9,46,302,162); T=dict(at=(9,28,302,16),f=3,fg=GREY,bg="000000",pre="C:\\",post=">")
theme("prompt","Command Prompt",im,[T["at"],A],A,dict(h=18,x=18,ty=1,fg=GREY,bg="000000",icon=False,f=3,th=16,sel="000000",hl=GREY),T,BK,((3,"16-Terminus"),))
# Side panel: explorer list with what is playing beside it
im,d=window(); d.rectangle((8,28,101,207),fill=FACE); sunken(d,14,36,95,117,DK)
A=(103,28,209,180); SIDE=[(124,14,3,"%?mp<Stopped|%?it<%it|%fn>>","Low Tide"),(140,15,2,"%?mp< |%?ia<%ia| >>","Paper Lanterns"),(156,15,2,"%?mp< |%?id<%id| >>","Harbour Lights"),(186,15,2,"%?mp< |%pc / %pt>","0:02 / 3:37")]
theme("sidepanel","Side Panel",im,[BAR["at"],(16,38,78,78),A]+[(12,y,86,h) for y,h,*_ in SIDE],A,dict(h=18,x=24,ty=1),BAR,PAPER,B14,
 extra="%Vl(frame,16,38,78,78,-)\n%?C<%Cl(0,0,78,78,c,c)%Cd|%xd(disc)>\n"+"".join(f"%Vl(frame,12,{y},86,{h},{f})\n{on(FACEH)}{'%s' if 'pc' not in t else ''}%ac{t}\n" for y,h,f,t,_ in SIDE),
 more=dict(art=[16,38,78,78],side=[[12,y,86,"14-Adobe-Helvetica-Bold" if f==3 else "15-Adobe-Helvetica",e] for y,h,f,_,e in SIDE]))
D=os.path.join(OUT,"wps/sidepanel"); n=Image.new("RGB",(78,78),DK); exec(code[code.index("def cd(d"):code.index("def ic(k)")],ns); ns["cd"](ImageDraw.Draw(n),11,11,28); level(n).save(D+"/disc.bmp","BMP")
m=META["sidepanel"]; m["sbs"]=m["sbs"].replace("%xl(s-folder,","%xl(disc,disc.bmp,0,0)\n%xl(s-folder,",1); open(D+".sbs","w").write(m["sbs"].replace(HL,"000080").replace(NV,"000080"))
import json; json.dump(META,open(os.path.join(H,"lists"+ROLES+".json"),"w"),indent=1)
