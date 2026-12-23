/* DJSCE D26 first year. Sem I: official branch schemes (Theory & Lab/Tutorial graded separately). Sem II: expected. */
const C = (id, label, max, kind) => ({ id, label, max, kind });
const theory = () => [C("tt1","Term Test 1",15,"int"), C("tt2","Term Test 2",15,"int"), C("sla","Self-learning",10,"int"), C("see","End Sem",60,"see")];
const tw = (max, label = "Term work") => C("tw", label, max, "tw");
const S = (id, name, credits, parts) => ({ id, name, credits, parts });

/* Split paired courses into separate Theory and Lab/Tutorial rows matching DJSCE SAP grade cards. */
const lab = (id, name, credits, label = "Lab term work", suffix = "Lab") => [
  S(id, `${name} (Theory)`, credits - 1, theory()),
  S(`${id}_l`, `${name} (${suffix})`, 1, [tw(25, label)])
];
const prog = (id, name) => [
  S(id, `${name} (Theory)`, 2, theory()),
  S(`${id}_l`, `${name} (Lab)`, 1, [tw(25,"Lab term work"), C("pr","Lab practical exam",25,"pr")])
];
const comm = id => [
  S(id, "Engineering Communication (Theory)", 1, theory().slice(0,3)),
  S(`${id}_l`, "Engineering Communication (Lab)", 1, [tw(50,"Lab term work")])
];
const only = (id, name, credits, max) => S(id, name, credits, [tw(max)]);
const bio = id => [S(id, "Biology for Computing", 3, theory())];

/* Branches that start with Graphics + Electrical. x = their science subject array. */
const typeB = (x, ai = "Artificial Intelligence Foundations") => ({
  sem1: [
    ...lab("m1","Engineering Mathematics",4,"Tutorial","Tutorial"), ...x, ...prog("spc","Structured Programming (C)"),
    ...lab("eg","Engineering Graphics",3), ...lab("beede","Basic Electrical & Digital Electronics",3,"Tutorial","Tutorial"),
    only("iil","Ideation & Innovation Lab",1,25), only("hw","Health & Wellness",2,50), only("ai",ai,1,40)
  ],
  sem2: phy => [
    ...lab("s2_m2","Engineering Mathematics II",4,"Tutorial","Tutorial"), ...lab("s2_phy",phy,3), ...prog("s2_java","Java (OOP)"),
    ...lab("s2_mech","Engineering Mechanics",3), ...comm("s2_comm"), only("s2_iil","Ideation & Innovation Lab",1,25),
    only("s2_iks","Indian Knowledge System",2,50), only("s2_hw","Health & Wellness",2,50), only("s2_ai",ai,1,40)
  ]
});

/* Branches that start with Physics + Mechanics. */
const typeA = ai => ({
  sem1: [
    ...lab("m1","Engineering Mathematics",4,"Tutorial","Tutorial"), ...lab("phy","Quantum Physics",3), ...prog("spc","Structured Programming (C)"),
    ...lab("mech","Applied Mechanics & Robotics",3), ...comm("comm"), only("iil","Ideation & Innovation Lab",1,25),
    only("iks","Indian Knowledge System",2,50), only("hw","Health & Wellness",2,50), only("ai",ai,1,40)
  ],
  sem2: sci => [
    ...lab("s2_m2","Engineering Mathematics II",4,"Tutorial","Tutorial"), ...sci, ...prog("s2_java","Java (OOP)"),
    ...lab("s2_eg","Engineering Graphics",3), ...lab("s2_beede","Basic Electrical & Digital Electronics",3,"Tutorial","Tutorial"),
    only("s2_iil","Ideation & Innovation Lab",1,25), only("s2_hw","Health & Wellness",2,50), only("s2_ai",ai,1,40)
  ]
});

const build = (t, name, short, arg) => ({ name, short, sem1: t.sem1, sem2: t.sem2(arg) });

const mech = typeA("Introduction to AI for Mechanical Engineers");
mech.sem1 = [
  ...lab("m1","Engineering Mathematics",4,"Tutorial","Tutorial"), ...lab("phy","Engineering Physics",3),
  ...prog("spc","Structured Programming (C)"), ...lab("mech","Engineering Mechanics",3), ...comm("comm"),
  ...lab("eg","Engineering Graphics I",2), only("iil","Ideation & Innovation Lab",1,25),
  only("iks","Indian Knowledge System",2,50), only("ai","Introduction to AI for Mechanical Engineers",1,40)
];

const DEPTS = {
  comp: build(typeB(bio("bio"), "Foundations of AI"), "Computer Engineering", "COMPS", "Quantum Physics"),
  it: build(typeB(bio("bio"), "Fundamentals of AI"), "Information Technology", "IT", "Quantum Physics"),
  extc: build(typeB(lab("chem","Engineering Chemistry",3), "AI Foundations"), "Electronics & Telecommunication", "EXTC", "Physics"),
  mech: build(mech, "Mechanical Engineering", "MECH", lab("s2_chem","Engineering Chemistry",3)),
  ds: build(typeA("Fundamentals of AI"), "CSE (Data Science)", "CSE-DS", bio("s2_bio")),
  iot: build(typeA("AI-Assisted Software Development"), "CSE (IoT, Cyber Security & Blockchain)", "IoT", bio("s2_bio")),
  aids: build(typeA("Version Control Fundamentals"), "AI & Data Science", "AI-DS", bio("s2_bio")),
  aiml: build(typeA("AI Essentials for Freshers"), "AI & Machine Learning", "AI-ML", bio("s2_bio"))
};

const GRADES = [["O",10,90],["A+",9,80],["A",8,70],["B+",7,60],["B",6,55],["C",5,50],["P",4,40]];

const has = v => v !== undefined && v !== null && v !== "";
/* Each head (CA, SEE, TW, Practical) must independently reach 40%. */
const headsOf = s => ["int","see","tw","pr"].map(k => s.parts.filter(p => p.kind === k)).filter(h => h.length);

function analyse(s, marks = {}) {
  const total = s.parts.reduce((a,p) => a + p.max, 0);
  let got = 0, done = 0;
  for (const p of s.parts) if (has(marks[p.id])) { got += +marks[p.id]; done += p.max; }
  const failedHeads = [];
  let floor = 0; /* least extra marks needed to clear every head */
  for (const h of headsOf(s)) {
    const max = h.reduce((a,p) => a + p.max, 0);
    const scored = h.reduce((a,p) => a + (has(marks[p.id]) ? +marks[p.id] : 0), 0);
    const left = h.reduce((a,p) => a + (has(marks[p.id]) ? 0 : p.max), 0);
    const short = Math.max(0, Math.ceil(max * 0.4 - scored - 1e-9));
    if (short > left) failedHeads.push(h[0].kind);
    floor += Math.min(short, left);
  }
  return { total, got, done, left: total - done, rate: done ? got / done : null, floor, failedHeads };
}

function gradeFor(pct) {
  return GRADES.find(g => pct >= g[2] - 1e-9) || ["F",0,0];
}

/* Extra marks needed for a grade, or null if out of reach. */
function need(a, minPct) {
  if (a.failedHeads.length) return null;
  const n = Math.max(a.floor, Math.ceil(a.total * minPct / 100 - a.got - 1e-9));
  return n > a.left ? null : n;
}

/* Grade if you score fraction r on everything not yet entered. */
function project(s, marks, r) {
  const a = analyse(s, marks);
  const total = a.got + a.left * r;
  let fail = a.failedHeads.length > 0;
  for (const h of headsOf(s)) {
    let sum = 0, max = 0;
    for (const p of h) { max += p.max; sum += has(marks[p.id]) ? +marks[p.id] : p.max * r; }
    if (sum < max * 0.4 - 1e-9) fail = true;
  }
  const pct = total / a.total * 100;
  const g = fail ? ["F",0,0] : gradeFor(pct);
  return { pct, grade: g[0], gp: g[1] };
}

const sgpa = (subjects, gps) => {
  const cr = subjects.reduce((a,s) => a + s.credits, 0);
  return cr ? subjects.reduce((a,s,i) => a + s.credits * gps[i], 0) / cr : 0;
};

/* Easiest route to a target SGPA: always take the upgrade needing the lowest share of remaining marks. */
function plan(subjects, allMarks, target) {
  const opts = subjects.map(s => {
    const a = analyse(s, allMarks[s.id] || {});
    const raw = GRADES.slice().reverse().map(g => {
      const n = need(a, g[2]);
      return n === null ? null : { grade:g[0], gp:g[1], need:n, left:a.left, effort: a.left ? n / a.left : 0 };
    }).filter(Boolean);
    /* Keep only the highest grade achievable for any identical mark requirement. */
    const deduped = [];
    for (const o of raw) {
      if (deduped.length && deduped[deduped.length - 1].need === o.need) deduped[deduped.length - 1] = o;
      else deduped.push(o);
    }
    return deduped;
  });
  const at = opts.map(o => o.length ? 0 : -1);
  const gps = () => opts.map((o,i) => at[i] < 0 ? 0 : o[at[i]].gp);
  while (sgpa(subjects, gps()) < target - 1e-9) {
    let best = -1;
    opts.forEach((o,i) => {
      if (at[i] < 0 || at[i] + 1 >= o.length) return;
      if (best < 0) { best = i; return; }
      const e = o[at[i]+1].effort, b = opts[best][at[best]+1].effort;
      if (e < b || (e === b && subjects[i].credits > subjects[best].credits)) best = i;
    });
    if (best < 0) break;
    at[best]++;
  }
  return { reached: sgpa(subjects, gps()), ok: sgpa(subjects, gps()) >= target - 1e-9,
           rows: subjects.map((s,i) => ({ subject:s, pick: at[i] < 0 ? null : opts[i][at[i]] })) };
}
if (typeof module !== "undefined") module.exports = { DEPTS, GRADES, analyse, need, project, sgpa, plan, gradeFor };
