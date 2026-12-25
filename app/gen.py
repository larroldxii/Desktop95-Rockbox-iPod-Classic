"""Turns the Desktop95 theme build into the template the app edits. The theme, lists and players must have been built with D95_ROLES=1,
which gives every part a color scheme can change a stand-in color. usage: gen.py <theme out-roles/.rockbox> <rockbox source> <lists folder> <players folder> <startup folder> <packs folder> <locks folder>"""
import sys,os,re,json,base64,subprocess,tempfile
rb,src,lists,players,startup,packs,locks=sys.argv[1:8]; NAME="Desktop95"
rd=lambda p:open(os.path.join(rb,p),encoding="utf-8").read()
names=["Files","Database","Resume","Playing","Settings","Recording","Playlists","Plugins","System","Shortcuts","FM Radio"]
PARTS="FACE LIGHT HI SHADE EDGE INK PAPER DIM T1 ACC TIME OFF".split()   # in the order of PARTS in theme/build.py
def parts(t):
    for i,k in enumerate(PARTS): t=t.replace("CA%02X00"%(i+1),"{{%s}}"%k)
    return t
def token(t):
    t=parts(t)
    for i,n in enumerate(names):
        t=re.sub(rf"(?<=[|<]){n}(?=[|>])",f"{{{{N{i}}}}}",t); t=t.replace(f"%ac{n}\n",f"%ac{{{{N{i}}}}}\n")
    return t.replace("000080","{{HL}}")
sbs=token(rd("wps/Desktop95.sbs")); wps=token(rd("wps/Desktop95.wps"))
for i in range(11): assert f"{{{{N{i}}}}}" in sbs,i
cfg=rd("themes/Desktop95.cfg").replace("000080","{{HL}}").replace(NAME,"{{ID}}").replace("# Desktop 95 theme","# {{ID}} - Desktop 95 theme")
assert NAME not in sbs+wps
b64=lambda p:base64.b64encode(open(os.path.join(rb,p),"rb").read()).decode()
img={f[:-4]:b64(f"wps/{NAME}/{f}") for f in sorted(os.listdir(os.path.join(rb,"wps",NAME))) if f!="usb.bmp"}
usb={k:b64(f"../usb/{k}.bmp") for k in("plug","pc","songs","drive")}
extra={f"fonts/{f}":b64(f"fonts/{f}") for f in os.listdir(os.path.join(rb,"fonts"))}
extra["docs/Desktop95-font-notice.txt"]=b64("docs/Desktop95-font-notice.txt")
# bitmap font for the preview: per glyph [advance, w, h, xoff, yoff, hex rows]
def bdf(name,last):
    g={}; cur=None; asc=0; bits=None
    for l in open(os.path.join(src,"fonts",name+".bdf"),errors="replace"):
        p=l.split()
        if not p: continue
        if p[0]=="FONT_ASCENT": asc=int(p[1])
        elif p[0]=="ENCODING": cur=int(p[1]); bits=None
        elif p[0]=="DWIDTH": adv=int(p[1])
        elif p[0]=="BBX": bbx=list(map(int,p[1:5]))
        elif p[0]=="BITMAP": bits=[]
        elif p[0]=="ENDCHAR":
            if 32<=cur<=last: g[cur]=[adv,*bbx,"".join(bits)]
            bits=None
        elif bits is not None: bits.append(p[0])
    return {"ascent":asc,"glyphs":g}
# list styles: each has its own .sbs, pictures and fonts, and a description the preview draws from
styles=json.loads(parts(open(os.path.join(lists,"lists-roles.json")).read())); fonts={"15-Adobe-Helvetica":bdf("15-Adobe-Helvetica",255),"08-Schumacher-Clean":bdf("08-Schumacher-Clean",126),"18-Adobe-Helvetica":bdf("18-Adobe-Helvetica",255)}; files={}
# the fonts of the large text sizes
with tempfile.TemporaryDirectory() as tmp:
    for f in("18-Adobe-Helvetica","21-Adobe-Helvetica","20-Terminus"):
        fonts.setdefault(f,bdf(f,126)); o=os.path.join(tmp,"f.fnt"); subprocess.run([os.path.join(src,"tools","convbdf"),"-f","-o",o,os.path.join(src,"fonts",f+".bdf")],check=True,stdout=subprocess.DEVNULL); files[f]=base64.b64encode(open(o,"rb").read()).decode()
for k,m in styles.items():
    m["sbs"]=token(m["sbs"]); d=os.path.join(lists,"out-roles/wps",k)
    m["img"]={f[:-4]:base64.b64encode(open(os.path.join(d,f),"rb").read()).decode() for f in sorted(os.listdir(d)) if f[:-4] not in img and f!="usb.bmp" and not f.startswith("sel-")}
    for f in m["fonts"]:
        fonts.setdefault(f,bdf(f,126)); files[f]=base64.b64encode(open(os.path.join(lists,"out-roles/fonts",f+".fnt"),"rb").read()).decode()
# CD Player styles, the same way: a .wps, pictures and fonts, and what the preview draws
play=json.loads(parts(open(os.path.join(players,"players-roles.json")).read()))
for k,m in play.items():
    d=os.path.join(players,"out-roles/wps",k); own=m["fill"] and m["fill"][0]   # the editor draws the progress blocks in the highlight color
    m["img"]={f[:-4]:base64.b64encode(open(os.path.join(d,f),"rb").read()).decode() for f in sorted(os.listdir(d)) if f[:-4] not in img and f!="usb.bmp" and f[:-4]!=own}
    for f in m["fonts"]:
        fonts.setdefault(f,bdf(f,126)); files[f]=base64.b64encode(open(os.path.join(players,"out-roles/fonts",f+".fnt"),"rb").read()).decode()
# lock screens: pictures and viewports that go into both the .sbs and the .wps
lock=json.loads(parts(open(os.path.join(locks,"locks-roles.json")).read()))
for k,m in lock.items():
    d=os.path.join(locks,"out-roles/wps",k); m["skin"]=token(m["skin"]); m["img"]={f[:-4]:base64.b64encode(open(os.path.join(d,f),"rb").read()).decode() for f in sorted(os.listdir(d))}
    for f in m["fonts"]:
        fonts.setdefault(f,bdf(f,126)); files[f]=base64.b64encode(open(os.path.join(locks,"out-roles/fonts",f+".fnt"),"rb").read()).decode()
# example album covers, cut from simulator screenshots, for the preview
def cut(png,geo): return base64.b64encode(subprocess.run(["convert",os.path.join(os.path.dirname(os.path.abspath(__file__)),png),"-crop",geo,"+repage","png:-"],capture_output=True,check=True).stdout).decode()
pv={"art":cut("pv-art.png","78x78+0+0"),"cover":cut("pv-cover.png","136x136+19+23")}
# where the pieces of the taskbar and the classic CD Player go, for the preview
frame=lambda t,names:[[n,int(x),int(y)] for x,y,n in re.findall(r"%V\((\d+),(\d+),\d+,\d+,-\)\n%xd\(((?:"+names+r")-\d+)\)",t)]
frames={"bar":frame(sbs,"bar"),"window":frame(wps,"window"),"playerbar":frame(wps,"playerbar")}
boot={k:base64.b64encode(open(os.path.join(startup,"out",k+".png"),"rb").read()).decode() for k in sorted(f[:-4] for f in os.listdir(os.path.join(startup,"out")))}
# where the picture is in the full-screen Rockbox builds (rockbox/build.sh)
full=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"core/startup/offsets.json")))
sets={n:{k[:-4]:base64.b64encode(open(os.path.join(packs,"out",n,k),"rb").read()).decode() for k in sorted(os.listdir(os.path.join(packs,"out",n)))} for n in("symbols","paper")}
json.dump({"pv":pv,"packs":sets,"parts":PARTS,"frames":frames,"boot":boot,"full":full,"sbs":sbs,"wps":wps,"cfg":cfg,"img":img,"usb":usb,"extra":extra,"fonts":fonts,"fontFiles":files,"lists":styles,"players":play,"locks":lock,"names":names},open("/tmp/t.json","w"))
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"core/template.js"),"w").write("window.TEMPLATE="+open("/tmp/t.json").read()+";\n")
print(len(img),list(styles),list(play),{k:len(v) for k,v in files.items()})
