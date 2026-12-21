// public/db.js — Client-side database + C++ logic ported to JS (stored in localStorage)

const DB_KEY = 'college_lifeprint_db_v2';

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
  // 250550 - SANTOS, MARCO ANTONIO R. (Year 1, Sem 1)
  ['250550',1,1,'COMPINTRO',4,3], ['250550',1,1,'COMPROG1',4,6], ['250550',1,1,'WEBPROG',3.5,3],
  ['250550',1,1,'MATMOD',4,3], ['250550',1,1,'PATHFIT1N',4,2],

  // 240340 - REYES, BIANCA LOUISE D. (Year 2, Sem 1 — complete Year 1)
  ['240340',1,1,'COMPINTRO',3.5,3], ['240340',1,1,'COMPROG1',3.5,6], ['240340',1,1,'WEBPROG',3.5,3],
  ['240340',1,1,'MATMOD',4,3], ['240340',1,1,'PATHFIT1N',4,2],
  ['240340',1,2,'PHIHIS',3.5,3], ['240340',1,2,'COMPROG2',3.5,6], ['240340',1,2,'PATHFIT2N',4,2],
  ['240340',1,2,'UNDSELF',3.5,3], ['240340',1,2,'PURCOM',3.5,3], ['240340',1,2,'SPIECOM',4,3],
  ['240340',1,3,'DISCMATH',3.5,3], ['240340',1,3,'LOGICN',3.5,3],
  ['240340',2,1,'DATASTRUCT',3.5,6], ['240340',2,1,'OOP',3.5,3], ['240340',2,1,'SAD',3.5,3],
  ['240340',2,1,'SCITECS',4,3],

  // 260118 - DELA CRUZ, GABRIEL T. (Year 1, Sem 1)
  ['260118',1,1,'COMPINTRO',3.5,3], ['260118',1,1,'COMPROG1',3,6], ['260118',1,1,'WEBPROG',3,3],
  ['260118',1,1,'MATMOD',3.5,3], ['260118',1,1,'PATHFIT1N',4,2],

  // 230892 - MENDOZA, SOFIA MARIE L. (Year 2, Sem 1 — complete Year 1)
  ['230892',1,1,'COMPINTRO',3,3], ['230892',1,1,'COMPROG1',3,6], ['230892',1,1,'WEBPROG',3,3],
  ['230892',1,1,'MATMOD',3.5,3], ['230892',1,1,'PATHFIT1N',3.5,2],
  ['230892',1,2,'PHIHIS',3,3], ['230892',1,2,'COMPROG2',3,6], ['230892',1,2,'PATHFIT2N',3.5,2],
  ['230892',1,2,'UNDSELF',3.5,3], ['230892',1,2,'PURCOM',3,3], ['230892',1,2,'SPIECOM',3.5,3],
  ['230892',1,3,'DISCMATH',3,3], ['230892',1,3,'LOGICN',3,3],
  ['230892',2,1,'DATASTRUCT',3,6], ['230892',2,1,'OOP',3,3], ['230892',2,1,'ACADWRI',3.5,3],

  // 250214 - GARCIA, JOSHUA MIGUEL C. (Year 1, Sem 1)
  ['250214',1,1,'MATMOD',2.5,3], ['250214',1,1,'COMPROG1',2.5,6], ['250214',1,1,'WEBPROG',3,3],
  ['250214',1,1,'COMPINTRO',3,3], ['250214',1,1,'PATHFIT1N',3.5,2],

  // 240765 - BAUTISTA, CLAIRE ANNE S. (Year 1, Sem 2 — complete Sem 1)
  ['240765',1,1,'COMPINTRO',3,3], ['240765',1,1,'COMPROG1',2.5,6], ['240765',1,1,'WEBPROG',3,3],
  ['240765',1,1,'MATMOD',2.5,3], ['240765',1,1,'PATHFIT1N',3.5,2],
  ['240765',1,2,'COMPROG2',2.5,6], ['240765',1,2,'PHIHIS',3,3], ['240765',1,2,'PURCOM',3,3],

  // 260309 - TORRES, NATHAN KYLE P. (Year 1, Sem 1)
  ['260309',1,1,'COMPROG1',1.5,6], ['260309',1,1,'MATMOD',2,3], ['260309',1,1,'COMPINTRO',2.5,3],
  ['260309',1,1,'WEBPROG',2,3], ['260309',1,1,'PATHFIT1N',3,2],

  // 230451 - VILLANUEVA, ALYSSA MAE G. (Year 1, Sem 1)
  ['230451',1,1,'COMPROG1',0,6], ['230451',1,1,'MATMOD',1.5,3], ['230451',1,1,'COMPINTRO',2,3],
  ['230451',1,1,'WEBPROG',1.5,3], ['230451',1,1,'PATHFIT1N',2.5,2],

  // 250983 - RAMOS, CHRISTIAN JUDE B. (Year 1, Sem 1)
  ['250983',1,1,'COMPROG1',4,6], ['250983',1,1,'MATMOD',3.5,3], ['250983',1,1,'WEBPROG',3.5,3],
  ['250983',1,1,'COMPINTRO',4,3], ['250983',1,1,'PATHFIT1N',4,2],

  // 240127 - FERNANDEZ, NICOLE FAYE M. (Year 1, Sem 1)
  ['240127',1,1,'WEBPROG',3,3], ['240127',1,1,'COMPROG1',3,6], ['240127',1,1,'COMPINTRO',3.5,3],
  ['240127',1,1,'MATMOD',3,3], ['240127',1,1,'PATHFIT1N',3.5,2],

  // 260411 - CABIGON, STEPHEN JOHN V. (Year 1, Sem 1)
  ['260411',1,1,'COMPINTRO',2.5,3], ['260411',1,1,'COMPROG1',3.5,6], ['260411',1,1,'WEBPROG',3,3],
  ['260411',1,1,'MATMOD',4,3], ['260411',1,1,'PATHFIT1N',4,2],

  // 220101 - ALVAREZ, LORENZO MIGUEL P. (Magna Cum Laude - Full 1st to 4th Year, 167 units)
  ['220101',1,1,'COMPINTRO',3.5,3], ['220101',1,1,'COMPROG1',3.5,6], ['220101',1,1,'WEBPROG',3.5,3],
  ['220101',1,1,'MATMOD',4,3], ['220101',1,1,'PATHFIT1N',4,2],
  ['220101',1,2,'PHIHIS',3.5,3], ['220101',1,2,'COMPROG2',3.5,6], ['220101',1,2,'PATHFIT2N',4,2],
  ['220101',1,2,'UNDSELF',3.5,3], ['220101',1,2,'PURCOM',3.5,3], ['220101',1,2,'SPIECOM',4,3],
  ['220101',1,3,'DISCMATH',3.5,3], ['220101',1,3,'LOGICN',3.5,3],
  ['220101',2,1,'PATHFIT3N',4,2], ['220101',2,1,'SCITECS',3.5,3], ['220101',2,1,'DATASTRUCT',3.5,6],
  ['220101',2,1,'OOP',4,3], ['220101',2,1,'ACADWRI',3.5,3], ['220101',2,1,'ARTAPP',3.5,3],
  ['220101',2,1,'RIZAL',3.5,3], ['220101',2,1,'SAD',3.5,3],
  ['220101',2,2,'SERSCRIPT',3.5,3], ['220101',2,2,'GE ELECT-DA',4,3], ['220101',2,2,'C-VOCMIS',3.5,3],
  ['220101',2,2,'DATAMAN',3.5,3], ['220101',2,2,'PATHFIT4N',4,2], ['220101',2,2,'PHIHUM',3.5,3],
  ['220101',2,2,'COGNATE1',3.5,3],
  ['220101',2,3,'STATISTICS',3.5,3], ['220101',2,3,'TECHPRE',4,3],
  ['220101',3,1,'COMARCH',3,3], ['220101',3,1,'HCI',4,3], ['220101',3,1,'WEBSYSTECH',3.5,3],
  ['220101',3,1,'SOFTENG',3.5,3], ['220101',3,1,'AUTOMATA',3.5,3], ['220101',3,1,'ALGORITHMS',3.5,3],
  ['220101',3,1,'ETHICS',3.5,3], ['220101',3,1,'COGNATE2',3.5,3],
  ['220101',3,2,'GE ELECT-LM',3.5,3], ['220101',3,2,'OPSYS',3.5,3], ['220101',3,2,'AI',4,3],
  ['220101',3,2,'PROGLANG',3.5,3], ['220101',3,2,'COGNATE3',3.5,3], ['220101',3,2,'PRACTICUM1',4,1],
  ['220101',3,2,'COGNATE4',3.5,3], ['220101',3,2,'CONWOR',3.5,3], ['220101',3,2,'CSRESEARCH',4,3],
  ['220101',3,3,'PRACTICUM2',4,5],
  ['220101',4,1,'THESIS.1',4,3], ['220101',4,1,'PROFETHICS',3.5,3], ['220101',4,1,'DATAMIN',3.5,3],
  ['220101',4,1,'INFOSEC',3.5,3],
  ['220101',4,2,'THESIS.2',4,3], ['220101',4,2,'DATACOMM',3.5,3],

  // 220202 - SALAZAR, GABRIELLE ANNE R. (Summa Cum Laude - Full 1st to 4th Year, 167 units)
  ['220202',1,1,'COMPINTRO',4,3], ['220202',1,1,'COMPROG1',4,6], ['220202',1,1,'WEBPROG',4,3],
  ['220202',1,1,'MATMOD',4,3], ['220202',1,1,'PATHFIT1N',4,2],
  ['220202',1,2,'PHIHIS',3.5,3], ['220202',1,2,'COMPROG2',4,6], ['220202',1,2,'PATHFIT2N',4,2],
  ['220202',1,2,'UNDSELF',4,3], ['220202',1,2,'PURCOM',4,3], ['220202',1,2,'SPIECOM',4,3],
  ['220202',1,3,'DISCMATH',4,3], ['220202',1,3,'LOGICN',4,3],
  ['220202',2,1,'PATHFIT3N',4,2], ['220202',2,1,'SCITECS',4,3], ['220202',2,1,'DATASTRUCT',4,6],
  ['220202',2,1,'OOP',4,3], ['220202',2,1,'ACADWRI',3.5,3], ['220202',2,1,'ARTAPP',4,3],
  ['220202',2,1,'RIZAL',3.5,3], ['220202',2,1,'SAD',4,3],
  ['220202',2,2,'SERSCRIPT',4,3], ['220202',2,2,'GE ELECT-DA',4,3], ['220202',2,2,'C-VOCMIS',4,3],
  ['220202',2,2,'DATAMAN',4,3], ['220202',2,2,'PATHFIT4N',4,2], ['220202',2,2,'PHIHUM',3.5,3],
  ['220202',2,2,'COGNATE1',4,3],
  ['220202',2,3,'STATISTICS',4,3], ['220202',2,3,'TECHPRE',4,3],
  ['220202',3,1,'COMARCH',3.5,3], ['220202',3,1,'HCI',4,3], ['220202',3,1,'WEBSYSTECH',4,3],
  ['220202',3,1,'SOFTENG',4,3], ['220202',3,1,'AUTOMATA',3.5,3], ['220202',3,1,'ALGORITHMS',4,3],
  ['220202',3,1,'ETHICS',4,3], ['220202',3,1,'COGNATE2',4,3],
  ['220202',3,2,'GE ELECT-LM',3.5,3], ['220202',3,2,'OPSYS',4,3], ['220202',3,2,'AI',4,3],
  ['220202',3,2,'PROGLANG',3.5,3], ['220202',3,2,'COGNATE3',4,3], ['220202',3,2,'PRACTICUM1',4,1],
  ['220202',3,2,'COGNATE4',4,3], ['220202',3,2,'CONWOR',4,3], ['220202',3,2,'CSRESEARCH',4,3],
  ['220202',3,3,'PRACTICUM2',4,5],
  ['220202',4,1,'THESIS.1',4,3], ['220202',4,1,'PROFETHICS',4,3], ['220202',4,1,'DATAMIN',4,3],
  ['220202',4,1,'INFOSEC',4,3],
  ['220202',4,2,'THESIS.2',4,3], ['220202',4,2,'DATACOMM',4,3],
];

const SEED_PARTS = [
  // [id, code, name, weight, label, score, maxScore] — strictly <= 6 breakdowns & 100% max
  // 250550 - COMPROG1
  ['250550','COMPROG1','Quizzes',20,'Quiz 1',19,20],
  ['250550','COMPROG1','Quizzes',20,'Quiz 2',20,20],
  ['250550','COMPROG1','Lab Exercises',30,'Lab 1',48,50],
  ['250550','COMPROG1','Lab Exercises',30,'Lab 2',50,50],
  ['250550','COMPROG1','Midterm Exam',20,'Midterm',95,100],
  ['250550','COMPROG1','Final Exam',30,'Finals',-1,100],
  // 250550 - MATMOD
  ['250550','MATMOD','Quizzes',25,'Quiz 1',18,20],
  ['250550','MATMOD','Quizzes',25,'Quiz 2',19,20],
  ['250550','MATMOD','Problem Sets',25,'PS 1',49,50],
  ['250550','MATMOD','Midterm Exam',25,'Midterm',95,100],
  ['250550','MATMOD','Final Project',25,'Final Project',-1,100],
  // 240340 - DATASTRUCT
  ['240340','DATASTRUCT','Quizzes',15,'Quiz 1',17,20],
  ['240340','DATASTRUCT','Quizzes',15,'Quiz 2',18,20],
  ['240340','DATASTRUCT','Lab MP',35,'MP 1',94,100],
  ['240340','DATASTRUCT','Midterm Exam',25,'Midterm',89,100],
  ['240340','DATASTRUCT','Final Exam',25,'Finals',-1,100],
  // 240340 - OOP
  ['240340','OOP','Quizzes',20,'Quiz 1',18,20],
  ['240340','OOP','Mini Project',30,'Project 1',95,100],
  ['240340','OOP','Midterm Exam',20,'Midterm',90,100],
  ['240340','OOP','Final Project',30,'Finals',-1,100],
  // 260118 - WEBPROG & COMPROG1
  ['260118','WEBPROG','Quizzes',20,'Quiz 1',16,20],
  ['260118','WEBPROG','Quizzes',20,'Quiz 2',17,20],
  ['260118','WEBPROG','HTML/CSS Lab',30,'Lab 1',43,50],
  ['260118','WEBPROG','Midterm Site',25,'Midterm Site',84,100],
  ['260118','WEBPROG','Final Site',25,'Final Site',-1,100],
  ['260118','COMPROG1','Quizzes',20,'Quiz 1',17,20],
  ['260118','COMPROG1','Labs',30,'Lab 1',45,50],
  ['260118','COMPROG1','Midterm Exam',20,'Midterm',85,100],
  ['260118','COMPROG1','Final Exam',30,'Finals',-1,100],
  // 230892 - DATASTRUCT
  ['230892','DATASTRUCT','Quizzes',20,'Quiz 1',16,20],
  ['230892','DATASTRUCT','Labs',30,'Lab 1',42,50],
  ['230892','DATASTRUCT','Midterm Exam',25,'Midterm',82,100],
  ['230892','DATASTRUCT','Final Exam',25,'Finals',-1,100],
  // 250214 - MATMOD
  ['250214','MATMOD','Quizzes',30,'Quiz 1',15,20],
  ['250214','MATMOD','Assignments',20,'HW 1',16,20],
  ['250214','MATMOD','Midterm Exam',25,'Midterm',75,100],
  ['250214','MATMOD','Final Exam',25,'Finals',-1,100],
  // 240765 - COMPROG2
  ['240765','COMPROG2','Quizzes',20,'Quiz 1',15,20],
  ['240765','COMPROG2','Labs',30,'Lab 1',39,50],
  ['240765','COMPROG2','Midterm Exam',25,'Midterm',74,100],
  ['240765','COMPROG2','Final Exam',25,'Finals',-1,100],
  // 260309 - COMPROG1
  ['260309','COMPROG1','Quizzes',20,'Quiz 1',12,20],
  ['260309','COMPROG1','Quizzes',20,'Quiz 2',13,20],
  ['260309','COMPROG1','Labs',30,'Lab 1',35,50],
  ['260309','COMPROG1','Midterm Exam',20,'Midterm',62,100],
  ['260309','COMPROG1','Final Exam',30,'Finals',-1,100],
  // 230451 - COMPROG1
  ['230451','COMPROG1','Quizzes',20,'Quiz 1',10,20],
  ['230451','COMPROG1','Labs',30,'Lab 1',29,50],
  ['230451','COMPROG1','Midterm Exam',20,'Midterm',45,100],
  ['230451','COMPROG1','Final Exam',30,'Finals',50,100],
  // 250983 - COMPROG1
  ['250983','COMPROG1','Quizzes',20,'Quiz 1',18,20],
  ['250983','COMPROG1','Quizzes',20,'Quiz 2',19,20],
  ['250983','COMPROG1','Labs',30,'Lab 1',48,50],
  ['250983','COMPROG1','Midterm Exam',25,'Midterm',94,100],
  ['250983','COMPROG1','Final Exam',25,'Finals',-1,100],
  // 240127 - WEBPROG
  ['240127','WEBPROG','Quizzes',20,'Quiz 1',16,20],
  ['240127','WEBPROG','Labs',30,'Lab 1',42,50],
  ['240127','WEBPROG','Midterm Site',25,'Midterm Site',80,100],
  ['240127','WEBPROG','Final Site',25,'Finals',-1,100],
  // 260411 - COMPROG1 (all 6 color slots = 100%)
  ['260411','COMPROG1','Quizzes',10,'Quiz 1',18,20],
  ['260411','COMPROG1','Quizzes',10,'Quiz 2',17,20],
  ['260411','COMPROG1','Activities',20,'Activity 1',19,20],
  ['260411','COMPROG1','Activities',20,'Activity 2',20,20],
  ['260411','COMPROG1','Class Standing',15,'Recitation',19,20],
  ['260411','COMPROG1','Lab MP',15,'MP 1',46,50],
  ['260411','COMPROG1','Midterm Exam',20,'Midterm',89,100],
  ['260411','COMPROG1','Final Exam',20,'Finals',-1,100],
  // 260411 - MATMOD
  ['260411','MATMOD','Quizzes',25,'Quiz 1',19,20],
  ['260411','MATMOD','Quizzes',25,'Quiz 2',20,20],
  ['260411','MATMOD','Problem Sets',25,'PS 1',48,50],
  ['260411','MATMOD','Midterm Exam',25,'Midterm',96,100],
  ['260411','MATMOD','Final Project',25,'Final Project',-1,100],
  // 220101 - THESIS.1
  ['220101','THESIS.1','Proposal Drafts',20,'Chapter 1-3',92,100],
  ['220101','THESIS.1','Class Standing',20,'Adviser Consults',95,100],
  ['220101','THESIS.1','Prototype',30,'Working Build',94,100],
  ['220101','THESIS.1','Oral Defense',30,'Defense Score',96,100],
  // 220202 - THESIS.2
  ['220202','THESIS.2','Manuscript',15,'Final Paper',98,100],
  ['220202','THESIS.2','Class Standing',15,'Progress Logs',96,100],
  ['220202','THESIS.2','Testing & QA',20,'User Evaluation',97,100],
  ['220202','THESIS.2','Deployment',20,'Live System',99,100],
  ['220202','THESIS.2','Final Defense',30,'Panel Score',98,100],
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