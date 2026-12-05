import {el} from "../util.js";
import {fa,t} from "../locale.js";
import {get,setPref} from "../store.js";
import {go} from "../router.js";
import {logo,toast} from "../ui.js";

export const say=(en,per)=>fa?per:en;
export const products=["hoodie","tee"];
export const wear=n=>"assets/wear/"+n+".webp";
export function product(id){
  const hood=id==="hoodie";
  return {
    name:hood?say("Studio hoodie","هودی استودیو"):say("Studio tee","تی‌شرت استودیو"),
    code:hood?"B—01":"B—02",
    names:[hood?say("Hoodie","هودی"):say("Tee","تی‌شرت"),say("Side","پهلو"),say("Back","پشت"),say("Stitch","گلدوزی"),say("Fit","تن‌خور")],
    details:hood?[
      say("Pullover · Pouch pocket","جلو بسته · جیب کانگورویی"),
      say("Dropped shoulder · Ribbed cuff","شانه افتاده · مچ کش‌باف"),
      say("Wide hood · Banded hem","کلاه گشاد · پایین کش‌باف"),
      say("Ivory thread · Chest embroidery","نخ شیری · گلدوزی روی سینه"),
      say("Oversized · Soft drape","اورسایز · افت نرم")
    ]:[
      say("Boxy cut · Crew neck","برش آزاد · یقه گرد"),
      say("Wide sleeve · Dropped shoulder","آستین گشاد · شانه افتاده"),
      say("Plain back · Straight hem","پشت ساده · لبه صاف"),
      say("Ivory thread · Cotton jersey","نخ شیری · پارچه پنبه‌ای"),
      say("Relaxed fit · Wide body","تن‌خور راحت · برش گشاد")
    ],
    front:hood?0:1, fit:hood?"hoodie-fit":3
  };
}
const sizeOf=id=>get().prefs["wear-"+id];
const path=id=>"/fashion/"+id;
function card(id){
 const p=product(id);
 const a=el("a.piece",{href:"#"+path(id),onclick:e=>{
   if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();go(path(id))}
 }},el("div.piecePic",el("small",{dir:"ltr"},p.code),
     el("img",{src:wear(id+"-cover"),alt:p.name}),el("b",{"aria-hidden":"true"},fa?"↖":"↗")),
   el("h2",p.name),el("div.pieceInfo",el("i"),say("Black","مشکی"),sizeOf(id)?" · "+sizeOf(id):""));
 return a;
}
export function savedStyles(){
 const ids=products.filter(sizeOf);
 return ids.length?el("section.section.pad",el("h2.headline",say("Saved pieces","پوشاک ذخیره‌شده")),el("div.pieces",ids.map(card))):el("span");
}
export function collectionView(){
 return el("section.catalog",
   el("div.campaign",
     el("div",logo("catalogLogo"),el("h1",say("Studio","استودیو"),el("sup","01"))),
     el("img",{src:wear("campaign"),alt:say("Studio tee on chrome","تی‌شرت استودیو روی مانکن کرومی")})),
   el("header",el("h2",say("Collection","مجموعه")),el("span",say("02 pieces","۲ مدل"))),
   el("div.pieces",products.map(card)),
   el("p.designNote",say("Open a piece and scroll to explore it.","هر مدل را باز کنید و برای دیدن جزئیات پایین بروید.")));
}

// A size is a preference, never a stock claim or a café order.
export function detailsButton(id){
 const p=product(id);
 const btn=el("button.pieceDetails",{onclick:open});
 const label=()=>btn.textContent=say("Details","جزئیات")+(sizeOf(id)?" · "+sizeOf(id):" +");
 label();
 function open(){
  let selected=sizeOf(id);
  const dialog=el("dialog.styleSheet",{"aria-label":p.name});
  const save=el("button.btn.btn--full.btn--primary",{disabled:!selected,onclick:()=>{
    setPref({["wear-"+id]:selected});dialog.close();toast(say("Saved to Profile","در پروفایل ذخیره شد"),"check");
  }},say("Save to Profile","ذخیره در پروفایل"));
  const sizes=["S","M","L","XL"].map(s=>el("button.opt",{"aria-pressed":String(s===selected),onclick:()=>{
    selected=s;save.disabled=false;sizes.forEach(b=>b.setAttribute("aria-pressed",String(b.textContent===s)));
  }},s));
  dialog.append(el("header",el("h2",p.name),el("button.gbtn",{"aria-label":t("Close"),onclick:()=>dialog.close()},"×")),
    el("div.styleInfo",el("img",{src:wear(id+"-cover"),alt:p.name}),el("div",el("small",{dir:"ltr"},p.code),el("strong",say("Black","مشکی")),p.details[4])),
    el("ul",p.details.slice(0,4).map(line=>el("li",line))),
    el("h3",say("Preferred size","سایز دلخواه")),el("div.sizes",{dir:"ltr"},sizes),
    el("p.designNote",say("Concept collection. Sizes are illustrative. Your choice stays on this device.","این مجموعه و سایزها نمونه‌اند. انتخاب شما فقط روی همین دستگاه ذخیره می‌شود.")),save);
  if(sizeOf(id))dialog.append(el("button.unsave",{onclick:()=>{setPref({["wear-"+id]:null});dialog.close()}},say("Remove from Profile","حذف از پروفایل")));
  document.body.append(dialog);
  dialog.onclose=()=>{label();dialog.remove()};
  dialog.onclick=e=>{if(e.target===dialog&&e.clientY<dialog.getBoundingClientRect().top)dialog.close()};
  dialog.showModal();
 }
 return btn;
}
