"use strict";
const $=id=>document.getElementById(id);
const picker=$("store"), end=Date.parse("2027-01-05T00:00:00+08:00");
const LOCATOR="https://zdeerway.github.io/huawei-stores/";
const setNames={1:["静安消费券主图","六档满减","到店3步"],2:["Pura 90 系列","三款对比","到店试机"],3:["折叠系列","Mate X8 三色","Pura X 系列"],4:["省钱攻略","六档满减","叠加说明"],5:["到店体验","三系怎么挑","到店前4条"]};
let store=null,geoId=0,view=0,order=[],used=new Set(),toastTimer;
try{used=new Set(JSON.parse(localStorage.getItem("sh26-copied")||"[]"))}catch{}
const pad=i=>String(i).padStart(2,"0");
const announce=msg=>{clearTimeout(toastTimer);$("toast").textContent=msg;toastTimer=setTimeout(()=>$("toast").textContent="",2400)};
function dateCheck(){
  const days=Math.ceil((end-Date.now())/86400000);
  $("date").textContent=days<=0?"活动已结束":days===1?"今天截止":"含今天还剩 "+days+" 天";
  $("expired").hidden=days>0;
}
dateCheck();setInterval(dateCheck,60000);
$("date").title="静安跨年迎新消费券截至 2027 年 1 月 4 日 23:59";
function storeOptions(){
  picker.add(new Option("全部门店通用版",""));
  for(const d of new Set(stores.map(s=>s.district))){
    const g=document.createElement("optgroup");g.label=d;
    stores.filter(s=>s.district===d).forEach(s=>g.append(new Option(s.name,s.id)));
    picker.append(g);
  }
}
function addressText(s){
  const find="🔗 附近门店查询（定位推荐最近门店）："+LOCATOR;
  return s?"📍 "+s.name+"\n"+s.addr+"\n"+find:"📍 欢迎到上海华为门店体验，出发前请先确认库存和活动详情。\n"+find;
}
function changeStore(s,msg){
  store=s;picker.value=s?s.id:"";
  $("storeName").textContent=s?s.name:"选择所属门店";
  $("locationInfo").textContent=s?(msg||"已选择")+" · "+s.addr:msg;
  $("address").textContent=addressText(s);
  $("copyHint").textContent=s?"已带入本店地址和门店查询链接，发布前请核对门店和库存。":"当前为通用版，可在上方选择门店带入地址。";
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
const area=(id)=>current.set+"-"+id;
const srcOf=(id)=>"assets/set"+area(id)+".jpg";
const nameOf=(id)=>setNames[current.set][id-1];
function gallery(){
  order=[current.hero+1,[1,2,3].filter(i=>i!==current.hero+1)].flat();
  $("gallery").replaceChildren();
  order.forEach((id,j)=>{
    const name=nameOf(id),item=document.createElement("button");
    item.innerHTML='<img src="'+srcOf(id)+'" alt="'+name+'"><span>'+name+'</span>';
    item.onclick=()=>{picture(j);$("viewer").showModal()};
    $("gallery").append(item);
  });
}
function picture(j){
  view=(j+order.length)%order.length;
  const id=order[view],name=nameOf(id);
  $("large").src=srcOf(id);$("large").alt=name;
  $("caption").textContent=(view+1)+" / "+order.length+"　"+name;
  $("download").href=$("large").src;
  $("download").download=pad(view+1)+"-"+name+".jpg";
}
$("prevPic").onclick=()=>picture(view-1);$("nextPic").onclick=()=>picture(view+1);
document.querySelectorAll(".close").forEach(b=>b.onclick=()=>b.closest("dialog").close());
document.querySelectorAll("dialog").forEach(d=>d.addEventListener("click",e=>{if(e.target===d && !e.target.contains(document.elementFromPoint(e.clientX,e.clientY)?.parentElement)) {const rect=d.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)d.close()}}));
function packed(){
  const a=document.createElement("a");a.href="assets/set"+current.set+".zip";a.download="静安消费券-第"+current.set+"套-三张原图.zip";document.body.append(a);a.click();a.remove();
}
const sharePossible=!!(navigator.canShare&&navigator.share&&window.File&&location.protocol!=="file:");
let ready=null;
if(sharePossible){
  ready=Promise.all([1,2,3].map(async id=>{const r=await fetch(srcOf(id));if(!r.ok)throw Error();return r.blob()})).catch(()=>null);
  ready.then(data=>{if(data&&navigator.canShare({files:data.map((d,i)=>new File([d],i+".jpg",{type:"image/jpeg"}))}))$("saveAll").querySelector("span").textContent="分享或保存 3 张原图"});
}
$("saveAll").onclick=async()=>{
  if(!ready)return packed();
  try{
    const data=await ready;
    if(data){
      const files=order.map((id,j)=>new File([data[id-1]],pad(j+1)+"-"+nameOf(id)+".jpg",{type:"image/jpeg"}));
      if(navigator.canShare({files})){await navigator.share({files});return}
    }
  }catch(e){if(e.name==="AbortError")return}
  packed();
};
// Track a random cycle locally. With storage disabled, each load still gets a random note.
function drawNote(){
  const key="sh26-random-cycle";
  let seen=new Set();
  try{seen=new Set(JSON.parse(localStorage.getItem(key)||"[]"))}catch{}
  let pool=notes.filter(n=>!seen.has(n.id));
  if(!pool.length){
    const last=[...seen].pop();
    seen.clear();
    pool=notes.filter(n=>n.id!==last||notes.length===1);
  }
  const fresh=pool.filter(n=>!used.has(n.id));
  if(fresh.length)pool=fresh;
  const pick=pool[Math.floor(Math.random()*pool.length)];
  seen.add(pick.id);
  try{localStorage.setItem(key,JSON.stringify([...seen]))}catch{}
  return pick;
}
const current=drawNote();
$("title").textContent=current.title;
$("body").textContent=current.body;
$("tags").textContent=current.tags;
$("seq").textContent="随机推荐 · "+current.cat;
$("used").textContent=used.has(current.id)?"本机已复制":"共 "+notes.length+" 篇";
gallery();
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
locate();
