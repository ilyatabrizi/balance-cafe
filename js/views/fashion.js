import {el} from "../util.js";
import {t} from "../locale.js";
import {logo} from "../ui.js";

// Each viewport of travel advances one plate. Long holds let a swipe
// settle on a garment. All positions are reversible, including the zoom.
export function fashionView(){
  const names=["The hoodie","The tee","Cotton jersey","On chrome"];
  const cues=["Scroll to change layers","Scroll into the fabric","Scroll to see the fit","Back to the hoodie"];
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const root=el("section.story");
  const frames=names.map((name,i)=>el("img.plate.p"+i,{src:"assets/wear/"+i+".webp",alt:name,draggable:"false"}));
  const move=i=>window.scrollTo({top:i*(root.offsetHeight-stage.offsetHeight)/3,behavior:reduced.matches?"instant":"smooth"});
  const steps=names.map((name,i)=>el("button.step",{type:"button","aria-label":name,onclick:()=>move(i)},el("i")));
  let current=-1;
  const title=el("h2"), number=el("small",{dir:"ltr"});
  const cue=el("button.cue",{onclick:()=>move((current+1)%4)});
  const caption=el("div.legend",{"aria-live":"polite"},number,title,cue);
  const stage=el("div.stage",el("div.gallery",frames),logo("wearLogo"),caption,el("div.steps",steps));
  root.append(stage);
  function ease(p){
    const x=Math.min(1,Math.max(0,p));
    return x*x*(3-2*x);
  }
  let raf=0;
  function draw(){
    raf=0;
    const progress=Math.min(3,Math.max(0,3*scrollY/(root.offsetHeight-stage.offsetHeight||1)));
    const p=reduced.matches?Math.round(progress):progress;
    const a=ease((p-.13)/.74), b=ease((p-1.14)/.72), c=ease((p-2.16)/.70);
    // A feathered diagonal wipe exchanges silhouettes. Dive into the knit,
    // then pull back from the same chest position on the chrome figure.
    frames[0].style.transform='scale('+(1+.10*a)+') rotate('+(-3*a)+'deg)';
    frames[0].style.opacity=1-ease((a-.7)/.3);
    const edge=a*132-16;
    frames[1].style.maskImage=a===1?'none':'linear-gradient(164deg,#000 '+(edge-15)+'%,transparent '+(edge+15)+'%)';
    frames[1].style.transform='scale('+(1+.13*(1-a)+6*b*b)+')';
    frames[1].style.opacity=1-ease((b-.8)/.2);
    frames[2].style.opacity=ease((b-.28)/.55)*(1-ease((c-.37)/.38));
    frames[2].style.transform='scale('+(1+.38*b-.32*c)+')';
    frames[3].style.opacity=ease(c/.55);
    frames[3].style.transform='scale('+(1+5*(1-c)**3)+')';
    const i=Math.round(p);
    caption.style.opacity=1-ease((Math.abs(p-i)-.32)/.18);
    caption.style.transform='translateY('+((i-p)*28)+'px)';
    if(i!==current){
      current=i;
      number.textContent=t("0"+(i+1)+"   /   04");
      title.textContent=t(names[i]);
      cue.textContent=t(cues[i])+(i===3?"   ↑":"   ↓");
      steps.forEach((s,k)=>s.setAttribute("aria-current",String(k===i)));
      frames.forEach((s,k)=>s.setAttribute("aria-hidden",String(k!==i)));
    }
  }
  const queue=()=>{if(!raf)raf=requestAnimationFrame(draw)};
  addEventListener("scroll",queue,{passive:true});
  addEventListener("resize",queue);
  root.addEventListener("view:teardown",()=>{
    removeEventListener("scroll",queue);removeEventListener("resize",queue);cancelAnimationFrame(raf);
  });
  queue();
  return root;
}
