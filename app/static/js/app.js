let lang = "en";
let levels = [];
let sessionId = sessionStorage.getItem("bac_a_sql_session") || null;

const uiText = {
  en: {
    subtitle: "Interactive SQL Sandbox",
    sandboxOption: "Free Sandbox Mode",
    sandboxTitle: "Free Sandbox Mode",
    sandboxPrompt: "Write any SQL query below to inspect or modify the tables (students, enrollments).",
    hintLabel: "Show Hint",
    editorLabel: "SQL Query",
    runBtn: "Run Query (Ctrl+Enter)",
    resetBtn: "Reset DB",
    resultsTitle: "Query Output",
    emptyState: "Run a query to view results here.",
    rowsAffected: (n) => `${n} row(s)`,
    writeSuccess: (n) => `Query executed successfully. ${n} row(s) affected.`,
    resetSuccess: "Database reset to initial state.",
    toggleLabel: "FR"
  },
  fr: {
    subtitle: "Bac à sable SQL interactif",
    sandboxOption: "Mode Bac à sable libre",
    sandboxTitle: "Mode Bac à sable libre",
    sandboxPrompt: "Écrivez n'importe quelle requête SQL ci-dessous pour explorer ou modifier les tables (students, enrollments).",
    hintLabel: "Afficher l'indice",
    editorLabel: "Requête SQL",
    runBtn: "Exécuter (Ctrl+Entrée)",
    resetBtn: "Réinitialiser BD",
    resultsTitle: "Résultat de la requête",
    emptyState: "Exécutez une requête pour afficher les résultats ici.",
    rowsAffected: (n) => `${n} ligne(s)`,
    writeSuccess: (n) => `Requête exécutée avec succès. ${n} ligne(s) affectée(s).`,
    resetSuccess: "Base de données réinitialisée.",
    toggleLabel: "EN"
  }
};

const el = (id) => document.getElementById(id);

async function init() {
  const res = await fetch("/api/levels");
  levels = await res.json();
  populateLevelDropdown();
  applyLanguage();
}

function populateLevelDropdown() {
  const select = el("level-select");
  const currentVal = select.value;
  select.innerHTML = `<option value="sandbox">${uiText[lang].sandboxOption}</option>`;
  levels.forEach((lvl) => {
    const opt = document.createElement("option");
    opt.value = lvl.id;
    opt.textContent = lvl.title[lang];
    select.appendChild(opt);
  });
  select.value = currentVal || "sandbox";
}

function applyLanguage() {
  const t = uiText[lang];
  el("subtitle").textContent = t.subtitle;
  el("hint-label").textContent = t.hintLabel;
  el("editor-label").textContent = t.editorLabel;
  el("run-btn").textContent = t.runBtn;
  el("reset-btn").textContent = t.resetBtn;
  el("results-title").textContent = t.resultsTitle;
  el("lang-btn").textContent = t.toggleLabel;
  populateLevelDropdown();
  updateChallengeCard(false);
}

function updateChallengeCard(loadStarter = true) {
  const val = el("level-select").value;
  const t = uiText[lang];

  if (val === "sandbox") {
    el("challenge-title").textContent = t.sandboxTitle;
    el("challenge-prompt").textContent = t.sandboxPrompt;
    el("hint-box").hidden = true;
    return;
  }

  const lvl = levels.find((item) => String(item.id) === val);
  if (!lvl) return;

  el("challenge-title").textContent = lvl.title[lang];
  el("challenge-prompt").textContent = lvl.prompt[lang];
  el("challenge-hint").textContent = lvl.hint[lang];
  el("hint-box").hidden = false;
  el("hint-box").open = false;

  if (loadStarter) {
    el("sql-editor").value = lvl.starter_sql;
  }
}

async function runQuery() {
  const query = el("sql-editor").value;
  const res = await fetch("/api/execute", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, session_id: sessionId })
  });

  const data = await res.json();
  if (data.session_id) {
    sessionId = data.session_id;
    sessionStorage.setItem("bac_a_sql_session", sessionId);
  }

  renderResult(data);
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
    container.innerHTML = `<p class="placeholder">Run <code>SELECT * FROM students;</code> to inspect updated rows.</p>`;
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
    body: JSON.stringify({ session_id: sessionId })
  });
  const data = await res.json();
  sessionId = data.session_id;
  sessionStorage.setItem("bac_a_sql_session", sessionId);

  const banner = el("status-banner");
  banner.className = "banner success";
  banner.textContent = uiText[lang].resetSuccess;
  banner.hidden = false;
  el("table-container").innerHTML = `<p class="placeholder">${uiText[lang].emptyState}</p>`;
  el("row-count").textContent = "";
}

el("run-btn").addEventListener("click", runQuery);
el("reset-btn").addEventListener("click", resetDb);
el("level-select").addEventListener("change", () => updateChallengeCard(true));
el("lang-btn").addEventListener("click", () => {
  lang = lang === "en" ? "fr" : "en";
  applyLanguage();
});
el("sql-editor").addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    runQuery();
  }
});

init();