(() => {
  const DATA = window.BWB_DATA;
  const catMap = new Map(DATA.categories.map((c) => [c.id, c]));
  let activeRoot = DATA.categories[0].id;
  let built = false;

  function esc(v) {
    return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function shortLabel(term) {
    let s = term.split(/[ (（]/)[0];
    if (s.length > 11) s = s.slice(0, 10) + "…";
    return s;
  }

  function renderRoots() {
    const wrap = document.querySelector("#mindmapRoots");
    wrap.innerHTML = DATA.categories.map((c) =>
      `<button class="root-chip" type="button" data-root="${c.id}" style="--c:${c.color}">${esc(c.label)}</button>`
    ).join("");
    wrap.querySelectorAll(".root-chip").forEach((b) => {
      b.addEventListener("click", () => { activeRoot = b.dataset.root; draw(); });
    });
  }
  function setActiveRoot() {
    document.querySelectorAll(".root-chip").forEach((b) => {
      const on = b.dataset.root === activeRoot;
      b.classList.toggle("active", on);
      b.style.background = on ? b.style.getPropertyValue("--c") : "";
    });
  }

  function draw() {
    setActiveRoot();
    const cat = catMap.get(activeRoot);
    const terms = DATA.terms.filter((t) => t.cat === activeRoot);

    // group by primary tag so same-theme terms sit next to each other
    const groups = new Map();
    terms.forEach((t) => {
      const key = (t.tags && t.tags[0]) || "その他";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(t);
    });
    const ordered = [];
    const themeOf = new Map();
    for (const [theme, list] of groups) list.forEach((t) => { ordered.push(t); themeOf.set(t.id, theme); });

    const N = ordered.length || 1;
    const R2 = Math.max(250, N * 17);
    const R1 = R2 * 0.52;
    const pad = 130;
    const size = (R2 + pad) * 2;
    const cx = size / 2, cy = size / 2;
    const start = -Math.PI / 2;

    const pos = ordered.map((t, i) => {
      const a = start + (i * 2 * Math.PI) / N;
      return { t, a, x: cx + R2 * Math.cos(a), y: cy + R2 * Math.sin(a) };
    });

    // theme nodes at mean angle of their terms
    const themeAngles = new Map();
    for (const [theme] of groups) {
      const arr = pos.filter((p) => themeOf.get(p.t.id) === theme);
      const mx = arr.reduce((s, p) => s + Math.cos(p.a), 0) / arr.length;
      const my = arr.reduce((s, p) => s + Math.sin(p.a), 0) / arr.length;
      themeAngles.set(theme, Math.atan2(my, mx));
    }

    let links = "", nodes = "";

    // links: center -> theme, theme -> term
    for (const [theme, ang] of themeAngles) {
      const tx = cx + R1 * Math.cos(ang), ty = cy + R1 * Math.sin(ang);
      links += `<path class="mm-link" d="M${cx},${cy} Q${(cx + tx) / 2},${(cy + ty) / 2} ${tx},${ty}" stroke="${cat.color}" stroke-width="2.2" opacity=".35"/>`;
    }
    pos.forEach((p) => {
      const ang = themeAngles.get(themeOf.get(p.t.id));
      const tx = cx + R1 * Math.cos(ang), ty = cy + R1 * Math.sin(ang);
      links += `<path class="mm-link" d="M${tx},${ty} Q${(tx + p.x) / 2},${(ty + p.y) / 2} ${p.x},${p.y}" stroke="${cat.color}" stroke-width="1.6" opacity=".28"/>`;
    });

    // theme bubbles
    for (const [theme, ang] of themeAngles) {
      const tx = cx + R1 * Math.cos(ang), ty = cy + R1 * Math.sin(ang);
      const w = theme.length * 15 + 22, h = 30;
      nodes += `<g class="mm-node mm-theme">
        <rect class="mm-bubble" x="${tx - w / 2}" y="${ty - h / 2}" width="${w}" height="${h}" rx="15" fill="${cat.color}"/>
        <text x="${tx}" y="${ty + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">${esc(theme)}</text>
      </g>`;
    }

    // term bubbles (clickable)
    pos.forEach((p) => {
      const label = shortLabel(p.t.term);
      const w = label.length * 14.5 + 26, h = 32;
      nodes += `<g class="mm-node is-term" data-term-id="${p.t.id}" role="button" tabindex="0">
        <title>${esc(p.t.term)} — ${esc(p.t.meaning)}</title>
        <rect class="mm-bubble" x="${p.x - w / 2}" y="${p.y - h / 2}" width="${w}" height="${h}" rx="16" fill="${cat.bg}" stroke="${cat.color}" stroke-width="1.6"/>
        <text x="${p.x}" y="${p.y + 5}" text-anchor="middle" font-size="13.5" font-weight="700" fill="${cat.color}">${esc(label)}</text>
      </g>`;
    });

    // center
    nodes += `<g class="mm-node mm-center">
      <circle cx="${cx}" cy="${cy}" r="58" fill="${cat.color}"/>
      <circle cx="${cx}" cy="${cy}" r="58" fill="none" stroke="#fff" stroke-width="3" opacity=".55"/>
      <text x="${cx}" y="${cy + 6}" text-anchor="middle" font-size="18" fill="#fff">${esc(cat.label)}</text>
    </g>`;

    const svg = document.querySelector("#mindmapSvg");
    svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
    svg.style.width = size + "px";
    svg.style.height = size + "px";
    svg.innerHTML = links + nodes;

    svg.querySelectorAll(".is-term").forEach((g) => {
      const open = () => window.openTerm && window.openTerm(g.dataset.termId);
      g.addEventListener("click", open);
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    });

    // center the scroll on the diagram
    const scroll = document.querySelector("#mindmapScroll");
    if (scroll) {
      scroll.scrollLeft = (size - scroll.clientWidth) / 2;
      scroll.scrollTop = (size - scroll.clientHeight) / 2;
    }
  }

  window.renderMindmap = function () {
    if (!built) { renderRoots(); built = true; }
    draw();
  };
})();
