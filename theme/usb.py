"""The pictures on the USB screen, in four designs of 200x64. build.py uses them; to see them: usb.py <out folder>"""
import os,sys
from PIL import Image,ImageDraw
KEY=(255,0,255); BK=(0,0,0); WH=(255,255,255); G=(192,192,192); LG=(223,223,223); DK=(128,128,128); NAVY=(0,0,128); TEAL=(0,128,128); YE=(255,224,96); GN=(0,224,0)
def new(): im=Image.new("RGB",(200,64),KEY); return im,ImageDraw.Draw(im)
def box(d,x0,y0,x1,y1,f=G,deep=False):
    a,b=(WH,DK) if not deep else (DK,WH)
    d.rectangle((x0,y0,x1,y1),fill=f,outline=BK); d.line((x0+1,y0+1,x1-1,y0+1),fill=a); d.line((x0+1,y0+1,x0+1,y1-1),fill=a); d.line((x0+1,y1-1,x1-1,y1-1),fill=b); d.line((x1-1,y0+1,x1-1,y1-1),fill=b)
def trident(d,x,y,w,c): # the USB sign, lying on its side
    d.line((x,y,x+w,y),fill=c); d.line((x,y+1,x+w,y+1),fill=c); d.rectangle((x-1,y-2,x+4,y+3),fill=c); d.polygon([(x+w,y-3),(x+w+6,y),(x+w+6,y+1),(x+w,y+4)],fill=c)
    a=x+w//4; d.line((a,y,a+6,y-6),fill=c); d.line((a+1,y,a+7,y-6),fill=c); d.line((a+6,y-6,a+13,y-6),fill=c); d.ellipse((a+12,y-9,a+17,y-4),fill=c)
    a=x+w//2; d.line((a,y+1,a+6,y+7),fill=c); d.line((a+1,y+1,a+7,y+7),fill=c); d.line((a+6,y+7,a+11,y+7),fill=c); d.rectangle((a+10,y+5,a+15,y+10),fill=c)
def cable(d,pts):
    d.line(pts,fill=BK,width=5,joint="curve"); d.line(pts,fill=DK,width=3,joint="curve"); d.line([(x,y-1) for x,y in pts],fill=G,width=1)
def ipod(d,x,y):
    d.rectangle((x+1,y,x+32,y+55),fill=BK); d.rectangle((x,y+1,x+33,y+54),fill=BK); d.rectangle((x+1,y+1,x+32,y+54),fill=G); d.line((x+1,y+1,x+31,y+1),fill=WH); d.line((x+1,y+1,x+1,y+53),fill=WH); d.line((x+32,y+2,x+32,y+54),fill=DK); d.line((x+2,y+54,x+32,y+54),fill=DK)
    d.rectangle((x+5,y+5,x+28,y+23),fill=TEAL,outline=BK); d.rectangle((x+6,y+20,x+27,y+22),fill=G); d.rectangle((x+8,y+8,x+25,y+16),fill=G,outline=BK); d.line((x+9,y+9,x+24,y+9),fill=NAVY); d.line((x+9,y+10,x+24,y+10),fill=NAVY)
    d.ellipse((x+6,y+28,x+27,y+49),fill=WH,outline=DK); d.ellipse((x+13,y+35,x+20,y+42),fill=G,outline=DK)
def pc(d,x,y):
    box(d,x+4,y,x+55,y+37,LG); box(d,x+9,y+4,x+50,y+31,TEAL,True); d.rectangle((x+11,y+27,x+48,y+29),fill=G); d.rectangle((x+16,y+9,x+37,y+22),fill=G,outline=BK); d.rectangle((x+17,y+10,x+36,y+12),fill=NAVY); d.rectangle((x+47,y+34,x+49,y+35),fill=GN)
    d.rectangle((x+20,y+38,x+39,y+40),fill=DK,outline=BK); box(d,x,y+41,x+59,y+55,LG); d.line((x+33,y+46,x+53,y+46),fill=BK); d.line((x+33,y+47,x+53,y+47),fill=WH); d.rectangle((x+40,y+45,x+46,y+47),fill=G,outline=BK); d.rectangle((x+5,y+50,x+7,y+51),fill=GN); d.rectangle((x+11,y+50,x+13,y+51),fill=(255,160,0))
    for i in range(5): d.line((x+5+i*3,y+45,x+5+i*3,y+47),fill=DK)
def page(d,x,y):
    d.polygon([(x,y),(x+10,y),(x+15,y+5),(x+15,y+19),(x,y+19)],fill=WH,outline=BK); d.line((x+10,y,x+10,y+5),fill=BK); d.line((x+10,y+5,x+15,y+5),fill=BK)
    d.line((x+7,y+8,x+7,y+14),fill=NAVY); d.line((x+8,y+8,x+11,y+9),fill=NAVY); d.ellipse((x+4,y+13,x+7,y+16),fill=NAVY)
def folder(d,x,y):
    d.polygon([(x,y+5),(x+3,y+1),(x+17,y+1),(x+20,y+5),(x+45,y+5),(x+45,y+38),(x,y+38)],fill=(224,184,64),outline=BK)
    d.polygon([(x+7,y+14),(x+53,y+14),(x+45,y+38),(x,y+38)],fill=YE,outline=BK); d.line((x+8,y+15,x+51,y+15),fill=WH)
def cable_only():
    im,d=new(); cable(d,[(128,32),(150,32),(160,33),(168,38),(178,41),(199,41)])
    box(d,6,17,47,46,LG); d.rectangle((17,22,25,28),fill=BK); d.rectangle((17,35,25,41),fill=BK); d.line((17,29,25,29),fill=WH); d.line((17,42,25,42),fill=WH)
    box(d,47,9,113,54); box(d,53,15,107,48,NAVY,True); trident(d,60,31,34,YE); box(d,113,20,129,43)
    for x in(117,121,125): d.line((x,23,x,40),fill=DK); d.line((x+1,23,x+1,40),fill=WH)
    return im
def ipod_pc():
    im,d=new(); cable(d,[(43,52),(62,52),(72,49),(82,40),(92,37),(104,40),(114,49),(122,52),(136,52)])
    ipod(d,8,4); pc(d,134,4)
    for i,x in enumerate((56,70,86,102,116)): y=(34,26,20,26,34)[i]; d.rectangle((x,y,x+6,y+6),fill=(YE,GN,YE,GN,YE)[i],outline=BK)
    return im
def pages():
    im,d=new(); ipod(d,8,4); folder(d,140,16); page(d,52,24); page(d,81,8); page(d,111,12); return im
def drive():
    im,d=new(); cable(d,[(140,38),(156,38),(168,42),(178,42),(199,42)])
    d.polygon([(66,22),(80,8),(144,8),(134,22)],fill=LG,outline=BK); d.polygon([(134,22),(144,8),(144,42),(134,56)],fill=DK,outline=BK); box(d,58+8,22,134,56)
    d.rectangle((74,30,108,34),fill=BK); d.line((74,35,108,35),fill=WH); d.rectangle((116,29,124,34),fill=GN,outline=BK); d.rectangle((74,42,126,49),fill=NAVY,outline=BK); d.rectangle((76,44,104,47),fill=YE)
    return im
DESIGNS={"plug":cable_only,"pc":ipod_pc,"songs":pages,"drive":drive}   # the editor centers pc and songs; the cables of the others run off to the right
if __name__=="__main__":
    os.makedirs(sys.argv[1],exist_ok=True)
    for k,f in DESIGNS.items(): f().save(os.path.join(sys.argv[1],k+".png"))
