// public/db.js — Client-side database + C++ logic ported to JS (stored in localStorage)

const DB_KEY = 'college_lifeprint_db_v1';

const SEED_PROFILES = [
  ['250550', 'pass250550', 'SANTOS', 'MARCO ANTONIO', 'R.', 167],
  ['240340', 'pass240340', 'REYES', 'BIANCA LOUISE', 'D.', 167],
  ['260118', 'pass260118', 'DELA CRUZ', 'GABRIEL', 'T.', 167],
  ['230892', 'pass230892', 'MENDOZA', 'SOFIA MARIE', 'L.', 167],
  ['250214', 'pass250214', 'GARCIA', 'JOSHUA MIGUEL', 'C.', 167],
  ['240765', 'pass240765', 'BAUTISTA', 'CLAIRE ANNE', 'S.', 167],
  ['260309', 'pass260309', 'TORRES', 'NATHAN KYLE', 'P.', 167],
  ['230451', 'pass230451', 'VILLANUEVA', 'ALYSSA MAE', 'G.', 167],
  ['250983', 'pass250983', 'RAMOS', 'CHRISTIAN JUDE', 'B.', 167],
  ['240127', 'pass240127', 'FERNANDEZ', 'NICOLE FAYE', 'M.', 167],
  ['260411', 'pass260411', 'CABIGON', 'STEPHEN JOHN', 'V.', 167],
  ['220101', 'pass220101', 'ALVAREZ', 'LORENZO MIGUEL', 'P.', 167],
  ['220202', 'pass220202', 'SALAZAR', 'GABRIELLE ANNE', 'R.', 167],
];

const SEED_GRADES = [
  // 250550
  ['250550',1,1,'COMPINTRO',4,3], ['250550',1,1,'COMPROG1',4,6], ['250550',1,1,'WEBPROG',3.5,3],
  ['250550',1,1,'MATMOD',4,3], ['250550',1,1,'PATHFIT1N',4,2],
  // 240340 (Year 2 Sem 1, complete Year 1)
  ['240340',1,1,'COMPINTRO',3.5,3], ['240340',1,1,'COMPROG1',3.5,6], ['240340',1,1,'WEBPROG',3.5,3],
  ['240340',1,1,'MATMOD',4,3], ['240340',1,1,'PATHFIT1N',4,2],
  ['240340',1,2,'PHIHIS',3.5,3], ['240340',1,2,'COMPROG2',3.5,6], ['240340',1,2,'PATHFIT2N',4,2],
  ['240340',1,2,'UNDSELF',3.5,3], ['240340',1,2,'PURCOM',3.5,3], ['240340',1,2,'SPIECOM',4,3],
  ['240340',1,3,'DISCMATH',3.5,3], ['240340',1,3,'LOGICN',3.5,3],
  ['240340',2,1,'DATASTRUCT',3.5,6], ['240340',2,1,'OOP',3.5,3], ['240340',2,1,'SAD',3.5,3], ['240340',2,1,'SCITECS',4,3],
  // 260411
  ['260411',1,1,'COMPINTRO',4,3], ['260411',1,1,'COMPROG1',3.5,6], ['260411',1,1,'WEBPROG',3,3],
  ['260411',1,1,'MATMOD',4,3], ['260411',1,1,'PATHFIT1N',4,2],
  // Add the rest of your seeded rows here in the exact same [id, year, sem, code, grade, units] format
];

const SEED_PARTS = [
  // [id, code, name, weight, label, score, maxScore]
  ['260411','COMPROG1','Quizzes',10,'Quiz 1',18,20],
  ['260411','COMPROG1','Quizzes',10,'Quiz 2',17,20],
  ['260411','COMPROG1','Activities',20,'Activity 1',19,20],
  ['260411','COMPROG1','Activities',20,'Activity 2',20,20],
  ['260411','COMPROG1','Class Standing',15,'Recitation',19,20],
  ['260411','COMPROG1','Lab MP',15,'MP 1',46,50],
  ['260411','COMPROG1','Midterm Exam',20,'Midterm',89,100],
  ['260411','COMPROG1','Final Exam',20,'Finals',-1,100],
  ['260411','MATMOD','Quizzes',25,'Quiz 1',19,20],
  ['260411','MATMOD','Quizzes',25,'Quiz 2',20,20],
  ['260411','MATMOD','Problem Sets',25,'PS 1',48,50],
  ['260411','MATMOD','Midterm Exam',25,'Midterm',96,100],
  ['260411','MATMOD','Final Project',25,'Final Project',-1,100],
];

function createSeedDB() {
  const students = {};
  for (const [id, password, lastName, firstName, middleName, requiredUnits] of SEED_PROFILES) {
    students[id] = {
      profile: { id, password, lastName, firstName, middleName, requiredUnits },
      grades: [],
      parts: []
    };
  }
  for (const [id, year, semester, code, grade, units] of SEED_GRADES) {
    if (students[id]) students[id].grades.push({ year, semester, code, grade, units });
  }
  for (const [id, code, name, weight, label, score, maxScore] of SEED_PARTS) {
    if (!students[id]) continue;
    let comp = students[id].parts.find(c => c.code === code && c.name === name);
    if (!comp) {
      comp = { code, name, weight, score: -1, items: [] };
      students[id].parts.push(comp);
    }
    comp.items.push({ label, score, maxScore });
  }
  return { activeId: '', students };
}

function loadDB() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  const db = createSeedDB();
  saveDB(db);
  return db;
}

function saveDB(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function fullNameOf(p) {
  return p.middleName ? `${p.lastName}, ${p.firstName} ${p.middleName}` : `${p.lastName}, ${p.firstName}`;
}

function getTotals(d, year = 0, sem = 0) {
  let units = 0, points = 0, earned = 0, lowest = 4;
  for (const g of d.grades) {
    if ((year && g.year !== year) || (sem && g.semester !== sem)) continue;
    units += g.units;
    points += g.grade * g.units;
    if (g.grade >= 1) earned += g.units;
    if (g.grade < lowest) lowest = g.grade;
  }
  return { units, points, earned, lowest };
}

function gpaOf(t) {
  return t.units > 0 ? Math.round((t.points / t.units) * 100 + 1e-7) / 100 : 0;
}

function buildState(db) {
  const studentsList = Object.values(db.students).map(s => ({
    id: s.profile.id,
    fullName: fullNameOf(s.profile)
  }));

  if (!db.activeId || !db.students[db.activeId]) {
    return { loggedIn: false, students: studentsList };
  }

  const d = db.students[db.activeId];
  const all = getTotals(d);

  const terms = [];
  for (let y = 6; y >= 1; y--) {
    for (let s = 3; s >= 1; s--) {
      const t = getTotals(d, y, s);
      if (t.units === 0) continue;
      const gpa = gpaOf(t);
      let dl = 'Not eligible';
      if (t.lowest >= 2.0 && gpa >= 3.30) {
        dl = gpa >= 3.60 ? 'First Honors' : 'Second Honors';
        if (t.units < 18) dl += ' (if full load)';
      }
      terms.push({ year: y, semester: s, units: t.units, gpa, deansList: dl });
    }
  }

  const names = ['Summa Cum Laude', 'Magna Cum Laude', 'Cum Laude', 'Honorable Mention'];
  const cuts = [3.80, 3.60, 3.40, 3.30];
  const remaining = d.profile.requiredUnits - all.earned;
  const honors = names.map((name, i) => {
    let status = '', avgNeeded = -1;
    if (d.profile.requiredUnits === 0) status = 'Set profile first';
    else if (all.units > 0 && all.lowest < 2.0) status = 'Disqualified (grade < 2.00)';
    else if (remaining <= 0) status = gpaOf(all) >= cuts[i] ? 'GPA qualifies' : 'Not reached';
    else {
      const needed = cuts[i] * (all.units + remaining) - all.points;
      if (needed > 4.0 * remaining + 1e-7) status = 'No longer achievable';
      else if (needed <= 2.0 * remaining) status = 'Keep grades >= 2.00';
      else { avgNeeded = needed / remaining; status = 'Achievable'; }
    }
    return { name, cutoff: cuts[i], status, avgNeeded };
  });

  const components = d.parts.map(c => {
    let pct = -1;
    if (c.items.length > 0) {
      let got = 0, mx = 0;
      for (const it of c.items) {
        if (it.score >= 0) { got += it.score; mx += it.maxScore; }
      }
      if (mx > 0) pct = (got / mx) * 100.0;
    } else if (c.score >= 0) {
      pct = c.score;
    }
    return { ...c, pct };
  });

  return {
    loggedIn: true,
    students: studentsList,
    activeId: db.activeId,
    profile: { ...d.profile, fullName: fullNameOf(d.profile) },
    overallGpa: gpaOf(all),
    earnedUnits: all.earned,
    totalUnits: all.units,
    lowestGrade: all.units > 0 ? all.lowest : 0,
    grades: d.grades,
    terms,
    honors,
    components
  };
}

// Intercept every existing fetch('/api/...') call in app.js seamlessly!
const originalFetch = window.fetch.bind(window);
window.fetch = async (url, opts = {}) => {
  if (typeof url !== 'string' || !url.startsWith('/api/')) {
    return originalFetch(url, opts);
  }
  const db = loadDB();
  const params = opts.body instanceof URLSearchParams ? opts.body : new URLSearchParams(opts.body || '');
  const get = (k) => (params.get(k) || '').trim();
  const reply = (obj, status = 200) => new Response(JSON.stringify(obj), {
    status, headers: { 'Content-Type': 'application/json' }
  });

  if (url === '/api/state') return reply(buildState(db));

  if (url === '/api/login') {
    const id = get('id'), pw = params.get('password') || '';
    if (!db.students[id]) return reply({ error: 'Student ID not found.' }, 404);
    if (db.students[id].profile.password !== pw) return reply({ error: 'Incorrect password.' }, 401);
    db.activeId = id; saveDB(db);
    return reply(buildState(db));
  }

  if (url === '/api/logout') {
    db.activeId = ''; saveDB(db);
    return reply(buildState(db));
  }

  if (url === '/api/register') {
    const id = get('id'), pw = params.get('password') || '';
    const lastName = get('lastName').toUpperCase();
    const firstName = get('firstName').toUpperCase();
    const middleName = get('middleName').toUpperCase();
    const requiredUnits = Number(get('requiredUnits'));
    if (!id || !pw || !lastName || !firstName || !(requiredUnits >= 1 && requiredUnits <= 500)) {
      return reply({ error: 'Fill in ID, password, Last Name, First Name, and Required Units.' }, 400);
    }
    if (db.students[id]) return reply({ error: 'That Student ID is already registered.' }, 409);
    db.students[id] = { profile: { id, password: pw, lastName, firstName, middleName, requiredUnits }, grades: [], parts: [] };
    db.activeId = id; saveDB(db);
    return reply(buildState(db));
  }

  const d = db.students[db.activeId];
  if (!d) return reply({ error: 'Not logged in.' }, 401);

  if (url === '/api/profile') {
    d.profile.lastName = get('lastName').toUpperCase();
    d.profile.firstName = get('firstName').toUpperCase();
    d.profile.middleName = get('middleName').toUpperCase();
    d.profile.requiredUnits = Number(get('requiredUnits'));
    saveDB(db);
    return reply(buildState(db));
  }

  if (url === '/api/grades/add') {
    const year = Number(get('year')), semester = Number(get('semester'));
    const code = get('code').toUpperCase(), grade = Number(get('grade')), units = Number(get('units'));
    if (d.grades.some(g => g.year === year && g.semester === semester && g.code === code)) {
      return reply({ error: 'Subject already exists in this term.' }, 409);
    }
    d.grades.push({ year, semester, code, grade, units });
    saveDB(db); return reply(buildState(db));
  }

  if (url === '/api/grades/update') {
    const year = Number(get('year')), semester = Number(get('semester'));
    const code = get('code').toUpperCase();
    const g = d.grades.find(x => x.year === year && x.semester === semester && x.code === code);
    if (!g) return reply({ error: 'Record not found.' }, 404);
    g.grade = Number(get('grade')); g.units = Number(get('units'));
    saveDB(db); return reply(buildState(db));
  }

  if (url === '/api/grades/delete') {
    const year = Number(get('year')), semester = Number(get('semester')), code = get('code').toUpperCase();
    d.grades = d.grades.filter(x => !(x.year === year && x.semester === semester && x.code === code));
    saveDB(db); return reply(buildState(db));
  }

  if (url === '/api/components/delete') {
    const code = get('code').toUpperCase(), name = get('name');
    d.parts = d.parts.filter(c => !(c.code === code && c.name === name));
    saveDB(db); return reply(buildState(db));
  }

  if (url === '/api/components/item/save') {
    const code = get('code').toUpperCase(), name = get('name'), label = get('label');
    const weight = Number(get('weight')), maxScore = Number(get('maxScore'));
    const scStr = get('score');
    const score = scStr === '' ? -1 : Number(scStr);
    if (!code || !name || !label || !(weight > 0 && weight <= 100) || !(maxScore > 0)) {
      return reply({ error: 'Enter valid component, weight (1–100), item name, and max score.' }, 400);
    }
    let comp = d.parts.find(c => c.code === code && c.name === name);
    if (!comp && d.parts.filter(c => c.code === code).length >= 6) {
      return reply({ error: 'Maximum of 6 breakdowns reached for this subject.' }, 400);
    }
    const otherW = d.parts.filter(c => c.code === code && c.name !== name).reduce((s, c) => s + c.weight, 0);
    if (otherW + weight > 100 + 1e-6) {
      return reply({ error: `Total weight cannot exceed 100%. Only ${Math.max(0, 100 - otherW).toFixed(1)}% remaining.` }, 400);
    }
    if (!comp) { comp = { code, name, weight, score: -1, items: [] }; d.parts.push(comp); }
    comp.weight = weight;
    const it = comp.items.find(x => x.label === label);
    if (it) { it.score = score; it.maxScore = maxScore; }
    else comp.items.push({ label, score, maxScore });
    saveDB(db); return reply(buildState(db));
  }

  if (url === '/api/components/update') {
    const code = get('code').toUpperCase(), oldName = get('oldName'), newName = get('newName');
    const weight = Number(get('weight'));
    const src = d.parts.find(c => c.code === code && c.name === oldName);
    const dst = d.parts.find(c => c.code === code && c.name === newName);
    if (!src) return reply({ error: 'Component not found.' }, 404);
    const otherW = d.parts.filter(c => c.code === code && c.name !== oldName && c.name !== newName).reduce((s, c) => s + c.weight, 0);
    if (otherW + weight > 100 + 1e-6) {
      return reply({ error: `Total weight cannot exceed 100%. Only ${Math.max(0, 100 - otherW).toFixed(1)}% remaining.` }, 400);
    }
    if (dst && dst !== src) {
      dst.items.push(...src.items); dst.weight = weight;
      d.parts = d.parts.filter(c => c !== src);
    } else {
      src.name = newName; src.weight = weight;
    }
    saveDB(db); return reply(buildState(db));
  }

  if (url === '/api/components/item/delete') {
    const code = get('code').toUpperCase(), name = get('name'), label = get('label');
    const comp = d.parts.find(c => c.code === code && c.name === name);
    if (comp) comp.items = comp.items.filter(x => x.label !== label);
    saveDB(db); return reply(buildState(db));
  }

  if (url === '/api/components/item/move') {
    const code = get('code').toUpperCase(), oldComp = get('oldComp'), oldLabel = get('oldLabel');
    const newComp = get('newComp'), newLabel = get('newLabel');
    const scStr = get('score'), score = scStr === '' ? -1 : Number(scStr), maxScore = Number(get('maxScore'));
    const src = d.parts.find(c => c.code === code && c.name === oldComp);
    if (!src) return reply({ error: 'Component not found.' }, 404);
    src.items = src.items.filter(x => x.label !== oldLabel);
    let dst = d.parts.find(c => c.code === code && c.name === newComp);
    if (!dst) {
      if (d.parts.filter(c => c.code === code).length >= 6) {
        return reply({ error: 'Maximum of 6 breakdowns reached for this subject.' }, 400);
      }
      const rem = Math.max(0, 100 - d.parts.filter(c => c.code === code).reduce((s, c) => s + c.weight, 0));
      if (rem <= 0) return reply({ error: 'No remaining % weight to create a new breakdown.' }, 400);
      dst = { code, name: newComp, weight: Math.min(10, rem), score: -1, items: [] };
      d.parts.push(dst);
    }
    dst.items.push({ label: newLabel, score, maxScore });
    saveDB(db); return reply(buildState(db));
  }

  return reply({ error: 'Unknown API route' }, 404);
};