const $ = id => document.getElementById(id);
const KEY = "gradeup-v1"; /* unchanged so saved marks carry over */
let db = {};
try { db = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
if (!db.d) {
  db = db.marks && Object.keys(db.marks).length
    ? { dept:"extc", d:{ extc:{ marks:db.marks, extra:db.sem2 || [], hidden:db.hidden || [] } } }
    : { d:{} };
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} };
const esc = t => String(t).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const HEAD = { int:"internals", see:"End Sem", tw:"term work", pr:"practical" };
let sem = 1, planning = false;

const my = () => db.d[db.dept] ||= { marks:{}, extra:[], hidden:[] };
const list = () => sem === 1 ? DEPTS[db.dept].sem1
  : [...DEPTS[db.dept].sem2, ...my().extra].filter(s => !my().hidden.includes(s.id));
const marks = s => my().marks[s.id] || {};
const entered = () => list().filter(s => analyse(s, marks(s)).done);

/* average of what you have entered in this semester */
function myRate() {
  let got = 0, done = 0;
  for (const s of list()) { const a = analyse(s, marks(s)); got += a.got; done += a.done; }
  return done ? got / done : 0.65;
}
const rateFor = s => analyse(s, marks(s)).rate ?? myRate();
const sgpaAt = shift => sgpa(list(), list().map(s =>
  project(s, marks(s), shift === "max" ? 1 : Math.min(1, Math.max(0, rateFor(s) + shift))).gp));

function card(s) {
  const d = document.createElement("details");
  d.className = "sub";
  d.innerHTML = `<summary><span class="badge"></span><span class="title"><b>${esc(s.name)}</b><span></span></span><span aria-hidden="true">▾</span></summary>
    <div class="bar"><i></i></div>
    <div class="grid">${s.parts.map(p => `<label>${p.label} / ${p.max}<input type="number" inputmode="decimal" min="0" max="${p.max}" step="0.5" data-p="${p.id}" value="${marks(s)[p.id] ?? ""}"></label>`).join("")}</div>
    <div class="w"></div><div class="levels"></div>
    ${sem === 2 ? '<button class="link del">Remove subject</button>' : ""}`;
  d.refresh = () => {
    const m = marks(s), a = analyse(s, m), p = project(s, m, rateFor(s));
    d.querySelector(".title span").textContent = `${s.credits} credits · ` + (a.done ? `${a.got}/${a.done} so far · ${a.left} left` : `${a.total} marks`);
    const b = d.querySelector(".badge");
    b.textContent = a.done ? p.grade : "–";
    b.className = "badge " + (!a.done ? "" : p.gp >= 8 ? "good" : p.gp >= 4 ? "mid" : "low");
    d.querySelector(".bar i").style.width = a.got / a.total * 100 + "%";
    d.querySelector(".w").innerHTML = a.failedHeads.length ? `<p class="warn">Below 40% in ${a.failedHeads.map(k => HEAD[k]).join(", ")}. Check with your department about clearing it.</p>` : "";
    const open = s.parts.filter(x => m[x.id] === undefined);
    d.querySelector(".levels").innerHTML = GRADES.map(g => {
      const n = need(a, g[2]);
      const text = n === null ? "not possible" : !a.left || n === 0 ? "secured ✓"
        : `${n} of ${a.left}` + (open.length === 1 ? ` in ${open[0].label}` : " left");
      return `<div class="${n === null ? "no" : n === 0 ? "yes" : ""}"><span>${g[0]} · ${g[2]}%+</span><b>${text}</b></div>`;
    }).join("");
  };
  d.addEventListener("input", e => {
    const id = e.target.dataset.p, max = +e.target.max, raw = e.target.value;
    const m = my().marks[s.id] ||= {};
    const ok = raw !== "" && +raw >= 0 && +raw <= max;
    e.target.classList.toggle("bad", e.target.validity.badInput || (raw !== "" && !ok));
    if (ok) m[id] = +raw; else delete m[id];
    save(); refresh();
  });
  if (sem === 2) d.querySelector(".del").onclick = () => {
    if (!confirm("Remove " + s.name + "?")) return;
    if (s.id[0] === "u") my().extra = my().extra.filter(x => x.id !== s.id); else my().hidden.push(s.id);
    delete my().marks[s.id]; save(); render();
  };
  $("list").appendChild(d);
}

function refresh() {
  document.querySelectorAll("details.sub").forEach(d => d.refresh());
  const done = entered(), any = done.length > 0;
  const likely = any ? sgpaAt(0) : 0;
  $("likely").textContent = any ? likely.toFixed(2) : "–";
  $("ring").style.setProperty("--v", likely * 10);
  $("now").textContent = any ? sgpa(done, done.map(s => {
    const a = analyse(s, marks(s));
    return a.failedHeads.length ? 0 : gradeFor(a.rate * 100)[1];
  })).toFixed(2) : "–";
  $("max").textContent = sgpaAt("max").toFixed(2);
  $("range").textContent = any ? `${sgpaAt(-0.08).toFixed(1)} – ${sgpaAt(0.08).toFixed(1)}` : "–";
  $("note").textContent = any ? `Sem ${sem === 1 ? "I" : "II"} · expected assumes you keep scoring like you have so far.` : `Sem ${sem === 1 ? "I" : "II"} · enter marks in any subject to begin.`;

  const target = my().target || 8, p = plan(list(), my().marks, target);
  document.querySelectorAll("#targets button").forEach(b => b.classList.toggle("on", +b.textContent === target));
  $("verdict").textContent = p.ok ? `Easiest route gives ${p.reached.toFixed(2)}. Aim for this:` : `Not reachable now. The highest you can get is ${p.reached.toFixed(2)}.`;
  $("plan").innerHTML = p.rows.map(r => `<div class="row"><span class="badge ${r.pick ? "good" : "low"}">${r.pick ? r.pick.grade : "F"}</span><span class="title"><b>${esc(r.subject.name)}</b><span>${!r.pick ? "cannot be cleared with marks left" : !r.pick.left ? "all marks entered" : r.pick.need === 0 ? "already secured" : `score ${r.pick.need} of the remaining ${r.pick.left}`}</span></span></div>`).join("");
}

function render() {
  $("pick").hidden = !!DEPTS[db.dept];
  $("app").hidden = !DEPTS[db.dept];
  if (!DEPTS[db.dept]) return;
  $("change").textContent = DEPTS[db.dept].short + " ▾";
  $("list").innerHTML = "";
  list().forEach(card);
  $("view-marks").hidden = planning; $("view-plan").hidden = !planning;
  $("adder").hidden = sem !== 2;
  $("semnote").hidden = sem !== 2;
  $("semnote").textContent = "Sem II list is expected, not official yet. Remove or add subjects to match your timetable.";
  document.querySelectorAll("nav button").forEach(b => b.classList.toggle("on",
    b.hasAttribute("data-plan") ? planning : !planning && +b.dataset.sem === sem));
  refresh();
}

for (const [key, d] of Object.entries(DEPTS)) {
  const b = document.createElement("button");
  b.innerHTML = `<b>${d.short}</b><span>${d.name}</span>`;
  b.onclick = () => { db.dept = key; sem = 1; planning = false; save(); render(); scrollTo(0,0); };
  $("depts").appendChild(b);
}
for (const t of [6,7,8,9,10]) {
  const b = document.createElement("button");
  b.textContent = t;
  b.onclick = () => { my().target = t; save(); refresh(); };
  $("targets").appendChild(b);
}
/* Target uses whichever semester you were viewing */
document.querySelectorAll("nav button").forEach(b => b.onclick = () => {
  if (b.hasAttribute("data-plan")) planning = true; else { planning = false; sem = +b.dataset.sem; }
  render(); scrollTo(0,0);
});
$("change").onclick = () => { db.dept = null; render(); scrollTo(0,0); };
$("add").onclick = () => {
  const name = $("n").value.trim(), credits = +$("cr").value, i = +$("im").value, e = +$("em").value;
  if (!name || !(credits > 0) || !(i >= 0) || !(e >= 0) || i + e <= 0) return alert("Enter a name, credits and marks.");
  const parts = [];
  if (i) parts.push({ id:"int", label:"Internal", max:i, kind:"int" });
  if (e) parts.push({ id:"see", label:"End Sem", max:e, kind:"see" });
  my().extra.push({ id:"u" + Date.now(), name, credits, parts });
  $("n").value = ""; $("adder").open = false; save(); render();
};
$("reset").onclick = () => {
  if (!confirm("Clear marks for this semester and restore removed subjects?")) return;
  list().forEach(s => delete my().marks[s.id]);
  if (sem === 2) my().hidden = [];
  save(); render();
};
render();
if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
