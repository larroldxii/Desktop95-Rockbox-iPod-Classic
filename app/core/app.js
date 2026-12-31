"use strict";
const VERSION="2.16.0",T=window.TEMPLATE, W=320, H=240, $=id=>document.getElementById(id);
// The icon keys match icon-*.bmp; n = positions in T.names used for the label under it.
const ICONS=[["files",[0]],["database",[1]],["playing",[2,3]],["settings",[4]],["recording",[5]],["playlists",[6]],["plugins",[7]],["system",[8]],["shortcuts",[9]],["radio",[10]],["item",[]]];
const SWATCHES=["#000080","#800000","#C04000","#806000","#006000","#006868","#0050A0","#4B0082","#800060","#404040","#000000","#A01040"];
const b64bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function bytesB64(u){let s="";for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)}
const text=s=>new TextEncoder().encode(s);
const canvas=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));

/* ---------- bitmaps ---------- */
// Rockbox dithers bitmaps down to 565. A flat color stays flat only if it starts exactly on a level.
const level=bits=>{const m=(1<<bits)-1,sh=8-bits,at=n=>{if(n===m)return 255;for(let v=0;;v++)if((m*v+(v>>sh))>>8===n&&(m*v+(v>>sh)+127)>>8===n)return v};return v=>at(v>>sh)};
const L5=level(5),L6=level(6),flat=([r,g,b])=>[L5(r),L6(g),L5(b)];
function writeBmp(img,alpha){
  const w=img.width,h=img.height,row=(w*3+3)&~3,u=new Uint8Array(54+row*h),v=new DataView(u.buffer),d=img.data;
  u[0]=66;u[1]=77;v.setUint32(2,u.length,true);v.setUint32(10,54,true);v.setUint32(14,40,true);v.setInt32(18,w,true);v.setInt32(22,h,true);v.setUint16(26,1,true);v.setUint16(28,24,true);v.setUint32(34,row*h,true);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4,o=54+(h-1-y)*row+x*3;let r=d[i],g=d[i+1],b=d[i+2];
    if(alpha&&d[i+3]<128){r=255;g=0;b=255}else if(r>250&&g<5&&b>250)g=8; // FF00FF means see-through on the iPod
    u[o]=b;u[o+1]=g;u[o+2]=r}
  return u}
function readBmp(u){
  const v=new DataView(u.buffer,u.byteOffset,u.length);
  if(u[0]!==66||u[1]!==77||v.getUint16(28,true)!==24||v.getUint32(30,true)!==0)throw Error("This picture is in a format the app can't read.");
  const off=v.getUint32(10,true),w=v.getInt32(18,true),hh=v.getInt32(22,true),h=Math.abs(hh),row=(w*3+3)&~3;
  if(w<1||h<1||w>4096||h>4096||off+row*h>u.length)throw Error("This picture file is damaged.");
  const c=canvas(w,h),x=c.getContext("2d"),m=x.createImageData(w,h);
  for(let y=0;y<h;y++)for(let i=0;i<w;i++){const o=off+(hh>0?h-1-y:y)*row+i*3,p=(y*w+i)*4,b=u[o],g=u[o+1],r=u[o+2];
    if(!(r===255&&g===0&&b===255)){m.data[p]=r;m.data[p+1]=g;m.data[p+2]=b;m.data[p+3]=255}}
  x.putImageData(m,0,0);return c}
// Halve repeatedly before the last step, so big photos stay sharp instead of sparkling.
function shrink(src,sx,sy,sw,sh,dw,dh){
  let c=canvas(Math.max(1,Math.round(sw)),Math.max(1,Math.round(sh)));c.getContext("2d").drawImage(src,sx,sy,sw,sh,0,0,c.width,c.height);
  while(c.width>dw*2&&c.height>dh*2){const n=canvas(c.width>>1,c.height>>1);n.getContext("2d").drawImage(c,0,0,n.width,n.height);c=n}
  const o=canvas(dw,dh),x=o.getContext("2d");x.imageSmoothingQuality="high";x.drawImage(c,0,0,dw,dh);return o}

/* ---------- monochrome filter ---------- */
const ART=[96,70,45,45]; // the album cover on the CD Player screen: the iPod draws it, so the theme can't change it
const grey=([r,g,b],m)=>{const y=.299*r+.587*g+.114*b,k=m/100;return[r,g,b].map(v=>Math.round(v+(y-v)*k))};
const hexOf=c=>"#"+c.map(v=>v.toString(16).padStart(2,"0")).join("");
const toned=h=>hexOf(grey(rgb(h),S.mono));
// Filters a picture's pixels in place. snap keeps flat colors on the iPod's own color levels.
// The theme's stock pictures are on those levels already; going back to the round value first keeps them equal to the text's background.
function tone(img,snap){
  if(!S.mono)return img;const d=img.data;
  for(let i=0;i<d.length;i+=4){let c=[d[i],d[i+1],d[i+2]];if(snap==="stock")c=c.map((v,j)=>v===255?v:j===1?v&252:v&248);c=grey(c,S.mono);if(snap)c=flat(c);d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2]}
  return img}

/* ---------- color schemes ---------- */
// The windows, title bars and taskbar. The theme's pictures and skins carry a stand-in for each part that a scheme colors:
// red 202 and the part's number, or red 201 or 203 and how far along the title bar or the start menu's strip it is. In the skins it is {{FACE}} and so on.
const scheme=(label,face,paper,ink,t1,t2,hl)=>({label,hl,colors:{face,paper,ink,t1,t2}});
const SCHEMES={classic:scheme("Classic gray","#c0c0c0","#ffffff","#000000","#000080","#1084d0","#000080"),dark:scheme("Dark","#3a3a3a","#1e1e1e","#e8e8e8","#1c2c48","#3a6ea5","#2a5a9a"),
  midnight:scheme("Midnight","#202840","#10162a","#dce6ff","#000000","#3050a0","#3858b0"),slate:scheme("Slate","#a8b8c8","#f4f8fc","#000000","#24405c","#6a90b4","#24405c"),
  rose:scheme("Rose","#d0b4bc","#fff6f8","#000000","#803050","#c87890","#803050"),plum:scheme("Plum","#c0b0cc","#faf4ff","#000000","#4a2070","#9060b8","#4a2070"),
  olive:scheme("Olive","#c4c4a0","#fffff0","#000000","#505010","#a0a040","#505010"),desert:scheme("Desert","#d8c8a8","#fffaf0","#000000","#8a4a18","#d09048","#8a4a18"),...Object.fromEntries(Object.entries(T.looks).map(([id,{label,colors:[face,paper,ink,t1,t2,hl]}])=>[id,scheme(label,...[face,paper,ink,t1,t2,hl].map(c=>"#"+c))])),own:{label:"Your colors"}};
const mix=(a,b,k)=>a.map((v,i)=>Math.floor(v+(b[i]-v)*k+1e-6)),ratio=(a,b)=>{const[x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return(x+.05)/(y+.05)};
// Every part's color, worked out from the few a scheme names.
function partColors(){
  const c=S.colors,face=rgb(c.face),ink=rgb(c.ink),dark=lum(c.face)<.2,hi=mix(face,[255,255,255],.17+.83*Math.min(1,lum(c.face)/.5)),h=hexOf;
  return{FACE:c.face,LIGHT:h(mix(face,hi,.5)),HI:h(hi),SHADE:h(mix(face,[0,0,0],1/3)),EDGE:"#000000",INK:c.ink,PAPER:c.paper,DIM:h(mix(ink,face,1/3)),T1:c.t1,ACC:dark?"#66a8ff":"#0000c0",TIME:ratio(S.hl,c.face)>=(dark?3:1.5)?S.hl:c.ink,OFF:h(dark?mix(face,ink,.35):mix(face,[0,0,0],1/3)),NV:c.t1,HL:S.hl,WT:S.text}}
// A picture of the theme in the scheme's colors. For the iPod it is filtered too, with flat colors kept on the iPod's own levels.
function dress(b64,ipod){
  const c=readBmp(b64bytes(b64)),x=c.getContext("2d"),im=x.getImageData(0,0,c.width,c.height),d=im.data,p=partColors(),fix=v=>flat(ipod?grey(v,S.mono):v),by=T.parts.map(k=>fix(rgb(p[k]))),t1=rgb(S.colors.t1),t2=rgb(S.colors.t2);
  for(let i=0;i<d.length;i+=4){let v;if(!d[i+3])continue;
    if(d[i]===202)v=by[d[i+1]-1];else if(d[i]===201)v=fix(mix(t1,t2,(d[i+1]*256+d[i+2])/65535));else if(d[i]===203)v=fix(t1.map(c=>Math.min(255,Math.floor(c*(200-88*(d[i+1]*256+d[i+2])/65535)/128+1e-6))));else if(ipod&&S.mono)v=flat(grey([0,1,2].map(j=>d[i+j]===255?255:d[i+j]&(j===1?252:248)),S.mono));else continue;
    d[i]=v[0];d[i+1]=v[1];d[i+2]=v[2]}
  if(ipod)return writeBmp(im,true);x.putImageData(im,0,0);return c}
const dressed=new Map;let dressedFor="";
const look=b64=>{const k=JSON.stringify(S.colors);if(k!==dressedFor){dressed.clear();dressedFor=k}if(!dressed.has(b64))dressed.set(b64,dress(b64));return dressed.get(b64)};

/* ---------- looks ---------- */
// Windows 95 is what the template is written in. Another look replaces parts of it: pictures, skins and what the previews draw them from.
// S.look says which one is in use, and setting it swaps those parts in T.
const LOOKS={l95:{label:"Windows 95"},...T.looks},VARIANTS={l95:Object.fromEntries(["sbs","wps","img","lists","players","locks","frames","window","task","boot"].map(k=>[k,T[k]]))};
const laid=(a,b)=>{if(b===null||typeof b!=="object"||Array.isArray(b)||a===undefined)return b;const o={...a};for(const k in b)if(b[k]===null)delete o[k];else o[k]=laid(a[k],b[k]);return o};
async function loadLooks(){
  const parts=JSON.parse(await new Response(new Blob([b64bytes(T.lookParts)]).stream().pipeThrough(new DecompressionStream("gzip"))).text());
  for(const id in parts)VARIANTS[id]=laid(VARIANTS.l95,parts[id])}
const deskOf=id=>id==="l95"?"#008080":"#"+LOOKS[id].colors[6],schemeIn=id=>id==="l95"?"classic":id;
const taskColors=()=>T.task.map(k=>k==="WHITE"?"#ffffff":partColors()[k]);

/* ---------- state ---------- */
// What lies over each startup picture unless the user changes it: the logo and the "Starting iPod" window.
function bootUsual(){return{sky:{logo:true,win:false},window:{logo:false,win:true},prompt:{logo:false,win:false},own:{logo:false,win:false}}}
const MENU0=["files","database","playing","settings","recording","radio","playlists","plugins","system","shortcuts"];
const S={view:"desk",wall:null,zoom:100,dark:0,cx:.5,cy:.5,color:"#008080",hl:"#000080",mono:0,list:"classic",play:"classic",scheme:"classic",colors:{...SCHEMES.classic.colors},own:null,text:"#ffffff",bigList:false,bigNames:false,usb:"plug",ask:"buttons",say:"window",info:"tabs",typing:"wheel",quick:{top:"",left:"",right:"",bottom:""},lock:"window",desk:"rows",menu:[...MENU0],added:[],boot:"sky",bootOn:bootUsual(),bootFull:true,bootSound:"chime",bootPos:50,bootPic:null,names:[...T.names],icons:{},covers:{},stock:{},pv:{},extras:{}};
{let id="l95";Object.defineProperty(S,"look",{enumerable:true,get:()=>id,set:v=>{if(!VARIANTS[v])v="l95";if(v!==id)Object.assign(T,VARIANTS[id=v])}})}
function wallCanvas(){
  const c=canvas(W,H),x=c.getContext("2d");
  if(!S.wall){x.fillStyle=`rgb(${flat(rgb(S.color))})`;x.fillRect(0,0,W,H);return c}
  const iw=S.wall.width,ih=S.wall.height,k=Math.max(W/iw,H/ih)*S.zoom/100,sw=W/k,sh=H/k;
  S.cx=Math.min(1-sw/iw/2,Math.max(sw/iw/2,S.cx));S.cy=Math.min(1-sh/ih/2,Math.max(sh/ih/2,S.cy));
  x.drawImage(shrink(S.wall,S.cx*iw-sw/2,S.cy*ih-sh/2,sw,sh,W,H),0,0);
  if(S.dark){x.fillStyle=`rgba(0,0,0,${S.dark/100})`;x.fillRect(0,0,W,H)}
  return c}

/* ---------- moving parts ---------- */
// What moves on the iPod moves in the previews too. clock is in milliseconds while one of those is drawn, and null for a still picture.
let clock=null,moving=!matchMedia("(prefers-reduced-motion: reduce)").matches;
// How loud a side of a made-up song is, from 0 to 1: a beat, and something quieter around it.
function loud(side){const t=clock/500+side*.13,b=t%1,n=Math.floor(clock/100)+side*7,noise=Math.sin(n*12.9898)*43758.5453%1;return Math.max(.12,Math.min(1,(Math.floor(t)%4===2&&side?.72:.96)*Math.exp(-b*1.3)+.12*noise))}
// The "Starting iPod" bar: full after four seconds, and after a short stop it starts again.
const started=()=>clock===null?.7:Math.min(1,clock%5200/4000);
const MOVES={play:["hifi","filecopy"],lock:["saver"]},moves=(v,id)=>v==="boot"?S.bootFull&&S.bootOn[id==="own"&&!S.bootPic?"sky":id].win:!!MOVES[v]?.includes(id)||v==="play"&&!!T.players[id]?.spec;

/* ---------- iPod font, so the preview and the width check are the real thing ---------- */
const UI="15-Adobe-Helvetica",glyph=(ch,font=UI)=>T.fonts[font].glyphs[ch.codePointAt(0)];
// Large text: the next size up of each font a list is in. Icon names get room for it with four icons in a row.
const BIGGER={"15-Adobe-Helvetica":"18-Adobe-Helvetica","18-Adobe-Helvetica":"21-Adobe-Helvetica","16-Terminus":"20-Terminus"},tall=f=>+f.slice(0,2);
const tile=()=>S.bigNames?{cols:4,w:80,h:18,y:40,font:BIGGER[UI]}:{cols:5,w:64,h:15,y:41,font:UI};
function rowOf(id){const r=T.lists[id]?.row||{h:15,x:0,ty:0,font:UI,fg:"FFFFFF",bg:null,icon:false};if(!S.bigList)return r;const font=BIGGER[r.font],h=r.h+tall(font)-tall(r.font);return{...r,font,h,ty:h-tall(font)>>1}}
// The skins are written for white text of the normal size. These put in what the user chose instead.
const dyed=s=>S.text==="#ffffff"?s:s.replaceAll("%Vf(FFFFFF)","%Vf({{WT}})"),withFont=(s,n,font)=>s.replace(/%Fl\(2,.*\n/,m=>m+`%Fl(${n},${font}.fnt)\n`);
function resize(s,id){
  if(S.bigList){const r=rowOf(id),th=tall(r.font);
    s=withFont(s,6,r.font).replace(/(%Lb\(row,\d+,)\d+/,`$1${r.h}`).replace(/%Vl\(row,(\d+),\d+,16,16,-\)/,(_,x)=>`%Vl(row,${x},${r.h-16>>1},16,16,-)`)
      .replace(/%Vl\(row,(\d+),(\d+),(\d+),\d+,\d\)/g,(_,x,y,w)=>`%Vl(row,${x},${+x?r.ty:+y?r.h-th:0},${w},${th},6)`)}
  if(S.bigNames){const n=tile();s=withFont(s,7,n.font).replace("%Lb(icon,64,",`%Lb(icon,${n.w},`).replace("%Vl(icon,0,8,","%Vl(icon,8,8,").replace("%Vl(icon,0,41,64,15,2)",`%Vl(icon,0,${n.y},${n.w},${n.h},7)`)}
  // Without a window of its own a list's title sits on the wallpaper, but on the USB and quick screens on a bar, where it stays white.
  if(S.text!=="#ffffff"&&!T.lists[id]?.paper)s=s.replace(/<(Connected to PC|Quick Screen)\|/g,"<%Vs(gradient)%Vg({{HL}},{{HL}},FFFFFF)$1|");
  return dyed(s)}
// The small icons in a list. On the wallpaper they are pale, so dark text gets the dark ones of a list on paper.
const rowIcons=L=>L.paper||lum(S.text)>.18?L.img:{...L.img,...Object.fromEntries(Object.entries(T.lists.explorer.img).filter(([k])=>k.startsWith("row-")))};
// The same for the desktop behind the classic CD Player. Its window is drawn over the icons.
function resizeBehind(s){
  if(!S.bigNames)return dyed(s);const n=tile();let o="";
  for(const i of[0,1,2,3,4,7,8]){const[k,t]=ICONS[i],l=i%4*n.w,y=4+(i>>2)*66;o+=`%V(${l+8},${y+8},64,32,-)\n%xd(icon-${k})\n`+(i===1||i===2?"":`%V(${l},${y+n.y},${n.w},${n.h},7)%Vf(FFFFFF)\n%ac{{N${t[0]}}}\n`)}
  return dyed(withFont(s,7,n.font).replace(/(# desktop icons and their names.*\n)[^]*?(?=# the window and)/,(_,a)=>a+o))}
const width=(s,font)=>[...s].reduce((n,c)=>n+(glyph(c,font)||[0])[0],0);
function label(x,s,left,top,color,font=UI){
  x.fillStyle=color;
  for(const ch of s){const g=glyph(ch,font);if(!g)continue;const[adv,w,h,xo,yo,bits]=g,per=Math.ceil(w/8)*2;
    for(let r=0;r<h;r++){const row=parseInt(bits.substr(r*per,per),16);for(let c=0;c<w;c++)if(row>>(per*4-1-c)&1)x.fillRect(left+xo+c,top+T.fonts[font].ascent-yo-h+r,1,1)}
    left+=adv}}
// The USB screen: a design from USB, in the window of the list style, or in one of its own where a list has no window.
const USB={plug:{label:"USB plug"},pc:{label:"iPod to PC",mid:true},songs:{label:"Flying songs",mid:true},drive:{label:"Removable drive"}};
function paintUsb(x,list,id){
  const m=T.lists[list],t=m?.title,name="Connected to PC";let area,ink=S.colors.ink;
  if(m?.paper){area=m.area;if(m.paper==="000000")ink="#c0c0c0";paintFrame(x,list,name)}
  else{const bar=m?22:18,fill=(c,l,t,w,h)=>{x.fillStyle=c;x.fillRect(l,t,w,h)};area=[8,bar+10,304,198-bar];
    const c=partColors();for(const[k,l,t,w,h]of T.window)fill(c[k],l+3,t+3,w,h);fill(S.hl,6,6,308,bar);label(x,"  "+name,...m?[t.at[0],t.at[1]]:[0,8],"#fff",t?.font)}
  const[l,top,w,h]=area,line=top+h-20,mid=(s,y)=>label(x,s,l+(w-width(s)>>1),y,ink);
  mid("Eject the iPod on your PC",top+6);mid("before you unplug it.",top+21);mid("USB Keypad Mode: Multimedia",line+1);
  x.fillStyle=m?.paper==="000000"?"#808080":partColors().SHADE;x.fillRect(l+4,line,w-8,1);x.drawImage(S.usbs[id],l+(USB[id].mid?w-200>>1:w-200),top+36+(line-top-100>>1))}
// The Quick Screen: the picture from the theme, and a name and a value for each of the four buttons. QUICK has the settings the app offers:
// Rockbox's name for them in a .cfg, the one it shows in English, and the value most iPods have. Rockbox shows any of its own on the iPod.
const QUICK={"backlight timeout":["Backlight","15 s"],balance:["Balance","0 %"],bass:["Bass","0.0 dB"],brightness:["Brightness","32"],channels:["Channel Configuration","Stereo"],crossfade:["Enable Crossfade","Off"],crossfeed:["Crossfeed","Off"],"eq enabled":["Enable EQ","No"],"follow playlist":["Follow Playlist","No"],"idle poweroff":["Idle Poweroff","10 min"],"party mode":["Party Mode","No"],repeat:["Repeat","Off"],"replaygain type":["Replaygain Type","Track Gain if Shuffling"],"scroll speed":["Scroll Speed","9"],"show files":["Show Files","Supported"],shuffle:["Shuffle","No"],"single mode":["Single Mode","Off"],"skip length":["Skip Length","Skip Track"],"sort files":["Sort Files","Alphabetical"],"time format":["Time Format","24 Hour Clock"],treble:["Treble","0.0 dB"]};
// Each button with its place in the .cfg and what Rockbox has there before anything is chosen. "" leaves the iPod's own choice, "-" is nothing.
const KEYS=[["top","Menu button","-"],["left","Previous button","shuffle"],["right","Next button","repeat"],["bottom","Play button","-"]];
const quickOf=o=>Object.fromEntries(KEYS.map(([k])=>[k,o?.[k]==="-"||Object.hasOwn(QUICK,o?.[k])?o[k]:""]));
function paintQuick(x){
  x.drawImage(look(T.img.quick),24,28);
  KEYS.forEach(([k,,usual],i)=>{const[name,value]=QUICK[S.quick[k]||usual]||["Not set",""];
    for(const[l,w,s]of[[64,98,name],[171,92,value]]){x.save();x.beginPath();x.rect(l,61+i*30,w,15);x.clip();label(x,s,l,61+i*30,S.colors.ink);x.restore()}})}
// Rockbox's questions and messages, which only the custom Rockbox shows as windows. T.pops has where the text goes in the pictures, and
// packWindows writes what app/rockbox/popups.c reads: the pictures as the iPod's own pixels.
const ASKS={buttons:{label:"Buttons",pic:"ask"},line:{label:"One line",pic:"line"},none:{label:"Rockbox's own"}},SAYS={window:{label:"Window",pic:"say"},balloon:{label:"Balloon",pic:"tray"},none:{label:"Rockbox's own"}};
// Track info and Properties, and the window to type in. The iPod writes in these pictures too; the places are the ones in popups.c.
const INFOS={tabs:{label:"Tabs",pics:["tabs","tab2","tab1"]},cover:{label:"Cover",pics:["art","disc","table"]},table:{label:"Table",pics:["table"]},none:{label:"Rockbox's own",pics:[]}},TYPES={wheel:{label:"Letter wheel",pics:["keys"]},none:{label:"Rockbox's own",pics:[]}};
// Cuts text at spaces and after slashes, like the iPod does.
const cut=(s,w,font)=>s.split(/(?<=[ /])/).reduce((o,t)=>{const l=o.at(-1)+t;if(o.at(-1)&&width(l.trimEnd(),font)>w)o.push(t);else o[o.length-1]=l;return o},[""]);
function popup(x,k,lines){
  const[above,below,left,tx,ty,right]=T.pops[k],c=look(T.img["pop-"+k]),font=UI;lines=lines.flatMap(s=>cut(s,(left?W-20:c.width)-tx-right,font));const lh=+font.slice(0,2),wide=Math.max(...lines.map(s=>width(s,font))),th=lines.length*lh,icon=above-ty,
    y0=ty+(k!=="ask"&&k!=="line"&&th<icon?icon-th>>1:0),h=Math.max(above+1+below,y0+th+2+below),w=left?Math.max(c.width,tx+wide+right):c.width,l=left?W-7-w:W-w>>1,t=left?215-h:216-h>>1;
  const rows=(from,y,n)=>{if(!left){x.drawImage(c,0,from,w,n,l,y,w,n);return}const r=c.width-left-1;x.drawImage(c,0,from,left,n,l,y,left,n);for(let i=left;i<w-r;i++)x.drawImage(c,left,from,1,n,l+i,y,1,n);x.drawImage(c,left+1,from,r,n,l+w-r,y,r,n)};
  rows(0,t,above);for(let y=above;y<h-below;y++)rows(above,t+y,1);rows(above+1,t+h-below,below);
  lines.forEach((s,i)=>label(x,s,l+tx,t+y0+i*lh,k==="tray"?"#000":S.colors.ink,font))}
function paintAsk(x,id){paintList(x,S.list);taskBar(x,true);if(ASKS[id].pic)popup(x,ASKS[id].pic,["Delete?","/Music/"+SONGS[1]+".mp3"]);else plainText(x,["Delete?","/Music/"+SONGS[1]+".mp3","","SELECT = Yes","Any Other = No"])}
function paintSay(x,id){paintList(x,S.list);taskBar(x,true);if(SAYS[id].pic)popup(x,SAYS[id].pic,["Bookmark Created"]);else plainText(x,["Bookmark Created"],true)}
// How Rockbox itself does it: text on the empty list, or in a frame.
function plainText(x,lines,framed){
  const m=T.lists[S.list],[l,t,w,h]=m?m.area:[0,0,W,216],bg=m?.paper&&hue(m.paper),ink=bg?"#"+hue(rowOf(S.list).fg||"{{INK}}"):S.text,font=rowOf(S.list).font||UI,lh=+font.slice(0,2);
  if(framed){const s=lines[0],bw=width(s,font)+6,bh=lh+6,bx=l+(w-bw>>1),by=t+(h-bh>>1);x.fillStyle=bg?"#"+bg:"#008080";x.fillRect(bx,by,bw,bh);x.strokeStyle=ink;x.strokeRect(bx+.5,by+.5,bw-1,bh-1);label(x,s,bx+3,by+3,ink,font);return}
  if(bg){x.fillStyle="#"+bg;x.fillRect(l,t,w,h)}else{x.drawImage(wallC,l,t,w,h,l,t,w,h)}lines.forEach((s,i)=>label(x,s,l+2,t+lh*(i+1),ink,font))}
const TRACK=[["Title","Ferry Window"],["Artist","Paper Lanterns"],["Album","Harbour Lights"],["Tracknum","2"],["Year","2024"],["Length","3:37"],["Playlist","2/11"],["Format","MP3"],["Bitrate","192 kbps"],["Frequency","44100 Hz"],["Filesize","5.10MiB"]];
function paintInfo(x,id){
  const ink=S.colors.ink,at=(s,l,t,on,w=0)=>{if(on){x.fillStyle=S.hl;x.fillRect(l-3,t-(w>150?1:0),w||width(s,UI)+6,w>150?17:15)}label(x,s,l,t,on?"#fff":ink)},pic=(k,l,t)=>x.drawImage(look(T.img["pop-"+k]),l,t);
  if(id==="none"){paintList(x,S.list);taskBar(x,true);plainText(x,TRACK.slice(0,5).flatMap(([k,v])=>[`[${k}]`,v]));return}
  paintList(x,S.list);taskBar(x,true);
  if(id==="tabs"){pic("tabs",3,3);at(TRACK[0][1],57,67,true);TRACK.slice(1,6).forEach(([k,v],i)=>{at(k,23,99+i*16);at(v,117,99+i*16)});const n="Next = File";at(n,304-width(n,UI),190)}
  if(id==="cover"){pic("art",3,3);x.save();x.imageSmoothingEnabled=true;x.drawImage(S.pv.art,15,32,106,106);x.restore();TRACK.slice(0,3).forEach(([,v],i)=>{const t=45+i*37;if(!i){x.fillStyle=S.hl;x.fillRect(133,t,171,15)}label(x,v,136,t,i?ink:"#fff")});
    TRACK.slice(3,7).forEach(([k,v],i)=>{const l=15+i%2*150,t=153+(i>>1)*16;at(k,l,t);at(v,l+56,t)})}
  if(id==="table"){pic("table",3,3);TRACK.slice(0,8).forEach(([k,v],i)=>{const t=48+i*17;if(!i){x.fillStyle=S.hl;x.fillRect(11,t,283,17)}label(x,k,17,t+1,i?ink:"#fff");label(x,v,108,t+1,i?ink:"#fff")});const c=partColors(),q=(k,l,t,w,h)=>{x.fillStyle=c[k];x.fillRect(l,t,w,h)};q("EDGE",295,44,14,92);q("HI",295,44,13,91);q("SHADE",296,45,12,90);q("FACE",296,45,11,89)}}
function paintTyping(x,id){
  paintList(x,S.list);taskBar(x,true);const ink=S.colors.ink,name="Night Dri";if(id==="none"){plainText(x,[name,"","ABCDEFG abcdefg !?\" @#$%+'","HIJKLMN hijklmn 789 &_()-`","OPQRSTU opqrstu 456 {}/<","VWXYZ., vwxyz.,0123 ~=[]*>"]);return}
  x.drawImage(look(T.img["pop-keys"]),20,33);label(x,name,35,62,ink);x.fillStyle=ink;x.fillRect(35+width(name,UI),62,1,15);x.fillStyle=S.hl;x.fillRect(140,89,40,38);x.fillRect(32,136,46,18);
  const big="35-Adobe-Helvetica-Bold",mid=(c,l,t,o,f=UI)=>label(x,c,l-(width(c,f)>>1),t,o,f);mid("v",160,90,"#fff",big);[..."rstu"].forEach((c,i)=>mid(c,52+i*24,101,ink));[..."wxyz"].forEach((c,i)=>mid(c,196+i*24,101,ink));mid("abc",55,138,"#fff")}
function packWindows(){
  const o=[],px=c=>c[0]>>3<<11|c[1]>>2<<5|c[2]>>3,col=k=>px(rgb(toned(k))),p=S.colors;
  o.push(0x3944,0x5035,1,S.say==="window"?1:S.say==="balloon"?2:0,col(p.paper),col(partColors().SHADE),col(S.hl),Object.keys(INFOS).indexOf(S.info)+1&3|(S.typing==="wheel"?4:0)); // "D95P"
  for(const k of[ASKS[S.ask].pic,S.say==="none"?null:"say",S.say==="balloon"?"tray":null]){
    if(!k){o.push(0);continue}
    const[above,below,left,tx,ty,right]=T.pops[k],c=readBmp(dress(T.img["pop-"+k],true)),d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;
    o.push(c.width,above,below,left,tx,ty,right,k==="tray"?0:col(p.ink));
    for(let i=0;i<d.length;i+=4){const v=px([d[i],d[i+1],d[i+2]]);o.push(d[i+3]?v===0xF81F||v===0x07FF?v-1:v:0xF81F)}} // pink is see-through, and Rockbox swaps one light blue
  const more=[...TYPES[S.typing].pics,...INFOS[S.info].pics],c=partColors();if(more.length)o.push(col(p.ink),col(S.hl),col("#ffffff"),col(c.FACE),col(c.HI),col(c.SHADE),col(c.EDGE),0);
  for(const k of more){ // these are packed as runs of one color
    const c=readBmp(dress(T.img["pop-"+k],true)),d=c.getContext("2d").getImageData(0,0,c.width,c.height).data,runs=[];
    for(let i=0,n=0,was=-1;i<d.length;i+=4){let v=px([d[i],d[i+1],d[i+2]]);v=d[i+3]?v===0xF81F||v===0x07FF?v-1:v:0xF81F;if(v===was&&n<c.width)runs[runs.length-2]++;else{runs.push(1,v);was=v}if(++n===c.width){n=0;was=-1}}
    o.push(c.width,c.height,runs.length/2,...runs)}
  const u=new Uint8Array(o.length*2),v=new DataView(u.buffer);o.forEach((n,i)=>v.setUint16(i*2,n,true));return u}
// The list screen, drawn from the same description and pictures that make up the theme.
const SONGS=["01 Low Tide","02 Ferry Window","03 Salt on the Radio","04 A Very Long Walk Home Along the Breakwater"],ALBUM="Harbour Lights";
function box(x,[l,t,w,h],bg,fn){x.save();x.beginPath();x.rect(l,t,w,h);x.clip();if(bg){x.fillStyle=`rgb(${flat(rgb("#"+bg))})`;x.fillRect(l,t,w,h)}fn&&fn();x.restore()}
const hue=c=>{const m=/^\{\{(\w+)\}\}$/.exec(c||"{{HL}}");return m?partColors()[m[1]].slice(1):c};
function paintList(x,id){
  const m=T.lists[id];
  if(!m){const r=rowOf(id);label(x,ALBUM,4,8,S.text);SONGS.forEach((s,i)=>{const y=24+i*r.h;if(i===1){x.fillStyle=S.hl;x.fillRect(0,y,W,r.h)}label(x,s,4,y+r.ty,i===1?"#fff":S.text,r.font)});return}
  const r=rowOf(id),[ax,ay,aw]=m.area;paintFrame(x,id,ALBUM);
  SONGS.forEach((s,i)=>{const on=i===1,y=ay+i*r.h,bg=on?hue(r.hl):r.bg===undefined?hue("{{PAPER}}"):r.bg&&hue(r.bg);
    box(x,[ax,y,aw,r.h],bg,()=>{});box(x,[ax+r.x,y,aw-r.x-3,r.h],"",()=>label(x,s,ax+r.x,y+r.ty,on?"#"+(r.sel||"FFFFFF"):bg?"#"+hue(r.fg||"{{INK}}"):S.text,r.font));
    if(r.icon!==false)x.drawImage(look((on?T.lists.largeprint.img:rowIcons(m))["row-note"]),ax+(r.ix??3),y+(r.h-16>>1))});
}
// Everything around the rows: the window, its title and what is playing beside it.
function paintFrame(x,id,name){
  const m=T.lists[id],t=m.title;
  m.frame.forEach(([k,l,o])=>x.drawImage(look(m.img[k]),l,o));
  box(x,t.at,t.bg&&hue(t.bg),()=>label(x,(t.pre||"")+name+(t.post||""),t.at[0]+(t.mid?t.at[2]-width(name,t.font)>>1:0),t.at[1],t.bg?"#"+hue(t.fg):S.text,t.font));
  if(m.paper)box(x,m.area,hue(m.paper));
  if(m.art)x.drawImage(S.pv.art,m.art[0],m.art[1]);
  (m.side||[]).forEach(([l,y,w,f,s])=>box(x,[l,y,w,f===UI?15:14],hue("{{FACE}}"),()=>label(x,s,l+Math.max(0,w-width(s,f)>>1),y,S.colors.ink,f)))}
// The lock screen: one of these windows on the wallpaper, or the time on black. With it off, the hold switch changes nothing on the screen.
const LOCKS={...T.locks,none:{label:"Off"}};
function paintLock(x,id){
  const m=T.locks[id];if(!m){desktop(x);taskBar(x);return}
  if(m.black){x.fillStyle="#000";x.fillRect(0,0,W,H);for(const[,l,t,w,h,c]of m.skin.matchAll(/%dr\((\d+),(\d+),(\d+),(\d+),([0-9A-F]{6})\)/g)){x.fillStyle="#"+c;x.fillRect(+l,+t,+w,+h)}}
  m.frame.forEach(([k,l,t])=>x.drawImage(look(m.img[k]),l,t));
  // The iPod moves the time of the screen saver every ten seconds. Here it is every two.
  if(m.black&&clock!==null){const[a,row]=SPOTS[Math.floor(clock/2000)%SPOTS.length],[big,...rest]=m.texts,[l,,w,h,f,b,c,[[,s]]]=big;texts(x,{texts:[[l,9+45*row,w,h,f,b,c,[[a,s]]],...rest]})}else texts(x,m)}
const SPOTS=[["c",1],["l",3],["r",0],["c",4],["r",2],["l",1]]; // the same places as in styles/locks/locks.py
// The CD Player screen, the same way: pictures, live text and bars from the style's description.
function paintPlay(x,id){
  const m=T.players[id];
  if(!m){paintClassic(x);return}
  const pic=k=>look(m.img[k]||T.img[k]);
  m.frame.forEach(([k,l,t])=>x.drawImage(pic(k),l,t));
  if(m.bar)playBar(x);
  m.show.forEach(([k,n,of,l,t])=>{const c=pic(k),h=c.height/of;if(k==="p-f"&&clock!==null)n=Math.floor(clock/200)%of;x.drawImage(c,0,n*h,c.width,h,l,t,c.width,h)});
  m.bars.forEach(([back,front,l,t,part,thumb])=>{const b=pic(back),f=m.fill?.[0]===front?progress(m.fill):pic(front),w=Math.round(b.width*(front==="meter"&&clock!==null?loud(back.endsWith("r")?1:0):part));x.drawImage(b,l,t);x.drawImage(f,0,0,w,b.height,l,t,w,b.height);if(thumb){const k=pic(thumb);x.drawImage(k,l+w-(k.width>>1),t)}});
  if(m.spec)spectrum(x,m.spec,pic("spec"),pic("specback"));
  texts(x,m);if(m.art)x.drawImage(S.covers[id],m.art[0],m.art[1])}
// Left and right take turns. Every bar follows the loudness of its side, up to a longest length that changes five times a second.
function spectrum(x,[l,t,bw,gap,h,longest],on,off){
  longest[clock===null?0:Math.floor(clock/200)%longest.length].forEach((k,i)=>{const n=Math.round(k*(clock===null?.8-.1*(i%2):loud(i%2))),at=l+i*(bw+gap);x.drawImage(off,at,t);if(n)x.drawImage(on,0,h-n,bw+gap,n,at,t+h-n,bw+gap,n)})}
function texts(x,m){m.texts.forEach(([l,t,w,h,f,bg,fg,runs])=>box(x,[l,t,w,h],bg&&hue(bg),()=>runs.forEach(([at,s])=>label(x,s,l+(at==="l"?0:Math.max(0,w-width(s,f))>>(at==="c"?1:0)),t,!bg&&fg==="FFFFFF"?S.text:"#"+hue(fg),f))))}
const pieces=(x,k)=>T.frames[k].forEach(([n,l,t])=>x.drawImage(look(T.img[n]),l,t));
const frameOf=(x,k,n,of,l,t)=>{const c=look(T.img[k]),h=c.height/of;x.drawImage(c,0,n*h,c.width,h,l,t,c.width,h)};
const slider=(x,k,l,t,w,h,part)=>{const at=Math.round(w*part);x.drawImage(look(T.img["trough-"+k]),l,t);x.drawImage(look(T.img["fill-"+k]),0,0,at,h,l,t,at,h);x.drawImage(look(T.img["thumb-"+k]),l+at-5,t)};
// The taskbar: what is playing, or the volume, and then the battery and the clock.
function tray(x){const ink=taskColors()[1];label(x,"91%",242-width("91%"),221,ink);frameOf(x,"battery-bar",9,12,242,221);label(x,"21:23",271+(43-width("21:23")>>1),221,ink)}
function taskBar(x,song){pieces(x,"bar");const[face,ink]=taskColors();x.fillStyle=face;for(const[l,w]of[[8,196],[208,34],[271,43]])x.fillRect(l,221,w,15);if(song)label(x,"Paper Lanterns - Low Tide",8,221,ink);tray(x)}
function playBar(x){pieces(x,"playerbar");const[face,ink]=taskColors();x.fillStyle=face;for(const[l,w]of[[138,68],[208,34],[271,43]])x.fillRect(l,221,w,15);slider(x,"vol",32,222,98,13,.74);label(x,"1 of 4",138,221,ink);tray(x)}
function paintClassic(x){
  desktop(x,true);pieces(x,"window");playBar(x);const c=S.colors;x.drawImage(S.covers.classic,96,70);
  frameOf(x,"state",1,5,173,73);frameOf(x,"shuffle",0,2,219,68);frameOf(x,"repeat",0,3,243,68);frameOf(x,"heart",0,2,249,100);
  x.drawImage(look(T.img["trough-side"]),86,70);x.drawImage(look(T.img["fill-side"]),0,12,4,33,86,82,4,33);
  for(const[l,t,w,s,bg,right]of[[92,125,155,"Paper Lanterns",c.paper],[92,150,155,"Low Tide",c.paper],[52,173,34,"1:30",c.face,1],[241,173,30,"3:37",c.face]]){x.fillStyle=bg;x.fillRect(l,t,w,15);label(x,s,right?l+w-width(s):l,t,c.ink)}
  slider(x,"song",90,174,148,14,.41)}
// Progress blocks in the highlight color, with white gaps.
function progress([,w,h,step]){const c=canvas(w,h),x=c.getContext("2d");x.fillStyle=S.colors.paper;x.fillRect(0,0,w,h);x.fillStyle=S.hl;for(let i=0;i<w;i+=step)x.fillRect(i,0,step-2,h);return c}
// The desktop icons: the main menu, or what shows around the classic CD Player window.
function desktop(x,behind,layout=S.desk){
  const m=seenMenu(),n=m.length,P=places(n,layout),on=Math.min(n-1,{rows:1,side:1,bottom:3,big:2}[layout]);
  const write=(s,l,t,w,h,font,hl)=>{x.save();x.beginPath();x.rect(l,t,w,h);x.clip();if(hl){x.fillStyle=S.hl;x.fillRect(l,t,w,h)}label(x,s,l+Math.max(0,w-width(s,font)>>1),t,hl?"#fff":S.text,font);x.restore()},name=id=>labelsOf(id).at(-1);
  if(layout==="big"){
    const at=behind?Math.max(0,m.indexOf("playing")):on;for(const[d,l,t]of beside(n))if(!behind||!inPlayer(l,t,32,32))x.drawImage(S.icons[m[(at+d+n*2)%n]],l,t);if(behind)return;
    x.drawImage(largeOf(S.icons[m[at]]),112,46);write(name(m[at]),0,152,W,27,"27-Adobe-Helvetica-Bold");write(aboutIt(m[at]),0,182,W,15,UI);return}
  m.slice(0,layout==="bottom"?P.cols:15).forEach((id,i)=>{const a=P.at(i);if(!behind||!inPlayer(a.x,a.y,32,32))x.drawImage(S.icons[id],a.x,a.y);if(layout==="bottom"&&(i!==on||behind)||behind&&inPlayer(a.l+16,a.t,P.w-32,P.h))return;write(id==="playing"&&!behind?S.names[2]:name(id),a.l,a.t,P.w,P.h,P.font,i===on&&!behind)})}
// One whole iPod screen on the wallpaper, in the user's colors. The iPod draws the album cover, so that stays as it is.
function paint(x,view,id){
  if(view==="boot"){paintBoot(x,id);return}
  x.drawImage(wallC,0,0);
  if(view==="lock")paintLock(x,id);else if(view==="play")paintPlay(x,id);else if(view==="usb"){paintUsb(x,S.list,id);taskBar(x,true)}else if(view==="quick"){paintQuick(x);taskBar(x,true)}else if(view==="ask")paintAsk(x,id);else if(view==="say")paintSay(x,id);else if(view==="info")paintInfo(x,id);else if(view==="typing")paintTyping(x,id);else if(view==="list"){paintList(x,id);taskBar(x,true)}else{desktop(x,false,Object.hasOwn(DESKS,id)?id:S.desk);taskBar(x)}
  toneScreen(x,view==="play"?T.players[id]?T.players[id].art:ART:view==="list"?T.lists[id]?.art:view==="info"&&id==="cover"?[15,32,106,106]:["usb","ask","say","typing"].includes(view)&&T.lists[S.list]?.art)}
let wallC;
const shown=()=>S.view==="play"?S.play:S.view==="boot"?S.boot:S.view==="usb"?S.usb:S.view==="lock"?S.lock:S.view==="ask"?S.ask:S.view==="say"?S.say:S.view==="info"?S.info:S.view==="typing"?S.typing:S.list;
const paintMain=()=>{const x=$("cv").getContext("2d");x.imageSmoothingEnabled=false;paint(x,S.view,shown())};
function live(fn){clock=moving?performance.now():null;try{fn()}finally{clock=null}}
// Ten pictures a second, like the iPod's level meters, and only of what is moving and in sight.
setInterval(()=>{if(!moving||document.hidden||!wallC)return;live(()=>{if(moves(S.view,shown()))paintMain();
  document.querySelectorAll("[data-style]").forEach(b=>{const{style:v,id}=b.dataset;if(!moves(v,id)||b.hidden||!b.offsetParent)return;const r=b.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)paint(b.querySelector("canvas").getContext("2d"),v,id)})})},100);
function moveButton(){const b=$("move");b.hidden=!moves(S.view,shown());b.setAttribute("aria-label",moving?"Pause the preview":"Play the preview");b.title=moving?"Pause":"Play";b.querySelector("path").setAttribute("d",moving?"M9 6v12M15 6v12":"M8.5 5.5v13l10-6.5z")}
$("move").onclick=()=>{moving=!moving;draw()};
function draw(redoWall){live(()=>drawAll(redoWall));moveButton()}
function drawAll(redoWall){
  $("hl-warn").hidden=lum(toned(S.hl))<=.183;$("t-warn").hidden=lum(toned(S.colors.t1))<=.183;$("mono-out").textContent=S.mono?S.mono+"%":"Off";$("art-note").hidden=!S.mono;
  if(redoWall||!wallC)wallC=wallCanvas();
  paintMain();
  if(!$("p-list").hidden)thumbs("look","list","play","usb","lock","ask","say","info","typing");if(!$("p-wall").hidden)thumbs("boot");if(!$("p-color").hidden)thumbs("scheme");if(!$("p-icons").hidden){packThumbs();thumbs("desk")}noteSoon();
  const d=wallC.getContext("2d").getImageData(0,24,W,192).data,sum=[0,0,0];for(let i=0;i<d.length;i+=16)for(let j=0;j<3;j++)sum[j]+=d[i+j];
  const a=grey(sum.map(v=>v/(d.length/16)),S.mono),b=grey(rgb(S.hl),S.mono);$("hl-blend").hidden=Math.max(...a.map((v,i)=>Math.abs(v-b[i])))>=28;$("tx-warn").hidden=ratio(hexOf(a.map(Math.round)),toned(S.text))>=2.2;
  $("cv").classList.toggle("drag",!!S.wall)}

function toneScreen(x,art){if(!S.mono)return;const a=art&&x.getImageData(...art);x.putImageData(tone(x.getImageData(0,0,W,H)),0,0);if(a)x.putImageData(a,art[0],art[1])}
// Small live pictures of every style, with the user's own wallpaper and colors.
function thumbs(...views){document.querySelectorAll("[data-style]").forEach(b=>{const v=b.dataset.style,id=b.dataset.id;if(!views.includes(v))return;b.hidden=id==="own"&&!(v==="scheme"?S.own:S.bootPic);if(b.hidden)return;const x=b.querySelector("canvas").getContext("2d");if(v==="scheme"||v==="look"&&id!==S.look){const was=[S.colors,S.hl,S.look],k=v==="look"?schemeIn(S.look=id):id;S.colors=k==="own"?S.own:SCHEMES[k].colors;S.hl=k===S.scheme?S.hl:SCHEMES[k].hl||S.hl;paint(x,"list",S.list==="classic"||S.list==="prompt"||S.list==="largeprint"?"explorer":S.list);[S.colors,S.hl,S.look]=was}else if(v==="look")paint(x,"list",S.list==="classic"||S.list==="prompt"||S.list==="largeprint"?"explorer":S.list);else paint(x,v,id);b.setAttribute("aria-pressed",id===S[v])})}

/* ---------- startup screen ---------- */
// Rockbox's logo is a plain 320x98 picture inside its program file, rockbox.ipod. Only those bytes and the checksum change,
// so it stays the user's own Rockbox version. The same picture is in the builds for the iPod Classic and the iPod Video.
// For a picture that fills the screen, the app swaps in its own build of Rockbox 4.0, with the picture at T.full[model].
const FULL=W*H*2,BOOT={w:W,h:98,y:10,size:W*98*2,probe:20132,bytes:"d9add9adb8a5b9a51aae169501004083",crc:637746765,sum:{ip6g:71,ipvd:5}};
// The blocks in the "Starting iPod" window. On the full screen the custom Rockbox draws them while it starts, so the picture gets an
// empty bar, and the program file says where the blocks go: 8 numbers after these 16 bytes.
const BAR={x:48,w:7,h:8,pitch:9,blocks:25,name:"Desktop95 bar 1\0"};
const barColor=()=>S.look==="l95"?"#000080":"#"+LOOKS[S.look].colors[5];
const barOf=id=>{const{logo,win}=S.bootOn[id==="own"&&!S.bootPic?"sky":id];return{y:logo?173:133,blocks:S.bootFull&&win?BAR.blocks:0}};
function findText(u,name){const p=[...name].map(c=>c.charCodeAt(0));for(let i=u.indexOf(p[0]);i>=0;i=u.indexOf(p[0],i+1))if(p.every((v,j)=>u[i+j]===v))return i+16;throw Error("This build of Rockbox is damaged. Install the app again.")}
function bootCanvas(id,bare){
  const h=S.bootFull?H:BOOT.h,c=canvas(W,h),x=c.getContext("2d");
  if(id==="own"&&!S.bootPic)id="sky";
  const{logo,win}=S.bootOn[id],put=k=>x.drawImage(S.boots[S.look][k+(S.bootFull?"-full":"")],0,0),both=logo&&win?"-both":"";
  const over=()=>{if(logo)put((id==="sky"?"sky-logo":"logo")+both);if(win){put("win"+both);if(S.bootFull&&!bare){const b=barOf(id);x.fillStyle=barColor();for(let i=0;i<Math.floor(b.blocks*started());i++)x.fillRect(BAR.x+i*BAR.pitch,b.y,BAR.w,BAR.h)}}return c};
  if(id!=="own"){put(id==="prompt"&&(logo||win)?"prompt-less":id);return over()}
  const p=S.bootPic,k=Math.max(W/p.width,h/p.height),sw=W/k,sh=h/k,t=S.bootPos/100;
  if(ownBoot?.pic!==p||ownBoot.h!==h||ownBoot.t!==t)ownBoot={pic:p,h,t,c:shrink(p,(p.width-sw)*t,(p.height-sh)*t,sw,sh,W,h)};
  x.drawImage(ownBoot.c,0,0);return over()}
let ownBoot=null; // the user's picture at the size of the screen, so a moving bar doesn't scale it again and again
function paintBoot(x,id){if(S.bootFull){x.drawImage(bootCanvas(id),0,0);return}x.fillStyle="#000";x.fillRect(0,0,W,H);x.drawImage(bootCanvas(id),0,BOOT.y);const v="Ver. 4.0";label(x,v,(W-width(v,SYS))>>1,H-8,"#fff",SYS)}
const SYS="08-Schumacher-Clean",BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
// The iPod's own pixels, 5+6+5 bits, with a fine pattern so skies don't show steps.
function pixels565(c){
  const d=c.getContext("2d").getImageData(0,0,c.width,c.height).data,o=new Uint8Array(c.width*c.height*2),q=(v,m,t)=>Math.min(m,Math.floor(v*m/255+t));
  for(let i=0,n=0;i<d.length;i+=4,n+=2){const p=i/4,t=(BAYER[(p/c.width&3)*4+(p%c.width&3)]+.5)/16,v=q(d[i],31,t)<<11|q(d[i+1],63,t)<<5|q(d[i+2],31,t);o[n]=v&255;o[n+1]=v>>8}
  return o}
function findLogo(u){
  const p=BOOT.bytes.match(/../g).map(h=>parseInt(h,16));
  for(let i=u.indexOf(p[0],BOOT.probe+8);i>=0;i=u.indexOf(p[0],i+1))if(p.every((v,j)=>u[i+j]===v)){const at=i-BOOT.probe;if(at+BOOT.size<=u.length&&crc(u.subarray(at,at+BOOT.size))===BOOT.crc)return at}
  return-1}
function summed(u,start){let sum=start;for(let i=8;i<u.length;i++)sum=sum+u[i]>>>0;new DataView(u.buffer).setUint32(0,sum);return u}
// Any version of the app's own build of Rockbox, going by the version text in it.
const OURS=[..."4.0-Desktop95"].map(c=>c.charCodeAt(0));
const isOurs=u=>{for(let i=u.indexOf(OURS[0]);i>=0;i=u.indexOf(OURS[0],i+1))if(OURS.every((v,j)=>u[i+j]===v))return true;return false};
// now = the program file on the iPod, kept = the copy made before the first change, if any, full = the app's build for this
// iPod, pic = the new picture, or null for Rockbox's own logo, bar = where its blocks go, sound = one of SOUNDS or none. Returns the new file.
function withStartup(now,kept,full,pic,bar,sound="none"){
  const model=String.fromCharCode(...now.subarray(4,8)),start=BOOT.sum[model];if(start===undefined)throw Error("This Rockbox is for another player. The startup screen works on the iPod Classic and the 5th gen iPod.");
  const at0=T.full[model],isFull=isOurs(now);
  if(isFull&&pic?.length!==FULL){if(!kept||findLogo(kept)<0)throw Error("The copy of the original Rockbox isn't on this iPod any more. Install Rockbox 4.0 again to get its logo back.");now=kept}
  if(pic?.length===FULL){if(!isFull)withStartup(now,kept,full,null);const out=full.slice(),o=new DataView(out.buffer),b=findText(out,BAR.name),c=rgb(barColor());out.set(pic,at0);[BAR.x,bar.y,BAR.w,BAR.h,BAR.pitch,bar.blocks,c[0]>>3<<11|c[1]>>2<<5|c[2]>>3].forEach((v,i)=>o.setUint16(b+i*2,v,true));putSound(o,findText(out,SOUND.name),sound);return summed(out,start)} // only if there is an original to go back to
  let at=findLogo(now),from=now;
  if(at<0&&kept&&kept.length===now.length&&(at=findLogo(kept))>=0){from=kept;for(let i=4;i<now.length;i++)if((i<at||i>=at+BOOT.size)&&now[i]!==kept[i]){at=-1;break}}
  if(at<0)throw Error("The app can't find the logo in this Rockbox version, so nothing was changed.");
  const out=from.slice();if(pic)out.set(pic,at);
  return summed(out,start)}

/* ---------- startup sound ---------- */
// The custom Rockbox plays these notes when it's done starting. Each is a sine that starts at once and fades: when it starts in
// ms, its pitch in Hz, how long it takes to fade in ms, and how loud it is, up to 1000 for all that sound at once. 16 notes at most.
const SOUND={name:"Desktop95 snd 1\0",notes:16,peak:8192,frames:64};
const SOUNDS={
  chime:{label:"Chime",notes:[[0,329.6,420,190],[0,659.3,260,70],[130,493.9,420,190],[130,987.8,240,60],[260,740,460,180],[260,1480,220,45],[430,987.8,620,170],[430,1975.5,260,35],[430,246.9,700,150]]},
  soft:{label:"Soft",notes:[[0,220,900,240],[90,329.6,850,200],[180,440,800,160],[270,554.4,750,130],[360,740,700,100],[360,1108.7,500,40]]},
  blips:{label:"Blips",notes:[[0,784,60,420],[0,2352,30,90],[110,1046.5,60,420],[110,3139.5,30,90],[220,784,60,380],[330,1568,110,420],[330,4704,40,70]]}};
// The same steps as startup_sound_more in the custom Rockbox, so what plays here is what plays there. Without the iPod's volume.
function soundSamples(id,rate){
  const F=SOUND.frames,blocks=rate/F|0,rise=Math.max(1,blocks*4/1000|0),notes=SOUNDS[id].notes.map(([at,hz,fade,level])=>({wait:at*blocks/1000|0,step:Math.round(hz*8)/8/rate*2*Math.PI,keep:1-1000/(fade*blocks),top:level/1000*SOUND.peak/32768,now:0,up:0,phase:0})),out=[];
  for(let more=true;more;){more=false;const mix=new Float32Array(F);
    for(const n of notes){if(n.wait>0){n.wait--;more=true;continue}
      const from=n.now,to=n.up<rise?n.top/rise*++n.up:from<1/32768?0:from*n.keep;if(!from&&!to)continue;more=true;n.now=to;
      for(let i=0;i<F;i++)mix[i]+=(from+(to-from)*i/F)*Math.sin(n.phase+n.step*i);n.phase+=n.step*F}
    if(more)out.push(mix)}
  const all=new Float32Array(out.length*F);out.forEach((b,i)=>all.set(b,i*F));return all}
let speaker=null,playing=null;
function playSound(id){
  playing?.stop();playing=null;if(id==="none")return;
  speaker??=new AudioContext();speaker.resume();const data=soundSamples(id,speaker.sampleRate),b=speaker.createBuffer(1,data.length,speaker.sampleRate);b.copyToChannel(data,0);
  playing=speaker.createBufferSource();playing.buffer=b;playing.connect(speaker.destination);playing.start()}
function putSound(o,at,id){const notes=id==="none"?[]:SOUNDS[id].notes;for(let i=0;i<8;i++)o.setUint16(at+i*2,i?0:notes.length,true);for(let i=0;i<SOUND.notes;i++)[0,1,2,3].forEach(k=>o.setUint16(at+16+i*8+k*2,Math.round((notes[i]?.[k]??0)*(k===1?8:1)),true))}

/* ---------- checks ---------- */
function nameProblem(s){
  if(!s.trim())return"Type a name.";
  if(/[%<>|;,#{}()]/.test(s))return"These don't work in a name: , ( ) % < > | ; # { }";
  if([...s].some(c=>!glyph(c)))return"The iPod font doesn't have one of these characters.";
  if(width(s.trim(),tile().font)>tile().w)return"Too long, it will be cut off. Shorten it.";
  return""}
function themeProblem(s,what="theme"){
  if(!s)return`Type a name for the ${what}.`;
  if(!/^[A-Za-z0-9][A-Za-z0-9 _-]*$/.test(s))return`Use only letters, numbers, spaces, - and _ in the ${what} name, starting with a letter or number.`;
  if(/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s))return"Windows doesn't allow that name. Choose another.";
  return""}
const lum=h=>{const[r,g,b]=rgb(h).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};

/* ---------- the desktop ---------- */
// The main menu: which icons it has, in which order, and how they are laid out.
const DESKS={rows:{label:"Rows"},side:{label:"Left side"},bottom:{label:"Bottom row"},big:{label:"Big icon"}};
// For each icon of Rockbox's own: its word in "root menu order", the number the skin gets for it (%LI), and what the big icon says about it.
const MAIN={files:["files",29,"Browse the folders"],database:["database",0,"Artists and albums"],playing:["wps",25,"Back to the CD Player"],settings:["settings",20,"Sound and display"],recording:["recording",21,"Record from the line in"],radio:["radio",28,"Listen to the radio"],
  playlists:["playlists",2,"Make and open playlists"],plugins:["plugins",9,"Games and small apps"],system:["system_menu",24,"Version and credits"],shortcuts:["shortcuts",10,"Your own quick links"]},MENU=MENU0;
// Icons to add. Bookmarks are Rockbox's own but hidden at first, and the others need the custom Rockbox, which reads them from menu.d95.
const ROCKS="/.rockbox/rocks/",ADDS=[["Cover Flow","run",ROCKS+"demos/pictureflow.rock","disc"],...[["2048"],["Blackjack"],["Brickmania"],["Bubbles"],["Chess","chessbox"],["Minesweeper"],["Pong"],["Rockblox"],["Snake"],["Solitaire"],["Sudoku"]].map(([n,f])=>[n,"run",`${ROCKS}games/${f||n.toLowerCase()}.rock`,"game"]),
  ...["Calculator","Calendar","Clock","Stopwatch"].map(n=>[n,"run",`${ROCKS}apps/${n.toLowerCase()}.rock`,{Calculator:"page",Calendar:"page"}[n]||"clock"]),["Bookmarks","marks","","marks","Recent bookmarks"],["Music","folder","/Music","folder","A folder"],["My mix","run","/","song","A song, playlist or file"],["Sleep","sleep","","clock","Sleep timer"],["Turn off","off","","power"]],
  KINDS={run:p=>p.endsWith(".rock")?"Play or open it":"Play it now",folder:()=>"Open this folder",sleep:()=>"Turns the timer on or off",off:()=>"Turns the iPod off",marks:()=>"Go on where you were"},SLOTS=["x1","x2","x3","x4","x5"];
const addedOf=id=>S.added.find(a=>a.id===id),usualMenu=()=>S.menu.join()===MENU.join();
const labelsOf=id=>addedOf(id)?[addedOf(id).name.trim()]:ICONS.find(([k])=>k===id)[1].map(i=>S.names[i]);
const aboutIt=id=>{const a=addedOf(id);return a?KINDS[a.kind](a.path):MAIN[id][2]};
// The picture three times as large. A picture of the user's own is made from the original, as long as the app still has it.
const large=new WeakMap;
function largeOf(c){if(!large.has(c)){const o=canvas(96,96),x=o.getContext("2d");x.imageSmoothingEnabled=false;x.drawImage(c,0,0,96,96);large.set(c,o)}return large.get(c)}
// Where the icon and the name of each of n places go.
function places(n,layout=S.desk){
  const big=S.bigNames;
  if(layout==="side"){const rows=big?4:5,dy=big?53:42,w=big?80:64,cols=Math.max(1,Math.min(320/w|0,Math.ceil(n/rows)));return{w,dy,cols,font:big?BIGGER[UI]:"11-Nimbus",h:big?18:11,down:big?33:31,at:i=>{const l=i%cols*w,y=4+(i/cols|0)*dy;return{x:l+(w-32>>1),y,l,t:y+(big?33:31)}}}}
  // A name is wider than the step to the next icon, so the row ends where the last name still fits.
  if(layout==="bottom"){const w=big?80:64,step=Math.max(32,Math.min(w,Math.floor((W-w)/Math.max(1,n-1)))),cols=Math.max(1,Math.min(1+((W-w)/step|0),n)),left=W-w-step*(cols-1)>>1,h=big?18:15;
    return{w,step,cols,left,font:big?BIGGER[UI]:UI,h,at:i=>({x:left+i*step+(w-32>>1),y:181,l:left+i*step,t:177-h})}}
  const t=tile();return{w:t.w,font:t.font,h:t.h,at:i=>{const l=i%t.cols*t.w,y=4+(i/t.cols|0)*66;return{x:l+(t.w-32>>1),y:y+8,l,t:y+t.y}}}}
// Around the big icon: how far away in the menu, and where. With few icons there are fewer, so none is there twice.
const beside=n=>[[-2,8,92],[-1,58,84],[1,230,84],[2,280,92]].filter(([o])=>n>=5||n>=3&&Math.abs(o)===1||n===2&&o===1);
// The radio counts only where it can't leave a gap, because few iPods have one.
const seenMenu=()=>S.menu.filter(k=>k!=="radio");
const SEL="%?Lc<%Vs(gradient)%Vg({{HL}},{{HL}},FFFFFF)|>";
// What a row of the menu is, told by its icon's number.
const markTest=o=>`%?if(%LT${o}, =, Recent Bookmarks)`;
function anyOf(f,other,o=""){
  const b=Array(31).fill(other);for(const id of MENU){const n=MAIN[id][1];if(n)b[n-1]=f(id)}
  for(const a of S.added)if(a.kind==="marks")b[9]=`${markTest(o)}<${f(a.id)}|${b[9]}>`;else b[31+SLOTS.indexOf(a.id)]=f(a.id);
  return`%?LI${o}<${Array.from(b,t=>t??other).join("|")}|${f("database")}>`}
const nameIn=id=>id==="playing"?"%?mp<{{N2}}|{{N3}}|{{N3}}|{{N3}}|{{N3}}>":addedOf(id)?addedOf(id).name.trim():`{{N${ICONS.find(([k])=>k===id)[1][0]}}}`;
const pictureLoads=at=>S.added.map(({id})=>`%xl(icon-${id},icon-${id}.bmp,${at},0)\n`).join("");
// Puts the chosen layout and the added icons into the .sbs. undesk does the opposite, so that the rest can be read like any theme.
function deskSbs(s){
  if(S.desk==="rows"&&!S.added.length)return s;
  const vp=(x,y,w,h,f)=>`%Vl(icon,${x},${y},${w},${h},${f})`,pic=id=>`%xd(icon-${id})`,n=seenMenu().length,P=places(n);
  let list,area=[0,4,320,212],loads=S.desk==="rows"?pictureLoads(16):pictureLoads(0),o="";
  if(S.desk==="rows"){const t=tile();list=`${t.w},66,tile`;o=vp(t.w-64>>1,8,64,32,"-")+`\n${anyOf(pic,"%xd(icon-item)")}\n`+vp(0,t.y,t.w,t.h,S.bigNames?7:2)+`%Vf(FFFFFF)\n${SEL}%ac${anyOf(nameIn,"%LT")}\n`}
  if(S.desk==="side"){
    area=[0,4,P.w*P.cols,212];list=`${P.w},${P.dy},tile`;loads+=`%Fl(8,${P.font}.fnt)\n`;
    o=vp(P.w-32>>1,0,32,32,"-")+`\n${anyOf(pic,"%xd(icon-item)")}\n`+vp(0,P.down,P.w,P.h,8)+`%Vf(FFFFFF)\n${SEL}%ac${anyOf(nameIn,"%LT")}\n`}
  if(S.desk==="bottom"){
    area=[P.left,150,Math.min(W-P.left,P.step*(P.cols+1)-1),66];list=`${P.step},66,tile`; // as wide as it can be with that many icons in it
    o=vp(P.w-32>>1,31,32,32,"-")+`\n${anyOf(pic,"%xd(icon-item)")}\n`+vp(0,27-P.h,P.w,P.h,S.bigNames?7:2)+`%Vf(FFFFFF)\n%?Lc<${SEL}%ac${anyOf(nameIn,"%LT")}>\n`}
  if(S.desk==="big"){
    list="320,212";const all=[...ICONS.map(([k])=>k),...S.added.map(a=>a.id)],about=id=>id==="playing"?`%?mp<Start the music|${Array(4).fill(aboutIt(id)).join("|")}>`:aboutIt(id);
    loads+=all.map(id=>`%xl(big-${id},icon-big-${id}.bmp,0,0)\n`).join("")+"%Fl(8,27-Adobe-Helvetica-Bold.fnt)\n";
    o=vp(112,42,96,96,"-")+`\n${anyOf(id=>`%xd(big-${id})`,"%xd(big-item)")}\n`+vp(0,148,320,27,8)+`%Vf(FFFFFF)\n%ac${anyOf(nameIn,"%LT")}\n`+vp(0,178,320,15,2)+`%Vf(FFFFFF)\n%ac${anyOf(about," ")}\n`+beside(n).map(([d,x,y])=>vp(x,y-4,32,32,"-")+`\n${anyOf(pic,"%xd(icon-item)",`(${d})`)}\n`).join("")}
  if(S.desk!=="rows")s=s.replace(/^(%xl\(icon-.*,)16,0\)$/gm,"$10,0)");
  return dyed(s.replace(/^%xl\(icon-radio,.*\n/m,t=>`${t}# desktop pictures\n${loads}# end of desktop pictures\n`).replace(/%Lb\(icon,[^)]*\)/,`%Lb(icon,${list})`)
    .replace(/^%Vi\(desk,[^)]*\)/m,`%Vi(desk,${area.join()},2)`).replace(/^%Vl\(icon,[^]*?(?=^%Vl\(row,)/m,()=>`# desktop\n# Names: {{HL}}|${S.names.map((_,i)=>`{{N${i}}}`).join("|")}\n${o}# end of desktop\n`))}
function undesk(s){
  const named=/^# Names: ([0-9A-Fa-f]{6})\|(.*)$/m.exec(s);if(!named)return s;
  const names=named[2].split("|"),std=resize(T.sbs,"classic").replace(/\{\{N(\d+)\}\}/g,(_,i)=>names[i]??"").replaceAll("{{HL}}",named[1]).replaceAll("{{WT}}","FFFFFF"),of=re=>re.exec(std)[0];
  return s.replace(/^# desktop pictures\n[^]*?^# end of desktop pictures\n/m,"").replace(/^(%xl\(icon-.*,)0,0\)$/gm,"$116,0)").replace(/%Lb\(icon,[^)]*\)/,()=>of(/%Lb\(icon,[^)]*\)/))
    .replace(/^%Vi\(desk,.*$/m,()=>of(/^%Vi\(desk,.*$/m)).replace(/^# desktop\n[^]*?^# end of desktop\n/m,()=>of(/^%Vl\(icon,[^]*?(?=^%Vl\(row,)/m))}
// Whether something is under the inside of the classic CD Player's window. Rockbox draws text there again and again, so nothing else may.
const inPlayer=(x,y,w,h)=>x<269&&x+w>52&&y<190&&y+h>68;
// The same icons behind the classic CD Player, whose window is drawn over them. There Playing is the one that was chosen.
function deskWps(s){
  if(S.desk==="rows"&&!S.added.length&&usualMenu())return s;
  const m=seenMenu(),P=places(m.length),font=S.desk==="side"?8:S.bigNames?7:2;let o="";
  const icon=(id,x,y)=>o+=inPlayer(x,y,32,32)?"":`%V(${x},${y},32,32,-)\n%xd(icon-${id})\n`;
  if(S.desk==="big")for(const[d,x,y]of beside(m.length))icon(m[(Math.max(0,m.indexOf("playing"))+d+m.length*2)%m.length],x,y);
  else m.slice(0,S.desk==="bottom"?P.cols:15).forEach((id,i)=>{const a=P.at(i);icon(id,a.x,a.y);if(S.desk!=="bottom"&&!inPlayer(a.l+16,a.t,P.w-32,P.h))o+=`%V(${a.l},${a.t},${P.w},${P.h},${font})%Vf(FFFFFF)\n%ac${id==="playing"?"{{N3}}":nameIn(id)}\n`});
  return dyed(s.replace(/^(%xl\(icon-.*,)16,0\)$/gm,"$10,0)").replace(/^%xl\(icon-radio,.*\n/m,t=>t+pictureLoads(0)+(font===8?`%Fl(8,${P.font}.fnt)\n`:"")).replace(/(# desktop icons and their names.*\n)[^]*?(?=# the window and)/,(_,a)=>a+o))}
// The choices, for opening the theme again, and what Rockbox itself reads: its own setting, and the added icons.
const deskNote=()=>S.desk==="rows"&&!S.added.length&&usualMenu()?"":`# Desktop: ${S.desk}\n# Icons: ${S.menu.join(", ")}\n`+S.added.map(a=>`# Added: ${[a.id,a.kind,a.pic,a.name.trim(),a.path].join(" | ")}\n`).join("");
function readDesk(s){
  const layout=/^# Desktop: (\w+)$/m.exec(s)?.[1],added=[...s.matchAll(/^# Added: (\w+) \| (\w+) \| (\w+) \| (.*?) \| (.*)$/gm)].map(([,id,kind,pic,name,path])=>({id,kind,pic,name,path}));
  return deskOk({desk:layout,added,menu:/^# Icons: (.*)$/m.exec(s)?.[1].split(", ")})}
// Only what the app knows, each once, and always Settings: Rockbox keeps that itself.
function deskOk(d){
  const ids=new Set,added=(Array.isArray(d.added)?d.added:[]).filter(a=>a&&(a.kind==="marks"?a.id==="bm":SLOTS.includes(a.id)&&Object.hasOwn(KINDS,a.kind))&&typeof a.name==="string"&&typeof a.path==="string"&&!ids.has(a.id)&&ids.add(a.id)).map(a=>({id:a.id,kind:a.kind,pic:Object.hasOwn(T.added,a.pic)?a.pic:"page",name:a.name.slice(0,20),path:a.path.slice(0,200)}));
  const known=[...MENU,...ids],menu=[...new Set(Array.isArray(d.menu)?d.menu.filter(k=>known.includes(k)):MENU)];if(!menu.includes("settings"))menu.push("settings");
  return{desk:Object.hasOwn(DESKS,d.desk)?d.desk:"rows",added,menu}}
const deskCfg=()=>`# the icons on the main menu\nroot menu order: ${S.menu.map(k=>k==="bm"?"bookmarks":MAIN[k]?.[0]||k).join()}\n`+(S.menu.includes("bm")?"use most-recent-bookmarks: on\n":"");
const menuFile=()=>S.added.filter(a=>a.kind!=="marks").map(a=>[a.id,a.kind,a.name.trim(),a.path].join("\t")+"\n").join("");
// A place on the iPod as Rockbox writes it. The way Windows writes it works too.
const cleanPath=s=>"/"+s.trim().replace(/^[A-Za-z]:/,"").replace(/[\\/]+/g,"/").replace(/^\/|\/$/g,"");
const pathProblem=a=>a.kind!=="run"&&a.kind!=="folder"?"":/[\t\n|<>"?*]/.test(a.path)?"A place on the iPod can't have these: | < > \" ? *":text(a.path).length>200?"That is too long.":a.path==="/"&&a.kind==="run"?"Type where it is on the iPod, such as /Music/My mix.m3u8":"";

/* ---------- theme in, theme out ---------- */
// The lock screen in a skin. Everything that always shows gets the name k, so that the hold switch (%mh) can hide it and show the lock
// screen. Lists are drawn by Rockbox itself, and only the custom build draws them again when the switch moves. That build also answers to
// %mr, the switch of a remote control the iPod doesn't have, so with any other Rockbox the lists stay and the taskbar has a note.
// Not on the recording, quick and USB screens. unlockSbs takes out what lockSbs puts in outside the backdrop lines, which nobody reads.
const HELD="%?and(%mr, %if(%cs, !=, 3), %if(%cs, !=, 10), %if(%cs, !=, 21))",NOTE="%?mh<iPod locked|";
const named=s=>s.replace(/^%V\((?!.*%VB)/gm,"%Vl(k,");
function lockSbs(s,m){
  if(!m)return s;
  // What decides which lists and windows show has to come before the first viewport, because a hidden one isn't read.
  const at=[];s=named(s).replace(/^(?:%\?if\(%cs, =, 10\)<\|)?%\?if\(%cs, =, 1\)<%VI\(desk\).*\n/m,t=>{at.push(t.trim());return""}).replace(/^(# USB picture:.*\n)(.*)\n/m,(_,a,t)=>{at.push(t);return a})
    .replace("# end of backdrop\n",()=>`%Vi(lock,0,0,1,1,2)\n%Vl(lockrow,0,0,1,1,-)\n${m.skin}# end of backdrop\n`)
    .replace(/^(%Vl\(k,8,221,196,15,2\)\n%Vs\(gradient\)%Vg\([^)]*\))(.*)$/m,(_,a,t)=>a+NOTE+t+">");
  return s.replace(/^%Vl/m,t=>`# lock screen\n${m.load}${HELD}<%VI(lock)%Lb(lockrow,1,1)%Vd(lock)|%Vd(k)${at.join("%Vd(k)")}>\n# end of lock screen\n${t}`)}
function unlockSbs(s){
  let main="";
  return s.replace(/\r/g,"").replace(/^# lock screen\n[^]*?%Vd\(lock\)\|%Vd\(k\)(.*)%Vd\(k\).*>\n# end of lock screen\n/m,(_,t)=>{main=t+"\n";return""}).replace(/^%Vl\(k,/gm,"%V(").replace(/^# backdrop:/m,t=>main+t)
    .replace(/^(%V\(8,221,196,15,2\)\n%Vs\(gradient\)%Vg\([^)]*\))%\?mh<iPod locked\|(.*)>$/m,(_,a,t)=>a+t)}
function lockWps(s,m){
  if(!m)return s;
  const on=[];s=named(s).replace(/^.*%Vd\(.*\n/gm,t=>{on.push(t.trim());return""});
  return s.replace(/^%Vl/m,t=>`${m.load}%?mh<%Vd(lock)|%Vd(k)${on.join("")}>\n${t}`).replace(/\n*$/,"\n")+m.skin}
function build(id){
  const f={},part=partColors(),L=T.lists[S.list],P=T.players[S.play],fill=s=>s.replace(/\{\{N(\d+)\}\}/g,(_,i)=>S.names[i].trim()).replaceAll("{{ID}}",id).replace(/\{\{(\w+)\}\}/g,(_,k)=>toned(part[k]).slice(1).toUpperCase());
  const quick=KEYS.filter(([k])=>S.quick[k]);
  f[`themes/${id}.cfg`]=text(fill(T.cfg).replace("008080",toned("#008080").slice(1).toUpperCase())+(T.locks[S.lock]?"# the screen stays on when the hold switch is turned on, or the lock screen could not be seen\nbacklight on button hold: normal\n":"")+(S.play==="hifi"?"# the level meters start at -24 dB instead of -60, so that they move with the music\npeak meter dbfs: on\npeak meter min: 24\npeak meter max: 0\n":P?.spec?"# the full range for the bars of the player\npeak meter dbfs: on\npeak meter min: 60\npeak meter max: 0\n":"")+deskCfg()+(quick.length?"# the settings on the Quick Screen\n"+quick.map(([k])=>`qs ${k}: ${S.quick[k]}\n`).join(""):""));
  // The first line and the color-*.bmp files remember the full colors, so the slider still works after reopening.
  f[`wps/${id}.sbs`]=text((S.mono?`# MONOCHROME ${S.mono} ${S.hl.slice(1).toUpperCase()}\n`:"")+(P?`# PLAYER ${S.play}\n`:"")+(S.scheme==="classic"?"":`# SCHEME ${S.scheme} ${COLORS.map(k=>S.colors[k].slice(1).toUpperCase()).join(" ")}\n`)+(S.text==="#ffffff"&&!S.bigList&&!S.bigNames?"":`# TEXT ${S.text.slice(1).toUpperCase()} ${S.bigList?"large":"normal"} ${S.bigNames?"large":"normal"}\n`)+(T.locks[S.lock]?`# LOCK ${S.lock}\n`:"")+(S.look==="l95"?"":`# LOOK ${S.look}\n`)+fill(lockSbs(deskSbs(resize(L?L.sbs:T.sbs,S.list)),T.locks[S.lock]))
    .replace("# USB picture: plug",(quick.length?`# Quick Screen: ${KEYS.map(([k])=>S.quick[k]||"as it is").join(", ")}\n`:"")+(S.ask==="none"&&S.say==="none"?"":`# Windows: ${S.ask}, ${S.say}\n`)+(S.info==="none"&&S.typing==="none"?"":`# Details: ${S.info}, ${S.typing}\n`)+deskNote()+`# USB picture: ${S.usb}`).replace(/(%Vl\(usb,\d+,\d+,(\d+),\d+,-\)\n%x\(cable,usb\.bmp,)\d+/,(_,a,w)=>a+(USB[S.usb].mid?w-200>>1:w-200)));
  // A CD Player style has a few colors of its own in the text, which the slider has to reach too.
  f[`wps/${id}.wps`]=text(fill(lockWps(P?dyed(P.wps).replace(/%(?:V[gf]|dr)\([^)]*\)/g,t=>S.mono?t.replace(/\b[0-9A-F]{6}\b/g,c=>toned("#"+c).slice(1).toUpperCase()):t):deskWps(resizeBehind(T.wps)),T.locks[S.lock])));
  for(const k of[S.bigList&&rowOf(S.list).font,S.bigNames&&tile().font])if(k)f[`fonts/${k}.fnt`]=b64bytes(T.fontFiles[k]);
  const px=(c,a,snap)=>writeBmp(tone(c.getContext("2d").getImageData(0,0,c.width,c.height),snap),a),raw=(c,a)=>writeBmp(c.getContext("2d").getImageData(0,0,c.width,c.height),a);
  for(const k in T.img)if(!k.startsWith("pop-"))f[`wps/${id}/${k}.bmp`]=dress(T.img[k],true);
  f[`wps/${id}/popups.d95`]=packWindows();
  f[`wps/${id}/usb.bmp`]=dress(T.usb[S.usb],true);
  if(S.typing==="wheel")f["fonts/35-Adobe-Helvetica-Bold.fnt"]=b64bytes(T.fontFiles["35-Adobe-Helvetica-Bold"]);
  if(L){
    const pics=rowIcons(L);for(const k in pics)f[`wps/${id}/${k}.bmp`]=dress(pics[k],true);
    // Icons on the selected row are drawn on the highlight color itself.
    if(L.row.icon!==false)for(const k of["folder","note","page","plugin","setting"]){const c=canvas(16,16),x=c.getContext("2d");x.fillStyle=S.hl;x.fillRect(0,0,16,16);x.drawImage(readBmp(b64bytes(T.lists.largeprint.img["row-"+k])),0,0);f[`wps/${id}/sel-${k}.bmp`]=px(c,false,true)}
    for(const k of L.fonts)f[`fonts/${k}.fnt`]=b64bytes(T.fontFiles[k])}
  if(P){
    for(const k in P.img)f[`wps/${id}/${k}.bmp`]=dress(P.img[k],true);
    if(P.fill)f[`wps/${id}/${P.fill[0]}.bmp`]=px(progress(P.fill),false,true);
    for(const k of P.fonts)f[`fonts/${k}.fnt`]=b64bytes(T.fontFiles[k])}
  const lock=T.locks[S.lock];if(lock){for(const k in lock.img)f[`wps/${id}/${k}.bmp`]=dress(lock.img[k],true);for(const k of lock.fonts)f[`fonts/${k}.fnt`]=b64bytes(T.fontFiles[k])}
  const wall=wallCanvas();f[`wps/${id}/wallpaper.bmp`]=px(wall,false,!S.wall);if(S.mono)f[`wps/${id}/color-wallpaper.bmp`]=raw(wall,false);
  for(const[k]of ICONS)if(S.icons[k]!==S.stock[k]){f[`wps/${id}/icon-${k}.bmp`]=px(S.icons[k],true);if(S.mono)f[`wps/${id}/color-icon-${k}.bmp`]=raw(S.icons[k],true)}
  for(const{id:k}of S.added){f[`wps/${id}/icon-${k}.bmp`]=px(S.icons[k],true);if(S.mono)f[`wps/${id}/color-icon-${k}.bmp`]=raw(S.icons[k],true)}
  if(S.desk==="big")for(const k of[...ICONS.map(([k])=>k),...S.added.map(a=>a.id)]){const c=largeOf(S.icons[k]);f[`wps/${id}/icon-big-${k}.bmp`]=px(c,true);if(S.mono)f[`wps/${id}/color-icon-big-${k}.bmp`]=raw(c,true)}
  if(S.desk==="big")f["fonts/27-Adobe-Helvetica-Bold.fnt"]=b64bytes(T.fontFiles["27-Adobe-Helvetica-Bold"]);if(S.desk==="side"){const k=places(1).font;f[`fonts/${k}.fnt`]=b64bytes(T.fontFiles[k])}
  f[`wps/${id}/menu.d95`]=text(menuFile());
  for(const k in T.extra)f[k]=b64bytes(T.extra[k]);
  return f}
function parseSbs(s,style){ // the template with holes is also the pattern that finds the names and the color
  const order=[],norm=t=>t.replace(/\r/g,"").trim();
  let known=norm(resize(T.lists[style]?.sbs||T.sbs,style));
  if(!s.includes("icon-radio"))known=known.replace(/%xl\(icon-radio,.*\n/,"").replace("%xd(icon-radio)","%xd(icon-item)").replace("{{N10}}","Open"); // from before version 1.6
  // From before version 2.8, when lists stayed behind the Quick Screen.
  if(!s.includes("%?if(%cs, =, 10)<|"))known=known.replace(/^# main menu: .*$/m,"# main menu: icons on the desktop. everything else: a plain list").replace(/^%\?if\(%cs, =, 10\)<\|(.*)>$/m,"$1");
  // From before version 1.7.1, when the first row painted the paper. That ran past the screen on the Recording screen.
  const L=T.lists[style],[,,aw,ah]=L?.area||[],paper=L?.paper?`%Vl(row,0,0,${aw},${ah},2)\n%?if(%LR, =, 1)<%dr(0,0,${aw},${ah},${L.paper})>\n`:"";
  // What is between these two lines is the same for everyone, and differs between versions.
  const bare=t=>t.replace(/# backdrop:[^]*# end of backdrop\n/,""),old=!s.includes("# backdrop:");known=bare(known);s=bare(norm(s));
  if(old)known=known.replace("%Vl(row,",paper+"%Vl(row,").replace("%wd\n","%wd\n%X(wallpaper.bmp)\n").replace(/(%Vi\(list,.*%Vf\()[\w{}]+/,"$1FFFFFF")
    .replace(/\| *%\?if\(%cs, =, 21\)<Connected to PC.*\{\{N5\}\}\| >>>/,style==="classic"?"":"| ");
  const p=known.split(/(\{\{\w+\}\})/).map(t=>{const m=/^\{\{(\w+)\}\}$/.exec(t);if(m){order.push(m[1]);return/^N\d/.test(m[1])?"([^|<>\\n]*?)":"([0-9a-fA-F]{6})"}return t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}).join("");
  const m=new RegExp("^"+p+"$").exec(norm(s));if(!m)return null;
  const o={};order.forEach((k,i)=>o[k]=m[i+1]);return o}
const COLORS=["face","paper","ink","t1","t2"];
// The design a saved theme was made from. whole is false if its text was changed by hand.
function readTheme(files){
  const was=S.look,look=/^(?:# [A-Z]+ .*\r?\n)*?# LOOK (\w+)\r?\n/.exec(new TextDecoder().decode(files.sbs.subarray(0,400)))?.[1];
  try{S.look=look||"l95";const o=readLook(files);o.d.look=S.look;return o}finally{S.look=was}}
function readLook(files){
  const d={names:[...S.names],icons:{},hl:S.hl,color:S.color};
  let sbs=new TextDecoder().decode(files.sbs);const mono=/^# MONOCHROME (\d+) ([0-9A-F]{6})\r?\n/.exec(sbs);if(mono)sbs=sbs.slice(mono[0].length);
  const player=/^# PLAYER (\w+)\r?\n/.exec(sbs);if(player)sbs=sbs.slice(player[0].length);
  const dye=/^# SCHEME (\w+)((?: [0-9A-F]{6}){5})\r?\n/.exec(sbs);if(dye)sbs=sbs.slice(dye[0].length);
  d.scheme=dye&&Object.hasOwn(SCHEMES,dye[1])?dye[1]:"classic";d.colors=dye?Object.fromEntries(dye[2].trim().split(" ").map((c,i)=>[COLORS[i],"#"+c.toLowerCase()])):{...SCHEMES.classic.colors};d.own=d.scheme==="own"?{...d.colors}:null;
  const tx=/^# TEXT ([0-9A-F]{6}) (large|normal) (large|normal)\r?\n/.exec(sbs);if(tx)sbs=sbs.slice(tx[0].length);
  const sized={text:tx?"#"+tx[1].toLowerCase():"#ffffff",bigList:tx?.[2]==="large",bigNames:tx?.[3]==="large"},was={text:S.text,bigList:S.bigList,bigNames:S.bigNames};Object.assign(d,sized);
  const held=/^# LOCK (\w+)\r?\n/.exec(sbs);if(held)sbs=sbs.slice(held[0].length);sbs=sbs.replace(/^# LOOK \w+\r?\n/,"");sbs=sbs.replace(/\r/g,"");if(held)sbs=unlockSbs(sbs);Object.assign(d,readDesk(sbs));d.lock=held&&Object.hasOwn(T.locks,held[1])?held[1]:"none";
  // In a monochrome theme only pictures of the user's own have a color-*.bmp; the other icons are the standard ones.
  let got=null,style="classic";try{Object.assign(S,sized);sbs=undesk(sbs);for(style of["classic",...Object.keys(T.lists)])if(got=parseSbs(sbs,style))break}finally{Object.assign(S,was)}
  const wall=readBmp(mono&&files["color-wallpaper"]||files.wallpaper),icons={};
  if(mono&&got)got.HL=mono[2];d.mono=mono?Math.min(100,+mono[1]):0;
  for(const[k]of ICONS){const u=files[(mono?"color-icon-":"icon-")+k];if(u)icons[k]=readBmp(u)}
  d.list=got?style:"classic";d.play=T.players[player?.[1]]?player[1]:"classic";const usb=/^# USB picture: (\w+)\r?$/m.exec(sbs)?.[1];d.usb=Object.hasOwn(USB,usb)?usb:"plug";const quick=/^# Quick Screen: (.*?)\r?$/m.exec(sbs)?.[1].split(", ");d.quick=quickOf(quick&&Object.fromEntries(KEYS.map(([k],i)=>[k,quick[i]])));const win=/^# Windows: (\w+), (\w+)\r?$/m.exec(sbs);d.ask=Object.hasOwn(ASKS,win?.[1])?win[1]:"none";d.say=Object.hasOwn(SAYS,win?.[2])?win[2]:"none";const det=/^# Details: (\w+), (\w+)\r?$/m.exec(sbs);d.info=Object.hasOwn(INFOS,det?.[1])?det[1]:"none";d.typing=Object.hasOwn(TYPES,det?.[2])?det[2]:"none";d.wall=wall;d.zoom=100;d.dark=0;d.cx=d.cy=.5;
  const q=wall.getContext("2d").getImageData(0,0,wall.width,wall.height).data;let one=true;
  for(let i=4;i<q.length&&one;i++)one=q[i]===q[i%4];
  if(one){d.wall=null;d.color="#"+[q[0],q[1],q[2]].map(v=>v.toString(16).padStart(2,"0")).join("")}
  for(const[k]of ICONS){const px=c=>c.getContext("2d").getImageData(0,0,c.width,c.height).data.join(),n=icons[k];d.icons[k]=n&&px(n)!==px(S.stock[k])?n:S.stock[k]}
  for(const a of d.added){const u=files[(mono?"color-icon-":"icon-")+a.id];const c=u&&readBmp(u);d.icons[a.id]=c&&dotsOf(c)!==dotsOf(S.extras[a.pic])?c:S.extras[a.pic]}
  for(const k in d.icons){const u=files[(mono?"color-icon-big-":"icon-big-")+k];if(u&&!Object.values(S.stock).includes(d.icons[k]))large.set(d.icons[k],readBmp(u))}
  d.names[10]=T.names[10];if(got){d.names=d.names.map((n,i)=>got["N"+i]??n);if(/^[0-9a-f]{6}$/i.test(got.HL))d.hl="#"+got.HL.toLowerCase()}
  return{whole:!!got,d}}
function open(files){note();const{whole,d}=readTheme(files);Object.assign(S,d);sync();return whole}

/* ---------- zip (stored, no compression) ---------- */
const CRC=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^n>>>1:n>>>1;return n>>>0});
const crc=u=>{let c=~0;for(const b of u)c=CRC[(c^b)&255]^c>>>8;return~c>>>0};
function zip(files){
  const now=new Date(),time=now.getHours()<<11|now.getMinutes()<<5|now.getSeconds()>>1,date=now.getFullYear()-1980<<9|now.getMonth()+1<<5|now.getDate(),parts=[],dir=[];let off=0,n=0;
  for(const[k,u]of Object.entries(files)){
    const name=text(k),head=new DataView(new ArrayBuffer(26));
    head.setUint16(0,20,true);head.setUint16(2,2048,true);head.setUint16(6,time,true);head.setUint16(8,date,true);head.setUint32(10,crc(u),true);head.setUint32(14,u.length,true);head.setUint32(18,u.length,true);head.setUint16(22,name.length,true);
    const hb=new Uint8Array(head.buffer),c=new DataView(new ArrayBuffer(14));c.setUint32(10,off,true);
    parts.push(Uint8Array.of(80,75,3,4),hb,name,u);dir.push(Uint8Array.of(80,75,1,2,20,0),hb,new Uint8Array(c.buffer),name);off+=30+name.length+u.length;n++}
  const size=dir.reduce((s,p)=>s+p.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,n,true);e.setUint16(10,n,true);e.setUint32(12,size,true);e.setUint32(16,off,true);
  const all=[...parts,...dir,new Uint8Array(e.buffer)],out=new Uint8Array(off+size+22);let p=0;for(const a of all){out.set(a,p);p+=a.length}return out}

/* ---------- interface ---------- */
const say=s=>$("status").textContent=s;
function fail(m){$("err").textContent=m||"";$("err").hidden=!m;if(m)$("err").scrollIntoView({block:"nearest"})}
function ask(title,msg,buttons){return new Promise(done=>{
  $("dlg-t").textContent=title;$("dlg-m").textContent=msg;$("dlg-b").replaceChildren(...buttons.map(([t,v],i)=>{const b=document.createElement("button");b.className="b"+(i===buttons.length-1?" go":"");b.textContent=t;b.onclick=()=>{$("dlg").close(v)};return b}));
  $("dlg").returnValue="";$("dlg").onclose=()=>done($("dlg").returnValue);$("dlg").showModal()})}
function tab(id){for(const t of document.querySelectorAll("[role=tab]")){const on=t.id===id;t.setAttribute("aria-selected",on);t.tabIndex=on?0:-1;$(t.getAttribute("aria-controls")).hidden=!on}}
document.querySelectorAll("[role=tab]").forEach((t,i,all)=>{t.onclick=()=>{tab(t.id);if(t.id==="t-list"&&!["play","usb","quick","ask","say","info","typing"].includes(S.view))showView("list");else draw();if(t.id==="t-save"){zipNote();drawThumbs();showBackups()}};t.onkeydown=e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){const n=all[(i+d+all.length)%all.length];n.click();n.focus()}}});
function showView(v){S.view=v;document.querySelectorAll("[data-view]").forEach(o=>o.setAttribute("aria-pressed",o.dataset.view===v));draw()}
document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>showView(b.dataset.view));
let onPick;
function pick(fn){onPick=fn;$("file").value="";$("file").click()}
// Any picture the browser can open, as a canvas of a sensible size.
function toCanvas(url){return new Promise((ok,no)=>{const im=new Image,bad=()=>no(Error("That couldn't be opened as a picture. Try a JPG or PNG."));im.onerror=bad;
  im.onload=()=>{if(!im.naturalWidth||!im.naturalHeight)return bad();const k=Math.min(1,2560/Math.max(im.naturalWidth,im.naturalHeight)),c=canvas(Math.max(1,Math.round(im.naturalWidth*k)),Math.max(1,Math.round(im.naturalHeight*k)));c.getContext("2d").drawImage(im,0,0,c.width,c.height);ok(c)};im.src=url})}
function readPicture(f,fn){const r=new FileReader,bad=e=>ask("Picture",e.message||"That file couldn't be opened.",[["OK","ok"]]);
  r.onload=()=>toCanvas(r.result).then(fn,bad);r.onerror=bad;r.readAsDataURL(f)}
$("file").onchange=()=>{const f=$("file").files[0];if(f)readPicture(f,onPick)};
/* A picture from a link. The app downloads it, because a web page may not read pictures from other websites. */
let linkTry=0;
function pickLink(fn){onPick=fn;$("link-url").value="";linkFail();$("link").showModal()}
function linkFail(m){$("link-err").textContent=m||"";$("link-err").hidden=!m;$("link-go").disabled=false;$("link-go").textContent="Use picture"}
function linkOf(s){s=s.trim();if(/^data:image\//i.test(s))return s;if(!s)throw Error("Paste a link first.");if(!/^[a-z][a-z0-9+.-]*:/i.test(s))s="https://"+s;
  let u;try{u=new URL(s)}catch{throw Error("That isn't a link. It should start with https://")}if(!/^https?:$/.test(u.protocol)||!u.hostname.includes(".")&&!u.port)throw Error("That isn't a link to a website. It should start with https://");return u.href}
$("link-form").onsubmit=async e=>{e.preventDefault();if($("link-go").disabled)return;const n=++linkTry;linkFail();
  try{const u=linkOf($("link-url").value);$("link-go").disabled=true;$("link-go").textContent="Getting it…";
    const c=await toCanvas(u.startsWith("data:")?u:"data:application/octet-stream;base64,"+await Host.fetch(u));
    if(n!==linkTry)return;linkFail();$("link").close();onPick(c)}catch(x){if(n===linkTry)linkFail(x.message)}};
$("link-no").onclick=()=>$("link").close();$("link").onclose=()=>linkTry++;
const setWall=c=>{S.wall=c;S.zoom=100;S.dark=0;S.cx=S.cy=.5;sync()};
$("pick-wall").onclick=()=>pick(setWall);$("link-wall").onclick=()=>pickLink(setWall);
$("plain").onclick=()=>{S.wall=null;sync()};
/* Pictures that are dropped on the window or pasted. On an icon's row it is for that icon, on the startup preview for the startup screen, and otherwise the wallpaper. */
function aim(el){const li=el?.closest?.("#icons li");return li?{at:li,use:c=>{li.setIcon(c);showView("desk");say("Icon changed")}}:{at:document.querySelector(".screen"),use:S.view==="boot"?c=>{setBoot(c);say("Startup picture changed")}:c=>{setWall(c);textView();say("Wallpaper changed")}}}
const webLink=s=>/^https?:\/\/\S+$/i.test(s=(s||"").trim())?s:"",typesIn=e=>e.target.closest?.("input[type=text]"),dialogOpen=()=>document.querySelector("dialog[open]");
function linkPicture(url,fn){pickLink(fn);$("link-url").value=url;$("link-form").requestSubmit()}
{let inside=false,lit=null;const light=el=>{if(el!==lit){lit?.classList.remove("drop");el?.classList.add("drop");lit=el}},ours=e=>!inside&&e.dataTransfer.types.some(t=>t==="Files"||t==="text/uri-list");
  addEventListener("dragstart",()=>inside=true);addEventListener("dragend",()=>inside=false); // the app's own pictures can be dragged too, which means nothing here
  addEventListener("dragover",e=>{if(!ours(e))return;e.preventDefault();const no=dialogOpen();e.dataTransfer.dropEffect=no?"none":"copy";light(no?null:aim(e.target).at)});
  addEventListener("dragleave",e=>{if(!e.relatedTarget)light(null)});
  addEventListener("drop",e=>{light(null);if(!ours(e))return;e.preventDefault();if(dialogOpen())return;
    const f=e.dataTransfer.files[0],url=webLink(e.dataTransfer.getData("text/uri-list").split(/\r?\n/).find(l=>l&&l[0]!=="#")),{use}=aim(e.target);if(f)readPicture(f,use);else if(url)linkPicture(url,use)})}
addEventListener("paste",e=>{
  const f=[...e.clipboardData.files].find(f=>f.type.startsWith("image/")),words=e.clipboardData.getData("text/plain");if(typesIn(e)&&words)return;
  if($("link").open){if(f){e.preventDefault();$("link").close();readPicture(f,onPick)}return}if(dialogOpen())return;
  const{use}=aim(document.activeElement);if(f){e.preventDefault();readPicture(f,use)}else if(webLink(words)&&!typesIn(e)){e.preventDefault();linkPicture(webLink(words),use)}});
$("drop-hint").hidden=$("drop-icon").hidden=!!Host.android;
$("zoom").oninput=e=>{S.zoom=+e.target.value;draw(1)};
$("dark").oninput=e=>{S.dark=+e.target.value;draw(1)};
{let last;const cv=$("cv");
  cv.onpointerdown=e=>{if(S.wall){last=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)}};
  cv.onpointermove=e=>{if(!last)return;const k=Math.max(W/S.wall.width,H/S.wall.height)*S.zoom/100*cv.clientWidth/W;S.cx-=(e.clientX-last[0])/k/S.wall.width;S.cy-=(e.clientY-last[1])/k/S.wall.height;last=[e.clientX,e.clientY];draw(1)};
  cv.onpointerup=cv.onpointercancel=()=>last=null}
/* A color wheel: angle = hue, distance from the middle = saturation, with a slider for brightness and a box for the code. */
const hsvHex=(h,s,v)=>"#"+[5,3,1].map(n=>{const k=(n+h/60)%6;return Math.round(255*v*(1-s*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,"0")}).join("");
function hexHsv(x){const[r,g,b]=rgb(x).map(c=>c/255),v=Math.max(r,g,b),d=v-Math.min(r,g,b);
  return[d?60*(v===r?((g-b)/d+6)%6:v===g?(b-r)/d+2:(r-g)/d+4):0,v?d/v:0,v]}
function colorWheel(box,onChange){
  box.innerHTML='<div class="wheel" role="slider" tabindex="0" aria-label="Color wheel" aria-valuemin="0" aria-valuemax="359"><i></i></div><div class="side"><div class="chip"></div><label class="f">Color code <input type="text" maxlength="7" spellcheck="false" autocomplete="off"></label></div><label class="s">Brightness <input type="range" class="bright" min="0" max="100"></label>';
  const wheel=box.querySelector(".wheel"),dot=box.querySelector("i"),chip=box.querySelector(".chip"),code=box.querySelector("[type=text]"),bright=box.querySelector(".bright");
  let h=0,s=0,v=0,hex="";
  const paint=()=>{const a=h*Math.PI/180;dot.style.left=50+50*s*Math.cos(a)+"%";dot.style.top=50+50*s*Math.sin(a)+"%";dot.style.background=chip.style.background=hex;wheel.style.setProperty("--k",1-v);
    bright.value=Math.round(v*100);bright.style.setProperty("--full",hsvHex(h,s,1));if(document.activeElement!==code)code.value=hex;wheel.setAttribute("aria-valuenow",Math.round(h)%360);wheel.setAttribute("aria-valuetext",hex)};
  const change=()=>{hex=hsvHex(h,s,v);paint();onChange(hex)};
  let held=false;
  const at=e=>{const r=wheel.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1;h=(Math.atan2(y,x)*180/Math.PI+360)%360;s=Math.min(1,Math.hypot(x,y));if(v<.04)v=1;change()};
  wheel.onpointerdown=e=>{held=true;wheel.setPointerCapture(e.pointerId);at(e)};wheel.onpointermove=e=>held&&at(e);wheel.onpointerup=wheel.onpointercancel=()=>held=false;
  wheel.onkeydown=e=>{const d={ArrowRight:[4,0],ArrowLeft:[-4,0],ArrowUp:[0,.04],ArrowDown:[0,-.04]}[e.key];if(!d)return;e.preventDefault();h=(h+d[0]+360)%360;s=Math.max(0,Math.min(1,s+d[1]));change()};
  bright.oninput=()=>{v=bright.value/100;change()};
  code.oninput=()=>{const m=/^#?([0-9a-f]{6})$/i.exec(code.value.trim());if(m){set("#"+m[1].toLowerCase());onChange(hex)}};code.onblur=()=>code.value=hex;
  function set(x){if(x===hex)return;const n=hexHsv(x);if(n[1]&&n[2])h=n[0];if(n[2])s=n[1];v=n[2];hex=x;paint()} // black and grey keep the last hue
  return set}
const setWallWheel=colorWheel($("plain-tools"),c=>{S.color=c;draw(1)}),setHlWheel=colorWheel($("hl-tools"),c=>setHl(c));
function setHl(h){S.hl=h;setHlWheel(h);[...$("sw").children].forEach(b=>b.setAttribute("aria-pressed",b.dataset.c===h));draw()}
let otherText=false; // "Other" was chosen, even if its color is still white or black
const setTxWheel=colorWheel($("tx-tools"),c=>{S.text=c;textView()});
function syncText(){const plain=!otherText&&["#ffffff","#000000"].includes(S.text);$("tx").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",plain?b.dataset.c===S.text:!b.dataset.c));$("tx-tools").hidden=plain;setTxWheel(S.text);
  document.querySelectorAll("[data-big] button").forEach(b=>b.setAttribute("aria-pressed",!!b.dataset.on===S[b.parentNode.dataset.big]))}
// The nearest screen with text on the wallpaper.
function textView(){if(S.view==="desk"||S.view==="list"&&!T.lists[S.list]?.paper||S.view==="play"&&["desktop","fataltune"].includes(S.play))draw();else showView("desk")}
$("tx").querySelectorAll("button").forEach(b=>b.onclick=()=>{otherText=!b.dataset.c;if(b.dataset.c)S.text=b.dataset.c;syncText();textView()});
document.querySelectorAll("[data-big] button").forEach(b=>b.onclick=()=>{const k=b.parentNode.dataset.big;S[k]=!!b.dataset.on;syncText();if(k==="bigNames")iconRows();showView(k==="bigNames"?"desk":"list")});
// A scheme brings its own highlight color, which can still be changed after.
function setScheme(id){S.scheme=id;S.colors={...id==="own"?S.own:SCHEMES[id].colors};syncOwn();showView(windowView());if(SCHEMES[id].hl)setHl(SCHEMES[id].hl)}
// A look brings its color scheme, and its desktop color and icons unless the user has others.
function setLook(id){
  const mac=o=>S.packs[o==="lmac"?"paper":"stock"],mine=mac(S.look);if(ICONS.every(([k])=>dotsOf(S.icons[k])===dotsOf(mine[k]))){S.icons={...S.icons,...mac(id)};iconRows()}
  const lcd=c=>hexOf(flat(rgb(c))),plain=lcd(S.color)===lcd(deskOf(S.look)); // a saved theme has the color as the iPod shows it
  S.look=id;if(plain){S.color=deskOf(id);setWallWheel(S.color);wallC=null}
  const v=S.view;setScheme(schemeIn(id));if(S.view==="usb"&&v!=="usb"&&!UNDYED.includes(S.play))showView("play")}
// The user's own: from the window and title bar colors, everything else follows.
let ownPart="face";
const setOwnWheel=colorWheel($("own-tools"),c=>{
  const o={...S.colors,[ownPart]:c},light=lum(o.face)>.2;
  if(ownPart==="face"){o.ink=light?"#000000":"#e8e8e8";o.paper=hexOf(light?mix(rgb(c),[255,255,255],.9):mix(rgb(c),[0,0,0],.45))}else o.t2=hexOf(mix(rgb(c),[255,255,255],.35));
  S.scheme="own";S.colors=o;S.own={...o};const v=windowView();if(v!==S.view)showView(v);else draw()});
// Colors that go with the wallpaper: the hue there is most of for the windows, and the next one, if there is one, for the highlight.
function wallScheme(){
  const d=wallC.getContext("2d").getImageData(0,24,W,192).data,much=Array(24).fill(0),x=Array(24).fill(0),y=Array(24).fill(0),sat=Array(24).fill(0),sum=[0,0,0];let n=0,all=0;
  for(let i=0;i<d.length;i+=16,n++){const c=[d[i],d[i+1],d[i+2]],[h,s,v]=hexHsv(hexOf(c)),k=Math.floor(h/15)%24,w=s*v,a=h*Math.PI/180;c.forEach((v,j)=>sum[j]+=v);much[k]+=w;all+=w;x[k]+=w*Math.cos(a);y[k]+=w*Math.sin(a);sat[k]+=w*s}
  const near=(l,k)=>l[(k+23)%24]+l[k]+l[(k+1)%24],best=ok=>[...much.keys()].filter(ok).sort((a,b)=>near(much,b)-near(much,a))[0],hue=k=>(Math.atan2(near(y,k),near(x,k))*180/Math.PI+360)%360;
  const grey=all/n<.04,avg=sum.map(v=>v/n),one=best(()=>true),far=best(k=>{const a=Math.abs(k-one);return Math.min(a,24-a)>3}),two=near(much,far)>near(much,one)*.15?far:one;
  const h=hue(one),s=k=>grey?0:Math.min(.95,Math.max(.45,near(sat,k)/near(much,k))),dark=lum(hexOf(avg.map(Math.round)))<.12;
  // White text has to be readable on title bars and on the highlight, and the highlight has to stand out from the wallpaper.
  const deep=(h,s,ok=()=>true)=>{const all=[.65,.55,.45,.35,.25,.15].map(v=>hsvHex(h,s,v)).filter(c=>lum(c)<=.17);return all.find(ok)||all[0]};
  const face=hsvHex(h,grey?0:dark?.35:.13,dark?.25:.84),t1=deep(h,s(one));
  return{colors:{face,paper:hexOf(dark?mix(rgb(face),[0,0,0],.45):mix(rgb(face),[255,255,255],.9)),ink:dark?"#e8e8e8":"#000000",t1,t2:hexOf(mix(rgb(t1),[255,255,255],.35))},hl:deep(hue(two),s(two),c=>Math.max(...rgb(c).map((v,i)=>Math.abs(v-avg[i])))>=32)}}
$("match").onclick=()=>{note();const{colors,hl}=wallScheme();S.own=colors;setScheme("own");setHl(hl);say("Colors match the wallpaper")};
// The nearest screen that shows a window.
const UNDYED=["fataltune","amplist","ampcover","ampwide"]; // CD Players without a window in the colors of the scheme
function windowView(){return S.view==="play"&&!UNDYED.includes(S.play)||S.view==="usb"||["quick","ask","say","info","typing"].includes(S.view)||S.view==="list"&&T.lists[S.list]?.paper&&S.list!=="prompt"?S.view:T.lists[S.list]?.paper?"list":"usb"}
function syncOwn(){document.querySelectorAll("#own-part button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.part===ownPart));setOwnWheel(S.colors[ownPart])}
document.querySelectorAll("#own-part button").forEach(b=>b.onclick=()=>{ownPart=b.dataset.part;syncOwn()});
$("sw").append(...SWATCHES.map(c=>{const b=document.createElement("button");b.dataset.c=c.toLowerCase();b.style.background=c;b.setAttribute("aria-label",c);b.onclick=()=>setHl(b.dataset.c);return b}));
const TITLES={files:"Files",database:"Database",playing:"Now playing",settings:"Settings",recording:"Recording",playlists:"Playlists",plugins:"Plugins",system:"System",radio:"FM Radio, 5th gen only",shortcuts:"Shortcuts",item:"Anything else"};
const labelled=a=>`${ADDS.find(([,k,p])=>k===a.kind&&(k!=="run"||p===a.path))?.[4]||{folder:"A folder",run:a.path.endsWith(".rock")?"Game or app":"A song, playlist or file"}[a.kind]||a.name}`;
function iconRows(){
  const hidden=[...MENU,...S.added.map(a=>a.id)].filter(k=>!S.menu.includes(k)),shown=new Set(S.menu);
  $("icons").replaceChildren(...[...S.menu,...hidden,"item"].map(k=>{
  const own=addedOf(k),ns=own?[]:ICONS.find(([i])=>i===k)[1],title=own?labelled(own):TITLES[k];
  const li=document.createElement("li"),c=canvas(32,32),n=document.createElement("div"),a=document.createElement("div"),btn=(t,fn,to=a,name=t)=>{const b=document.createElement("button");b.className="b";b.textContent=t;b.setAttribute("aria-label",`${name} for ${title}`);b.onclick=fn;to.append(b);return b};
  li.dataset.icon=k;li.classList.toggle("off",k!=="item"&&!shown.has(k));c.getContext("2d").drawImage(S.icons[k],0,0);n.className="n";a.className="a";let show=()=>{};
  if(k!=="item"){
    const top=document.createElement("div"),l=document.createElement("label"),box=document.createElement("input"),at=S.menu.indexOf(k);top.className="top";l.className="show";box.type="checkbox";box.checked=at>=0;box.disabled=k==="settings";
    l.append(box,k==="settings"?"Always shown":"Show");box.setAttribute("aria-label",`Show ${title}`);
    // One that comes back goes where it usually is: after the nearest shown one before it.
    box.onchange=()=>{if(!box.checked)S.menu=S.menu.filter(i=>i!==k);else{let at=S.menu.length;if(!own){at=0;for(let j=MENU.indexOf(k)-1;j>=0;j--){const i=S.menu.indexOf(MENU[j]);if(i>=0){at=i+1;break}}}S.menu=S.menu.toSpliced(at,0,k)}iconRows();showView("desk");again(k,"[type=checkbox]")};
    const again=(k,what)=>document.querySelector(`#icons [data-icon="${k}"] ${what}`)?.focus(),move=d=>{S.menu=S.menu.with(at,S.menu[at+d]).with(at+d,k);iconRows();showView("desk");const b=document.querySelectorAll(`#icons [data-icon="${k}"] .top .b`)[d>0?1:0];(b.disabled?b.parentNode.querySelector(".b:not(:disabled)"):b)?.focus()};
    top.append(l);btn("↑",()=>move(-1),top,"Move up").disabled=at<1;btn("↓",()=>move(1),top,"Move down").disabled=at<0||at===S.menu.length-1;n.append(top)}
  const field=(name,value,problem,set)=>{const l=document.createElement("label"),inp=document.createElement("input"),w=document.createElement("span");l.append(name,inp);inp.type="text";inp.value=value;inp.spellcheck=false;w.className="warn";
    const chk=()=>{const p=problem(inp.value);w.textContent=p;w.hidden=!p};inp.oninput=()=>{set(inp.value);chk();show();draw()};chk();n.append(l,w);return inp};
  if(own){const put=o=>S.added=S.added.map(a=>a.id===k?{...a,...o}:a);field(title,own.name,nameProblem,v=>put({name:v})).maxLength=20;
    if(own.kind==="run"||own.kind==="folder"){const f=field("Where it is on the iPod",own.path,()=>pathProblem(addedOf(k)),v=>put({path:cleanPath(v)}));f.maxLength=220;f.onblur=()=>{const p=addedOf(k)?.path;if(p)f.value=p}}}
  else if(!ns.length)n.append("Anything else on the main menu");
  ns.forEach(i=>field(ns.length>1?(i===2?"When stopped":"When playing"):title,S.names[i],nameProblem,v=>S.names[i]=v).maxLength=20);
  const setIcon=src=>{const m=Math.max(src.width,src.height),fit=z=>{const w=Math.max(1,Math.round(src.width*z/m)),h=Math.max(1,Math.round(src.height*z/m)),o=canvas(z,z);o.getContext("2d").drawImage(shrink(src,0,0,src.width,src.height,w,h),(z-w)>>1,(z-h)>>1);return o},o=fit(32);large.set(o,m>32?fit(96):largeOf(o));S.icons[k]=o;iconRows();draw()};li.setIcon=setIcon;
  btn("Picture",()=>pick(setIcon));btn("Link",()=>pickLink(setIcon));
  const stock=own?S.extras[own.pic]:S.stock[k],reset=btn("Reset",()=>{S.icons[k]=stock;ns.forEach(i=>S.names[i]=T.names[i]);iconRows();draw()});show=()=>reset.hidden=S.icons[k]===stock&&ns.every(i=>S.names[i]===T.names[i]);show();
  if(own)btn("Remove",()=>{S.added=S.added.filter(a=>a.id!==k);S.menu=S.menu.filter(i=>i!==k);delete S.icons[k];iconRows();showView("desk");$("add-what").focus()});
  li.append(c,n,a);return li}));
  const free=SLOTS.find(i=>!addedOf(i));[...$("add-what").options].forEach((o,i)=>o.disabled=ADDS[i][1]==="marks"?!!addedOf("bm"):!free);if($("add-what").selectedOptions[0]?.disabled)$("add-what").value=[...$("add-what").options].find(o=>!o.disabled)?.value??"";$("add-go").disabled=!$("add-what").value;$("add-full").hidden=!!free;
  $("menu-reset").hidden=usualMenu()&&!S.added.length;$("desk-full").hidden=!(S.desk==="bottom"&&seenMenu().length>places(seenMenu().length).cols||seenMenu().length>15)}
$("add-what").append(...ADDS.map(([n,,,,long],i)=>new Option(long||n,i)));
$("add-go").onclick=()=>{const[name,kind,path,pic]=ADDS[$("add-what").value],id=kind==="marks"?"bm":SLOTS.find(i=>!addedOf(i));if(!id)return;
  note();S.added=[...S.added,{id,kind,pic,name,path}];S.menu=[...S.menu,id];S.icons[id]=S.extras[pic];iconRows();showView("desk");document.querySelector(`#icons [data-icon="${id}"] [type=text]`).focus()};
$("menu-reset").onclick=()=>{note();S.menu=[...MENU];for(const{id}of S.added)delete S.icons[id];S.added=[];iconRows();showView("desk")};
const BOOTS={sky:{label:"Sky"},window:{label:"Window"},prompt:{label:"Prompt"},own:{label:"Your picture"}};
for(const[box,view,styles]of[["looks","look",LOOKS],["desks","desk",DESKS],["lists","list",T.lists],["players","play",T.players],["usbs","usb",USB],["locks","lock",LOCKS],["asks","ask",ASKS],["says","say",SAYS],["infos","info",INFOS],["typings","typing",TYPES],["schemes","scheme",SCHEMES],["boots","boot",BOOTS]])$(box).append(...[...["boot","usb","lock","desk","ask","say","info","typing","scheme","look"].includes(view)?[]:["classic"],...Object.keys(styles)].map(id=>{const b=document.createElement("button"),n=document.createElement("span");b.dataset.style=view;b.dataset.id=id;n.textContent=styles[id]?.label||"Classic";b.append(canvas(W,H),n);b.onclick=()=>{if(view==="scheme"){setScheme(id);return}if(view==="desk"){S.desk=id;iconRows();showView("desk");return}if(view==="look"){setLook(id);return}S[view]=id;if(view==="boot")bootTools();showView(view)};return b}));
$("quicks").append(...KEYS.map(([k,name])=>{const l=document.createElement("label"),s=document.createElement("select");l.className="f";s.dataset.quick=k;
  s.append(...[["","As it is on the iPod"],["-","Nothing"],...Object.entries(QUICK).map(([id,[n]])=>[id,n]).sort((a,b)=>a[1]<b[1]?-1:1)].map(([v,t])=>new Option(t,v)));s.onchange=()=>{S.quick={...S.quick,[k]:s.value};showView("quick")};l.append(name+" ",s);return l}));
const syncQuick=()=>document.querySelectorAll("[data-quick]").forEach(s=>s.value=S.quick[s.dataset.quick]);
function bootTools(){
  $("boot-tools").hidden=S.boot!=="own";$("boot-pos").value=S.bootPos;for(const k of["logo","win"])$("boot-"+k).checked=S.bootOn[S.boot][k];document.querySelectorAll("#boot-size button").forEach(b=>b.setAttribute("aria-pressed",!!b.dataset.full===S.bootFull));
  $("boot-sound").hidden=!S.bootFull;document.querySelectorAll("#sounds button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.sound===S.bootSound));$("play-sound").disabled=S.bootSound==="none";
  $("boot-note").textContent=S.bootFull?"Uses a custom build of Rockbox 4.0, which the app puts on your iPod. The bar in the Starting iPod window really fills up, and the lock screen works on menus and lists too. Your iPod needs Rockbox 4.0 already.":"Keeps your own Rockbox and changes only its logo, a strip near the top of the screen."}
document.querySelectorAll("#boot-size button").forEach(b=>b.onclick=()=>{S.bootFull=!!b.dataset.full;bootTools();showView("boot")});
$("sounds").append(...["none",...Object.keys(SOUNDS)].map(id=>{const b=document.createElement("button");b.dataset.sound=id;b.textContent=SOUNDS[id]?.label||"Off";b.onclick=()=>{S.bootSound=id;bootTools();draw();playSound(id)};return b}));
$("play-sound").onclick=()=>playSound(S.bootSound);
for(const k of["logo","win"])$("boot-"+k).onchange=e=>{S.bootOn[S.boot][k]=e.target.checked;showView("boot")};
const setBoot=c=>{S.bootPic=c;S.boot="own";S.bootPos=50;bootTools();showView("boot")};
$("pick-boot").onclick=()=>pick(setBoot);$("link-boot").onclick=()=>pickLink(setBoot);
$("boot-pos").oninput=e=>{S.bootPos=+e.target.value;if(S.view==="boot")draw();else showView("boot")};
$("mono").oninput=e=>{S.mono=+e.target.value;draw()};
function sync(){bootTools();syncQuick();syncOwn();syncText();$("mono").value=S.mono;$("plain").hidden=!S.wall;$("photo-tools").hidden=!S.wall;$("plain-tools").hidden=!!S.wall;setWallWheel(S.color);$("zoom").value=S.zoom;$("dark").value=S.dark;iconRows();setHl(S.hl);draw(1)}

function bootFail(m){$("boot-err").textContent=m||"";$("boot-err").hidden=!m}
async function putStartup(own){
  if(busy)return;busy=true;bootFail();refresh();$("boot-save").disabled=$("boot-undo").disabled=true;let end="Ready";
  try{
    if(!dev())throw Error("Find your iPod first, in the Save tab.");
    const go=own?"Put on iPod":"Use Rockbox logo";
    if(await ask(own?"Startup screen":"Rockbox logo",(own?"Put this startup screen on your iPod?":"Bring back the logo Rockbox came with?")+(own&&S.bootFull?"\n\nThis swaps Rockbox's program file for the custom build of Rockbox 4.0. The original stays on the iPod, and Use Rockbox logo brings it back.":"\n\nThis changes Rockbox's program file.")+" Don't unplug the iPod until it's done.",[["Cancel",""],[go,"y"]])==="y"){
      say("Reading Rockbox…");const r=await Host.startup(dev()),out=withStartup(b64bytes(r.now),r.kept?b64bytes(r.kept):null,b64bytes(r.full),own?pixels565(bootCanvas(S.boot,true)):null,barOf(S.boot),S.bootSound);
      say("Writing…");await Host.keepStartup(dev(),bytesB64(out));end=own?"Startup screen saved":"Rockbox logo is back";
      await ask("Done",`${own?"Your startup screen is":"The Rockbox logo is back"} on the iPod.\n\n${Host.eject}\n\nTo see it, turn the iPod off and on again.`,[["OK","ok"]])}
  }catch(e){bootFail(e.message||String(e))}
  busy=false;$("boot-save").disabled=$("boot-undo").disabled=false;refresh();say(end)}
$("boot-save").onclick=()=>putStartup(true);$("boot-undo").onclick=()=>putStartup(false);

/* ---------- presets: the whole design, kept by the app ---------- */
const KEPT=["look","zoom","dark","cx","cy","color","hl","mono","list","play","scheme","colors","own","text","bigList","bigNames","usb","quick","ask","say","info","typing","lock","desk","menu","added","boot","bootOn","bootFull","bootSound","bootPos","names"];
let presets=[],clean="";const asKept=new WeakMap;
const ids=new WeakMap;let nextId=0;const idOf=c=>{if(!c)return 0;if(!ids.has(c))ids.set(c,++nextId);return ids.get(c)};
// Tells whether anything changed since the design was last kept or opened.
const mark=()=>JSON.stringify([KEPT.map(k=>S[k]),idOf(S.wall),idOf(S.bootPic),Object.keys(S.icons).sort().map(k=>idOf(S.icons[k]))]);
function preset(){
  const d={v:1};for(const k of KEPT)d[k]=structuredClone(S[k]);
  // Big photos are kept as JPG. The same JPG goes into the next preset, so saving again never costs quality.
  const keep=c=>{if(!asKept.has(c))asKept.set(c,c.width*c.height>640*480?c.toDataURL("image/jpeg",.95):c.toDataURL());return asKept.get(c)};
  if(S.wall)d.wall=keep(S.wall);if(S.bootPic)d.bootPic=keep(S.bootPic);
  d.icons={};for(const[k]of ICONS)if(S.icons[k]!==S.stock[k])d.icons[k]=S.icons[k].toDataURL();
  for(const{id}of S.added)d.icons[id]=S.icons[id].toDataURL();d.large={};for(const k in d.icons)if(large.has(S.icons[k]))d.large[k]=large.get(S.icons[k]).toDataURL();
  const c=canvas(W,H);paint(c.getContext("2d"),"desk");return{thumb:c.toDataURL("image/jpeg",.85),design:d}}
function schemeOf(d){const ok=c=>c&&COLORS.every(k=>/^#[0-9a-f]{6}$/i.test(c[k]))?Object.fromEntries(COLORS.map(k=>[k,c[k].toLowerCase()])):null,own=ok(d.own),id=Object.hasOwn(SCHEMES,d.scheme)&&(d.scheme!=="own"||own)?d.scheme:"classic";return{scheme:id,own,colors:{...id==="own"?own:SCHEMES[id].colors}}}
async function usePreset(d){ // the file could have been edited or come from another version, so nothing in it is taken on trust
  const pic=s=>typeof s==="string"&&s.startsWith("data:image/")?toCanvas(s):null,num=(v,lo,hi,or)=>Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):or,hex=(v,or)=>/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():or;
  if(!d||typeof d!=="object")throw Error("This preset is damaged.");note();
  const wall=await pic(d.wall),bootPic=await pic(d.bootPic),icons={};if(wall)asKept.set(wall,d.wall);if(bootPic)asKept.set(bootPic,d.bootPic);for(const[k]of ICONS){const c=await pic(d.icons?.[k]);icons[k]=c&&c.width===32&&c.height===32?c:S.stock[k]}
  const menu=deskOk(d);for(const a of menu.added){const c=await pic(d.icons?.[a.id]);icons[a.id]=c&&c.width===32&&c.height===32&&dotsOf(c)!==dotsOf(S.extras[a.pic])?c:S.extras[a.pic]}
  for(const k in d.large||{}){const c=icons[k]&&icons[k]!==S.stock[k]&&await pic(d.large[k]);if(c&&c.width===96&&c.height===96)large.set(icons[k],c)}
  Object.assign(S,{look:Object.hasOwn(LOOKS,d.look)?d.look:"l95",wall,icons,bootPic,boot:Object.hasOwn(BOOTS,d.boot)&&(d.boot!=="own"||bootPic)?d.boot:"sky",bootOn:Object.fromEntries(Object.entries(bootUsual()).map(([k,o])=>[k,{logo:(d.bootOn?.[k]?.logo??o.logo)===true,win:(d.bootOn?.[k]?.win??o.win)===true}])),bootFull:d.bootFull===true,bootSound:Object.hasOwn(SOUNDS,d.bootSound)?d.bootSound:"none",bootPos:num(d.bootPos,0,100,50),zoom:num(d.zoom,100,400,100),dark:num(d.dark,0,80,0),cx:num(d.cx,0,1,.5),cy:num(d.cy,0,1,.5),mono:num(d.mono,0,100,0),color:hex(d.color,"#008080"),hl:hex(d.hl,"#000080"),
    list:Object.hasOwn(T.lists,d.list)?d.list:"classic",play:Object.hasOwn(T.players,d.play)?d.play:"classic",usb:Object.hasOwn(USB,d.usb)?d.usb:"plug",quick:quickOf(d.quick),ask:Object.hasOwn(ASKS,d.ask)?d.ask:"none",say:Object.hasOwn(SAYS,d.say)?d.say:"none",info:Object.hasOwn(INFOS,d.info)?d.info:"none",typing:Object.hasOwn(TYPES,d.typing)?d.typing:"none",lock:Object.hasOwn(LOCKS,d.lock)?d.lock:"none",...menu,...schemeOf(d),text:hex(d.text,"#ffffff"),bigList:d.bigList===true,bigNames:d.bigNames===true,names:T.names.map((n,i)=>typeof d.names?.[i]==="string"?d.names[i].slice(0,20):n)});
  sync();clean=mark()}
/* ---------- icon packs ---------- */
const PACKS={stock:"Windows 95",symbols:"White symbols",paper:"Black and white"};let ownPacks=[];
const dots=new WeakMap,dotsOf=c=>{if(!dots.has(c))dots.set(c,crc(c.getContext("2d").getImageData(0,0,32,32).data));return dots.get(c)};
function packPicture(c,icons){const x=c.getContext("2d");x.drawImage(wallC,0,0,W,W/2,0,0,W,W/2);x.imageSmoothingEnabled=false;["files","database","playing","settings","recording","playlists","plugins","system"].forEach((k,i)=>x.drawImage(icons[k],i%4*76+14,(i>>2)*72+12,64,64))}
function packThumbs(){document.querySelectorAll("#packs button").forEach(b=>{const p=S.packs[b.dataset.pack];packPicture(b.querySelector("canvas"),p);b.setAttribute("aria-pressed",ICONS.every(([k])=>dotsOf(S.icons[k])===dotsOf(p[k])))})}
function usePack(icons){note();S.icons={...S.icons,...icons};iconRows();showView("desk")}
$("packs").append(...Object.entries(PACKS).map(([id,name])=>{const b=document.createElement("button"),n=document.createElement("span");b.dataset.pack=id;n.textContent=name;b.append(canvas(W,W/2),n);b.onclick=()=>usePack(S.packs[id]);return b}));
function packFail(m){$("pack-err").textContent=m||"";$("pack-err").hidden=!m}
async function packWork(msg,fn){if(busy)return;busy=true;packFail();say(msg);refresh();$("pack-save").disabled=true;let end="Ready";try{end=await fn()||end}catch(e){packFail(e.message||String(e))}busy=false;$("pack-save").disabled=false;refresh();say(end)}
async function showPacks(){
  ownPacks=await Host.presets("packs");$("own-packs").hidden=!ownPacks.length;
  $("own-packs").replaceChildren(...ownPacks.map(({name,thumb})=>{
    const li=document.createElement("li"),b=document.createElement("button"),im=document.createElement("img"),n=document.createElement("span");
    im.alt="";if(/^data:image\//.test(thumb))im.src=thumb;n.className="name";n.textContent=n.title=name;b.setAttribute("aria-label","Use icon pack "+name);b.append(im,n);
    b.onclick=()=>packWork("Opening…",async()=>{const d=(await Host.preset(name,"packs")).design,icons={};
      for(const[k]of ICONS){const v=d?.icons?.[k],c=typeof v==="string"&&v.startsWith("data:image/")?await toCanvas(v):null;icons[k]=c&&c.width===32&&c.height===32?c:S.stock[k]}usePack(icons);return"Using "+name});
    li.append(b,small("Delete","Delete icon pack "+name,()=>packWork("Deleting…",async()=>{if(await ask("Delete icon pack",`Delete "${name}"? This can't be undone. Your themes and presets keep their icons.`,[["Cancel",""],["Delete","y"]])!=="y")return;await Host.dropPreset(name,"packs");await showPacks();return"Deleted "+name})));return li}))}
$("pack-form").onsubmit=e=>{e.preventDefault();packWork("Saving…",async()=>{
  let name=$("pack-name").value.trim();const p=themeProblem(name,"pack");if(p)throw Error(p);
  const old=ownPacks.find(o=>o.name.toLowerCase()===name.toLowerCase());
  if(old){name=old.name;if(await ask("Replace icon pack",`Replace "${name}" with the icons you have now?`,[["Cancel",""],["Replace","y"]])!=="y")return}
  const c=canvas(W,W/2);packPicture(c,S.icons);
  await Host.keepPreset(name,{thumb:c.toDataURL("image/jpeg",.85),design:{v:1,icons:Object.fromEntries(ICONS.map(([k])=>[k,S.icons[k].toDataURL()]))}},"packs");$("pack-name").value="";await showPacks();return"Saved pack "+name})};

/* ---------- undo ---------- */
// Pictures are never changed in place, so a step only has to remember which ones were in use.
const snap=()=>({key:mark(),view:S.view,kept:Object.fromEntries(KEPT.map(k=>[k,structuredClone(S[k])])),wall:S.wall,bootPic:S.bootPic,icons:{...S.icons}});
let now=null,past=[],next=[],noteTimer=0,down=false;
function noteSoon(){if(now){clearTimeout(noteTimer);noteTimer=setTimeout(note,350)}}
// One drag of a slider, or a word typed without a pause, is one step.
function note(){clearTimeout(noteTimer);if(!now||down)return;if(mark()!==now.key){past.push(now);if(past.length>60)past.shift();next=[];now=snap()}turns();draftSoon()}
function turns(){$("undo").disabled=!past.length;$("redo").disabled=!next.length}
function turn(from,to){
  if(busy)return;note();if(!from.length)return;const goal=from.pop(),view=(from===past?now:goal).view;to.push(now);otherText=false;now=goal;
  Object.assign(S,structuredClone(goal.kept),{wall:goal.wall,bootPic:goal.bootPic,icons:{...goal.icons}});sync();showView(view);turns();say(from===past?"Undone":"Redone")}
$("undo").onclick=()=>turn(past,next);$("redo").onclick=()=>turn(next,past);
addEventListener("pointerdown",()=>down=true,true);for(const e of["pointerup","pointercancel"])addEventListener(e,()=>{down=false;noteSoon()},true);
addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(!(e.ctrlKey||e.metaKey)||e.altKey||k!=="z"&&k!=="y"||e.target.type==="text"||document.querySelector("dialog[open]"))return;e.preventDefault();if(k==="y"||e.shiftKey)turn(next,past);else turn(past,next)});

/* ---------- the draft: what isn't kept in a preset yet, for when the app is closed ---------- */
const DRAFT="Last design";
let drafting=false,draftTimer=0,drafted="",draftRun=Promise.resolve(); // drafted is the mark of the design in the draft, "" for none
function draftSoon(){if(drafting){clearTimeout(draftTimer);draftTimer=setTimeout(keepDraft,600)}}
function keepDraft(){clearTimeout(draftTimer);if(!drafting)return;
  draftRun=draftRun.then(async()=>{const m=mark(),key=m===clean?"":m;if(key===drafted)return;
    if(key)await Host.keepPreset(DRAFT,preset(),"draft");else await Host.dropPreset(DRAFT,"draft");drafted=key}).catch(()=>{})}
// Android may close an app that isn't on the screen at any time.
addEventListener("visibilitychange",()=>{if(document.hidden)keepDraft()});
async function offerDraft(){let there=false;
  try{there=(await Host.presets("draft")).some(p=>p.name===DRAFT);
    if(there){const{design}=await Host.preset(DRAFT,"draft");
      const answer=ask("Continue where you left off?","The design you had last time wasn't kept in a preset. Start new throws it away.",[["Start new","new"],["Continue","y"]]);$("dlg-b").lastChild.focus(); // so Enter doesn't throw it away
      if(await answer==="new")await Host.dropPreset(DRAFT,"draft");
      else{await usePreset(design);clean="";past=[];next=[];now=snap();turns();drafted=mark();say("Your last design is back")}}
  }catch{if(there)say("Your last design couldn't be opened")}
  drafting=true;draftSoon()}

function preFail(m){$("pre-err").textContent=m||"";$("pre-err").hidden=!m}
async function preWork(msg,fn){if(busy)return;busy=true;preFail();say(msg);refresh();$("pre-save").disabled=true;let end="Ready";try{end=await fn()||end}catch(e){preFail(e.message||String(e))}busy=false;$("pre-save").disabled=false;refresh();say(end)}
async function showPresets(){
  presets=await Host.presets();$("pre-none").hidden=presets.length>0;
  $("presets").replaceChildren(...presets.map(({name,thumb})=>{
    const li=document.createElement("li"),b=document.createElement("button"),im=document.createElement("img"),n=document.createElement("span"),x=document.createElement("button");
    im.alt="";if(/^data:image\//.test(thumb))im.src=thumb;n.className="name";n.textContent=n.title=name;b.setAttribute("aria-label","Open "+name);b.append(im,n);
    b.onclick=()=>preWork("Opening…",async()=>{if(mark()!==clean&&await ask("Open preset",`Open "${name}"? What you have in the editor now isn't kept in a preset and will be replaced.`,[["Cancel",""],["Open","y"]])!=="y")return;
      await usePreset((await Host.preset(name)).design);$("pre-name").value=name;return"Opened "+name});
    x.className="del";x.textContent="Delete";x.setAttribute("aria-label","Delete "+name);
    x.onclick=()=>preWork("Deleting…",async()=>{if(await ask("Delete preset",`Delete "${name}"? This can't be undone. Themes on your iPod stay.`,[["Cancel",""],["Delete","y"]])!=="y")return;await Host.dropPreset(name);await showPresets();return"Deleted "+name});
    const row=document.createElement("div");row.className="acts";row.append(small("Share","Share "+name,()=>shareDesign(name)),x);li.append(b,row);return li}))}
/* A design as one file, so somebody else can open it in their app. */
const shareDesign=name=>preWork("Saving…",async()=>{
  const{thumb,design}=await Host.preset(name),where=await Host.file(name+".desktop95",bytesB64(text(JSON.stringify({app:"Desktop95",name,thumb,design}))));
  return where?"Saved to "+where:"Not saved"});
function designFail(m){$("design-err").textContent=m||"";$("design-err").hidden=!m}
$("design-open").onclick=()=>{designFail();$("design-file").value="";$("design-file").click()};
$("design-file").onchange=async()=>{const f=$("design-file").files[0];if(!f||busy)return;busy=true;refresh();say("Opening…");let end="Ready";
  try{
    if(f.size>60<<20)throw Error("That file is too big to be a design.");
    let o;try{o=JSON.parse(await f.text())}catch{}if(o?.app!=="Desktop95"||typeof o.design!=="object")throw Error("That isn't a Desktop95 design. Its name should end in .desktop95.");
    const name=typeof o.name==="string"&&!themeProblem(o.name)&&o.name.length<=24?o.name:"Shared design";
    if(mark()===clean||await ask("Open design",`Open "${name}"? What you have in the editor now isn't kept in a preset and will be replaced.`,[["Cancel",""],["Open","y"]])==="y"){
      await usePreset(o.design);clean="";$("pre-name").value=name;end=`Opened ${name}. Save it as a preset to keep it.`}
  }catch(e){designFail(e.message||String(e))}busy=false;refresh();say(end)};
$("pre-form").onsubmit=e=>{e.preventDefault();preWork("Saving…",async()=>{
  let name=$("pre-name").value.trim();const p=themeProblem(name,"preset");if(p)throw Error(p);
  const old=presets.find(o=>o.name.toLowerCase()===name.toLowerCase());
  if(old){name=old.name;if(await ask("Replace preset",`Replace "${name}" with the design you have now?`,[["Cancel",""],["Replace","y"]])!=="y")return}
  await Host.keepPreset(name,preset());clean=mark();await showPresets();return"Saved preset "+name})};

/* ---------- new versions ---------- */
const newer=(a,b)=>{const[x,y]=[a,b].map(v=>v.split(".").map(Number));for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i];return false};
// Asks GitHub once, when the app starts. Without internet nothing happens.
async function lookForNews(){try{
  const tag=JSON.parse(new TextDecoder().decode(b64bytes(await Host.fetch("https://api.github.com/repos/larroldxii/Desktop95-Rockbox-iPod-Classic/releases/latest")))).tag_name,v=/^v(\d+\.\d+\.\d+)$/.exec(tag)?.[1];
  if(v&&newer(v,VERSION)){$("news-t").textContent="Desktop95 "+v;$("news").hidden=false}}catch{}}
$("news-go").onclick=()=>{Host.openReleases().catch(()=>{});$("news").hidden=true};$("news-no").onclick=()=>$("news").hidden=true;

/* ---------- saving ---------- */
let devices=[],info={all:[],ours:[]},busy=false;
const mode=()=>document.querySelector("[name=mode]:checked").value,dev=()=>$("dev").value;
function refresh(){
  draftSoon();const has=!!dev(),over=mode()==="over";$("save").disabled=busy||!has;$("zip").disabled=busy;zipNote();$("find").disabled=busy;
  $("new-fields").hidden=over;$("over-fields").hidden=!over;$("over").disabled=!over||!info.ours.length;$("load").disabled=busy||!over||!$("over").value;
  if(!info.ours.length&&!$("over").options.length)$("over").add(new Option(has?"No Desktop95 themes on this iPod":"Find your iPod first",""))}
async function loadThemes(){
  const keep=$("over").value;info={all:[],ours:[]};$("over").replaceChildren();
  if(dev())info=await Host.themes(dev());
  info.ours.forEach(t=>$("over").add(new Option(t,t)));if(info.ours.includes(keep))$("over").value=keep;refresh();showThemes()}
async function work(msg,fn){busy=true;fail();say(msg);refresh();let end="Ready";try{end=await fn()||end}catch(e){fail(e.message||String(e));end="Ready"}busy=false;refresh();say(end)}
// The setup check. The native side reports what is on the iPod, and this puts it into words: [state, title, text, button, action].
const MODELS={ipod6g:"iPod Classic",ipodvideo:"iPod Video (5th gen)"};
function setupSteps(look,d){
  const pc=Host.android?" Rockbox Utility runs on a computer.":"",get=["Get Rockbox",()=>Host.openLink("rockbox")],fat=["How to change it",()=>Host.openLink("fat32")];
  const later=(...t)=>t.map(x=>["later",x,""]),rest=["Rockbox is installed","The right iPod","Rockbox 4.0","Rockbox starts"];
  if(!d)return[look.unreadable?["bad","A drive that can't be read",`${Host.android?"Your phone":"Windows"} can't read a drive that is connected. If that is your iPod, it was probably set up on a Mac. Rockbox needs it in the Windows format, FAT32. Changing that erases the iPod, so back up your music first.`,...fat]
    :look.waiting?["bad","No iPod chosen yet","A USB drive is connected. If it is your iPod, tap Find my iPod and choose it in the list."]
    :["bad","No iPod found",Host.none+" Still nothing? Put it in disk mode: hold Menu and Select until it restarts, then hold Select and Play."],...later(...rest)];
  const out=[/^(FAT.*)?$/i.test(d.format)?d.read_only?["bad","The iPod is write-protected",`${d.label} can be read, but nothing can be saved on it.`]:["ok","iPod connected",d.label]
    :["bad","The iPod has the wrong format",`${d.label} has the format ${d.format}. Rockbox only works with FAT32. Changing that erases the iPod, so back up your music first.`,...fat]];
  if(!d.rockbox)return[...out,["bad","Rockbox isn't installed",(Host.android?"There is no Rockbox in the folder you chose. Choose the iPod's top folder. If you did, Rockbox isn't installed yet.":"Rockbox isn't on this iPod yet.")+" Get Rockbox Utility, choose your iPod in it and install Rockbox with its bootloader."+pc,...get],...later(...rest.slice(1))];
  out.push(d.program==="good"?["ok",rest[0],""]:["bad","Rockbox is incomplete",`Rockbox's program file is ${d.program==="missing"?"missing":"damaged or for another player"}. Install Rockbox again with Rockbox Utility.`+pc,...get]);
  out.push(MODELS[d.target]?["ok",rest[1],MODELS[d.target]]:d.target?["bad","Rockbox for another player",`This Rockbox is for another player (${d.target}). Desktop95 is made for the iPod Classic and the 5th gen iPod.`]:["unsure","Unknown iPod","The app can't tell which iPod this Rockbox is for, because its rockbox-info.txt is missing."]);
  const v=/^v?(\d+)\.(\d+)(?![\d.]*\d*-?[a-f\d]{7})/.exec(d.version),n=v&&v[1]*100+ +v[2];
  out.push(n===400?["ok",rest[2],""]:n&&n<400?["bad","Rockbox is too old",`This iPod has Rockbox ${d.version}, which is too old for these themes. Update it with Rockbox Utility.`+pc,...get]
    :["unsure","Another Rockbox version",d.version?`This iPod has Rockbox ${d.version}. Desktop95 was only tested with 4.0. Themes may work, but the full-screen startup won't.`:"The app can't tell which version of Rockbox this is. Desktop95 is made for 4.0.",...get]);
  out.push(d.started?["ok",rest[3],"It has run on this iPod before."]:["unsure","Rockbox hasn't started yet","There is no sign yet that Rockbox has run on this iPod. Eject it, then hold Menu and Select until it restarts. If Apple's own menu comes up, install Rockbox again and include the bootloader."+pc,...get]);
  out.push(d.full?["ok","Custom Rockbox","Full-screen startup and the lock screen in menus work."]:["extra","Custom Rockbox (optional)","For a full-screen startup picture and the lock screen in menus. You can add it in the Wallpaper tab, under Startup screen.",...(n===400&&d.program==="good"?["Show me",()=>{tab("t-wall");$("boot-size").scrollIntoView({block:"center"});$("boot-size").querySelector("button").focus({preventScroll:true})}]:[])]);
  return out}
const MARK={ok:["✓","Done"],bad:["!","Missing"],unsure:["?","Check this"],extra:["+","Optional"],later:["","Not checked yet"]};
async function checkSetup(){
  let look;try{look=await Host.check()}catch{$("check").hidden=true;return}
  const steps=setupSteps(look,look.ipods.find(d=>d.id===dev())||look.ipods.find(d=>d.rockbox)||look.ipods[0]),count=s=>steps.filter(x=>x[0]===s).length,bad=count("bad"),warn=count("unsure");
  $("check-sum").textContent=bad?"Setup check: something is missing":warn?`Setup check: ${warn===1?"one thing":warn+" things"} to look at`:"Setup check: your iPod is ready";
  $("check").className=bad?"bad":warn?"unsure":"ok";$("check").open=!!(bad||warn);$("check").hidden=false;
  $("steps").replaceChildren(...steps.map(([state,title,note,label,act])=>{
    const li=document.createElement("li"),mark=document.createElement("i"),b=document.createElement("div"),h=document.createElement("b"),vh=document.createElement("span");
    li.className=state;mark.textContent=MARK[state][0];mark.setAttribute("aria-hidden","true");h.textContent=title;vh.className="vh";vh.textContent=`: ${MARK[state][1]}`;h.append(vh);b.append(h);
    if(note){const p=document.createElement("p");p.textContent=note;b.append(p)}
    if(label){const go=document.createElement("button");go.className="b";go.textContent=label;go.onclick=async()=>{try{await act()}catch(e){fail(e.message||String(e))}};b.append(go)}
    li.append(mark,b);return li}))}
$("how").onclick=()=>Host.openLink("help").catch(e=>fail(e.message));
async function found(list){
  const was=dev();devices=list;thumbsOf.clear();$("dev").replaceChildren(...list.map(d=>new Option(d.label,d.id)));if(list.some(d=>d.id===was))$("dev").value=was;$("dev-row").hidden=!list.length;
  $("dev-state").textContent=list.length?"Rockbox found.":"No iPod with Rockbox found.";try{await loadThemes()}finally{await checkSetup()}}
$("find").textContent=Host.findLabel;
$("find").onclick=()=>work("Looking for the iPod…",async()=>{const l=await Host.find();if(l)await found(l);return dev()?"iPod found":"No iPod found"});
if(Host.pick){$("folder").hidden=false;$("folder").onclick=()=>work("Waiting for you to choose…",async()=>{const l=await Host.pick();if(l)await found(l);return l?dev()?"iPod found":"No Rockbox in that folder":"No folder chosen"})}
$("dev").onchange=()=>{thumbsOf.clear();work("Reading themes…",async()=>{await loadThemes();await checkSetup()})};
document.querySelectorAll("[name=mode]").forEach(r=>r.onchange=()=>{fail();refresh()});
$("over").onchange=refresh;
const openTheme=id=>work("Opening…",async()=>{
  if(await ask("Open theme",`Open "${id}"? What you have in the editor now will be replaced.`,[["Cancel",""],["Open","y"]])!=="y")return;
  const whole=open(await themeFiles(id));clean=mark();return whole?`Opened ${id}`:`Opened the pictures of ${id}. Its names and color were changed by hand, so check those.`});
$("load").onclick=()=>openTheme($("over").value);
async function themeFiles(id){const raw=await Host.read(dev(),id),f={};for(const k in raw)f[k]=b64bytes(raw[k]);return f}

/* ---------- the themes on the iPod ---------- */
const thumbsOf=new Map;let thumbRun=0;
const small=(t,label,fn)=>{const b=document.createElement("button");b.className="del";b.textContent=t;b.setAttribute("aria-label",label);b.onclick=fn;return b};
function showThemes(){
  $("themes").hidden=!info.ours.length;
  $("theme-list").replaceChildren(...info.ours.map(id=>{
    const li=document.createElement("li"),b=document.createElement("button"),im=document.createElement("img"),n=document.createElement("span"),row=document.createElement("div");
    im.alt="";im.dataset.theme=id;if(thumbsOf.has(id))im.src=thumbsOf.get(id);n.className="name";n.textContent=n.title=id;b.setAttribute("aria-label","Open "+id);b.append(im,n);b.onclick=()=>{if(!busy)openTheme(id)};
    if(id===info.used){const u=document.createElement("span");u.className="used";u.textContent="In use";b.append(u)}
    row.className="acts";row.append(small("Rename","Rename "+id,()=>renameTheme(id)),small("Copy","Copy "+id,()=>copyTheme(id)),small("Delete","Delete "+id,()=>dropTheme(id)));li.append(b,row);return li}));
  drawThumbs()}
// Reads the themes one by one, and only while they can be seen: over USB each takes a moment.
async function drawThumbs(){
  const run=++thumbRun,d=dev();if($("p-save").hidden)return;
  for(const id of info.ours){if(thumbsOf.has(id))continue;
    try{const f=await themeFiles(id);if(run!==thumbRun||d!==dev())return;thumbsOf.set(id,themeThumb(f))}catch{if(run!==thumbRun)return;continue}
    const im=[...document.querySelectorAll("#theme-list img")].find(i=>i.dataset.theme===id);if(im)im.src=thumbsOf.get(id)}}
// Paints a saved theme's desktop without touching the design in the editor.
function themeThumb(files){
  const was={...S},wall=wallC,c=canvas(W,H);
  try{Object.assign(S,readTheme(files).d);wallC=wallCanvas();paint(c.getContext("2d"),"desk")}finally{Object.assign(S,was);wallC=wall}
  return c.toDataURL("image/jpeg",.85)}
// Asks for a name until it is one that works, or gives "" when the user changes their mind.
function askName(title,go,name){return new Promise(done=>{
  $("nm-t").textContent=title;$("nm-go").textContent=go;$("nm").value=name;$("nm-err").hidden=true;
  $("nm-form").onsubmit=e=>{e.preventDefault();const v=$("nm").value.trim(),p=themeProblem(v)||(info.all.some(t=>t.toLowerCase()===v.toLowerCase())?`There is already a theme called "${v}" on this iPod.`:"");
    if(p){$("nm-err").textContent=p;$("nm-err").hidden=false}else $("nm-dlg").close(v)};
  $("nm-dlg").returnValue="";$("nm-dlg").onclose=()=>done($("nm-dlg").returnValue);$("nm-no").onclick=()=>$("nm-dlg").close("");$("nm-dlg").showModal();$("nm").select()})}
const freeName=id=>{for(let n=2;;n++){const v=`${id.slice(0,20)} ${n}`;if(!info.all.some(t=>t.toLowerCase()===v.toLowerCase()))return v}};
const inUse=id=>id===info.used?"\n\nYour iPod is using this theme now. Choose another one on the iPod afterwards, in Settings > Theme Settings > Browse Theme Files.":"";
// Changes themes, then shows what is on the iPod now, also when something went wrong halfway.
const change=(msg,fn)=>{if(!busy)work(msg,async()=>{try{return await fn()}finally{await loadThemes();showBackups()}})};
const renameTheme=id=>change("Renaming…",async()=>{const to=await askName(`Rename "${id}"`,"Rename",id);if(!to)return;
  if(inUse(id)&&await ask("Rename theme",`Rename "${id}" to "${to}"?${inUse(id).replace("another one","it again under its new name")}`,[["Cancel",""],["Rename","y"]])!=="y")return;
  await Host.renameTheme(dev(),id,to);if(thumbsOf.has(id))thumbsOf.set(to,thumbsOf.get(id));thumbsOf.delete(id);return`Renamed to ${to}`});
const copyTheme=id=>change("Copying…",async()=>{const to=await askName(`Copy "${id}"`,"Copy",freeName(id));if(!to)return;await Host.copyTheme(dev(),id,to);if(thumbsOf.has(id))thumbsOf.set(to,thumbsOf.get(id));return`Copied to ${to}`});
const dropTheme=id=>change("Deleting…",async()=>{if(await ask("Delete theme",`Delete "${id}" from your iPod?\n\nA copy is kept in ${Host.backups}.${inUse(id)}`,[["Cancel",""],["Delete","y"]])!=="y")return;await Host.dropTheme(dev(),id);thumbsOf.delete(id);return`Deleted ${id}`});

/* ---------- backups: the copies kept before a theme is overwritten or deleted ---------- */
const backThumbs=new Map;let backMore=false,backRun=0;
const backupFiles=async name=>{const raw=await Host.readBackup(name),f={};for(const k in raw)f[k]=b64bytes(raw[k]);return f};
// "Night Hills 2026-12-24 143500.zip"
const madeAt=({name,theme})=>{const m=/^ (\d{4})-(\d\d)-(\d\d) (\d\d)(\d\d)/.exec(name.slice(theme.length));return m?new Date(m[1],m[2]-1,m[3],m[4],m[5]).toLocaleString([],{dateStyle:"medium",timeStyle:"short"}):name.replace(/\.zip$/,"")};
async function showBackups(){
  const run=++backRun;let list=[];try{list=await Host.listBackups()}catch{}if(run!==backRun)return;
  const some=backMore?list:list.slice(0,4);$("backups").hidden=!list.length;$("back-more").hidden=some.length===list.length;
  $("backup-list").replaceChildren(...some.map(b=>{const li=document.createElement("li"),im=document.createElement("img"),n=document.createElement("span"),t=document.createElement("span"),go=document.createElement("button"),when=madeAt(b);
    im.alt="";im.dataset.backup=b.name;if(backThumbs.has(b.name))im.src=backThumbs.get(b.name);n.className="name";n.textContent=n.title=b.theme;t.className="when";t.textContent=when;go.className="b";go.textContent="Restore";go.setAttribute("aria-label",`Restore ${b.theme}, ${when}`);go.onclick=()=>restore(b);li.append(im,n,t,go);return li}));
  if($("p-save").hidden)return;
  for(const{name,theme}of some){if(backThumbs.has(name))continue;
    try{const f=await backupFiles(name),at=`wps/${theme}/`,own={sbs:f[`wps/${theme}.sbs`]};if(run!==backRun)return;for(const k in f)if(k.startsWith(at)&&k.endsWith(".bmp"))own[k.slice(at.length,-4)]=f[k];backThumbs.set(name,themeThumb(own))}catch{if(run!==backRun)return;continue}
    const im=[...document.querySelectorAll("#backup-list img")].find(i=>i.dataset.backup===name);if(im)im.src=backThumbs.get(name)}}
$("back-more").onclick=()=>{backMore=true;showBackups()};
// The files of a backup under another name, and which of them can't be put back. Fonts aren't in backups, so the ones this app has are added, for an iPod without them.
function fromBackup(files,from,to){
  const f={},cfg=`themes/${from}.cfg`,at=`wps/${from}/`,place=n=>`/.rockbox/wps/${n}.`;let left=0;
  for(const k in files){if(k===cfg)continue;if(k===`wps/${from}.sbs`||k===`wps/${from}.wps`)f[`wps/${to}.${k.slice(-3)}`]=files[k];else if(k.startsWith(at)&&/^([a-z0-9-]+\.bmp|(popups|menu)\.d95)$/.test(k.slice(at.length)))f[`wps/${to}/${k.slice(at.length)}`]=files[k];else left++}
  if(!files[cfg]||!f[`wps/${to}.sbs`]||!f[`wps/${to}.wps`])throw Error("This backup is damaged.");
  let s=new TextDecoder().decode(files[cfg]);
  if(to!==from){s=s.replaceAll(place(from),place(to));if(!s.includes(place(to)+"sbs")||!s.includes(place(to)+"wps"))throw Error(`This theme's settings file was changed by hand, so it can only go back under the name "${from}". Rename or delete the one on the iPod first.`)}
  f[`themes/${to}.cfg`]=text(s);
  const words=s+["sbs","wps"].map(k=>new TextDecoder().decode(f[`wps/${to}.${k}`])).join(""),fonts=new Set([...words.matchAll(/([\w-]+)\.fnt/g)].map(m=>m[1]));if(/^# Details: \w+, wheel/m.test(words))fonts.add("35-Adobe-Helvetica-Bold");
  for(const n of fonts){const b=T.extra[`fonts/${n}.fnt`]||T.fontFiles[n];if(b)f[`fonts/${n}.fnt`]=b64bytes(b)}for(const k in T.extra)if(k.startsWith("docs/"))f[k]=b64bytes(T.extra[k]);
  return{files:f,left}}
const restore=b=>change("Restoring…",async()=>{
  if(!dev())throw Error("Find your iPod first, at the top of this tab.");await loadThemes();
  let to=b.theme;if(info.all.some(t=>t.toLowerCase()===to.toLowerCase())){to=await askName(`"${to}" is on this iPod already. Restore the backup as`,"Restore",freeName(to));if(!to)return}
  const{files,left}=fromBackup(await backupFiles(b.name),b.theme,to);await Host.save(dev(),to,false,enc(files));thumbsOf.delete(to);
  return`Restored ${to}`+(left?`. ${left===1?"A file":left+" files"} in the backup that Desktop95 didn't make ${left===1?"was":"were"} left out.`:"")});

function ready(){const bad=[...document.querySelectorAll("#icons .warn")].find(w=>!w.hidden);if(bad){tab("t-icons");bad.previousElementSibling.querySelector("input").focus();say("Fix what is marked in red under Icons");return false}return true}
async function chosen(){
  const over=mode()==="over",id=over?$("over").value:$("name").value.trim();
  if(over&&!id)throw Error("Choose the theme to overwrite. Find your iPod first if the list is empty.");
  const p=over?"":themeProblem(id);if(p)throw Error(p);return{over,id}}
const enc=files=>Object.fromEntries(Object.entries(files).map(([k,u])=>[k,bytesB64(u)]));
$("save").onclick=()=>{if(ready())work("Saving…",async()=>{
  const{over,id}=await chosen();await loadThemes();
  if(!over&&info.all.some(t=>t.toLowerCase()===id.toLowerCase()))throw Error(`There is already a theme called "${id}" on this iPod. Choose another name, or use Overwrite a theme.`);
  if(over&&!info.ours.includes(id))throw Error(`"${id}" is no longer on this iPod.`);
  if(over&&await ask("Overwrite theme",`Replace "${id}" with this design?\n\nA copy of the old one is kept in ${Host.backups}.`,[["Cancel",""],["Overwrite","y"]])!=="y")return;
  say(`Saving ${id}…`);await Host.save(dev(),id,over,enc(build(id)));thumbsOf.delete(id);await loadThemes();showBackups();
  await ask("Saved",`"${id}" is on your iPod.\n\n${Host.eject}\n\nOn the iPod, choose it in Settings > Theme Settings > Browse Theme Files.`,[["OK","ok"]]);return`Saved ${id}`})};

/* ---------- share as zip: a theme, and the startup if wanted, that others copy onto their iPod without this app ---------- */
const IPODS={ip6g:"iPod Classic",ipvd:"iPod 5th gen"},PAGE="https://github.com/larroldxii/Desktop95-Rockbox-iPod-Classic";
const needsOurs=()=>S.added.some(a=>a.id!=="bm"&&S.menu.includes(a.id));
let zipBoot=true;
function zipNote(){
  const box=$("zip-boot");box.disabled=busy||!S.bootFull;box.checked=S.bootFull&&zipBoot;
  $("zip-note").textContent=!S.bootFull?"To include a startup screen, choose Full screen in the Wallpaper tab first.":box.checked?"Packs the startup screen from the Wallpaper tab, for the iPod Classic and the 5th gen iPod.":needsOurs()?"Without it, some of the icons you added won't show on their iPod.":"Only the theme."}
$("zip-boot").onchange=e=>{zipBoot=e.target.checked;zipNote()};
const inFolder=(folder,files)=>Object.fromEntries(Object.entries(files).map(([k,u])=>[`${folder}.rockbox/${k}`,u]));
// The steps for whoever gets the zip. Windows line ends, so that every Notepad shows them right.
function steps(id,boot){
  const from=boot?`"1 Theme"`:"this folder",mac=boot?"1 Theme/.rockbox":".rockbox";
  return text(`${id}
A Windows 95 style theme for iPods with Rockbox, made with Desktop95.
You don't need the Desktop95 app. You only copy files.

BEFORE YOU START
- Your iPod needs Rockbox 4.0. If you don't have it, get it at https://www.rockbox.org
- It has to be an iPod Classic or an iPod 5th gen (iPod Video).
- Unzip this file on your computer first, then connect the iPod.
- On a Mac, don't drag the folders with Finder. It can replace the whole
  .rockbox folder on the iPod, and Rockbox with it. See ON A MAC below.

${boot?"STEP 1: THE THEME":"THE THEME"}
1. Open ${from} and copy the folder .rockbox in it.
2. Paste it into the iPod's main folder, where the iPod already has a
   .rockbox folder. If Windows asks, let it merge the folders and replace files.
3. Eject the iPod and unplug it.
4. On the iPod: Settings > Theme Settings > Browse Theme Files > ${id}
${boot?`
STEP 2: THE FULL-SCREEN STARTUP (you can skip this)
This replaces Rockbox's program file, rockbox.ipod, with a changed build of
Rockbox 4.0. Only do it if your iPod has Rockbox 4.0 (on the iPod: System >
Rockbox Info).${needsOurs()?" Some icons of this theme only show with it.":""}
1. Open the .rockbox folder on the iPod. Can't see it? In File Explorer, turn on
   View > Show > Hidden items.
2. Rename rockbox.ipod to Desktop95-startup-original.ipod
   This is your way back. If a file with that name is already there, leave both
   files as they are.
3. Open the folder for your iPod, and copy rockbox.ipod from it into the .rockbox
   folder on the iPod.
     "2 Startup for iPod Classic"  6th and 7th gen, with a metal front
     "2 Startup for iPod 5th gen"  iPod Video, with a plastic front
   Don't unplug the iPod until rockbox.ipod is there again.
4. Eject the iPod and unplug it. Hold Menu and Select until it restarts.

TO GET THE OLD STARTUP BACK
In .rockbox on the iPod, delete rockbox.ipod and rename
Desktop95-startup-original.ipod to rockbox.ipod. Or install Rockbox 4.0 again
with Rockbox Utility.

IF ROCKBOX DOESN'T START
Hold Menu and Select until the iPod restarts, then hold Select and Play. The iPod
is now in disk mode and shows up on your computer. Put the old startup back as
above. Your music isn't touched.
`:""}
ON A MAC
Open Terminal in this folder. Type the line${boot?"s":""} below with your iPod's name in place
of IPOD.
  cp -RX "${mac}" /Volumes/IPOD/
${boot?`For step 2, with "iPod 5th gen" in place of "iPod Classic" if that is yours:
  cp -n /Volumes/IPOD/.rockbox/rockbox.ipod /Volumes/IPOD/.rockbox/Desktop95-startup-original.ipod
  cp -X "2 Startup for iPod Classic/rockbox.ipod" /Volumes/IPOD/.rockbox/
`:""}
ABOUT
Desktop95: ${PAGE}
${boot?`The startup is a changed build of Rockbox 4.0 (December 2026). Rockbox is
Copyright the Rockbox contributors and is free software under the GNU General
Public License, version 2 or later, without any warranty. The license is in
Rockbox-license.txt. The source code, with all changes, is at
${PAGE}/releases/tag/v${VERSION}
This build is not made or supported by the Rockbox project.
`:""}`.replace(/\n/g,"\r\n"))}
async function sharedZip(id,boot){
  const files={"READ ME FIRST.txt":steps(id,boot),...inFolder(boot?"1 Theme/":"",build(id))};
  if(!boot)return zip(files);
  const b=await Host.builds(),pic=pixels565(bootCanvas(S.boot,true));files["Rockbox-license.txt"]=b64bytes(b.license);
  for(const m in IPODS){const full=b64bytes(b[m]);files[`2 Startup for ${IPODS[m]}/rockbox.ipod`]=withStartup(full,null,full,pic,barOf(S.boot),S.bootSound)}
  return zip(files)}
$("zip").onclick=()=>{if(ready())work("Packing…",async()=>{const{id}=await chosen(),where=await Host.file(id+"-theme.zip",bytesB64(await sharedZip(id,$("zip-boot").checked)));return where?"Saved to "+where:"Not saved"})};

(async()=>{
  const im=b=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src="data:image/png;base64,"+b});
  for(const k in T.pv)S.pv[k]=await im(T.pv[k]);
  for(const[k]of ICONS)S.icons[k]=S.stock[k]=readBmp(b64bytes(T.img["icon-"+k]));
  S.extras={};for(const k in T.added)S.extras[k]=readBmp(b64bytes(T.added[k]));
  try{await loadLooks()}catch{for(const id in T.looks)document.querySelectorAll(`[data-id=${id}][data-style=look]`).forEach(b=>b.remove())} // an old WebView without DecompressionStream: only Windows 95
  S.boots={};const got=new Map;for(const id in VARIANTS){S.boots[id]={};for(const[k,b]of Object.entries(VARIANTS[id].boot)){if(!got.has(b))got.set(b,await im(b));S.boots[id][k]=got.get(b)}}
  S.covers.classic=shrink(S.pv.cover,0,0,136,136,45,45);for(const k in T.players)if(T.players[k].art)S.covers[k]=shrink(S.pv.cover,0,0,136,136,T.players[k].art[2],T.players[k].art[3]);
  S.usbs={};for(const k in T.usb)S.usbs[k]=readBmp(b64bytes(T.usb[k]));
  S.packs={stock:S.stock};for(const id in T.packs){S.packs[id]={};for(const[k]of ICONS)S.packs[id][k]=await toCanvas("data:image/png;base64,"+T.packs[id][k])}
  tab("t-wall");sync();refresh();clean=mark();now=snap();showPresets().catch(e=>preFail(e.message));showPacks().catch(e=>packFail(e.message));
  if(Host.auto)$("find").click();else checkSetup();lookForNews();offerDraft();
})();
