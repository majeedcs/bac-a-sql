let lang = "en";
let dataset = "college";
let activeLevelId = "sandbox";
let allLevels = {};
let solvedIds = new Set(JSON.parse(sessionStorage.getItem("bac_a_sql_solved") || "[]"));
let sessionId = sessionStorage.getItem("bac_a_sql_session") || null;

const uiText = {
  en: {
    subtitle: "Interactive SQL Studio",
    sidebarBtn: "Levels",
    sidebarTitle: "Practice Path",
    tabCollege: "Academic DB",
    tabPokemon: "Pokémon DB",
    tabCustom: "+ Import .sql",
    uploadTitle: "Import Custom SQLite Script (.sql)",
    uploadSub: "Max size: 500 KB. Runs in an isolated RAM database.",
    uploadBtn: "Load Database",
    sandboxTitle: "Free Sandbox Mode",
    sandboxPrompt: "Explore or modify the tables freely. Click any table pill below to preview its rows.",
    customTitle: "Custom Imported Database",
    customPrompt: "Your .sql script is loaded in an isolated session. Click any table pill below to inspect your tables.",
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
    solvedTag: "Solved",
    modalHeading: "Challenge Solved!",
    modalStay: "Keep Exploring",
    modalNext: "Next Level",
    footerLicense: "Open Source (License TBD)",
    toggleLabel: "FR"
  },
  fr: {
    subtitle: "Studio SQL interactif",
    sidebarBtn: "Niveaux",
    sidebarTitle: "Parcours guidé",
    tabCollege: "BD Académique",
    tabPokemon: "BD Pokémon",
    tabCustom: "+ Importer .sql",
    uploadTitle: "Importer un script SQLite (.sql)",
    uploadSub: "Taille max : 500 Ko. Exécuté dans une base isolée en mémoire.",
    uploadBtn: "Charger la BD",
    sandboxTitle: "Mode Bac à sable libre",
    sandboxPrompt: "Explorez ou modifiez les tables librement. Cliquez sur une table ci-dessous pour voir ses lignes.",
    customTitle: "Base de données personnalisée",
    customPrompt: "Votre script .sql est chargé dans une session isolée. Cliquez sur une table ci-dessous pour l'explorer.",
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
    solvedTag: "Réussi",
    modalHeading: "Défi réussi !",
    modalStay: "Continuer ici",
    modalNext: "Niveau suivant",
    footerLicense: "Open Source (Licence à venir)",
    toggleLabel: "EN"
  }
};

const el = (id) => document.getElementById(id);

async function init() {
  const res = await fetch("/api/levels");
  allLevels = await res.json();
  renderSidebarLevels();
  applyLanguage();
  await executeQuery("SELECT 1;", true);
}

function currentLevels() {
  return allLevels[dataset] || [];
}

function updateProgressBadge() {
  const badge = el("progress-badge");
  if (dataset === "custom") {
    badge.hidden = true;
    return;
  }
  badge.hidden = false;
  const lvls = currentLevels();
  const done = lvls.filter((l) => solvedIds.has(l.id)).length;
  badge.textContent = uiText[lang].solvedBadge(done, lvls.length);
}

function renderSidebarLevels() {
  const list = el("level-list");
  const t = uiText[lang];
  list.innerHTML = "";

  // Always show Free Sandbox first
  const sandboxBtn = document.createElement("button");
  sandboxBtn.type = "button";
  sandboxBtn.className = `level-item ${activeLevelId === "sandbox" ? "active" : ""}`;
  sandboxBtn.innerHTML = `<span class="level-item-title">${t.sandboxTitle}</span>`;
  sandboxBtn.addEventListener("click", () => selectLevel("sandbox"));
  list.appendChild(sandboxBtn);

  // Render guided levels for built-in datasets
  currentLevels().forEach((lvl) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `level-item ${activeLevelId === lvl.id ? "active" : ""}`;
    const isSolved = solvedIds.has(lvl.id);

    btn.innerHTML = `
      <div class="level-item-top">
        <span class="pill ${lvl.difficulty}">${lvl.difficulty}</span>
        ${isSolved ? `<span class="solved-tag">${t.solvedTag}</span>` : ""}
      </div>
      <span class="level-item-title">${lvl.title[lang]}</span>
    `;
    btn.addEventListener("click", () => selectLevel(lvl.id));
    list.appendChild(btn);
  });

  updateProgressBadge();
}

function selectLevel(levelId, clearEditor = true) {
  activeLevelId = levelId;
  renderSidebarLevels();
  updateChallengeCard(clearEditor);
}

function applyLanguage() {
  const t = uiText[lang];
  el("subtitle").textContent = t.subtitle;
  el("sidebar-btn-text").textContent = t.sidebarBtn;
  el("sidebar-title").textContent = t.sidebarTitle;
  el("tab-college").textContent = t.tabCollege;
  el("tab-pokemon").textContent = t.tabPokemon;
  el("tab-custom").textContent = t.tabCustom;
  el("upload-title").textContent = t.uploadTitle;
  el("upload-sub").textContent = t.uploadSub;
  el("upload-btn").textContent = t.uploadBtn;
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
  el("footer-license").textContent = t.footerLicense;
  el("lang-btn").textContent = t.toggleLabel;

  renderSidebarLevels();
  updateChallengeCard(false);
}

function updateChallengeCard(clearEditor = true) {
  const t = uiText[lang];
  const pill = el("difficulty-pill");

  if (dataset === "custom") {
    el("challenge-title").textContent = t.customTitle;
    el("challenge-prompt").textContent = t.customPrompt;
    el("hint-box").hidden = true;
    pill.hidden = true;
    return;
  }

  if (activeLevelId === "sandbox") {
    el("challenge-title").textContent = t.sandboxTitle;
    el("challenge-prompt").textContent = t.sandboxPrompt;
    el("hint-box").hidden = true;
    pill.hidden = true;
    return;
  }

  const lvl = currentLevels().find((item) => item.id === activeLevelId);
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
  if (!schema || schema.length === 0) {
    container.innerHTML = `<span class="micro-hint">No tables loaded yet.</span>`;
    return;
  }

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
  const selectedLevel =
    skipGrading || dataset === "custom" || activeLevelId === "sandbox" ? null : activeLevelId;

  const res = await fetch("/api/execute", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query,
      session_id: sessionId,
      dataset: dataset === "custom" ? "college" : dataset,
      level_id: selectedLevel
    })
  });

  const data = await res.json();

  // If the server restarted and lost the custom in-memory session, prompt to re-load the file
  if (dataset === "custom" && data.dataset !== "custom") {
    const banner = el("status-banner");
    banner.className = "banner error";
    banner.textContent = "Custom session expired (server restarted). Click 'Load Database' to re-import your .sql file.";
    banner.hidden = false;
    return;
  }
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
    renderSidebarLevels();
    showVictoryModal(selectedLevel);
  }
}
const on = (id, event, handler) => {
  const target = el(id);
  if (target) target.addEventListener(event, handler);
};

// Dataset Segmented Pills
document.querySelectorAll(".pill-tab").forEach((tab) => {
  tab.addEventListener("click", async () => {
    document.querySelectorAll(".pill-tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    dataset = tab.dataset.ds;
    activeLevelId = "sandbox";

    const uploadBar = el("upload-bar");
    if (uploadBar) uploadBar.hidden = dataset !== "custom";
    renderSidebarLevels();
    updateChallengeCard(true);

    if (dataset !== "custom") {
      sessionId = null;
      sessionStorage.removeItem("bac_a_sql_session");
      await resetDb();
    } else {
      renderSchema([]);
    }
  });
});

// Sidebar Toggle
on("sidebar-toggle", "click", () => {
  el("levels-sidebar")?.classList.toggle("collapsed");
});
on("sidebar-close", "click", () => {
  el("levels-sidebar")?.classList.add("collapsed");
});

on("upload-btn", "click", uploadSqlFile);
on("run-btn", "click", () => executeQuery());
on("reset-btn", "click", resetDb);

on("lang-btn", "click", () => {
  lang = lang === "en" ? "fr" : "en";
  applyLanguage();
});

on("keyword-chips", "click", (e) => {
  if (!e.target.classList.contains("chip")) return;
  const editor = el("sql-editor");
  const kw = e.target.dataset.kw;
  const start = editor.selectionStart;
  editor.value = editor.value.slice(0, start) + kw + editor.value.slice(editor.selectionEnd);
  editor.focus();
  editor.selectionStart = editor.selectionEnd = start + kw.length;
});

on("modal-stay-btn", "click", () => {
  el("victory-modal").hidden = true;
});

on("modal-next-btn", "click", () => {
  el("victory-modal").hidden = true;
  const lvls = currentLevels();
  const idx = lvls.findIndex((l) => l.id === activeLevelId);
  if (idx !== -1 && idx + 1 < lvls.length) {
    selectLevel(lvls[idx + 1].id, true);
  } else {
    selectLevel("sandbox", true);
  }
});

on("sql-editor", "keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    executeQuery();
  }
});

init();
async function uploadSqlFile() {
  const fileInput = el("sql-file-input");
  const banner = el("status-banner");
  if (!fileInput.files || fileInput.files.length === 0) {
    banner.className = "banner error";
    banner.textContent = "Please select a .sql file first.";
    banner.hidden = false;
    return;
  }

  const formData = new FormData();
  formData.append("file", fileInput.files[0]);
  if (sessionId) formData.append("session_id", sessionId);

  const res = await fetch("/api/upload-sql", {
    method: "POST",
    body: formData
  });

  const data = await res.json();
  if (!res.ok) {
    banner.className = "banner error";
    banner.textContent = data.detail || "Failed to import .sql file.";
    banner.hidden = false;
    return;
  }

  sessionId = data.session_id;
  sessionStorage.setItem("bac_a_sql_session", sessionId);
  renderSchema(data.schema);

  banner.className = "banner success";
  banner.textContent = data.message;
  banner.hidden = false;
  el("table-container").innerHTML = `
    <div class="empty-illustration">
      <p>${uiText[lang].emptyState}</p>
    </div>`;
  el("row-count").textContent = "";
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
  if (dataset === "custom") {
    await uploadSqlFile();
    return;
  }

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

// Dataset Segmented Pills
document.querySelectorAll(".pill-tab").forEach((tab) => {
  tab.addEventListener("click", async () => {
    document.querySelectorAll(".pill-tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    dataset = tab.dataset.ds;
    activeLevelId = "sandbox";

    el("upload-bar").hidden = dataset !== "custom";
    renderSidebarLevels();
    updateChallengeCard(true);

    if (dataset !== "custom") {
      sessionId = null;
      sessionStorage.removeItem("bac_a_sql_session");
      await resetDb();
    } else {
      renderSchema([]);
    }
  });
});

// Sidebar Toggle
el("sidebar-toggle").addEventListener("click", () => {
  el("levels-sidebar").classList.toggle("collapsed");
});
el("sidebar-close").addEventListener("click", () => {
  el("levels-sidebar").classList.add("collapsed");
});

el("upload-btn").addEventListener("click", uploadSqlFile);
el("run-btn").addEventListener("click", () => executeQuery());
el("reset-btn").addEventListener("click", resetDb);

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
  const idx = lvls.findIndex((l) => l.id === activeLevelId);
  if (idx !== -1 && idx + 1 < lvls.length) {
    selectLevel(lvls[idx + 1].id, true);
  } else {
    selectLevel("sandbox", true);
  }
});

el("sql-editor").addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    executeQuery();
  }
});

init();