"use strict";
const $=id=>document.getElementById(id);
const picker=$("store"), end=Date.parse("2027-01-01T00:00:00+08:00");
const groups=["全部",...new Set(notes.map(n=>n.cat))];
const photos=[["mate90","Mate 90 系列"],["x8","Mate X8"],["family","华为全场景"]];
let current,store=null,geoId=0,cat="全部",view=0,order=[],used=new Set(),toastTimer,shown=new Set();
try{used=new Set(JSON.parse(localStorage.getItem("sh26-copied")||"[]"))}catch{}
const pad=i=>String(i).padStart(2,"0");
const announce=msg=>{clearTimeout(toastTimer);$("toast").textContent=msg;toastTimer=setTimeout(()=>$("toast").textContent="",2400)};
function dateCheck(){
  const days=Math.ceil((end-Date.now())/86400000);
  $("date").textContent=days<=0?"活动已结束":days===1?"今天截止":days<=10?"含今天还剩 "+days+" 天":"12月31日截止";
  $("expired").hidden=days>0;
}
dateCheck();setInterval(dateCheck,60000);
$("date").title="截至 2026 年 12 月 31 日";
function storeOptions(){
  picker.add(new Option("全部门店通用版",""));
  for(const d of new Set(stores.map(s=>s.district))){
    const g=document.createElement("optgroup");g.label=d;
    stores.filter(s=>s.district===d).forEach(s=>g.append(new Option(s.name,s.id)));
    picker.append(g);
  }
}
function changeStore(s,msg){
  store=s;picker.value=s?s.id:"";
  $("storeName").textContent=s?s.name:"选择所属门店";
  $("locationInfo").textContent=s?(msg||"已选择")+" · "+s.addr:msg;
  $("address").textContent=s?"📍 "+s.name+"\n"+s.addr:"📍 欢迎到上海华为门店体验，出发前请先确认库存和活动详情。";
  $("copyHint").textContent=s?"已带入本店地址，发布前请核对门店和库存。":"当前为通用版，可在上方选择门店带入地址。";
}
function locate(){
  const id=++geoId;
  $("locationInfo").textContent="正在定位，可直接手动选店…";
  function fail(){
    if(id!==geoId)return;
    changeStore(store,store?"定位失败，保留原选择":"未取得位置，点上方选店或使用通用版");
  }
  if(!navigator.geolocation)return fail();
  navigator.geolocation.getCurrentPosition(({coords:c})=>{
    if(id!==geoId)return;
    const r=Math.PI/180;
    const distances=stores.map(s=>{
      const a=Math.sin((s.lat-c.latitude)*r/2)**2+Math.cos(c.latitude*r)*Math.cos(s.lat*r)*Math.sin((s.lng-c.longitude)*r/2)**2;
      return {s,km:12742*Math.asin(Math.sqrt(Math.min(1,a)))};
    }).sort((a,b)=>a.km-b.km);
    const {s,km}=distances[0];
    const distance=km<0.01?"10 米内":km<1?Math.round(km*1000)+" 米":km.toFixed(1)+" 公里";
    changeStore(s,km<0.01?"最近 · 10 米内":"最近约 "+distance);
  },fail,{timeout:9000,maximumAge:0,enableHighAccuracy:true});
}
storeOptions();
picker.onchange=()=>{++geoId;changeStore(stores.find(s=>s.id===Number(picker.value))||null,"手动选择")};
$("locate").onclick=locate;
changeStore(null,"可定位推荐或手动选店");
function gallery(){
  order=[current.hero,...photos.map((_,i)=>i).filter(i=>i!==current.hero)];
  $("gallery").replaceChildren();
  order.forEach((id,j)=>{
    const [file,name]=photos[id],item=document.createElement("button");
    item.innerHTML='<img src="assets/'+file+'.jpg" alt="'+name+'"><span>'+name+'</span>';
    item.onclick=()=>{picture(j);$("viewer").showModal()};
    $("gallery").append(item);
  });
}
function picture(j){
  view=(j+order.length)%order.length;
  const [file,name]=photos[order[view]];
  $("large").src="assets/"+file+".jpg";$("large").alt=name;
  $("caption").textContent=(view+1)+" / "+order.length+"　"+name;
  $("download").href=$("large").src;
  $("download").download=pad(view+1)+"-"+name+".jpg";
}
$("prevPic").onclick=()=>picture(view-1);$("nextPic").onclick=()=>picture(view+1);
document.querySelectorAll(".close").forEach(b=>b.onclick=()=>b.closest("dialog").close());
document.querySelectorAll("dialog").forEach(d=>d.addEventListener("click",e=>{if(e.target===d && !e.target.contains(document.elementFromPoint(e.clientX,e.clientY)?.parentElement)) {const rect=d.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)d.close()}}));
function packed(){
  const a=document.createElement("a");a.href="assets/3-images.zip";a.download="上海华为门店-三张原图.zip";document.body.append(a);a.click();a.remove();
}
const sharePossible=!!(navigator.canShare&&navigator.share&&window.File&&location.protocol!=="file:");
let ready=null;
if(sharePossible){
  ready=Promise.all(photos.map(async ([f])=>{const r=await fetch("assets/"+f+".jpg");if(!r.ok)throw Error();return r.blob()})).catch(()=>null);
  ready.then(data=>{if(data&&navigator.canShare({files:data.map((d,i)=>new File([d],i+".jpg",{type:"image/jpeg"}))}))$("saveAll").querySelector("span").textContent="分享或保存 3 张原图"});
}
$("saveAll").onclick=async()=>{
  if(!ready)return packed();
  try{
    const data=await ready;
    if(data){
      const files=order.map((i,j)=>new File([data[i]],pad(j+1)+"-"+photos[i][0]+".jpg",{type:"image/jpeg"}));
      if(navigator.canShare({files})){await navigator.share({files});return}
    }
  }catch(e){if(e.name==="AbortError")return}
  packed();
};
function choose(n){
  current=n;shown.add(n.id);
  $("title").textContent=n.title;$("body").textContent=n.body;$("tags").textContent=n.tags;
  $("seq").textContent=pad(n.id)+" / 30";
  $("used").textContent=used.has(n.id)?"本机已复制":n.cat;
  gallery();
}
function next(){
  let pool=notes.filter(n=>cat==="全部"||n.cat===cat);
  if(pool.length>1)pool=pool.filter(n=>n!==current);
  let fresh=pool.filter(n=>!shown.has(n.id));
  if(!fresh.length){shown.clear();if(current)shown.add(current.id);fresh=pool}
  const un=fresh.filter(n=>!used.has(n.id));
  if(un.length)fresh=un;
  choose(fresh[Math.floor(Math.random()*fresh.length)]);
}
function markFilters(){
  [...$("filters").children].forEach((b,i)=>b.setAttribute("aria-pressed",String(groups[i]===cat)));
}
groups.forEach(g=>{
  const b=document.createElement("button");b.textContent=g==="全部"?"全部 30 篇":g;
  b.onclick=()=>{cat=g;markFilters();next()};$("filters").append(b);
});
$("catalog").onclick=()=>{
  $("list").replaceChildren();
  notes.forEach(n=>{
    const b=document.createElement("button");
    if(n===current)b.className="active";
    b.innerHTML="<small>"+pad(n.id)+"　"+n.cat+(used.has(n.id)?"　✓ 本机已复制":"")+"</small>"+n.title;
    b.onclick=()=>{cat=n.cat;markFilters();choose(n);$("listDialog").close()};
    $("list").append(b);
  });
  $("listDialog").showModal();$("listDialog").scrollTop=0;
};
$("next").onclick=next;
function markUsed(id){
  used.add(id);try{localStorage.setItem("sh26-copied",JSON.stringify([...used]))}catch{}
  if(current.id===id)$("used").textContent="本机已复制";
}
async function copy(mode){
  dateCheck();
  if(!$("expired").hidden&&!confirm("活动已结束，文案只供存档。仍要复制吗？"))return;
  const n=current;
  const body=[n.body,$("address").textContent,n.tags].join("\n\n");
  const content=mode===0?n.title:mode===1?body:n.title+"\n\n"+body;
  try{await navigator.clipboard.writeText(content)}
  catch{
    const t=$("manual").querySelector("textarea");t.value=content;$("manual").showModal();t.focus();t.select();t.setSelectionRange(0,content.length);
    let ok=false;try{ok=document.execCommand("copy")}catch{}
    if(!ok)return;$("manual").close();
  }
  if(mode)markUsed(n.id);
  announce(["已复制标题","已复制正文、地址和话题","已复制整篇文案"][mode]);
}
["copyTitle","copyBody","copyAll"].forEach((id,i)=>$(id).onclick=()=>copy(i));
markFilters();next();locate();
