let state = null;
let editingMode = false;
const openBreakdowns = new Set();

// 6 distinct colors — one per allowed breakdown slot
const COMP_COLORS = [
  '#2563eb', // Blue      (e.g. Quizzes)
  '#16a34a', // Green     (e.g. Activities)
  '#9333ea', // Purple    (e.g. Midterm)
  '#ea580c', // Orange    (e.g. Class Standing)
  '#0891b2', // Teal      (e.g. Lab / Project)
  '#db2777'  // Pink      (e.g. Finals)
];

function colorForComponent(idx) {
  return COMP_COLORS[idx % COMP_COLORS.length];
}

function showToast(msg, isError = false) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast show' + (isError ? ' error' : '');
  setTimeout(() => t.classList.remove('show'), 2800);
}

async function fetchState() {
  const res = await fetch('/api/state');
  state = await res.json();
  renderAll();
}

function getInitials(lastName, firstName) {
  const l = (lastName || '').trim()[0] || 'S';
  const f = (firstName || '').trim()[0] || 'T';
  return (f + l).toUpperCase();
}

function percentToGradeJS(pct) {
  const p = Math.round(pct);
  if (p >= 95) return 4.0;
  if (p >= 89) return 3.5;
  if (p >= 83) return 3.0;
  if (p >= 77) return 2.5;
  if (p >= 71) return 2.0;
  if (p >= 65) return 1.5;
  if (p >= 60) return 1.0;
  return 0.0;
}

function renderAll() {
  const authScreen = document.getElementById('authScreen');
  const appShell = document.getElementById('appShell');

  const quick = document.getElementById('loginQuickSelect');
  quick.innerHTML = '<option value="">— Choose a student —</option>' +
    (state.students || []).map(s => `<option value="${s.id}">${s.id} — ${s.fullName}</option>`).join('');

  if (!state.loggedIn) {
    authScreen.classList.remove('hidden');
    appShell.classList.add('hidden');
    return;
  }

  authScreen.classList.add('hidden');
  appShell.classList.remove('hidden');

  const { profile, overallGpa, earnedUnits, terms } = state;
  const initials = getInitials(profile.lastName, profile.firstName);

  document.getElementById('sidebarInitials').textContent = initials;
  document.getElementById('bannerInitials').textContent = initials;
  document.getElementById('studentName').textContent = profile.fullName;
  document.getElementById('studentMeta').textContent =
    `${profile.id} · ${profile.requiredUnits} required graded units`;

  document.getElementById('kpiOverall').textContent = overallGpa.toFixed(2);
  document.getElementById('kpiUnits').textContent = `${earnedUnits} / ${profile.requiredUnits}`;
  document.getElementById('kpiTerms').textContent = terms.length;

  document.getElementById('profId').value = profile.id;
  document.getElementById('profLast').value = profile.lastName;
  document.getElementById('profFirst').value = profile.firstName;
  document.getElementById('profMiddle').value = profile.middleName || '';
  document.getElementById('profUnits').value = profile.requiredUnits;

  renderTerms();
  renderHonors();
  renderDeans();
  renderBreakdown();
  renderExtremes();
}

function renderTerms() {
  const filter = document.getElementById('courseSearch').value.trim().toUpperCase();
  const container = document.getElementById('termsContainer');
  container.innerHTML = '';

  if (state.terms.length === 0) {
    container.innerHTML = '<div class="card muted">No grades recorded yet. Click "+ Add Grade" to get started.</div>';
    return;
  }

  state.terms.forEach((t, idx) => {
    const courses = state.grades.filter(
      g => g.year === t.year && g.semester === t.semester && g.code.includes(filter)
    );
    if (filter && courses.length === 0) return;

    const card = document.createElement('div');
    card.className = 'term-card' + (idx === 0 ? ' open' : '');

    const rows = courses.map(c => `
      <tr>
        <td><strong>${c.code}</strong></td>
        <td>${c.units.toFixed(2)}</td>
        <td><span class="grade-pill">${c.grade}</span></td>
        <td class="${c.grade >= 1 ? 'status-ok' : 'status-fail'}">${c.grade >= 1 ? '✓' : '✗'}</td>
        <td>
          <button class="btn" onclick="openEditGrade(${c.year}, ${c.semester}, '${c.code}', ${c.grade}, ${c.units})">Edit</button>
          <button class="btn danger" onclick="deleteGrade(${c.year}, ${c.semester}, '${c.code}')">Delete</button>
        </td>
      </tr>
    `).join('');

    card.innerHTML = `
      <div class="term-header" onclick="this.parentElement.classList.toggle('open')">
        <div>
          <div class="term-title">Year ${t.year} · Semester ${t.semester}</div>
          <div class="term-sub">${courses.length} course(s) · ${t.units} units · ${t.deansList}</div>
        </div>
        <div class="term-gpa">
          <div class="term-gpa-val">${t.gpa.toFixed(2)}</div>
          <div class="term-gpa-lbl">GPA</div>
        </div>
      </div>
      <div class="term-body">
        <table class="data-table">
          <thead>
            <tr><th>COURSE</th><th>UNITS</th><th>FINAL</th><th>WPA</th><th>ACTIONS</th></tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
    container.appendChild(card);
  });
}

function suggestGradeMix(pointsNeeded, remainingUnits) {
  if (remainingUnits <= 0) return '—';
  // How many 3-unit subjects remain (rounded to nearest whole subject)
  const subjLeft = Math.round(remainingUnits / 3);
  const effectiveUnits = remainingUnits;

  // If already achievable with straight 3.00 or lower
  if (pointsNeeded <= 3.0 * effectiveUnits) {
    return `Straight 3.00s (or lower, min 2.00) across ${effectiveUnits}u`;
  }
  // If impossible even with straight 4.00s
  if (pointsNeeded > 4.0 * effectiveUnits + 1e-7) {
    return 'Not possible (exceeds 4.00)';
  }

  // Case A: Can be hit using only 4.00 and 3.50
  if (pointsNeeded > 3.5 * effectiveUnits) {
    const unitsOf4 = Math.min(
      effectiveUnits,
      Math.ceil((pointsNeeded - 3.5 * effectiveUnits) / 0.5)
    );
    const unitsOf35 = effectiveUnits - unitsOf4;
    const s4 = Math.ceil(unitsOf4 / 3);
    const s35 = Math.max(0, subjLeft - s4);
    return `${unitsOf4}u (≈${s4} subj) of <strong>4.00</strong> + ${unitsOf35}u (≈${s35} subj) of <strong>3.50</strong>`;
  }

  // Case B: Can be hit using only 3.50 and 3.00
  const unitsOf35 = Math.min(
    effectiveUnits,
    Math.ceil((pointsNeeded - 3.0 * effectiveUnits) / 0.5)
  );
  const unitsOf3 = effectiveUnits - unitsOf35;
  const s35 = Math.ceil(unitsOf35 / 3);
  const s3 = Math.max(0, subjLeft - s35);
  return `${unitsOf35}u (≈${s35} subj) of <strong>3.50</strong> + ${unitsOf3}u (≈${s3} subj) of <strong>3.00</strong>`;
}

function renderHonors() {
  const { totalUnits, overallGpa, profile, grades } = state;
  const currentPoints = (grades || []).reduce((sum, g) => sum + g.grade * g.units, 0);
  const earnedUnits = (grades || []).reduce((sum, g) => g.grade >= 1 ? sum + g.units : sum, 0);
  const remainingUnits = Math.max(0, profile.requiredUnits - earnedUnits);
  const finalTotalUnits = totalUnits + remainingUnits;

  document.getElementById('honorsBody').innerHTML = state.honors.map(h => {
    const targetPoints = h.cutoff * finalTotalUnits;
    const pointsNeeded = targetPoints - currentPoints;

    let avgCell = '—';
    let mixCell = '—';

    if (h.status === 'Achievable' && remainingUnits > 0) {
      avgCell = `<strong>${h.avgNeeded.toFixed(2)}</strong><br><span class="muted">${pointsNeeded.toFixed(1)} pts / ${remainingUnits}u</span>`;
      mixCell = suggestGradeMix(pointsNeeded, remainingUnits);
    } else if (h.status === 'Keep grades >= 2.00') {
      avgCell = `<strong>2.00+</strong><br><span class="muted">${Math.max(0, pointsNeeded).toFixed(1)} pts / ${remainingUnits}u</span>`;
      mixCell = `Any mix ≥ 2.00 across ${remainingUnits}u`;
    } else if (h.status === 'GPA qualifies') {
      mixCell = `Completed (${overallGpa.toFixed(2)} GPA)`;
    }

    return `
      <tr>
        <td><strong>${h.name}</strong></td>
        <td>${h.cutoff.toFixed(2)}</td>
        <td>${h.status}</td>
        <td>${avgCell}</td>
        <td style="font-size:12px;">${mixCell}</td>
      </tr>
    `;
  }).join('');
}

function renderDeans() {
  document.getElementById('deansBody').innerHTML = state.terms.map(t => `
    <tr>
      <td>Year ${t.year}, Semester ${t.semester}</td>
      <td>${t.units}</td>
      <td><strong>${t.gpa.toFixed(2)}</strong></td>
      <td>${t.deansList}</td>
    </tr>
  `).join('') || '<tr><td colspan="4" class="muted">No terms recorded yet.</td></tr>';
}

function renderBreakdown() {
  const container = document.getElementById('breakdownContainer');
  const filter = (document.getElementById('breakdownSearch')?.value || '').trim().toUpperCase();

  const byCode = {};
  (state.grades || []).forEach(g => {
    if (!byCode[g.code]) byCode[g.code] = { items: [], recordedGrade: g.grade, units: g.units };
  });
  (state.components || []).forEach(c => {
    if (!byCode[c.code]) byCode[c.code] = { items: [], recordedGrade: null, units: null };
    byCode[c.code].items.push(c);
  });

  const codes = Object.keys(byCode).filter(c => c.includes(filter)).sort();
  if (codes.length === 0) {
    container.innerHTML = '<p class="muted">No subjects match your filter yet.</p>';
    return;
  }

  container.innerHTML = codes.map((code) => {
    const info = byCode[code];
    let doneWeight = 0, weightedGot = 0, totalWeight = 0;

    info.items.forEach(comp => {
      totalWeight += comp.weight;
      if (comp.pct >= 0) {
        doneWeight += comp.weight;
        weightedGot += comp.weight * comp.pct;
      }
    });

    const computedPct = doneWeight > 0 ? weightedGot / doneWeight : null;
    const computedGpa = computedPct !== null ? percentToGradeJS(computedPct) : null;
    const officialStr = info.recordedGrade !== null ? info.recordedGrade.toFixed(1) : '—';
    const matchBadge = (computedGpa !== null && info.recordedGrade !== null)
      ? (computedGpa === info.recordedGrade
          ? '<span class="status-ok" style="margin-left:8px;">✓ Matches official</span>'
          : `<span class="status-fail" style="margin-left:8px;">Differs (Official: ${officialStr})</span>`)
      : '';

    const count = info.items.length;
    const remaining = Math.max(0, 100 - totalWeight);
    const weightStateClass = Math.abs(totalWeight - 100) < 0.01 ? 'ok' : (totalWeight > 100 ? 'over' : 'warn');
    const weightStateText = Math.abs(totalWeight - 100) < 0.01
      ? `${count}/6 breakdowns · 100% allocated`
      : `${count}/6 breakdowns · ${totalWeight.toFixed(1)}% used (${remaining.toFixed(1)}% left)`;

    const segs = info.items.map((comp, idx) => {
      const wPct = totalWeight > 0 ? (comp.weight / Math.max(100, totalWeight)) * 100 : 0;
      return `<div class="weight-seg" title="${comp.name}: ${comp.weight}%" style="width:${wPct}%; background:${colorForComponent(idx)};"></div>`;
    }).join('');

    const weightBarHtml = info.items.length ? `
      <div class="weight-bar-wrap">
        <div class="weight-bar-label">
          <span>Weight Division</span>
          <span class="${weightStateClass}">${weightStateText}</span>
        </div>
        <div class="weight-track">${segs}</div>
      </div>
    ` : '';

    const datalistId = `comp-list-${code.replace(/[^A-Z0-9]/g, '')}`;
    const datalistOptions = info.items.map(c => `<option value="${c.name}"></option>`).join('');

    const compHtml = info.items.length === 0
      ? '<p class="muted" style="padding:8px 0;">No components yet. Add your first score using the fields above.</p>'
      : info.items.map((comp, idx) => {
          const color = colorForComponent(idx);
          const itemRows = (comp.items || []).map(it => `
            <tr>
              <td><strong>${it.label}</strong></td>
              <td>${it.score >= 0 ? `${it.score} / ${it.maxScore}` : 'Not graded'}</td>
              <td>${it.score >= 0 ? ((it.score / it.maxScore) * 100).toFixed(2) + '%' : '—'}</td>
              <td>
                <button class="btn btn-xs" onclick="editOrMoveItem('${code}','${comp.name}','${it.label}',${it.score},${it.maxScore})">Edit / Move</button>
                <button class="btn danger btn-xs" onclick="deleteRawItem('${code}','${comp.name}','${it.label}')">Remove</button>
              </td>
            </tr>
          `).join('');

          const compPctStr = comp.pct >= 0 ? `${comp.pct.toFixed(2)}%` : 'Ungraded';
          return `
            <div class="comp-card" style="border-left-color:${color};">
              <div class="comp-header">
                <div>
                  <span class="comp-badge" style="background:${color};">${comp.weight}%</span>
                  <strong>${comp.name}</strong>
                </div>
                <div class="comp-actions">
                  <strong>${compPctStr}</strong>
                  <button class="btn btn-xs" onclick="editComponentMeta('${code}','${comp.name}',${comp.weight})">Rename / %</button>
                  <button class="btn danger btn-xs" onclick="deleteComponent('${code}','${comp.name}')">Delete</button>
                </div>
              </div>
              ${comp.items && comp.items.length ? `
                <table class="data-table" style="margin-top:8px;">
                  <thead><tr><th>ITEM</th><th>RAW SCORE</th><th>%</th><th>ACTION</th></tr></thead>
                  <tbody>${itemRows}</tbody>
                </table>
              ` : ''}
            </div>
          `;
        }).join('');

    const isOpen = openBreakdowns.has(code);
    return `
      <div class="term-card ${isOpen ? 'open' : ''}" data-code="${code}">
        <div class="term-header" onclick="toggleBreakdownCard('${code}', this.parentElement)">
          <div>
            <div class="term-title">${code} ${matchBadge}</div>
            <div class="term-sub">
              Weight logged: ${totalWeight.toFixed(1)}% · Official grade: ${officialStr}
              ${computedPct !== null ? ` · Computed: ${computedPct.toFixed(2)}%` : ''}
            </div>
          </div>
          <div class="term-gpa">
            <div class="term-gpa-val">${computedGpa !== null ? computedGpa.toFixed(1) : '—'}</div>
            <div class="term-gpa-lbl">EST. WPA</div>
          </div>
        </div>
        <div class="term-body">
          ${weightBarHtml}
          <form class="subject-add-form" onsubmit="submitSubjectScore(event, '${code}')">
            <input type="text" name="name" list="${datalistId}" placeholder="Component (e.g. Quizzes)"
                   oninput="autoFillWeight(this, '${code}')" required />
            <datalist id="${datalistId}">${datalistOptions}</datalist>
            <input type="number" step="0.01" min="0.01" max="100" name="weight" placeholder="Weight %" required />
            <input type="text" name="label" placeholder="Item (e.g. Quiz 1)" required />
            <input type="number" step="0.01" min="0" name="score" placeholder="Score" />
            <input type="number" step="0.01" min="0.01" name="maxScore" placeholder="Out of" required />
            <button type="submit" class="btn primary">+ Add</button>
          </form>
          ${compHtml}
        </div>
      </div>
    `;
  }).join('');
}

function toggleBreakdownCard(code, cardEl) {
  cardEl.classList.toggle('open');
  if (cardEl.classList.contains('open')) openBreakdowns.add(code);
  else openBreakdowns.delete(code);
}

function autoFillWeight(input, code) {
  const match = (state.components || []).find(
    c => c.code === code && c.name.toLowerCase() === input.value.trim().toLowerCase()
  );
  if (match) input.form.weight.value = match.weight;
}

async function submitSubjectScore(e, code) {
  e.preventDefault();
  const body = new URLSearchParams(new FormData(e.target));
  body.set('code', code);
  const res = await fetch('/api/components/item/save', { method: 'POST', body });
  const data = await res.json();
  if (!res.ok) return showToast(data.error || 'Could not save score.', true);
  openBreakdowns.add(code);
  state = data;
  renderAll();
  showToast(`Score added to ${code}!`);
}

async function editComponentMeta(code, oldName, oldWeight) {
  const newName = prompt(`Rename component "${oldName}" in ${code}:`, oldName);
  if (newName === null || !newName.trim()) return;
  const newWeight = prompt(`New percentage weight for "${newName.trim()}" (1–100):`, oldWeight);
  if (newWeight === null) return;

  const body = new URLSearchParams({ code, oldName, newName: newName.trim(), weight: newWeight });
  const res = await fetch('/api/components/update', { method: 'POST', body });
  const data = await res.json();
  if (!res.ok) return showToast(data.error || 'Could not update component.', true);
  openBreakdowns.add(code);
  state = data;
  renderAll();
  showToast('Component updated!');
}

async function editOrMoveItem(code, oldComp, oldLabel, oldScore, oldMax) {
  const newComp = prompt(`Move "${oldLabel}" to which component in ${code}?`, oldComp);
  if (newComp === null || !newComp.trim()) return;
  const newLabel = prompt(`Item name:`, oldLabel);
  if (newLabel === null || !newLabel.trim()) return;
  const newScore = prompt(`Raw score (leave blank for ungraded):`, oldScore >= 0 ? oldScore : '');
  if (newScore === null) return;
  const newMax = prompt(`Max score (Out of):`, oldMax);
  if (newMax === null) return;

  const body = new URLSearchParams({
    code, oldComp, oldLabel,
    newComp: newComp.trim(),
    newLabel: newLabel.trim(),
    score: newScore.trim(),
    maxScore: newMax.trim()
  });
  const res = await fetch('/api/components/item/move', { method: 'POST', body });
  const data = await res.json();
  if (!res.ok) return showToast(data.error || 'Could not update item.', true);
  openBreakdowns.add(code);
  state = data;
  renderAll();
  showToast(`Updated "${newLabel.trim()}"!`);
}

async function deleteRawItem(code, name, label) {
  const body = new URLSearchParams({ code, name, label });
  const res = await fetch('/api/components/item/delete', { method: 'POST', body });
  openBreakdowns.add(code);
  state = await res.json();
  renderAll();
  showToast('Item removed.');
}

async function deleteComponent(code, name) {
  const body = new URLSearchParams({ code, name });
  const res = await fetch('/api/components/delete', { method: 'POST', body });
  openBreakdowns.add(code);
  state = await res.json();
  renderAll();
  showToast('Component removed.');
}

function renderExtremes() {
  const scopeSel = document.getElementById('analyticsScope');
  const kpiEl = document.getElementById('analyticsKpis');
  const distEl = document.getElementById('gradeDistBars');
  const extEl = document.getElementById('extremesContainer');
  const trendEl = document.getElementById('termTrendChart');

  if (!state.grades || state.grades.length === 0) {
    kpiEl.innerHTML = '';
    distEl.innerHTML = '<p class="muted">No grades recorded yet.</p>';
    extEl.innerHTML = '<p class="muted">No grades recorded yet.</p>';
    trendEl.innerHTML = '<p class="muted">No terms recorded yet.</p>';
    return;
  }

  const currentScope = scopeSel.value || 'all';
  const years = [...new Set(state.grades.map(g => g.year))].sort();
  const termKeys = [...new Set(state.grades.map(g => `${g.year}-${g.semester}`))].sort();

  scopeSel.innerHTML = '<option value="all">Overall Record</option>' +
    years.map(y => `<option value="y:${y}">Year ${y}</option>`).join('') +
    termKeys.map(k => {
      const [y, s] = k.split('-');
      return `<option value="t:${y}:${s}">Year ${y}, Sem ${s}</option>`;
    }).join('');
  if ([...scopeSel.options].some(o => o.value === currentScope)) scopeSel.value = currentScope;

  let list = state.grades;
  if (scopeSel.value.startsWith('y:')) {
    const y = Number(scopeSel.value.split(':')[1]);
    list = state.grades.filter(g => g.year === y);
  } else if (scopeSel.value.startsWith('t:')) {
    const [, y, s] = scopeSel.value.split(':');
    list = state.grades.filter(g => g.year === Number(y) && g.semester === Number(s));
  }

  const hi = Math.max(...list.map(g => g.grade));
  const lo = Math.min(...list.map(g => g.grade));
  const units = list.reduce((sum, g) => sum + g.units, 0);
  const pts = list.reduce((sum, g) => sum + g.grade * g.units, 0);
  const gpa = units > 0 ? pts / units : 0;
  const riskCount = list.filter(g => g.grade < 2.0).length;

  kpiEl.innerHTML = `
    <div class="analytics-kpi info">
      <div class="val">${gpa.toFixed(2)}</div>
      <div class="lbl">Scope GPA (${units} u)</div>
    </div>
    <div class="analytics-kpi good">
      <div class="val">${hi.toFixed(1)}</div>
      <div class="lbl">Highest Grade</div>
    </div>
    <div class="analytics-kpi ${lo < 2.0 ? 'danger' : 'warn'}">
      <div class="val">${lo.toFixed(1)}</div>
      <div class="lbl">Lowest Grade</div>
    </div>
    <div class="analytics-kpi ${riskCount > 0 ? 'danger' : 'good'}">
      <div class="val">${riskCount}</div>
      <div class="lbl">Subjects &lt; 2.0</div>
    </div>
  `;

  const scale = [4, 3.5, 3, 2.5, 2, 1.5, 1, 0];
  distEl.innerHTML = scale.map(val => {
    const matching = list.filter(g => g.grade === val);
    const count = matching.length;
    const u = matching.reduce((s, g) => s + g.units, 0);
    const pct = list.length > 0 ? (count / list.length) * 100 : 0;
    const cls = val >= 3.5 ? 'high' : val >= 2.0 ? 'mid' : 'low';
    return `
      <div class="dist-row">
        <div class="dist-label">${val.toFixed(1)}</div>
        <div class="dist-track"><div class="dist-fill ${cls}" style="width:${pct}%"></div></div>
        <div class="dist-count">${count} (${u}u)</div>
      </div>
    `;
  }).join('');

  const hiItems = list.filter(g => g.grade === hi)
    .map(g => `<span class="subj-pill high">${g.code} · Y${g.year}S${g.semester}</span>`).join('');
  const loItems = list.filter(g => g.grade === lo)
    .map(g => `<span class="subj-pill low">${g.code} · Y${g.year}S${g.semester}</span>`).join('');

  extEl.innerHTML = `
    <div class="extreme-group">
      <div class="extreme-title">Highest (${hi.toFixed(1)})</div>
      <div class="pill-wrap">${hiItems}</div>
    </div>
    <div class="extreme-group">
      <div class="extreme-title">Lowest (${lo.toFixed(1)})</div>
      <div class="pill-wrap">${loItems}</div>
    </div>
  `;

  const chrono = [...state.terms].reverse();
  trendEl.innerHTML = chrono.map(t => {
    const h = Math.max(8, Math.round((t.gpa / 4.0) * 100));
    const cls = t.gpa >= 3.3 && t.deansList !== 'Not eligible' ? 'dl' : (t.gpa < 2.0 ? 'risk' : '');
    return `
      <div class="trend-col">
        <div class="trend-val">${t.gpa.toFixed(2)}</div>
        <div class="trend-bar ${cls}" style="height:${h}%"></div>
        <div class="trend-lbl">Y${t.year}S${t.semester}</div>
      </div>
    `;
  }).join('');
}

// AUTH TABS & FORMS
document.querySelectorAll('.auth-tab').forEach(tab => {
  tab.onclick = () => {
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(tab.dataset.auth + 'Form').classList.add('active');
  };
});

document.getElementById('loginQuickSelect').onchange = (e) => {
  if (e.target.value) {
    document.getElementById('loginIdInput').value = e.target.value;
    document.getElementById('loginPasswordInput').value = 'pass' + e.target.value;
  }
};

document.getElementById('loginForm').onsubmit = async (e) => {
  e.preventDefault();
  const body = new URLSearchParams({
    id: document.getElementById('loginIdInput').value,
    password: document.getElementById('loginPasswordInput').value
  });
  const res = await fetch('/api/login', { method: 'POST', body });
  const data = await res.json();
  if (!res.ok) return showToast(data.error || 'Login failed', true);
  state = data;
  renderAll();
  showToast(`Welcome back, ${state.profile.firstName}!`);
};

document.getElementById('registerForm').onsubmit = async (e) => {
  e.preventDefault();
  const body = new URLSearchParams({
    id: document.getElementById('regId').value,
    password: document.getElementById('regPassword').value,
    lastName: document.getElementById('regLast').value,
    firstName: document.getElementById('regFirst').value,
    middleName: document.getElementById('regMiddle').value,
    requiredUnits: document.getElementById('regUnits').value
  });
  const res = await fetch('/api/register', { method: 'POST', body });
  const data = await res.json();
  if (!res.ok) return showToast(data.error || 'Registration failed', true);
  state = data;
  renderAll();
  showToast('Account created and saved!');
};

document.getElementById('logoutBtn').onclick = async () => {
  const res = await fetch('/api/logout', { method: 'POST' });
  if (!res.ok) return showToast('Logout failed (' + res.status + ')', true);
  state = await res.json();
  const idInput = document.getElementById('loginIdInput');
  const pwInput = document.getElementById('loginPasswordInput');
  if (idInput) idInput.value = '';
  if (pwInput) pwInput.value = '';
  openBreakdowns.clear();
  renderAll();
};

// NAVIGATION
document.querySelectorAll('.nav-item').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('view-' + btn.dataset.view).classList.add('active');
    document.getElementById('pageTitle').textContent = btn.textContent;
  });
});

document.getElementById('courseSearch').addEventListener('input', renderTerms);
document.getElementById('expandAllBtn').onclick = () =>
  document.querySelectorAll('#termsContainer .term-card').forEach(c => c.classList.add('open'));
document.getElementById('collapseAllBtn').onclick = () =>
  document.querySelectorAll('#termsContainer .term-card').forEach(c => c.classList.remove('open'));

document.getElementById('breakdownSearch').addEventListener('input', renderBreakdown);
document.getElementById('expandBreakdownBtn').onclick = () => {
  document.querySelectorAll('#breakdownContainer .term-card').forEach(c => {
    c.classList.add('open');
    if (c.dataset.code) openBreakdowns.add(c.dataset.code);
  });
};
document.getElementById('collapseBreakdownBtn').onclick = () => {
  document.querySelectorAll('#breakdownContainer .term-card').forEach(c => c.classList.remove('open'));
  openBreakdowns.clear();
};

document.getElementById('analyticsScope').addEventListener('change', renderExtremes);

// GRADE MODAL
const modal = document.getElementById('gradeModal');
document.getElementById('openAddGradeBtn').onclick = () => {
  editingMode = false;
  document.getElementById('modalTitle').textContent = 'Add Grade';
  document.getElementById('gradeForm').reset();
  document.getElementById('gYear').disabled = false;
  document.getElementById('gSem').disabled = false;
  document.getElementById('gCode').disabled = false;
  modal.classList.add('open');
};
document.getElementById('closeModalBtn').onclick = () => modal.classList.remove('open');

function openEditGrade(year, sem, code, grade, units) {
  editingMode = true;
  document.getElementById('modalTitle').textContent = `Edit ${code}`;
  document.getElementById('gYear').value = year;
  document.getElementById('gSem').value = sem;
  document.getElementById('gCode').value = code;
  document.getElementById('gGrade').value = grade;
  document.getElementById('gUnits').value = units;
  document.getElementById('gYear').disabled = true;
  document.getElementById('gSem').disabled = true;
  document.getElementById('gCode').disabled = true;
  modal.classList.add('open');
}

document.getElementById('gradeForm').onsubmit = async (e) => {
  e.preventDefault();
  const body = new URLSearchParams({
    year: document.getElementById('gYear').value,
    semester: document.getElementById('gSem').value,
    code: document.getElementById('gCode').value,
    grade: document.getElementById('gGrade').value,
    units: document.getElementById('gUnits').value
  });
  const url = editingMode ? '/api/grades/update' : '/api/grades/add';
  const res = await fetch(url, { method: 'POST', body });
  const data = await res.json();
  if (!res.ok) return showToast(data.error || 'Could not save grade.', true);
  modal.classList.remove('open');
  state = data;
  renderAll();
  showToast(editingMode ? 'Grade updated.' : 'Grade added.');
};

async function deleteGrade(year, semester, code) {
  if (!confirm(`Delete ${code} (Y${year}S${semester})?`)) return;
  const body = new URLSearchParams({ year, semester, code });
  const res = await fetch('/api/grades/delete', { method: 'POST', body });
  state = await res.json();
  renderAll();
  showToast(`${code} deleted.`);
}

document.getElementById('profileForm').onsubmit = async (e) => {
  e.preventDefault();
  const body = new URLSearchParams(new FormData(e.target));
  const res = await fetch('/api/profile', { method: 'POST', body });
  const data = await res.json();
  if (!res.ok) return showToast(data.error || 'Could not save profile.', true);
  state = data;
  renderAll();
  showToast('Profile saved.');
};

fetchState();