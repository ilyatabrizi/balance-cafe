import {t,fa,toggleLanguage} from "./locale.js";
// Boot, chrome, and wiring. The shell owns three fixed pieces: the translucent
// app bar, the floating glass tab bar, and the order dock that rises above it.

// First import: the opening animation starts before anything else is wired.
import { appIsReady } from "./boot.js";
import { el, clear, haptic, money, plural, debounce } from "./util.js";
import { icon } from "./icons.js";
import { BUSINESS } from "./config.js";
import { loadMarks } from "./ui.js";
import { spring } from "./motion.js";
import * as store from "./store.js";
import * as router from "./router.js";
import { homeView } from "./views/home.js";
import { menuView } from "./views/menu.js";
import { fashionView } from "./views/fashion.js";
import { accountView } from "./views/account.js";
import { bagView } from "./views/bag.js";
import { orderView } from "./views/order.js";

const TABS = [
  { path: "/",        icon: "home",    label: "Home",     title: BUSINESS.name },
  { path: "/menu",    icon: "menu",    label: "Menu",     title: "Menu" },
  { path: "/fashion", icon: "fashion", label: "Fashion", title: "Fashion" },
  { path: "/account", icon: "account", label: "Account",  title: "Account" },
];

// Routes that are pushed on top of a tab rather than being one.
const STACK_TITLES = { "/bag": "Your order", "/order": "Order" };

const shell = document.getElementById("shell");
const view = document.getElementById("view");

/* --------------------------------------------------------------- app bar */

const barTitle = el("h1.appbar__title");
const barLeft = el("div", { style: { width: "40px", flex: "none" } });

const bagBtn = el("button.gbtn", {
  type: "button", "aria-label": "Your order",
  onclick: () => { haptic(6); router.go("/bag"); },
}, icon("bag"));

const appbar = el("header.appbar", barLeft, barTitle, bagBtn);

function paintBagBadge() {
  const n = store.bagCount();
  const existing = bagBtn.querySelector(".gbtn__badge");
  if (!n) { existing?.remove(); bagBtn.setAttribute("aria-label", t("Your order, empty")); return; }
  bagBtn.setAttribute("aria-label", t("Your order")+" "+t(plural(n,"item","items")));
  if (existing) { existing.textContent = t(String(n)); return; }
  bagBtn.append(el("span.gbtn__badge", String(n)));
}

/* -------------------------------------------------------------- tab bar */

const pill = el("div.tabbar__pill", { "aria-hidden": "true" });
const tabNodes = TABS.map((t) =>
  el("button.tab", {
    type: "button", role: "tab", "aria-selected": "false",
    "aria-label": t.label,
    onclick: () => {
      haptic(7);
      // Tapping the tab you are already on returns you to the top of it.
      if (router.currentPath() === t.path) window.scrollTo({ top: 0, behavior: "smooth" });
      else router.go(t.path);
    },
  },
    icon(t.icon, "tab__icon"),
    el("span.tab__label", t.label),
  ));

const tabbar = el("nav.tabbar", { role: "tablist", "aria-label": "Sections" },
  pill, ...tabNodes);

let pillAnim = null;
let pillReady = false;

function movePill(index, { animate = true } = {}) {
  const node = tabNodes[index];
  if (!node || !node.offsetWidth) return;
  const left = node.offsetLeft;
  const width = node.offsetWidth;
  pill.style.width = `${width}px`;

  if (!animate || !pillReady) {
    pillAnim?.stop(); pillAnim=null;
    pill.style.transform = `translateX(${left}px)`;
    pillReady = true;
    return;
  }
  const currentX = pillAnim ? pillAnim.value()
    : (parseFloat(pill.style.transform.replace(/[^\d.-]/g, "")) || 0);
  pillAnim?.stop();
  // A tab change carries no gesture momentum, so it settles without overshoot.
  pillAnim = spring({
    from: currentX, to: left, damping: 1, response: 0.34,
    onFrame: (x) => { pill.style.transform = `translateX(${x}px)`; },
  });
}

/* ----------------------------------------------------------- order dock */

const dockCount = el("span.dock__count.num");
const dockText = el("span.grow");
const dock = el("button.dock", {
  type: "button",
  onclick: () => { haptic(8); router.go("/bag"); },
}, dockCount, dockText, el("span.dock__go", "View", icon("chev")));

function paintDock() {
  const n = store.bagCount();
  const onBag = router.currentPath() === "/bag";
  const show = n > 0 && !onBag && router.currentPath() !== "/fashion";
  dock.dataset.open = show ? "1" : "0";
  shell.dataset.dock = show ? "1" : "0";
  dock.setAttribute("aria-hidden", show ? "false" : "true");
  dock.tabIndex = show ? 0 : -1;
  if (!n) return;
  dockCount.textContent = t(String(n));
  dockText.replaceChildren(
    el("span", { style: { display: "block", fontSize: "14px", fontWeight: "500" } },
      plural(n, "item", "items")),
    el("span.num", { style: { display: "block", fontSize: "12px", opacity: ".62", marginTop: "1px" } },
      `${money(store.bagTotal())} ${BUSINESS.currency}`),
  );
}

/* ------------------------------------------------------------- chrome sync */

function syncChrome(loc) {
  const path = loc.path;
  const index = TABS.findIndex((t) => t.path === path);

  tabNodes.forEach((n, i) => n.setAttribute("aria-selected", String(i === index)));
  if (index >= 0) movePill(index);

  const stackKey = Object.keys(STACK_TITLES).find((k) => path.startsWith(k));
  const title = index >= 0 ? TABS[index].title : (stackKey ? STACK_TITLES[stackKey] : BUSINESS.name);
  barTitle.textContent = t(title);
  document.title = index === 0 ? `${BUSINESS.name} — ${BUSINESS.district}, ${BUSINESS.city}`
    : `${title} · ${BUSINESS.name}`;

  // A pushed screen gets a back button where the tabs get nothing.
  clear(barLeft);
  shell.classList.toggle("wearing", index===2);
  tabbar.classList.remove("mini");
  if(index>=0) barLeft.append(el("button.gbtn.lang", {
    type:"button",lang:fa?"en":"fa","aria-label":fa?"English":"فارسی",
    onclick:()=>{const y=window.scrollY;toggleLanguage();router.render();requestAnimationFrame(()=>window.scrollTo(0,y));}
  },fa?"EN":"فا"));
  tabNodes.forEach((n,i)=>{
    n.querySelector(".tab__label").textContent=t(TABS[i].label);
    n.setAttribute("aria-label",t(TABS[i].label));
  });
  tabbar.setAttribute("aria-label",t("Sections"));
  dock.querySelector(".dock__go").firstChild.nodeValue=t("View");
  paintBagBadge();
  if (index < 0) {
    barLeft.append(el("button.gbtn", {
      type: "button", "aria-label": "Back",
      onclick: () => { haptic(6); router.back("/"); },
    }, icon("back")));
  }

  // Home leads with its own hero, so the bar stays out of the way until scroll.
  const hero = index === 0 ? "1" : "0";
  appbar.dataset.hero = hero;
  shell.dataset.hero = hero;
  paintDock();
}

let anchor=0;
const onScroll = () => {
  const y=Math.max(0, Math.min(scrollY,document.documentElement.scrollHeight-innerHeight));
  if(y<32 || Math.abs(y-anchor)>14){
    tabbar.classList.toggle("mini",y>72 && y>anchor);
    anchor=y;
  }
  appbar.dataset.scrolled = window.scrollY > 12 ? "1" : "0";
};

/* ------------------------------------------------------------------- boot */

async function boot() {
  await loadMarks();

  shell.prepend(appbar);
  shell.append(tabbar, dock);

  router.mount(view);
  router.route("/", homeView);
  router.route("/menu", menuView);
  router.route("/fashion", fashionView);
  router.route("/account", accountView);
  router.route("/bag", bagView);
  router.route("/order/:code", orderView);
  router.onNavigate(syncChrome);

  store.subscribe((what) => {
    if (what === "bag" || what === "orders" || what === "external" || what === "reset") {
      paintBagBadge();
      paintDock();
    }
  });

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", debounce(() => {
    const i = TABS.findIndex((t) => t.path === router.currentPath());
    if (i >= 0) movePill(i, { animate: false });
  }, 120));

  paintBagBadge();
  onScroll();
  new ResizeObserver(()=>{
    const i=TABS.findIndex(tab=>tab.path===router.currentPath());
    if(i>=0)movePill(i,{animate:false});
  }).observe(tabbar);
  router.start();

  // Fonts settle after first paint; re-measure so the pill is never half a
  // pixel off the tab it is meant to be under.
  const settle = () => {
    const i = TABS.findIndex((t) => t.path === router.currentPath());
    if (i >= 0) movePill(i, { animate: false });
  };
  requestAnimationFrame(settle);
  document.fonts?.ready.then(settle);

  appIsReady();
}

/* ------------------------------------------------------- service worker */

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => { /* offline is a bonus, not a requirement */ });
  });
}

boot().catch((e) => {
  console.error(e);
  appIsReady();
  view.append(el("div.empty",
    el("p.body", "Something went wrong loading the app. Please reload.")));
});
