"use strict";
// The few things that differ between Windows (a local helper inside the .exe) and Android (the Kotlin side of the APK).
const Host=(()=>{
  // The startup screen, pictures from a link, and presets, which are {thumb, design}. The kind "packs" is for icon packs, "draft" for the design being worked on.
  const more=call=>({copyTheme:(dev,theme,name)=>call("copy-theme",{dev,theme,name}),renameTheme:(dev,theme,name)=>call("rename-theme",{dev,theme,name}),dropTheme:(dev,theme)=>call("drop-theme",{dev,theme}),listBackups:()=>call("backups"),readBackup:name=>call("backup",{name}),startup:dev=>call("startup",{dev}),builds:()=>call("builds"),keepStartup:(dev,data)=>call("keep-startup",{dev,data}),fetch:url=>call("fetch",{url}),openReleases:()=>call("open-releases"),check:()=>call("check"),openLink:name=>call("open-link",{name}),presets:kind=>call("presets",{kind}),preset:(name,kind)=>call("preset",{name,kind}),keepPreset:(name,preset,kind)=>call("keep-preset",{name,preset,kind}),dropPreset:(name,kind)=>call("drop-preset",{name,kind})});
  if(window.Android){
    const wait={};let n=0;
    const call=(m,a={})=>new Promise((ok,no)=>{wait[++n]=[ok,no];window.Android.call(n,m,JSON.stringify(a))});
    return{android:true,done(i,ok,v){const w=wait[i];delete wait[i];w&&(ok?w[0](v):w[1](Error(v)))},
      findLabel:"Find my iPod",none:"Connect the iPod with a USB adapter, then tap Find my iPod and choose it in the list.",
      backups:"your phone's Downloads folder",eject:"Eject the iPod in your phone's notifications before you unplug it.",
      find:()=>call("find"),pick:()=>call("pick"),themes:d=>call("themes",{dev:d}),read:(d,t)=>call("read",{dev:d,theme:t}),
      save:(d,t,over,files)=>call("save",{dev:d,theme:t,over,files}),file:(name,data)=>call("file",{name,data}),...more(call)}}
  const token=new URLSearchParams(location.search).get("t")||"";
  const call=async(m,a={})=>{let r;try{r=await fetch("/api/"+m,{method:"POST",headers:{"X-Token":token,"Content-Type":"application/json"},body:JSON.stringify(a)})}catch{throw Error("The app has stopped. Close this window and open it again.")}
    const j=await r.json();if(!r.ok)throw Error(j.error);return j};
  setInterval(()=>fetch("/api/ping",{method:"POST",headers:{"X-Token":token},body:"{}"}).catch(()=>{}),5000);
  return{auto:true,findLabel:"Look again",none:"Connect the iPod, wait until it shows up in File Explorer, then press Look again.",
    backups:"Documents\\Desktop95\\Backups",eject:"Eject the iPod in Windows before you unplug it.",
    find:()=>call("find"),themes:d=>call("themes",{dev:d}),read:(d,t)=>call("read",{dev:d,theme:t}),
    save:(d,t,over,files)=>call("save",{dev:d,theme:t,over,files}),file:(name,data)=>call("file",{name,data}),...more(call)}
})();
