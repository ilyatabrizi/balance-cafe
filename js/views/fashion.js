import {el} from "../util.js";
import {fa,t} from "../locale.js";
import {product,say,wear,detailsButton} from "./collection.js";

const clamp=x=>Math.min(1,Math.max(0,x));
function smooth(x){x=clamp(x);return x*x*(3-2*x)}
const mix=(a,b,u)=>a+(b-a)*u;

// The macro is also the source of the embroidery on all three garments.
// Scale about the embroidery, then reveal the surrounding knit at the
// same coordinates. No second logo or change of focal point mid-zoom.
function studio(canvas,images,views,hood){
  const ctx=canvas.getContext("2d",{alpha:false});
  if(!ctx)return null;
  const detail=images[3];
  const stitch=document.createElement("canvas");
  const n=detail.naturalWidth;
  stitch.width=stitch.height=n;
  const c=stitch.getContext("2d");
  c.drawImage(detail,0,0,n,n);
  const pixels=c.getImageData(0,0,n,n);
  for(let i=0;i<pixels.data.length;i+=4)
    pixels.data[i+3]=255*smooth((pixels.data[i]-34)/55);
  c.putImageData(pixels,0,0);

  const soft=document.createElement("canvas");
  soft.width=soft.height=n;
  const edge=soft.getContext("2d");
  edge.drawImage(detail,0,0,n,n);
  edge.globalCompositeOperation="destination-in";
  const fade=edge.createRadialGradient(n/2,n/2,n*.31,n/2,n/2,n*.5);
  fade.addColorStop(0,"black");fade.addColorStop(1,"transparent");
  edge.fillStyle=fade;edge.fillRect(0,0,n,n);

  return (p,w,h)=>{
    const d=Math.min(devicePixelRatio,2);
    if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
      canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
    }
    ctx.setTransform(d,0,0,d,0,0);
    ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);
    const unit=Math.min(w*.99,h*.96);
    const frontScale=hood?1:1.065;
    // Match apparent widths across the photographed angles. A short
    // dissolve preserves sleeve and hood contours during the handoff.
    function turn(angle){
      const widths=hood?[575,442,239,400,524]:[533,394,216,357,462];
      const a=Math.min(3,Math.floor(angle)),u=angle-a;
      const tangent=k=>k===0||k===2||k===4?0:(widths[k+1]-widths[k-1])/2;
      const width=mix(widths[a],widths[a+1],smooth(u))+
        u*(1-u)*((1-u)*tangent(a)-u*tangent(a+1));
      const base=unit*frontScale;
      ctx.save();ctx.translate(w/2,h/2);
      ctx.rotate(-.038*Math.sin(angle*Math.PI/2));
      function plate(k){
        const x=base*width/widths[k];
        ctx.drawImage(views[k],-x/2,-base/2,x,base);
      }
      plate(a);
      ctx.globalAlpha=smooth((u-.28)/.44);
      plate(a+1);
      if(angle<2){
        const rad=angle*Math.PI/4;
        const x=base*(.11*Math.cos(rad)-.164*Math.sin(rad));
        const y=base*((hood?.355:.31)-.5);
        const badge=base*.09;
        const bx=badge*Math.cos(rad*.86);
        ctx.globalAlpha=1-smooth((angle-1.35)/.48);
        ctx.drawImage(stitch,x-bx/2,y-badge/2,bx,badge);
      }
      ctx.restore();
    }
    function garment(i,zoom=0){
      const base=unit*(i===4?1.02:frontScale);
      const fraction=i===4?.069:.09;
      const chestX=i===4?.58:.61;
      const chestY=i===4?.392:(hood?.355:.31);
      const macro=Math.min(w*.91,h*.96);
      const size=base*(1.20*macro/(fraction*base))**zoom;
      const badge=size*fraction;
      const drift=smooth(zoom*2);
      const x=mix((chestX-.5)*base,0,drift);
      const y=mix((chestY-.5)*base,0,drift);
      ctx.save();
      ctx.translate(w/2,h/2);
      // The studio crop contracts around the detail as it fills the frame.
      const crop=smooth(zoom/.64);
      const end=macro;
      const cw=mix(w,end,crop),ch=mix(h,end,crop);
      ctx.beginPath();ctx.rect(-cw/2,-ch/2,cw,ch);ctx.clip();
      ctx.rotate((i===4?-.13:.13)*Math.sin(zoom*Math.PI));
      ctx.drawImage(images[i],x-chestX*size,y-chestY*size,size,size);
      ctx.globalCompositeOperation="source-over";
      if(zoom>.42){
        // Dissolve the surrounding fabric, keeping its scale and logo fixed.
        ctx.globalAlpha=smooth((zoom-.42)/.36);
        ctx.drawImage(soft,x-badge/2,y-badge/2,badge,badge);
        ctx.globalAlpha=smooth((zoom-.94)/.06);
        ctx.drawImage(detail,x-badge/2,y-badge/2,badge,badge);
      }
      ctx.globalAlpha=1-smooth((zoom-.92)/.08);
      ctx.drawImage(stitch,x-badge/2,y-badge/2,badge,badge);
      ctx.restore();
    }
    if(p<=2)turn(p*2);
    else if(p<2.49)turn(4*(1-smooth((p-2)/.49)));
    else if(p<=3)garment(0,smooth((p-2.49)/.51));
    else garment(4,smooth(4-p));
    if(p<2.61){
      ctx.save();ctx.translate(w/2,h/2+unit*.476);
      ctx.scale(unit*(.31+.06*Math.cos(2*Math.PI*p)),unit*.031);
      const shadow=ctx.createRadialGradient(0,0,0,0,0,1);
      shadow.addColorStop(0,"#0002");shadow.addColorStop(1,"#0000");
      ctx.fillStyle=shadow;ctx.globalAlpha=1-smooth((p-2.49)/.12);
      ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
  };
}

export function fashionView({id}){
  const {names,details,front,fit,code}=product(id);
  const end=names.length-1;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const root=el("section.story");
  const canvas=el("canvas",{"aria-hidden":"true"});
  const sources=[front,id+"-2",id+"-4",2,fit];
  const images=names.map((name,i)=>el("img.plate",{src:wear(sources[i]),alt:name,style:{opacity:i?0:1}}));
  const extra=k=>el("img",{src:wear(id+"-"+k),alt:""});
  const views=[images[0],extra(1),images[1],extra(3),images[2]];
  const port=el("div.port",canvas,images);
  const stops=names.map((_,i)=>el("div.stop",{style:{top:i*60+"svh"}}));
  const move=i=>window.scrollTo({top:stops[i].offsetTop,behavior:reduced.matches?"instant":"smooth"});
  const steps=names.map((name,i)=>el("button.step",{type:"button","aria-label":name,onclick:()=>move(i)},"0"+(i+1)));
  const cursor=el("b");
  const number=el("span.chapterNo",{dir:"ltr"});
  const titles=names.map(name=>el("span",name));
  const heading=el("h2.roll",titles);
  const caption=el("div.legend",el("div.edition",el("span",{dir:"ltr"},code),el("i"),number,detailsButton(id)),heading);
  const angle=el("span",{dir:"ltr"});
  const hint=el("div.turnHint",{"aria-hidden":"true"},angle,say("Drag to turn","برای چرخش بکشید"));
  caption.append(hint);
  let current=-1,drag=null;
  const cue=el("button",{onclick:()=>move((current+1)%names.length),html:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 2v19M4 13l8 8 8-8"/></svg>'});
  const description=el("p",{"aria-live":"polite"});
  const trim=el("div.trim",el("div.spec",description,cue),el("div.steps",steps,el("div.track",cursor)));
  root.append(...stops,el("div.stage",el("a.toCollection",{href:"#/fashion"},say("←  Collection","→  مجموعه")),caption,port,trim));

  let raf=0,last=0,p=null,paint,dead=false,w,h,stride;
  function frame(now){
    raf=0;
    const target=drag?.value??end*clamp(scrollY/(end*stride));
    const dt=Math.min(32,now-last);last=now;
    if(p===null||reduced.matches)p=Math.round(target);
    else if(drag?.value!=null)p=target;
    else {
      const diff=target-p;
      p+=Math.sign(diff)*Math.min(Math.abs(diff)*(1-Math.exp(-dt/72)),dt/(Math.max(p,target)>2 && Math.min(p,target)<3?880:510));
      if(Math.abs(target-p)<.001)p=target;
    }
    paint?.(p,w,h);
    angle.textContent=t(String(Math.round(Math.min(p,2)*90)))+"°";
    hint.style.opacity=1-smooth((p-2)/.17);
    port.style.cursor=p>2.01?"auto":drag?"grabbing":"grab";
    cursor.style.left=(fa?1-p/end:p/end)*100+"%";
    const roll=Math.floor(p)+smooth((p%1-.21)/.58);
    titles.forEach((title,k)=>title.style.transform="translateY("+(k-roll)*105+"%)");
    const i=Math.round(p);
    if(i!==current){
      current=i;
      number.textContent=t("0"+(i+1)+" / 05");
      description.textContent=details[i];
      cue.setAttribute("aria-label",names[(i+1)%names.length]);
      cue.classList.toggle("end",i===end);
      steps.forEach((s,k)=>s.setAttribute("aria-current",String(k===i)));
      titles.forEach((s,k)=>s.setAttribute("aria-hidden",String(k!==i)));
      images.forEach((s,k)=>{s.style.opacity=Number(k===i);s.setAttribute("aria-hidden",String(k!==i))});
    }
    if(!reduced.matches&&p!==target)queue();
  }
  function queue(){if(!raf&&!dead&&stride)raf=requestAnimationFrame(frame)}
  // Horizontal drag scrubs the turntable. Leave vertical touch scrolling
  // and pinch zoom native. Align document scroll on release.
  port.onpointerdown=e=>{
    if(p==null||p>2.01||!e.isPrimary||e.button!==0)return;
    drag={id:e.pointerId,x:e.clientX,start:p};
    port.setPointerCapture(e.pointerId);
  };
  port.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const dx=(drag.x-e.clientX)*(fa?-1:1);
    if(Math.abs(dx)<5&&drag.value==null)return;
    drag.value=2*clamp((drag.start+dx/Math.min(220,w*.42))/2);
    queue();
  };
  port.onlostpointercapture=e=>{
    if(drag?.id!==e.pointerId)return;
    const value=drag.value;
    drag=null;
    if(value!=null) window.scrollTo({top:stops[Math.round(value)].offsetTop,behavior:"instant"});
    queue();
  };
  const observer=new ResizeObserver(()=>{
    w=port.clientWidth;h=port.clientHeight;stride=stops[end].offsetTop/end;queue();
  });
  observer.observe(port);observer.observe(root);
  Promise.all([...images,views[1],views[3]].map(img=>img.decode())).then(()=>{
    if(dead)return;
    paint=studio(canvas,images,views,id==="hoodie");
    if(paint){port.classList.add("ready");queue()}
  }).catch(()=>{}); // individual photos remain available without canvas
  // Trackpad momentum belongs to the gesture that started it. Accept
  // a reversal immediately, but never turn its tail into another chapter.
  let wheelTime=-Infinity, travel=0, latched=false, destination=0;
  function wheel(e){
    if(document.querySelector("dialog[open]")||e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||!stride)return;
    e.preventDefault();
    const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?stride:1);
    const pause=e.timeStamp-wheelTime;
    if(pause>180||delta*travel<0){
      if(pause>500)destination=Math.round(scrollY/stride);
      travel=0;latched=false;
    }
    wheelTime=e.timeStamp;travel+=delta;
    if(!latched&&Math.abs(travel)>=12){
      destination=Math.min(end,Math.max(0,destination+Math.sign(travel)));
      latched=true;move(destination);
    }
  }
  addEventListener("wheel",wheel,{passive:false});
  addEventListener("scroll",queue,{passive:true});
  root.addEventListener("view:teardown",()=>{
    document.querySelector(".styleSheet")?.close();
    dead=true;removeEventListener("wheel",wheel);removeEventListener("scroll",queue);observer.disconnect();cancelAnimationFrame(raf);
  });
  return root;
}
