"use strict";
const T=window.TEMPLATE, W=320, H=240, $=id=>document.getElementById(id);
// The icon keys match icon-*.bmp; n = positions in T.names used for the label under it.
const ICONS=[["files",[0]],["database",[1]],["playing",[2,3]],["settings",[4]],["recording",[5]],["playlists",[6]],["plugins",[7]],["system",[8]],["shortcuts",[9]],["item",[]]];
const SWATCHES=["#000080","#800000","#C04000","#806000","#006000","#006868","#0050A0","#4B0082","#800060","#404040","#000000","#A01040"];
const MAXPX=64;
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

/* ---------- state ---------- */
const S={view:"desk",wall:null,zoom:100,dark:0,cx:.5,cy:.5,color:"#008080",hl:"#000080",mono:0,list:"classic",play:"classic",names:[...T.names],icons:{},lists:{},players:{},stock:{},pv:{}};
function wallCanvas(){
  const c=canvas(W,H),x=c.getContext("2d");
  if(!S.wall){x.fillStyle=`rgb(${flat(rgb(S.color))})`;x.fillRect(0,0,W,H);return c}
  const iw=S.wall.width,ih=S.wall.height,k=Math.max(W/iw,H/ih)*S.zoom/100,sw=W/k,sh=H/k;
  S.cx=Math.min(1-sw/iw/2,Math.max(sw/iw/2,S.cx));S.cy=Math.min(1-sh/ih/2,Math.max(sh/ih/2,S.cy));
  x.drawImage(shrink(S.wall,S.cx*iw-sw/2,S.cy*ih-sh/2,sw,sh,W,H),0,0);
  if(S.dark){x.fillStyle=`rgba(0,0,0,${S.dark/100})`;x.fillRect(0,0,W,H)}
  return c}

/* ---------- iPod font, so the preview and the width check are the real thing ---------- */
const UI="15-Adobe-Helvetica",glyph=(ch,font=UI)=>T.fonts[font].glyphs[ch.codePointAt(0)];
const width=(s,font)=>[...s].reduce((n,c)=>n+(glyph(c,font)||[0])[0],0);
function label(x,s,left,top,color,font=UI){
  x.fillStyle=color;
  for(const ch of s){const g=glyph(ch,font);if(!g)continue;const[adv,w,h,xo,yo,bits]=g,per=Math.ceil(w/8)*2;
    for(let r=0;r<h;r++){const row=parseInt(bits.substr(r*per,per),16);for(let c=0;c<w;c++)if(row>>(per*4-1-c)&1)x.fillRect(left+xo+c,top+T.fonts[font].ascent-yo-h+r,1,1)}
    left+=adv}}
// The list screen, drawn from the same description and pictures that make up the theme.
const SONGS=["01 Low Tide","02 Ferry Window","03 Salt on the Radio","04 A Very Long Walk Home Along the Breakwater"],ALBUM="Harbour Lights";
function box(x,[l,t,w,h],bg,fn){x.save();x.beginPath();x.rect(l,t,w,h);x.clip();if(bg){x.fillStyle=`rgb(${flat(rgb("#"+bg))})`;x.fillRect(l,t,w,h)}fn&&fn();x.restore()}
function paintList(x,id){
  const m=T.lists[id],col=c=>c==="{{HL}}"||!c?S.hl.slice(1):c==="{{NV}}"?"000080":c;
  if(!m){label(x,ALBUM,4,8,"#fff");SONGS.forEach((s,i)=>{if(i===1){x.fillStyle=S.hl;x.fillRect(0,24+i*15,W,15)}label(x,s,4,24+i*15,"#fff")});return}
  const p=S.lists[id],r=m.row,t=m.title,[ax,ay,aw]=m.area;
  m.frame.forEach(([k,l,o])=>x.drawImage(p[k],l,o));
  box(x,t.at,t.bg&&col(t.bg),()=>label(x,(t.pre||"")+ALBUM+(t.post||""),t.at[0],t.at[1],"#"+t.fg,t.font));
  if(m.paper)box(x,m.area,m.paper);
  SONGS.forEach((s,i)=>{const on=i===1,y=ay+i*r.h,bg=on?col(r.hl):r.bg===undefined?"FFFFFF":r.bg;
    box(x,[ax,y,aw,r.h],bg,()=>{});box(x,[ax+r.x,y,aw-r.x-3,r.h],"",()=>label(x,s,ax+r.x,y+r.ty,"#"+(on?r.sel||"FFFFFF":r.fg||"000000"),r.font));
    if(r.icon!==false)x.drawImage(on||!m.paper?S.lists.light:p["row-note"],ax+(r.ix??3),y+(r.h-16>>1))});
  if(m.art)x.drawImage(S.pv.art,m.art[0],m.art[1]);
  (m.side||[]).forEach(([l,y,w,f,s])=>box(x,[l,y,w,f===UI?15:14],"C0C0C0",()=>label(x,s,l+Math.max(0,w-width(s,f)>>1),y,"#000",f)))}
// The CD Player screen, the same way: pictures, live text and bars from the style's description.
function paintPlay(x,id){
  const m=T.players[id];
  if(!m){desktop(x,true);x.drawImage(S.pv.window,47,23);x.drawImage(S.pv.playbar,0,216);return}
  const p=S.players[id],pic=k=>p[k]||S.players.base[k];
  m.frame.forEach(([k,l,t])=>x.drawImage(p[k],l,t));
  if(m.bar)x.drawImage(S.pv.playbar1,0,216);
  m.show.forEach(([k,n,of,l,t])=>{const c=pic(k),h=c.height/of;x.drawImage(c,0,n*h,c.width,h,l,t,c.width,h)});
  m.bars.forEach(([back,front,l,t,part])=>{const b=p[back],f=m.fill?.[0]===front?progress(m.fill):p[front],w=Math.round(b.width*part);x.drawImage(b,l,t);x.drawImage(f,0,0,w,b.height,l,t,w,b.height)});
  m.texts.forEach(([l,t,w,h,f,bg,fg,runs])=>box(x,[l,t,w,h],bg==="{{HL}}"?S.hl.slice(1):bg,()=>runs.forEach(([at,s])=>label(x,s,l+(at==="l"?0:Math.max(0,w-width(s,f))>>(at==="c"?1:0)),t,fg==="{{HL}}"?S.hl:"#"+fg,f))));
  x.drawImage(p.cover,m.art[0],m.art[1])}
// Progress blocks in the highlight color, with white gaps.
function progress([,w,h,step]){const c=canvas(w,h),x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,w,h);x.fillStyle=S.hl;for(let i=0;i<w;i+=step)x.fillRect(i,0,step-2,h);return c}
// The desktop icons: the main menu, or what shows around the classic CD Player window.
function desktop(x,behind){ICONS.slice(0,9).forEach(([k,n],i)=>{
  const cx=i%5*64,cy=4+(i/5|0)*66,name=S.names[n[0]],named=!behind||[0,4,5].includes(i);
  x.drawImage(S.icons[k],cx+16,cy+8);if(!named)return;
  x.save();x.beginPath();x.rect(cx,cy+41,64,15);x.clip();
  if(!behind&&i===1){x.fillStyle=S.hl;x.fillRect(cx,cy+41,64,15)}
  label(x,name,cx+Math.max(0,(64-width(name))>>1),cy+41,"#fff");x.restore()})}
// One whole iPod screen on the wallpaper, in the user's colors. The iPod draws the album cover, so that stays as it is.
function paint(x,view,id){
  x.drawImage(wallC,0,0);
  if(view==="play")paintPlay(x,id);else if(view==="list"){paintList(x,id);x.drawImage(S.pv.song,0,216)}else{desktop(x);x.drawImage(S.pv.bar,0,216)}
  toneScreen(x,view==="play"?T.players[id]?.art||ART:view==="list"&&T.lists[id]?.art)}
let wallC;
function draw(redoWall){
  $("hl-warn").hidden=lum(toned(S.hl))<=.183;$("mono-out").textContent=S.mono?S.mono+"%":"Off";$("art-note").hidden=!S.mono;
  if(redoWall||!wallC)wallC=wallCanvas();
  const x=$("cv").getContext("2d");x.imageSmoothingEnabled=false;paint(x,S.view,S.view==="play"?S.play:S.list);
  if(!$("p-list").hidden)thumbs();
  const d=wallC.getContext("2d").getImageData(0,24,W,192).data,sum=[0,0,0];for(let i=0;i<d.length;i+=16)for(let j=0;j<3;j++)sum[j]+=d[i+j];
  const a=grey(sum.map(v=>v/(d.length/16)),S.mono),b=grey(rgb(S.hl),S.mono);$("hl-blend").hidden=Math.max(...a.map((v,i)=>Math.abs(v-b[i])))>=28;
  $("cv").classList.toggle("drag",!!S.wall)}

function toneScreen(x,art){if(!S.mono)return;const a=art&&x.getImageData(...art);x.putImageData(tone(x.getImageData(0,0,W,H)),0,0);if(a)x.putImageData(a,art[0],art[1])}
// Small live pictures of every style, with the user's own wallpaper and colors.
function thumbs(){document.querySelectorAll("[data-style]").forEach(b=>{const v=b.dataset.style,id=b.dataset.id;paint(b.querySelector("canvas").getContext("2d"),v,id);b.setAttribute("aria-pressed",id===S[v])})}

/* ---------- checks ---------- */
function nameProblem(s){
  if(!s.trim())return"Type a name.";
  if(/[%<>|;,#{}()]/.test(s))return"These don't work in a name: , ( ) % < > | ; # { }";
  if([...s].some(c=>!glyph(c)))return"The iPod font doesn't have one of these characters.";
  if(width(s.trim())>MAXPX)return"Too long, it will be cut off. Shorten it.";
  return""}
function themeProblem(s){
  if(!s)return"Type a name for the theme.";
  if(!/^[A-Za-z0-9][A-Za-z0-9 _-]*$/.test(s))return"Use only letters, numbers, spaces, - and _ in the theme name, starting with a letter or number.";
  if(/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s))return"Windows doesn't allow that name. Choose another.";
  return""}
const lum=h=>{const[r,g,b]=rgb(h).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};

/* ---------- theme in, theme out ---------- */
function build(id){
  const f={},L=T.lists[S.list],P=T.players[S.play],fill=s=>s.replace(/\{\{N(\d)\}\}/g,(_,i)=>S.names[i].trim()).replaceAll("{{HL}}",toned(S.hl).slice(1).toUpperCase()).replaceAll("{{NV}}",toned("#000080").slice(1).toUpperCase()).replaceAll("{{ID}}",id);
  f[`themes/${id}.cfg`]=text(fill(T.cfg).replace("008080",toned("#008080").slice(1).toUpperCase()));
  // The first line and the color-*.bmp files remember the full colors, so the slider still works after reopening.
  f[`wps/${id}.sbs`]=text((S.mono?`# MONOCHROME ${S.mono} ${S.hl.slice(1).toUpperCase()}\n`:"")+(P?`# PLAYER ${S.play}\n`:"")+fill(L?L.sbs:T.sbs));
  // A CD Player style has a few colors of its own in the text, which the slider has to reach too.
  f[`wps/${id}.wps`]=text(P?fill(P.wps).replace(/%(?:V[gf]|dr)\([^)]*\)/g,t=>S.mono?t.replace(/\b[0-9A-F]{6}\b/g,c=>toned("#"+c).slice(1).toUpperCase()):t):fill(T.wps));
  const px=(c,a,snap)=>writeBmp(tone(c.getContext("2d").getImageData(0,0,c.width,c.height),snap),a),raw=(c,a)=>writeBmp(c.getContext("2d").getImageData(0,0,c.width,c.height),a);
  for(const k in T.img)f[`wps/${id}/${k}.bmp`]=S.mono?px(readBmp(b64bytes(T.img[k])),true,"stock"):b64bytes(T.img[k]);
  if(L){
    for(const k in L.img)f[`wps/${id}/${k}.bmp`]=S.mono?px(readBmp(b64bytes(L.img[k])),true,"stock"):b64bytes(L.img[k]);
    // Icons on the selected row are drawn on the highlight color itself.
    if(L.row.icon!==false)for(const k of["folder","note","page","plugin","setting"]){const c=canvas(16,16),x=c.getContext("2d");x.fillStyle=S.hl;x.fillRect(0,0,16,16);x.drawImage(readBmp(b64bytes(T.lists.largeprint.img["row-"+k])),0,0);f[`wps/${id}/sel-${k}.bmp`]=px(c,false,true)}
    for(const k of L.fonts)f[`fonts/${k}.fnt`]=b64bytes(T.fontFiles[k])}
  if(P){
    for(const k in P.img)f[`wps/${id}/${k}.bmp`]=S.mono?px(readBmp(b64bytes(P.img[k])),true,"stock"):b64bytes(P.img[k]);
    if(P.fill)f[`wps/${id}/${P.fill[0]}.bmp`]=px(progress(P.fill),false,true);
    for(const k of P.fonts)f[`fonts/${k}.fnt`]=b64bytes(T.fontFiles[k])}
  const wall=wallCanvas();f[`wps/${id}/wallpaper.bmp`]=px(wall,false,!S.wall);if(S.mono)f[`wps/${id}/color-wallpaper.bmp`]=raw(wall,false);
  for(const[k]of ICONS)if(S.icons[k]!==S.stock[k]){f[`wps/${id}/icon-${k}.bmp`]=px(S.icons[k],true);if(S.mono)f[`wps/${id}/color-icon-${k}.bmp`]=raw(S.icons[k],true)}
  for(const k in T.extra)f[k]=b64bytes(T.extra[k]);
  return f}
function parseSbs(s,style){ // the template with holes is also the pattern that finds the names and the color
  const order=[],norm=t=>t.replace(/\r/g,"").trim();
  const p=norm(T.lists[style]?.sbs||T.sbs).split(/(\{\{\w+\}\})/).map(t=>{const m=/^\{\{(\w+)\}\}$/.exec(t);if(m){order.push(m[1]);return m[1]==="HL"||m[1]==="NV"?"([0-9a-fA-F]{6})":"([^|<>\\n]*?)"}return t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}).join("");
  const m=new RegExp("^"+p+"$").exec(norm(s));if(!m)return null;
  const o={};order.forEach((k,i)=>o[k]=m[i+1]);return o}
function open(files){
  let sbs=new TextDecoder().decode(files.sbs);const mono=/^# MONOCHROME (\d+) ([0-9A-F]{6})\r?\n/.exec(sbs);if(mono)sbs=sbs.slice(mono[0].length);
  const player=/^# PLAYER (\w+)\r?\n/.exec(sbs);if(player)sbs=sbs.slice(player[0].length);
  // In a monochrome theme only pictures of the user's own have a color-*.bmp; the other icons are the standard ones.
  let got=null,style="classic";for(style of["classic",...Object.keys(T.lists)])if(got=parseSbs(sbs,style))break;
  const wall=readBmp(mono&&files["color-wallpaper"]||files.wallpaper),icons={};
  if(mono&&got)got.HL=mono[2];S.mono=mono?Math.min(100,+mono[1]):0;
  for(const[k]of ICONS){const u=files[(mono?"color-icon-":"icon-")+k];if(u)icons[k]=readBmp(u)}
  S.list=got?style:"classic";S.play=T.players[player?.[1]]?player[1]:"classic";S.wall=wall;S.zoom=100;S.dark=0;S.cx=S.cy=.5;
  const d=wall.getContext("2d").getImageData(0,0,wall.width,wall.height).data;let one=true;
  for(let i=4;i<d.length&&one;i++)one=d[i]===d[i%4];
  if(one){S.wall=null;S.color="#"+[d[0],d[1],d[2]].map(v=>v.toString(16).padStart(2,"0")).join("")}
  for(const[k]of ICONS){const px=c=>c.getContext("2d").getImageData(0,0,c.width,c.height).data.join(),n=icons[k];S.icons[k]=n&&px(n)!==px(S.stock[k])?n:S.stock[k]}
  if(got){S.names=S.names.map((n,i)=>got["N"+i]??n);if(/^[0-9a-f]{6}$/i.test(got.HL))S.hl="#"+got.HL.toLowerCase()}
  sync();return!!got}

/* ---------- zip (stored, no compression) ---------- */
const CRC=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^n>>>1:n>>>1;return n>>>0});
const crc=u=>{let c=~0;for(const b of u)c=CRC[(c^b)&255]^c>>>8;return~c>>>0};
function zip(files){
  const now=new Date(),time=now.getHours()<<11|now.getMinutes()<<5|now.getSeconds()>>1,date=now.getFullYear()-1980<<9|now.getMonth()+1<<5|now.getDate(),parts=[],dir=[];let off=0,n=0;
  for(const[k,u]of Object.entries(files)){
    const name=text(".rockbox/"+k),head=new DataView(new ArrayBuffer(26));
    head.setUint16(0,20,true);head.setUint16(2,2048,true);head.setUint16(6,time,true);head.setUint16(8,date,true);head.setUint32(10,crc(u),true);head.setUint32(14,u.length,true);head.setUint32(18,u.length,true);head.setUint16(22,name.length,true);
    const hb=new Uint8Array(head.buffer),c=new DataView(new ArrayBuffer(14));c.setUint32(10,off,true);
    parts.push(Uint8Array.of(80,75,3,4),hb,name,u);dir.push(Uint8Array.of(80,75,1,2,20,0),hb,new Uint8Array(c.buffer),name);off+=30+name.length+u.length;n++}
  const size=dir.reduce((s,p)=>s+p.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,n,true);e.setUint16(10,n,true);e.setUint32(12,size,true);e.setUint32(16,off,true);
  const all=[...parts,...dir,new Uint8Array(e.buffer)],out=new Uint8Array(off+size+22);let p=0;for(const a of all){out.set(a,p);p+=a.length}return out}

/* ---------- interface ---------- */
const say=s=>$("status").textContent=s;
function fail(m){$("err").textContent=m||"";$("err").hidden=!m}
function ask(title,msg,buttons){return new Promise(done=>{
  $("dlg-t").textContent=title;$("dlg-m").textContent=msg;$("dlg-b").replaceChildren(...buttons.map(([t,v],i)=>{const b=document.createElement("button");b.className="b"+(i===buttons.length-1?" go":"");b.textContent=t;b.onclick=()=>{$("dlg").close(v)};return b}));
  $("dlg").returnValue="";$("dlg").onclose=()=>done($("dlg").returnValue);$("dlg").showModal()})}
function tab(id){for(const t of document.querySelectorAll("[role=tab]")){const on=t.id===id;t.setAttribute("aria-selected",on);t.tabIndex=on?0:-1;$(t.getAttribute("aria-controls")).hidden=!on}}
document.querySelectorAll("[role=tab]").forEach((t,i,all)=>{t.onclick=()=>{tab(t.id);if(t.id==="t-list"&&S.view==="desk")showView("list");else draw()};t.onkeydown=e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){const n=all[(i+d+all.length)%all.length];n.click();n.focus()}}});
function showView(v){S.view=v;document.querySelectorAll("[data-view]").forEach(o=>o.setAttribute("aria-pressed",o.dataset.view===v));draw()}
document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>showView(b.dataset.view));
let onPick;
function pick(fn){onPick=fn;$("file").value="";$("file").click()}
$("file").onchange=()=>{const f=$("file").files[0];if(!f)return;const r=new FileReader,im=new Image;
  r.onload=()=>{im.src=r.result};r.onerror=im.onerror=()=>ask("Picture","That file couldn't be opened as a picture. Try a JPG or PNG.",[["OK","ok"]]);
  im.onload=()=>{const k=Math.min(1,2560/Math.max(im.naturalWidth,im.naturalHeight)),c=canvas(Math.max(1,Math.round(im.naturalWidth*k)),Math.max(1,Math.round(im.naturalHeight*k)));c.getContext("2d").drawImage(im,0,0,c.width,c.height);onPick(c)};r.readAsDataURL(f)};
$("pick-wall").onclick=()=>pick(c=>{S.wall=c;S.zoom=100;S.dark=0;S.cx=S.cy=.5;sync()});
$("plain").onclick=()=>{S.wall=null;sync()};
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
$("sw").append(...SWATCHES.map(c=>{const b=document.createElement("button");b.dataset.c=c.toLowerCase();b.style.background=c;b.setAttribute("aria-label",c);b.onclick=()=>setHl(b.dataset.c);return b}));
const TITLES={files:"Files",database:"Database",playing:"Now playing",settings:"Settings",recording:"Recording",playlists:"Playlists",plugins:"Plugins",system:"System",shortcuts:"Shortcuts",item:"Anything else"};
function iconRows(){$("icons").replaceChildren(...ICONS.map(([k,ns])=>{
  const li=document.createElement("li"),c=canvas(32,32),n=document.createElement("div"),a=document.createElement("div"),btn=(t,fn)=>{const b=document.createElement("button");b.className="b";b.textContent=t;b.setAttribute("aria-label",`${t} for ${TITLES[k]}`);b.onclick=fn;a.append(b);return b};
  c.getContext("2d").drawImage(S.icons[k],0,0);n.className="n";a.className="a";let show;
  if(!ns.length)n.textContent="Anything else on the main menu";
  ns.forEach(i=>{const l=document.createElement("label"),inp=document.createElement("input"),w=document.createElement("span");l.append(ns.length>1?(i===2?"When stopped":"When playing"):TITLES[k],inp);inp.type="text";inp.maxLength=20;inp.value=S.names[i];inp.spellcheck=false;w.className="warn";
    const chk=()=>{const p=nameProblem(inp.value);w.textContent=p;w.hidden=!p};inp.oninput=()=>{S.names[i]=inp.value;chk();show();draw()};chk();n.append(l,w)});
  btn("Picture",()=>pick(src=>{const s=Math.max(src.width,src.height),k2=32/s,w=Math.max(1,Math.round(src.width*k2)),h=Math.max(1,Math.round(src.height*k2)),o=canvas(32,32);o.getContext("2d").drawImage(shrink(src,0,0,src.width,src.height,w,h),(32-w)>>1,(32-h)>>1);S.icons[k]=o;iconRows();draw()}));
  const reset=btn("Reset",()=>{S.icons[k]=S.stock[k];ns.forEach(i=>S.names[i]=T.names[i]);iconRows();draw()});show=()=>reset.hidden=S.icons[k]===S.stock[k]&&ns.every(i=>S.names[i]===T.names[i]);show();
  li.append(c,n,a);return li}))}
for(const[box,view,styles]of[["lists","list",T.lists],["players","play",T.players]])$(box).append(...["classic",...Object.keys(styles)].map(id=>{const b=document.createElement("button"),n=document.createElement("span");b.dataset.style=view;b.dataset.id=id;n.textContent=styles[id]?.label||"Classic";b.append(canvas(W,H),n);b.onclick=()=>{S[view]=id;showView(view)};return b}));
$("mono").oninput=e=>{S.mono=+e.target.value;draw()};
function sync(){$("mono").value=S.mono;$("plain").hidden=!S.wall;$("photo-tools").hidden=!S.wall;$("plain-tools").hidden=!!S.wall;setWallWheel(S.color);$("zoom").value=S.zoom;$("dark").value=S.dark;iconRows();setHl(S.hl);draw(1)}

/* ---------- saving ---------- */
let devices=[],info={all:[],ours:[]},busy=false;
const mode=()=>document.querySelector("[name=mode]:checked").value,dev=()=>$("dev").value;
function refresh(){
  const has=!!dev(),over=mode()==="over";$("save").disabled=busy||!has;$("zip").disabled=busy;$("find").disabled=busy;
  $("new-fields").hidden=over;$("over-fields").hidden=!over;$("over").disabled=!over||!info.ours.length;$("load").disabled=busy||!over||!$("over").value;
  if(!info.ours.length&&!$("over").options.length)$("over").add(new Option(has?"No Desktop95 themes on this iPod":"Find your iPod first",""))}
async function loadThemes(){
  const keep=$("over").value;info={all:[],ours:[]};$("over").replaceChildren();
  if(dev())info=await Host.themes(dev());
  info.ours.forEach(t=>$("over").add(new Option(t,t)));if(info.ours.includes(keep))$("over").value=keep;refresh()}
async function work(msg,fn){busy=true;fail();say(msg);refresh();let end="Ready";try{end=await fn()||end}catch(e){fail(e.message||String(e));end="Ready"}busy=false;refresh();say(end)}
async function found(list){
  const was=dev();devices=list;$("dev").replaceChildren(...list.map(d=>new Option(d.label,d.id)));if(list.some(d=>d.id===was))$("dev").value=was;$("dev-row").hidden=!list.length;
  $("dev-state").textContent=list.length?"Rockbox found.":Host.none;await loadThemes()}
$("find").textContent=Host.findLabel;
$("find").onclick=()=>work("Looking for the iPod…",async()=>{const l=await Host.find();if(l)await found(l);return dev()?"iPod found":"No iPod found"});
if(Host.pick){$("folder").hidden=false;$("folder").onclick=()=>work("Waiting for you to choose…",async()=>{const l=await Host.pick();if(l)await found(l);return l?"iPod found":"No folder chosen"})}
$("dev").onchange=()=>work("Reading themes…",loadThemes);
document.querySelectorAll("[name=mode]").forEach(r=>r.onchange=()=>{fail();refresh()});
$("over").onchange=refresh;
$("load").onclick=()=>work("Opening…",async()=>{
  const id=$("over").value;if(await ask("Open theme",`Open "${id}"? What you have in the editor now will be replaced.`,[["Cancel",""],["Open","y"]])!=="y")return;
  const raw=await Host.read(dev(),id),f={};for(const k in raw)f[k]=b64bytes(raw[k]);
  return open(f)?`Opened ${id}`:`Opened the pictures of ${id}. Its names and color were changed by hand, so check those.`});
function ready(){const i=S.names.findIndex(n=>nameProblem(n));if(i>=0){tab("t-icons");document.querySelectorAll("#icons input")[i].focus();say("Fix the icon name marked in red");return false}return true}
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
  say(`Saving ${id}…`);await Host.save(dev(),id,over,enc(build(id)));await loadThemes();
  await ask("Saved",`"${id}" is on your iPod.\n\n${Host.eject}\n\nOn the iPod, choose it in Settings > Theme Settings > Browse Theme Files.`,[["OK","ok"]]);return`Saved ${id}`})};
$("zip").onclick=()=>{if(ready())work("Saving…",async()=>{const{id}=await chosen(),where=await Host.zip(id+"-theme.zip",bytesB64(zip(build(id))));return where?"Saved to "+where:"Not saved"})};

(async()=>{
  const im=b=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src="data:image/png;base64,"+b});
  for(const k in T.pv)S.pv[k]=await im(T.pv[k]);
  for(const[k]of ICONS)S.icons[k]=S.stock[k]=readBmp(b64bytes(T.img["icon-"+k]));
  for(const k in T.lists){S.lists[k]={};for(const i in T.lists[k].img)S.lists[k][i]=readBmp(b64bytes(T.lists[k].img[i]))}S.lists.light=S.lists.largeprint["row-note"];
  for(const k in T.players){const m=T.players[k],p=S.players[k]={};for(const i in m.img)p[i]=readBmp(b64bytes(m.img[i]));p.cover=shrink(S.pv.cover,0,0,136,136,m.art[2],m.art[3])}
  S.players.base={};for(const k of["state","shuffle","repeat","heart"])S.players.base[k]=readBmp(b64bytes(T.img[k]));
  tab("t-wall");sync();refresh();
  if(Host.auto)$("find").click();
})();
