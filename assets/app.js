const DATA = window.BWB_DATA;
const terms = DATA.terms;
const prompts = DATA.prompts;
const catMap = new Map(DATA.categories.map((c) => [c.id, c]));
const termMap = new Map(terms.map((t) => [t.id, t]));

const state = { query: "", cat: "all", suggestIndex: -1 };

const catIcons = {
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  handshake: '<path d="m11 17 2 2a1 1 0 0 0 1.5 0l3-3"/><path d="m3 12 4-4 4 4 2-2 4 4"/><path d="M7 8 4.5 5.5"/>',
  palette: '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1.2"/><circle cx="12" cy="8" r="1.2"/><circle cx="16" cy="10" r="1.2"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18"/>',
  scale: '<path d="M12 4v16"/><path d="M7 20h10"/><path d="m5 8 7-3 7 3"/><path d="M5 8 3 13h4z"/><path d="m19 8-2 5h4z"/>',
  chart: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M3 20h18"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15 9-2 5-4 1 2-5z"/>',
  shield: '<path d="M12 3 5 6v5c0 4 3 7 7 9 4-2 7-5 7-9V6z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
  pen: '<path d="M15 4 20 9 8 21H3v-5z"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M19 19H6a2 2 0 0 0-2 2"/>',
  sparkles: '<path d="M12 3l1.8 4.7L18.5 9.5 13.8 11.3 12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  code: '<path d="m8 8-4 4 4 4"/><path d="m16 8 4 4-4 4"/><path d="m13 5-2 14"/>'
};
function icon(name) { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${catIcons[name] || catIcons.compass}</svg>`; }

function escapeHtml(v) {
  return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
function norm(v) { return String(v || "").toLowerCase().replace(/\s+/g, ""); }

function haystack(t) {
  return norm([t.term, t.reading, t.aka, t.meaning, t.example, (t.tags || []).join(""), (t.related || []).map((id) => termMap.get(id)?.term || "").join("")].join(""));
}

function getFiltered() {
  const q = norm(state.query);
  return terms.filter((t) =>
    (state.cat === "all" || t.cat === state.cat) &&
    (!q || haystack(t).includes(q))
  );
}

/* ===== Category chips ===== */
function renderCatChips() {
  document.querySelector("#catChips").innerHTML = DATA.categories.map((c) =>
    `<button class="cat-chip" data-filter-cat="${c.id}" style="--c:${c.color}">
       <span class="dot" style="background:${c.color}"></span>${escapeHtml(c.label)}
     </button>`
  ).join("");
  document.querySelector('[data-filter-cat="all"]').style.setProperty("--c", "var(--brand)");
}
function setActiveCat(cat) {
  document.querySelectorAll("[data-filter-cat]").forEach((b) => {
    const on = b.dataset.filterCat === cat;
    b.classList.toggle("active", on);
    b.style.background = on ? (b.style.getPropertyValue("--c") || "var(--brand)") : "";
  });
}

/* ===== Cards ===== */
function renderCards() {
  const filtered = getFiltered().sort((a, b) => a.reading.localeCompare(b.reading, "ja"));
  const grid = document.querySelector("#termGrid");
  document.querySelector("#resultCount").textContent = filtered.length;
  document.querySelector("#emptyState").hidden = filtered.length !== 0;
  grid.innerHTML = filtered.map((t) => {
    const c = catMap.get(t.cat) || {};
    return `<button class="term-card" data-term-id="${t.id}" type="button" style="--cat-color:${c.color}">
      <span class="term-card-top">
        <span><strong class="term-name">${escapeHtml(t.term)}</strong><span class="term-reading">${escapeHtml(t.aka || t.reading)}</span></span>
        <span class="cat-tag" style="background:${c.bg};color:${c.color}">${escapeHtml(c.label)}</span>
      </span>
      <span class="term-meaning">${escapeHtml(t.meaning)}</span>
      <span class="term-badges">
        ${t.formula ? '<span class="mini-badge formula">計算式あり</span>' : ""}
        <span class="mini-badge ai">AIプロンプト</span>
        ${(t.tags || []).slice(0, 2).map((tg) => `<span class="mini-badge">${escapeHtml(tg)}</span>`).join("")}
      </span>
    </button>`;
  }).join("");
}

/* ===== Term modal ===== */
function openTerm(id) {
  const t = termMap.get(id);
  if (!t) return;
  const c = catMap.get(t.cat) || {};
  const related = (t.related || []).map((rid) => termMap.get(rid)).filter(Boolean);
  document.querySelector("#dialogContent").innerHTML = `
    <div class="dialog-title">
      <span class="cat-tag" style="background:${c.bg};color:${c.color}">${icon(c.icon)} ${escapeHtml(c.label)}</span>
      <h2>${escapeHtml(t.term)}</h2>
      <p class="term-reading">${escapeHtml(t.reading)}</p>
      ${t.aka ? `<p class="dialog-aka">${escapeHtml(t.aka)}</p>` : ""}
    </div>
    <div class="detail-block">
      <h3>${icon("book")} 意味</h3>
      <p>${escapeHtml(t.meaning)}</p>
    </div>
    ${t.formula ? `<div class="detail-block"><h3>${icon("chart")} 計算式</h3><div class="formula-box">${escapeHtml(t.formula)}</div></div>` : ""}
    <div class="detail-block">
      <h3>${icon("list")} 使う場面・例</h3>
      <p>${escapeHtml(t.example)}</p>
    </div>
    <div class="detail-block">
      <h3>${icon("pen")} AIへの使い方プロンプト</h3>
      <div class="prompt-box"><button class="copy-btn" type="button" data-copy>コピー</button>${escapeHtml(t.prompt)}</div>
    </div>
    ${related.length ? `<div class="detail-block"><h3>${icon("compass")} 関連する言葉</h3><div class="related-row">${related.map((r) => `<button class="related-pill" type="button" data-related="${r.id}">${escapeHtml(r.term)}</button>`).join("")}</div></div>` : ""}
    <p class="source-note">${escapeHtml(DATA.config.referenceNote)}</p>
  `;
  const dialog = document.querySelector("#termDialog");
  dialog.querySelectorAll("[data-related]").forEach((b) => b.addEventListener("click", () => { dialog.close(); openTerm(b.dataset.related); }));
  bindCopy(dialog, () => t.prompt);
  if (typeof dialog.showModal === "function") dialog.showModal();
}
window.openTerm = openTerm;

function bindCopy(scope, getText) {
  const btn = scope.querySelector("[data-copy]");
  if (!btn) return;
  btn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(getText()); } catch (e) {}
    btn.textContent = "コピーしました ✓"; btn.classList.add("done");
    setTimeout(() => { btn.textContent = "コピー"; btn.classList.remove("done"); }, 1600);
  });
}

/* ===== Search suggestions ===== */
function renderSuggest() {
  const box = document.querySelector("#searchSuggest");
  const q = norm(state.query);
  if (!q) { box.hidden = true; box.innerHTML = ""; return; }
  const scored = terms
    .map((t) => {
      const term = norm(t.term), reading = norm(t.reading), aka = norm(t.aka);
      let score = 0;
      if (term.startsWith(q) || reading.startsWith(q)) score = 4;
      else if (term.includes(q) || reading.includes(q) || aka.includes(q)) score = 3;
      else if (norm(t.meaning).includes(q)) score = 2;
      else if ((t.tags || []).some((tg) => norm(tg).includes(q))) score = 1;
      return { t, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.t.reading.localeCompare(b.t.reading, "ja"))
    .slice(0, 8);
  if (!scored.length) { box.hidden = true; return; }
  state.suggestIndex = -1;
  box.innerHTML = scored.map(({ t }) => {
    const c = catMap.get(t.cat) || {};
    return `<button class="suggest-item" type="button" data-term-id="${t.id}">
      <strong>${escapeHtml(t.term)}</strong><span class="s-reading">${escapeHtml(t.aka || t.reading)}</span>
      <span class="s-cat" style="background:${c.bg};color:${c.color}">${escapeHtml(c.label)}</span>
    </button>`;
  }).join("");
  box.hidden = false;
}
function moveSuggest(dir) {
  const items = [...document.querySelectorAll("#searchSuggest .suggest-item")];
  if (!items.length) return;
  state.suggestIndex = (state.suggestIndex + dir + items.length) % items.length;
  items.forEach((it, i) => it.classList.toggle("active", i === state.suggestIndex));
  items[state.suggestIndex].scrollIntoView({ block: "nearest" });
}
function hideSuggest() { const b = document.querySelector("#searchSuggest"); b.hidden = true; state.suggestIndex = -1; }

/* ===== Prompts ===== */
function renderPrompts() {
  document.querySelector("#promptGrid").innerHTML = prompts.map((p) =>
    `<button class="prompt-card" type="button" data-prompt-id="${p.id}">
      <span class="p-cat">${escapeHtml(p.cat)}</span>
      <h3>${escapeHtml(p.title)}</h3>
      <p class="p-purpose">${escapeHtml(p.purpose)}</p>
      <span class="p-open">プロンプトを見る →</span>
    </button>`).join("");
  const note = "プロンプトは生成AI活用の出発点です。出力は必ず一次情報で確認してください。";
  document.querySelector("#promptNote").textContent = note;
  document.querySelector("#footerNote").textContent = "意味・例・プロンプトは実務の土台づくり用です。最終判断は一次情報と専門家の確認を。";
}
function openPrompt(id) {
  const p = prompts.find((x) => x.id === id);
  if (!p) return;
  document.querySelector("#promptDialogContent").innerHTML = `
    <div class="dialog-title">
      <span class="cat-tag" style="background:var(--brand-soft);color:var(--brand)">${escapeHtml(p.cat)}</span>
      <h2>${escapeHtml(p.title)}</h2>
    </div>
    <div class="detail-block"><h3>${icon("compass")} 使いどころ</h3><p>${escapeHtml(p.purpose)}</p></div>
    <div class="detail-block"><h3>${icon("pen")} プロンプト</h3>
      <div class="prompt-box"><button class="copy-btn" type="button" data-copy>コピー</button>${escapeHtml(p.prompt)}</div>
    </div>
    ${p.tip ? `<div class="detail-block"><h3>${icon("shield")} コツ・注意</h3><p>${escapeHtml(p.tip)}</p></div>` : ""}
  `;
  const dialog = document.querySelector("#promptDialog");
  bindCopy(dialog, () => p.prompt);
  if (typeof dialog.showModal === "function") dialog.showModal();
}

/* ===== View switching ===== */
function switchView(view) {
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.view === view));
  document.querySelectorAll("[data-view-panel]").forEach((p) => {
    const on = p.dataset.viewPanel === view;
    p.hidden = !on; p.classList.toggle("active", on);
  });
  if (view === "mindmap" && window.renderMindmap) window.renderMindmap();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ===== Events ===== */
function bind() {
  document.body.addEventListener("click", (e) => {
    const tab = e.target.closest(".tab");
    if (tab) { switchView(tab.dataset.view); return; }
    const catBtn = e.target.closest("[data-filter-cat]");
    if (catBtn) { state.cat = catBtn.dataset.filterCat; setActiveCat(state.cat); renderCards(); return; }
    const card = e.target.closest(".term-card");
    if (card) { openTerm(card.dataset.termId); return; }
    const sugg = e.target.closest(".suggest-item");
    if (sugg) { hideSuggest(); openTerm(sugg.dataset.termId); return; }
    const pcard = e.target.closest(".prompt-card");
    if (pcard) { openPrompt(pcard.dataset.promptId); return; }
    if (!e.target.closest(".search-inner")) hideSuggest();
  });

  const input = document.querySelector("#searchInput");
  input.addEventListener("input", (e) => { state.query = e.target.value; renderCards(); renderSuggest(); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); moveSuggest(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); moveSuggest(-1); }
    else if (e.key === "Enter") {
      const items = [...document.querySelectorAll("#searchSuggest .suggest-item")];
      if (state.suggestIndex >= 0 && items[state.suggestIndex]) { hideSuggest(); openTerm(items[state.suggestIndex].dataset.termId); }
    } else if (e.key === "Escape") hideSuggest();
  });
  input.addEventListener("focus", () => { if (state.query) renderSuggest(); });

  document.querySelector("#resetFilters").addEventListener("click", () => {
    state.query = ""; state.cat = "all"; input.value = "";
    setActiveCat("all"); hideSuggest(); renderCards();
  });
  document.querySelector("#closeDialog").addEventListener("click", () => document.querySelector("#termDialog").close());
  document.querySelector("#closePromptDialog").addEventListener("click", () => document.querySelector("#promptDialog").close());
}

function setEdition() {
  document.querySelectorAll("[data-edition-label]").forEach((el) => { el.textContent = DATA.config.editionLabel; });
  document.title = `${DATA.config.title}｜意味とAIプロンプトで引く実務用語集`;
}

function init() {
  setEdition();
  renderCatChips();
  setActiveCat("all");
  renderCards();
  renderPrompts();
  bind();
}
init();
