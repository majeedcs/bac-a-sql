let lang = "en";
let dataset = "college";
let allLevels = {};
let solvedIds = new Set(JSON.parse(sessionStorage.getItem("bac_a_sql_solved") || "[]"));
let sessionId = sessionStorage.getItem("bac_a_sql_session") || null;

const uiText = {
  en: {
    subtitle: "Interactive SQL Studio",
    dbLabel: "Database",
    modeLabel: "Mode",
    sandboxOption: "Free Sandbox",
    sandboxTitle: "Free Sandbox Mode",
    sandboxPrompt: "Explore or modify the tables freely. Click any table pill below to preview its rows.",
    hintLabel: "Need a hint?",
    schemaTitle: "Live Database Tables",
    schemaTip: "Click a table to preview",
    editorLabel: "SQL Query",
    runBtn: "Run Query (Ctrl+Enter)",
    resetBtn: "Reset DB",
    resultsTitle: "Query Output",
    emptyState: "Run a query or click a table pill on the left to view live rows.",
    rowsAffected: (n) => `${n} row(s)`,
    writeSuccess: (n) => `Query executed! ${n} row(s) affected.`,
    resetSuccess: "Database reset to initial state.",
    solvedBadge: (done, total) => `${done} / ${total} Solved`,
    modalHeading: "Challenge Solved!",
    modalStay: "Keep Exploring",
    modalNext: "Next Level",
    toggleLabel: "FR"
  },
  fr: {
    subtitle: "Studio SQL interactif",
    dbLabel: "Base de données",
    modeLabel: "Mode",
    sandboxOption: "Bac à sable libre",
    sandboxTitle: "Mode Bac à sable libre",
    sandboxPrompt: "Explorez ou modifiez les tables librement. Cliquez sur une table ci-dessous pour voir ses lignes.",
    hintLabel: "Besoin d'un indice ?",
    schemaTitle: "Tables actives de la BD",
    schemaTip: "Cliquez pour prévisualiser",
    editorLabel: "Requête SQL",
    runBtn: "Exécuter (Ctrl+Entrée)",
    resetBtn: "Réinitialiser BD",
    resultsTitle: "Résultat de la requête",
    emptyState: "Exécutez une requête ou cliquez sur une table à gauche pour voir les données.",
    rowsAffected: (n) => `${n} ligne(s)`,
    writeSuccess: (n) => `Requête exécutée ! ${n} ligne(s) affectée(s).`,
    resetSuccess: "Base de données réinitialisée.",
    solvedBadge: (done, total) => `${done} / ${total} Réussis`,
    modalHeading: "Défi réussi !",
    modalStay: "Continuer ici",
    modalNext: "Niveau suivant",
    toggleLabel: "EN"
  }
};

const el = (id) => document.getElementById(id);

async function init() {
  const res = await fetch("/api/levels");
  allLevels = await res.json();
  populateLevelDropdown();
  applyLanguage();
  await executeQuery("SELECT 1;", true);
}

function currentLevels() {
  return allLevels[dataset] || [];
}

function updateProgressBadge() {
  const lvls = currentLevels();
  const done = lvls.filter((l) => solvedIds.has(l.id)).length;
  el("progress-badge").textContent = uiText[lang].solvedBadge(done, lvls.length);
}

function populateLevelDropdown() {
  const select = el("level-select");
  const prev = select.value;
  select.innerHTML = `<option value="sandbox">${uiText[lang].sandboxOption}</option>`;
  currentLevels().forEach((lvl) => {
    const opt = document.createElement("option");
    opt.value = lvl.id;
    const prefix = solvedIds.has(lvl.id) ? "[Solved] " : "";
    opt.textContent = `${prefix}${lvl.title[lang]}`;
    select.appendChild(opt);
  });
  if ([...select.options].some((o) => o.value === prev)) {
    select.value = prev;
  } else {
    select.value = "sandbox";
  }
  updateProgressBadge();
}

function applyLanguage() {
  const t = uiText[lang];
  el("subtitle").textContent = t.subtitle;
  el("db-label").textContent = t.dbLabel;
  el("mode-label").textContent = t.modeLabel;
  el("hint-label").textContent = t.hintLabel;
  el("schema-title").textContent = t.schemaTitle;
  el("schema-tip").textContent = t.schemaTip;
  el("editor-label").textContent = t.editorLabel;
  el("run-btn").textContent = t.runBtn;
  el("reset-btn").textContent = t.resetBtn;
  el("results-title").textContent = t.resultsTitle;
  el("modal-heading").textContent = t.modalHeading;
  el("modal-stay-btn").textContent = t.modalStay;
  el("modal-next-btn").textContent = t.modalNext;
  el("lang-btn").textContent = t.toggleLabel;
  populateLevelDropdown();
  updateChallengeCard(false);
}

function updateChallengeCard(clearEditor = true) {
  const val = el("level-select").value;
  const t = uiText[lang];
  const pill = el("difficulty-pill");

  if (val === "sandbox") {
    el("challenge-title").textContent = t.sandboxTitle;
    el("challenge-prompt").textContent = t.sandboxPrompt;
    el("hint-box").hidden = true;
    pill.hidden = true;
    return;
  }

  const lvl = currentLevels().find((item) => item.id === val);
  if (!lvl) return;

  el("challenge-title").textContent = lvl.title[lang];
  el("challenge-prompt").textContent = lvl.prompt[lang];
  el("challenge-hint").textContent = lvl.hint[lang];
  el("hint-box").hidden = false;
  el("hint-box").open = false;

  pill.textContent = lvl.difficulty;
  pill.className = `pill ${lvl.difficulty}`;
  pill.hidden = false;

  if (clearEditor) {
    el("sql-editor").value = lvl.starter_sql || "";
    el("sql-editor").focus();
  }
}

function renderSchema(schema) {
  const container = el("schema-list");
  container.innerHTML = "";
  schema.forEach((tbl) => {
    const row = document.createElement("div");
    row.className = "schema-row";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "table-btn";
    btn.textContent = tbl.table;
    btn.addEventListener("click", () => {
      const previewQuery = `SELECT * FROM ${tbl.table};`;
      el("sql-editor").value = previewQuery;
      executeQuery(previewQuery, false, true);
    });
    row.appendChild(btn);

    tbl.columns.forEach((col) => {
      const tag = document.createElement("span");
      tag.className = "col-tag";
      const pkLabel = col.pk ? "PK " : "";
      tag.innerHTML = `${col.name}<span>(${pkLabel}${col.type})</span>`;
      row.appendChild(tag);
    });

    container.appendChild(row);
  });
}

async function executeQuery(overrideQuery = null, silent = false, skipGrading = false) {
  const query = overrideQuery !== null ? overrideQuery : el("sql-editor").value;
  const selectedLevel = skipGrading || el("level-select").value === "sandbox" ? null : el("level-select").value;

  const res = await fetch("/api/execute", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query,
      session_id: sessionId,
      dataset,
      level_id: selectedLevel
    })
  });

  const data = await res.json();
  if (data.session_id) {
    sessionId = data.session_id;
    sessionStorage.setItem("bac_a_sql_session", sessionId);
  }
  if (data.schema) {
    renderSchema(data.schema);
  }
  if (silent) return;

  renderResult(data);

  if (data.level_passed && selectedLevel) {
    solvedIds.add(selectedLevel);
    sessionStorage.setItem("bac_a_sql_solved", JSON.stringify([...solvedIds]));
    populateLevelDropdown();
    showVictoryModal(selectedLevel);
  }
}

function showVictoryModal(levelId) {
  const lvl = currentLevels().find((item) => item.id === levelId);
  if (!lvl) return;

  el("modal-takeaway").textContent = lvl.takeaway[lang];
  el("victory-modal").hidden = false;

  if (typeof confetti === "function") {
    confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
  }
}

function renderResult(data) {
  const banner = el("status-banner");
  const container = el("table-container");
  const rowCount = el("row-count");
  const t = uiText[lang];

  if (!data.success) {
    banner.className = "banner error";
    banner.textContent = `SQL Error: ${data.error}`;
    banner.hidden = false;
    rowCount.textContent = "";
    return;
  }

  if (data.columns.length === 0) {
    banner.className = "banner success";
    banner.textContent = t.writeSuccess(data.rows_affected);
    banner.hidden = false;
    rowCount.textContent = t.rowsAffected(data.rows_affected);
    return;
  }

  banner.hidden = true;
  rowCount.textContent = t.rowsAffected(data.rows_affected);

  const table = document.createElement("table");
  const thead = document.createElement("thead");
  const headerRow = document.createElement("tr");
  data.columns.forEach((col) => {
    const th = document.createElement("th");
    th.textContent = col;
    headerRow.appendChild(th);
  });
  thead.appendChild(headerRow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  data.rows.forEach((row) => {
    const tr = document.createElement("tr");
    row.forEach((val) => {
      const td = document.createElement("td");
      td.textContent = val === null ? "NULL" : val;
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);

  container.innerHTML = "";
  container.appendChild(table);
}

async function resetDb() {
  const res = await fetch("/api/reset", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ session_id: sessionId, dataset })
  });
  const data = await res.json();
  sessionId = data.session_id;
  sessionStorage.setItem("bac_a_sql_session", sessionId);
  if (data.schema) renderSchema(data.schema);

  const banner = el("status-banner");
  banner.className = "banner success";
  banner.textContent = uiText[lang].resetSuccess;
  banner.hidden = false;
  el("table-container").innerHTML = `
    <div class="empty-illustration">
      <p>${uiText[lang].emptyState}</p>
    </div>`;
  el("row-count").textContent = "";
}

// Event Listeners
el("run-btn").addEventListener("click", () => executeQuery());
el("reset-btn").addEventListener("click", resetDb);
el("level-select").addEventListener("change", () => updateChallengeCard(true));
el("dataset-select").addEventListener("change", async (e) => {
  dataset = e.target.value;
  sessionId = null;
  sessionStorage.removeItem("bac_a_sql_session");
  populateLevelDropdown();
  updateChallengeCard(true);
  await resetDb();
});

el("lang-btn").addEventListener("click", () => {
  lang = lang === "en" ? "fr" : "en";
  applyLanguage();
});

el("keyword-chips").addEventListener("click", (e) => {
  if (!e.target.classList.contains("chip")) return;
  const editor = el("sql-editor");
  const kw = e.target.dataset.kw;
  const start = editor.selectionStart;
  editor.value = editor.value.slice(0, start) + kw + editor.value.slice(editor.selectionEnd);
  editor.focus();
  editor.selectionStart = editor.selectionEnd = start + kw.length;
});

el("modal-stay-btn").addEventListener("click", () => {
  el("victory-modal").hidden = true;
});

el("modal-next-btn").addEventListener("click", () => {
  el("victory-modal").hidden = true;
  const lvls = currentLevels();
  const idx = lvls.findIndex((l) => l.id === el("level-select").value);
  if (idx !== -1 && idx + 1 < lvls.length) {
    el("level-select").value = lvls[idx + 1].id;
    updateChallengeCard(true);
  } else {
    el("level-select").value = "sandbox";
    updateChallengeCard(true);
  }
});

el("sql-editor").addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    executeQuery();
  }
});

init();