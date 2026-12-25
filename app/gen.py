"""Turns the Desktop95 theme build into the template the app edits. The theme, lists and players must have been built with D95_ROLES=1,
which gives every part a color scheme can change a stand-in color. usage: gen.py <theme out-roles/.rockbox> <rockbox source> <lists folder> <players folder> <startup folder> <packs folder> <locks folder>"""
import sys,os,re,json,base64,subprocess,tempfile,types,gzip
rb,src,lists,players,startup,packs,locks=sys.argv[1:8]; NAME="Desktop95"
rd=lambda p,root=rb:open(os.path.join(root,p),encoding="utf-8").read()
b64=lambda p,root=rb:base64.b64encode(open(os.path.join(root,p),"rb").read()).decode()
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
cfg=rd("themes/Desktop95.cfg").replace("000080","{{HL}}").replace(NAME,"{{ID}}").replace("# Desktop 95 theme","# {{ID}} - Desktop 95 theme")
usb={k:b64(f"../usb/{k}.bmp") for k in("plug","pc","songs","drive")}
extra={f"fonts/{f}":b64(f"fonts/{f}") for f in os.listdir(os.path.join(rb,"fonts"))}
extra["docs/Desktop95-font-notice.txt"]=b64("docs/Desktop95-font-notice.txt")
# bitmap font for the preview: per glyph [advance, w, h, xoff, yoff, hex rows]
def bdf(name,last):
    g={}; cur=None; asc=0; bits=None
    at=os.path.join(src,"fonts",name+".bdf")
    for l in open(at if os.path.exists(at) else os.path.join(players,"out-roles",name+".bdf"),errors="replace"):   # the Led fonts are made by amp.py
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
fonts={"15-Adobe-Helvetica":bdf("15-Adobe-Helvetica",255),"08-Schumacher-Clean":bdf("08-Schumacher-Clean",126),"18-Adobe-Helvetica":bdf("18-Adobe-Helvetica",255)}; files={}
# the fonts of the large text sizes
with tempfile.TemporaryDirectory() as tmp:
    for f in("18-Adobe-Helvetica","21-Adobe-Helvetica","20-Terminus","11-Nimbus"):   # and the names under the icons on the left side
        fonts.setdefault(f,bdf(f,126)); o=os.path.join(tmp,"f.fnt"); subprocess.run([os.path.join(src,"tools","convbdf"),"-f","-o",o,os.path.join(src,"fonts",f+".bdf")],check=True,stdout=subprocess.DEVNULL); files[f]=base64.b64encode(open(o,"rb").read()).decode()
def look(suf):
    """what is drawn differently in another look: the skins, the pictures, and what the preview draws them from. suf is "" or, say, "-xp" """
    root=rb.replace("out-roles","out-roles"+suf); sbs=token(rd("wps/Desktop95.sbs",root)); wps=token(rd("wps/Desktop95.wps",root))
    for i in range(11): assert f"{{{{N{i}}}}}" in sbs,i
    assert NAME not in sbs+wps
    img={f[:-4]:b64(f"wps/{NAME}/{f}",root) for f in sorted(os.listdir(os.path.join(root,"wps",NAME))) if f!="usb.bmp"}
    # list styles: each has its own .sbs, pictures and fonts, and a description the preview draws from
    styles=json.loads(parts(open(os.path.join(lists,"lists-roles"+suf+".json")).read()))
    for k,m in styles.items():
        m["sbs"]=token(m["sbs"]); d=os.path.join(lists,"out-roles"+suf+"/wps",k)
        m["img"]={f[:-4]:base64.b64encode(open(os.path.join(d,f),"rb").read()).decode() for f in sorted(os.listdir(d)) if f[:-4] not in img and f!="usb.bmp" and not f.startswith("sel-")}
        for f in m["fonts"]:
            fonts.setdefault(f,bdf(f,126)); files[f]=base64.b64encode(open(os.path.join(lists,"out-roles"+suf+"/fonts",f+".fnt"),"rb").read()).decode()
    # the windows for questions and messages, which the editor packs for the custom Rockbox
    img.update({f[:-4]:b64(f"../popups/{f}",root) for f in sorted(os.listdir(os.path.join(root,"../popups")))})
    # CD Player styles, the same way: a .wps, pictures and fonts, and what the preview draws
    play=json.loads(parts(open(os.path.join(players,"players-roles"+suf+".json")).read()))
    for k,m in play.items():
        d=os.path.join(players,"out-roles"+suf+"/wps",k); own=m["fill"] and m["fill"][0]   # the editor draws the progress blocks in the highlight color
        m["img"]={f[:-4]:base64.b64encode(open(os.path.join(d,f),"rb").read()).decode() for f in sorted(os.listdir(d)) if f[:-4] not in img and f!="usb.bmp" and f[:-4]!=own}
        for f in m["fonts"]:
            fonts.setdefault(f,bdf(f,126)); files[f]=base64.b64encode(open(os.path.join(players,"out-roles"+suf+"/fonts",f+".fnt"),"rb").read()).decode()
    # lock screens: pictures and viewports that go into both the .sbs and the .wps
    lock=json.loads(parts(open(os.path.join(locks,"locks-roles"+suf+".json")).read()))
    for k,m in lock.items():
        d=os.path.join(locks,"out-roles"+suf+"/wps",k); m["skin"]=token(m["skin"]); m["img"]={f[:-4]:base64.b64encode(open(os.path.join(d,f),"rb").read()).decode() for f in sorted(os.listdir(d))}
        for f in m["fonts"]:
            fonts.setdefault(f,bdf(f,126)); files[f]=base64.b64encode(open(os.path.join(locks,"out-roles"+suf+"/fonts",f+".fnt"),"rb").read()).decode()
    # where the pieces of the taskbar and the classic CD Player go, for the preview
    frame=lambda t,names:[[n,int(x),int(y)] for x,y,n in re.findall(r"%V\((\d+),(\d+),\d+,\d+,-\)\n%xd\(((?:"+names+r")-\d+)\)",t)]
    frames={"bar":frame(sbs,"bar"),"window":frame(wps,"window"),"playerbar":frame(wps,"playerbar")}
    ns={"os":types.SimpleNamespace(environ={"D95_ROLES":"1","D95_LOOK":suf[1:] or "95"})}; code=open(os.path.join(rb,"../../build.py")).read(); exec(code[code.index("TEAL="):code.index("# fonts:")],ns); exec(code[code.index("FRAME="):code.index("def backdrop")],ns)
    role=lambda c:next((k for k,v in ns["PARTS"].items() if v==c),"WHITE")
    return dict(sbs=sbs,wps=wps,img=img,lists=styles,players=play,locks=lock,frames=frames,window=ns["FRAME"],task=[role(ns["TASK"]),role(ns["TASKI"])]),ns["LOOKS"]
def differs(a,b):
    """what to lay over a to get b; None is for a part that goes away"""
    if not(isinstance(a,dict) and isinstance(b,dict)): return b
    return {k:differs(a.get(k),b.get(k)) for k in [*b,*(k for k in a if k not in b)] if a.get(k)!=b.get(k)}
# example album covers, cut from simulator screenshots, for the preview
def cut(png,geo): return base64.b64encode(subprocess.run(["convert",os.path.join(os.path.dirname(os.path.abspath(__file__)),png),"-crop",geo,"+repage","png:-"],capture_output=True,check=True).stdout).decode()
pv={"art":cut("pv-art.png","78x78+0+0"),"cover":cut("pv-cover.png","136x136+19+23")}
pics=lambda d:{k[:-4]:base64.b64encode(open(os.path.join(startup,d,k),"rb").read()).decode() for k in sorted(os.listdir(os.path.join(startup,d)))}
base,known=look(""); ns={}; code=open(os.path.join(rb,"../../build.py")).read(); exec(code[code.index("POPS="):code.index("def popups")],ns); base["boot"]=pics("out")
looks={"l"+k:dict(label=label,colors=colors) for k,(label,*colors) in known.items()}
# the other looks are mostly the same pictures with other edges, so packed they take little room
parts_={"l"+k:differs(base,{**look("-"+k)[0],"boot":{**base["boot"],**pics("out-"+k)}}) for k in known}
packed=base64.b64encode(gzip.compress(json.dumps(parts_).encode(),9,mtime=0)).decode()
# where the picture is in the full-screen Rockbox builds (rockbox/build.sh)
full=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"core/startup/offsets.json")))
sets={n:{k[:-4]:base64.b64encode(open(os.path.join(packs,"out",n,k),"rb").read()).decode() for k in sorted(os.listdir(os.path.join(packs,"out",n)))} for n in("symbols","paper")}
json.dump({"pv":pv,"packs":sets,"parts":PARTS,**base,"looks":looks,"lookParts":packed,"full":full,"cfg":cfg,"usb":usb,"pops":ns["POPS"],"added":{f[:-4]:b64("../added/"+f) for f in sorted(os.listdir(os.path.join(rb,"../added")))},"extra":extra,"fonts":fonts,"fontFiles":files,"names":names},open("/tmp/t.json","w"))
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"core/template.js"),"w").write("window.TEMPLATE="+open("/tmp/t.json").read()+";\n")
print(len(base["img"]),list(base["lists"]),len(packed),{k:len(v) for k,v in files.items()})
