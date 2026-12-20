const toggle = document.querySelector("#toggle");
const nav = document.querySelector("#nav");
function menu(open) {
  nav.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.textContent = open ? "Close" : "Menu";
}
toggle.addEventListener("click", () => menu(!nav.classList.contains("open")));
nav.addEventListener("click", () => menu(false));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    menu(false);
    toggle.focus();
  }
});
const more = document.querySelector("#more");
more.addEventListener("click", () => {
  const expanded = more.getAttribute("aria-expanded") !== "true";
  document
    .querySelectorAll("[data-extra]")
    .forEach((card) => (card.hidden = !expanded));
  more.setAttribute("aria-expanded", String(expanded));
  more.textContent = expanded
    ? "Show featured products"
    : "View all 8 products";
  if (expanded) document.querySelector("[data-extra] a").focus();
  else document.querySelector("#products").scrollIntoView();
});
document.querySelector("#year").textContent = new Date().getFullYear();
const motion = matchMedia("(prefers-reduced-motion: no-preference)");
const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        if (motion.matches) entry.target.classList.add("appear");
        if (entry.target.matches(".journey li"))
          entry.target.classList.add("active");
        observer.unobserve(entry.target);
      }
    }
  },
  { threshold: 0.15 },
);
document
  .querySelectorAll("h1, .photo, .slab h2, .journey li")
  .forEach((el) => observer.observe(el));
const progress = document.querySelector("#progress");
const header = document.querySelector("header");
let frame = 0;
function refresh() {
  frame = 0;
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = "scaleX(" + (max > 0 ? scrollY / max : 0) + ")";
  header.classList.toggle("scrolled", scrollY > 8);
}
addEventListener(
  "scroll",
  () => {
    if (!frame) frame = requestAnimationFrame(refresh);
  },
  { passive: true },
);
refresh();
if (matchMedia("(hover:hover) and (pointer:fine)").matches) {
  document.querySelectorAll(".button,.navcta").forEach((button) => {
    button.addEventListener("pointermove", (event) => {
      if (!motion.matches) return;
      const rect = button.getBoundingClientRect();
      button.style.translate =
        (event.clientX - rect.left - rect.width / 2) * 0.035 +
        "px " +
        (event.clientY - rect.top - rect.height / 2) * 0.065 +
        "px";
    });
    button.addEventListener(
      "pointerleave",
      () => (button.style.translate = ""),
    );
  });
}

/* Solar savings calculator */
(() => {
  const form = document.querySelector("#solar-estimate-form");
  if (!form) return;
  const byId = id => document.getElementById(id);
  const money = new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0});
  const num = new Intl.NumberFormat("en-IN",{maximumFractionDigits:1});
  const ids = ["solar-savings","solar-size","solar-annual","solar-cost","solar-payback","solar-generation","solar-remaining","solar-reduction"];
  let estimate = null, lastMessage = "", timer;
  function compute(bill,period,tariff,fixed,yieldPerKw,usable,costPerKw) {
    const monthly = bill / period, variable = monthly - fixed;
    const units = variable / tariff;
    const size = Math.ceil(units / yieldPerKw * 2) / 2;
    const generation = size * yieldPerKw;
    const savings = Math.min(variable,generation * usable / 100 * tariff);
    const annual = savings * 12, cost = size * costPerKw;
    return {monthly,size,generation,savings,annual,cost,remaining:monthly-savings,years:annual>0?cost/annual:null,reduction:savings/monthly*100};
  }
  function update() {
    const inputs = ["bill","period","tariff","fixed","yield","usable","cost"].map(name => form.elements.namedItem(name));
    const values = inputs.map(field => field.value.trim()===""?NaN:Number(field.value));
    const valid = inputs.every(field => field.validity.valid) && values.every(Number.isFinite) && [1,2].includes(values[1]);
    const error = byId("solar-error"), button = byId("solar-request");
    clearTimeout(timer);
    if (!valid || values[3] >= values[0] / values[1]) {
      estimate = null;
      ids.forEach(id => {byId(id).textContent="—";});
      byId("solar-meter").style.width="0%";
      error.textContent=valid?"Monthly fixed charges must be lower than the average monthly bill.":"Enter valid amounts within the input ranges.";
      button.disabled=true;
      byId("solar-status").textContent="";
      return;
    }
    error.textContent="";
    const e = estimate = compute(...values);
    const outputs = [money.format(e.savings),num.format(e.size)+" kW",money.format(e.annual),money.format(e.cost),e.years===null?"Not estimated":num.format(e.years)+" years",num.format(e.generation)+" units",money.format(e.remaining),num.format(e.reduction)+"% estimated bill reduction"];
    ids.forEach((id,i)=>{byId(id).textContent=outputs[i];});
    byId("solar-meter").style.width=e.reduction+"%";
    button.disabled=false;
    timer=setTimeout(()=>{byId("solar-status").textContent="Estimated "+num.format(e.size)+" kilowatt system, with "+money.format(e.savings)+" monthly savings.";},350);
  }
  form.addEventListener("input",update);
  form.addEventListener("change",update);
  form.addEventListener("submit",event=>event.preventDefault());
  byId("solar-request").addEventListener("click",()=>{
    if (!estimate) return;
    const enquiry=document.querySelector("#catco-enquiry");
    if (!enquiry) return;
    const e=estimate, message=enquiry.elements.namedItem("message"), interest=enquiry.elements.namedItem("interest");
    const summary="Solar calculator estimate (illustrative): monthly bill "+money.format(e.monthly)+"; suggested on-grid system "+num.format(e.size)+" kW; potential monthly savings "+money.format(e.savings)+". Please arrange a site visit and confirm a suitable system and quotation.";
    const original=(lastMessage?message.value.replace(lastMessage,""):message.value).trim();
    if (original.length+summary.length+2>message.maxLength) {byId("solar-status").textContent="Your enquiry message is full. Please edit it before adding the estimate.";location.hash="contact";message.focus();return;}
    message.value=(original?original+"\n\n":"")+summary;
    lastMessage=summary;
    if (!interest.value) interest.value="On-Grid Solar";
    message.dispatchEvent(new Event("input",{bubbles:true}));
    interest.dispatchEvent(new Event("input",{bubbles:true}));
    location.hash="contact";
    enquiry.elements.namedItem("name").focus({preventScroll:true});
  });
  update();
})();
