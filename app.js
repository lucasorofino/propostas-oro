// ============================================================================
// ORO STUDIO — Calculadora de Orçamento + Gerador de Proposta Comercial (PDF)
// ============================================================================

// Hash SHA-256 da senha padrão ("oro2026"). Para alterar, gere um novo SHA-256 e substitua abaixo.
const PASS_HASH = "337db35ab9be553c2b95add3d3cd4786da3cd8ea6c68f6f01e4a9bab275a3332";
const AUTH_KEY = "oro_studio_auth_v1";

// Catálogo fiel à planilha ORO Studio (m = Meia diária 4h, i = Diária inteira 8h, null = bloqueado em vermelho)
const INITIAL_PRE = [
  { nome: "Roteiro / Direção criativa", qtd: 0, tipo: "i", m: 500, i: 800, custom: false },
  { nome: "Reunião de alinhamento / Visita técnica", qtd: 0, tipo: "m", m: 300, i: 500, custom: false },
];

const INITIAL_PROD = [
  { nome: "Fotógrafo", qtd: 0, tipo: "i", m: 800, i: 1000, campo: true },
  { nome: "Fotógrafo Polaroid 70 Fotos 2 horas", qtd: 0, tipo: "m", m: 1150, i: null, campo: true },
  { nome: "Fotógrafo Polaroid 120 Fotos 3 horas", qtd: 0, tipo: "m", m: 1700, i: null, campo: true },
  { nome: "Fotógrafo Polaroid 160 Fotos 4 horas", qtd: 0, tipo: "m", m: 2250, i: null, campo: true },
  { nome: "Filmmaker", qtd: 0, tipo: "i", m: 800, i: 1000, campo: true },
  { nome: "Storymaker", qtd: 0, tipo: "i", m: 500, i: 700, campo: true },
  { nome: "Drone", qtd: 0, tipo: "m", m: 800, i: null, campo: true },
  { nome: "Editor em tempo real", qtd: 0, tipo: "i", m: 800, i: 800, campo: true },
  { nome: "Logger", qtd: 0, tipo: "i", m: 400, i: 500, campo: true },
  { nome: "Profissional de Live", qtd: 0, tipo: "i", m: 400, i: 500, campo: true },
  { nome: "Profissional de áudio", qtd: 0, tipo: "i", m: 400, i: 500, campo: true },
  { nome: "Banlek (Fotos em tempo real)", qtd: 0, tipo: "i", m: null, i: 800, campo: true },
  { nome: "Assistente", qtd: 0, tipo: "m", m: 300, i: 500, campo: true },
  { nome: "Captação 360° Insta360", qtd: 0, tipo: "i", m: 800, i: 1000, campo: true },
  { nome: "Captação 360° PRO", qtd: 0, tipo: "i", m: null, i: 8000, campo: true },
  { nome: "Gestor de campo", qtd: 0, tipo: "i", m: null, i: 1000, campo: true },
];

const INITIAL_EQUIP = [];

const INITIAL_POS = [
  { nome: "Editor de fotos", qtd: 0, tipo: "i", m: 400, i: 400 },
  { nome: "Banco de imagens/efeitos básicos", qtd: 0, tipo: "i", m: 200, i: 400 },
  { nome: "Aftermovie/edição diária/10 reels", qtd: 0, tipo: "i", m: 500, i: 600 },
  { nome: "Entrega rápida", qtd: 0, tipo: "i", m: null, i: 800 },
  { nome: "Edição de vídeo-aula / 10 reels", qtd: 0, tipo: "i", m: null, i: 600 },
  { nome: "Legenda", qtd: 0, tipo: "i", m: null, i: 500 },
  { nome: "Legenda LSE", qtd: 0, tipo: "i", m: null, i: 700 },
  { nome: "Libras", qtd: 0, tipo: "i", m: null, i: 700 },
  { nome: "Dublagem/Locução", qtd: 0, tipo: "i", m: null, i: 750 },
  { nome: "Criação de tour virtual 360°", qtd: 0, tipo: "i", m: null, i: 1500 },
  { nome: "Criação de vídeo 360° 1 minuto", qtd: 0, tipo: "i", m: 3000, i: 4000 },
  { nome: "VFX", qtd: 0, tipo: "i", m: null, i: 2000 },
];

let state = {
  pre: structuredClone(INITIAL_PRE),
  prod: structuredClone(INITIAL_PROD),
  equip: structuredClone(INITIAL_EQUIP),
  pos: structuredClone(INITIAL_POS),
  ultimoFinalComImp: 0,
};

const fmtBRL = (v) =>
  Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// ---------------- AUTH GATE ----------------
async function initAuth() {
  const gate = document.getElementById("login-gate");
  const root = document.getElementById("app-root");
  if (sessionStorage.getItem(AUTH_KEY) === PASS_HASH) {
    gate.classList.add("hidden");
    root.classList.remove("hidden");
    return;
  }
  document.getElementById("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const val = document.getElementById("login-pass").value;
    const h = await sha256Hex(val);
    if (h === PASS_HASH) {
      sessionStorage.setItem(AUTH_KEY, h);
      gate.classList.add("hidden");
      root.classList.remove("hidden");
    } else {
      document.getElementById("login-err").textContent = "Senha incorreta. Tente novamente.";
    }
  });
}

// ---------------- RENDER TABELAS ----------------
function renderPre() {
  const tb = document.getElementById("tbody-pre");
  tb.innerHTML = "";
  state.pre.forEach((item, idx) => {
    const unit = item.tipo === "m" ? item.m ?? 0 : item.i ?? 0;
    const sub = (Number(item.qtd) || 0) * (Number(unit) || 0);
    const tr = document.createElement("tr");
    if (item.qtd > 0) tr.className = "row-active";
    tr.innerHTML = `
      <td><input type="text" value="${escapeHtml(item.nome)}" data-sec="pre" data-idx="${idx}" data-field="nome" /></td>
      <td><input type="number" min="0" value="${item.qtd}" data-sec="pre" data-idx="${idx}" data-field="qtd" /></td>
      <td>
        <select data-sec="pre" data-idx="${idx}" data-field="tipo">
          <option value="m" ${item.tipo === "m" ? "selected" : ""}>m (Meia / Fixo)</option>
          <option value="i" ${item.tipo === "i" ? "selected" : ""}>i (Inteira)</option>
        </select>
      </td>
      <td class="num"><input type="number" step="0.01" min="0" value="${unit}" data-sec="pre" data-idx="${idx}" data-field="unit_val" style="text-align:right;" /></td>
      <td class="num"><strong>${fmtBRL(sub)}</strong></td>
      <td><button type="button" class="del-btn" data-del="pre" data-idx="${idx}" title="Remover">×</button></td>
    `;
    tb.appendChild(tr);
  });
}

function renderMatrixSection(secName, tbodyId) {
  const tb = document.getElementById(tbodyId);
  tb.innerHTML = "";
  state[secName].forEach((item, idx) => {
    const hasM = item.m !== null && item.m !== undefined;
    const hasI = item.i !== null && item.i !== undefined;
    if (item.tipo === "m" && !hasM && hasI) item.tipo = "i";
    if (item.tipo === "i" && !hasI && hasM) item.tipo = "m";

    const unit = item.tipo === "m" ? (hasM ? item.m : 0) : hasI ? item.i : 0;
    const sub = (Number(item.qtd) || 0) * (Number(unit) || 0);

    const tr = document.createElement("tr");
    if (item.qtd > 0) tr.className = "row-active";

    const nomeCell = item.custom
      ? `<input type="text" value="${escapeHtml(item.nome)}" data-sec="${secName}" data-idx="${idx}" data-field="nome" />`
      : `<span>${escapeHtml(item.nome)}</span>`;

    const mCell = hasM
      ? `<input type="number" step="1" min="0" value="${item.m}" data-sec="${secName}" data-idx="${idx}" data-field="m" style="text-align:right;" />`
      : `<div class="unavail">Indisponível</div>`;

    const iCell = hasI
      ? `<input type="number" step="1" min="0" value="${item.i}" data-sec="${secName}" data-idx="${idx}" data-field="i" style="text-align:right;" />`
      : `<div class="unavail">Indisponível</div>`;

    tr.innerHTML = `
      <td>${nomeCell}</td>
      <td><input type="number" min="0" value="${item.qtd}" data-sec="${secName}" data-idx="${idx}" data-field="qtd" /></td>
      <td>
        <select data-sec="${secName}" data-idx="${idx}" data-field="tipo">
          <option value="m" ${item.tipo === "m" ? "selected" : ""} ${!hasM ? "disabled" : ""}>m (4h)</option>
          <option value="i" ${item.tipo === "i" ? "selected" : ""} ${!hasI ? "disabled" : ""}>i (8h)</option>
        </select>
      </td>
      <td>${mCell}</td>
      <td>${iCell}</td>
      <td class="num"><strong>${fmtBRL(sub)}</strong></td>
      <td>${item.custom ? `<button type="button" class="del-btn" data-del="${secName}" data-idx="${idx}" title="Remover">×</button>` : ""}</td>
    `;
    tb.appendChild(tr);
  });
}

function renderEquip() {
  const tb = document.getElementById("tbody-equip");
  tb.innerHTML = "";
  if (state.equip.length === 0) {
    tb.innerHTML = `<tr><td colspan="5" style="color:var(--muted);font-size:12px;padding:10px 6px;">Nenhum equipamento alugado adicionado. Clique em "+ Adicionar equipamento" se precisar.</td></tr>`;
    return;
  }
  state.equip.forEach((item, idx) => {
    const sub = (Number(item.qtd) || 0) * (Number(item.valor) || 0);
    const tr = document.createElement("tr");
    if (item.qtd > 0) tr.className = "row-active";
    tr.innerHTML = `
      <td><input type="text" value="${escapeHtml(item.nome)}" data-sec="equip" data-idx="${idx}" data-field="nome" /></td>
      <td><input type="number" min="0" value="${item.qtd}" data-sec="equip" data-idx="${idx}" data-field="qtd" /></td>
      <td class="num"><input type="number" step="0.01" min="0" value="${item.valor}" data-sec="equip" data-idx="${idx}" data-field="valor" style="text-align:right;" /></td>
      <td class="num"><strong>${fmtBRL(sub)}</strong></td>
      <td><button type="button" class="del-btn" data-del="equip" data-idx="${idx}" title="Remover">×</button></td>
    `;
    tb.appendChild(tr);
  });
}

function recalcAll() {
  let somaPre = 0;
  state.pre.forEach((it) => {
    const u = it.tipo === "m" ? it.m ?? 0 : it.i ?? 0;
    somaPre += (Number(it.qtd) || 0) * (Number(u) || 0);
  });

  let somaProd = 0;
  let pessoasM = 0;
  let pessoasI = 0;
  state.prod.forEach((it) => {
    const q = Number(it.qtd) || 0;
    const u = it.tipo === "m" ? it.m ?? 0 : it.i ?? 0;
    somaProd += q * (Number(u) || 0);
    if (q > 0 && it.campo !== false) {
      if (it.tipo === "m") pessoasM += q;
      else pessoasI += q;
    }
  });

  document.getElementById("alim-m-auto").textContent = `Auto: ${pessoasM} pessoa(s)`;
  document.getElementById("alim-i-auto").textContent = `Auto: ${pessoasI} pessoa(s)`;

  const syncAlim = document.getElementById("alim-auto-sync").checked;
  const alimMInput = document.getElementById("alim-m-qtd");
  const alimIInput = document.getElementById("alim-i-qtd");
  if (syncAlim) {
    alimMInput.value = pessoasM;
    alimIInput.value = pessoasI;
  }
  const alimTotal = (Number(alimMInput.value) || 0) * 70 + (Number(alimIInput.value) || 0) * 120;
  document.getElementById("alim-total-display").value = fmtBRL(alimTotal);

  const logistica = Number(document.getElementById("logistica-val").value) || 0;

  let somaEquip = 0;
  state.equip.forEach((it) => {
    somaEquip += (Number(it.qtd) || 0) * (Number(it.valor) || 0);
  });

  let somaPos = 0;
  state.pos.forEach((it) => {
    const u = it.tipo === "m" ? it.m ?? 0 : it.i ?? 0;
    somaPos += (Number(it.qtd) || 0) * (Number(u) || 0);
  });

  const custoOp = somaPre + somaProd + logistica + alimTotal + somaEquip + somaPos;
  const margemPct = Number(document.getElementById("margem-pct").value) || 0;
  const impostoPct = Number(document.getElementById("imposto-pct").value) || 0;

  const valorSemImp = custoOp * (1 + margemPct / 100);
  const valorComImp = valorSemImp * (1 + impostoPct / 100);
  const lucro = valorSemImp - custoOp;

  state.ultimoFinalComImp = Math.round(valorComImp * 100) / 100;

  document.getElementById("out-custo").textContent = fmtBRL(custoOp);
  document.getElementById("out-sem-imp").textContent = fmtBRL(valorSemImp);
  document.getElementById("out-com-imp").textContent = fmtBRL(valorComImp);
  document.getElementById("out-lucro").textContent = fmtBRL(lucro);
  document.getElementById("summary-total-badge").textContent = `Final c/ ME: ${fmtBRL(valorComImp)}`;

  const pCaixa = Number(document.getElementById("pct-caixa").value) || 0;
  const pMkt = Number(document.getElementById("pct-mkt").value) || 0;
  const pRes = Number(document.getElementById("pct-reserva").value) || 0;
  const pPro = Number(document.getElementById("pct-prolabore").value) || 0;

  document.getElementById("out-caixa").textContent = fmtBRL((lucro * pCaixa) / 100);
  document.getElementById("out-mkt").textContent = fmtBRL((lucro * pMkt) / 100);
  document.getElementById("out-reserva").textContent = fmtBRL((lucro * pRes) / 100);
  document.getElementById("out-prolabore").textContent = fmtBRL((lucro * pPro) / 100);
  document.getElementById("pct-soma-hint").textContent = `Soma das divisões: ${pCaixa + pMkt + pRes + pPro}%`;
}

function renderAllTables() {
  renderPre();
  renderMatrixSection("prod", "tbody-prod");
  renderEquip();
  renderMatrixSection("pos", "tbody-pos");
  recalcAll();
}

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ---------------- EVENTOS DA CALCULADORA ----------------
function bindCalculatorEvents() {
  document.querySelector(".calc-body").addEventListener("input", (e) => {
    const t = e.target;
    if (t.dataset.sec) {
      const sec = t.dataset.sec;
      const idx = Number(t.dataset.idx);
      const field = t.dataset.field;
      const item = state[sec][idx];
      if (!item) return;

      if (field === "nome") item.nome = t.value;
      else if (field === "qtd") item.qtd = Math.max(0, Number(t.value) || 0);
      else if (field === "tipo") item.tipo = t.value;
      else if (field === "unit_val") {
        if (item.tipo === "m") item.m = Number(t.value) || 0;
        else item.i = Number(t.value) || 0;
      } else if (field === "m" || field === "i" || field === "valor") {
        item[field] = Number(t.value) || 0;
      }

      // Atualiza apenas subtotal da linha sem destruir o foco do input
      const row = t.closest("tr");
      if (row) {
        row.classList.toggle("row-active", (Number(item.qtd) || 0) > 0);
        const unit =
          sec === "equip"
            ? Number(item.valor) || 0
            : item.tipo === "m"
            ? Number(item.m) || 0
            : Number(item.i) || 0;
        const sub = (Number(item.qtd) || 0) * unit;
        const strong = row.querySelector("td:nth-last-child(2) strong");
        if (strong) strong.textContent = fmtBRL(sub);
      }
      recalcAll();
    } else if (
      ["logistica-val", "alim-m-qtd", "alim-i-qtd", "margem-pct", "imposto-pct", "pct-caixa", "pct-mkt", "pct-reserva", "pct-prolabore"].includes(t.id)
    ) {
      if (t.id === "alim-m-qtd" || t.id === "alim-i-qtd") {
        document.getElementById("alim-auto-sync").checked = false;
      }
      recalcAll();
    }
  });

  document.querySelector(".calc-body").addEventListener("change", (e) => {
    const t = e.target;
    if (t.id === "alim-auto-sync") recalcAll();
    if (t.tagName === "SELECT" && t.dataset.sec) {
      renderAllTables();
    }
  });

  document.querySelector(".calc-body").addEventListener("click", (e) => {
    const del = e.target.closest("[data-del]");
    if (del) {
      const sec = del.dataset.del;
      const idx = Number(del.dataset.idx);
      state[sec].splice(idx, 1);
      renderAllTables();
    }
  });

  document.getElementById("add-pre").addEventListener("click", () => {
    state.pre.push({ nome: "Novo item de pré-produção", qtd: 1, tipo: "m", m: 0, i: 0, custom: true });
    renderAllTables();
  });
  document.getElementById("add-prod").addEventListener("click", () => {
    state.prod.push({ nome: "Novo profissional / serviço", qtd: 1, tipo: "i", m: 0, i: 0, campo: true, custom: true });
    renderAllTables();
  });
  document.getElementById("add-equip").addEventListener("click", () => {
    state.equip.push({ nome: "Equipamento alugado", qtd: 1, valor: 0 });
    renderAllTables();
  });
  document.getElementById("add-pos").addEventListener("click", () => {
    state.pos.push({ nome: "Novo item de pós-produção", qtd: 1, tipo: "i", m: 0, i: 0, custom: true });
    renderAllTables();
  });

  document.getElementById("btn-usar-valor").addEventListener("click", () => {
    if (state.ultimoFinalComImp <= 0) return;
    document.getElementById("valor_liquido").value = state.ultimoFinalComImp.toFixed(2);
    atualizarSimuladorNubank();
    document.getElementById("valor_liquido").scrollIntoView({ behavior: "smooth", block: "center" });
  });

  document.getElementById("btn-aplicar-equipe").addEventListener("click", () => {
    const prodAtivos = state.prod.filter((p) => Number(p.qtd) > 0);
    const posAtivos = state.pos.filter((p) => Number(p.qtd) > 0);
    if (prodAtivos.length > 0) {
      const listaEquipe = prodAtivos.map((p) => `${p.qtd} ${p.nome} (${p.tipo === "m" ? "4h" : "8h"})`);
      document.getElementById("equipe").value = listaEquipe.join("\n");
      const resumoProd = prodAtivos.map((p) => `${p.qtd} ${p.nome}`).join(", ");
      const resumoPos = posAtivos.length ? posAtivos.map((p) => `${p.qtd} ${p.nome}`).join(", ") : "Edição completa, correção de cor e tratamento de áudio";
      document.getElementById("agenda").value =
        `**Pré-produção:** Alinhamento estético, roteiro técnico e cronograma de gravação;\n` +
        `**Produção:** Captação audiovisual com ${resumoProd}, captação de áudio e iluminação profissionais;\n` +
        `**Pós-produção:** ${resumoPos}.`;
    }
  });

  document.getElementById("btn-reset-calc").addEventListener("click", () => {
    state.pre = structuredClone(INITIAL_PRE);
    state.prod = structuredClone(INITIAL_PROD);
    state.equip = [];
    state.pos = structuredClone(INITIAL_POS);
    document.getElementById("logistica-val").value = 0;
    document.getElementById("alim-auto-sync").checked = true;
    renderAllTables();
  });
}

// ---------------- SIMULADOR NUBANK PJ & FORM ----------------
function isParcelamentoAtivo() {
  const cb = document.getElementById("oferecer_parcelamento");
  const taxaStr = document.getElementById("taxa_nubank_pct").value.trim();
  return cb.checked && taxaStr !== "";
}

function atualizarSimuladorNubank() {
  const liq = parseFloat(document.getElementById("valor_liquido").value || 0);
  const taxaStr = document.getElementById("taxa_nubank_pct").value.trim();
  const taxa = parseFloat(taxaStr || 0);
  const box = document.getElementById("simulador-nubank");
  if (!isParcelamentoAtivo()) {
    box.innerHTML = `Você recebe líquido: <strong>${fmtBRL(liq)}</strong> &nbsp;|&nbsp; <em>Parcelamento desativado (não aparecerá opção de cartão/12x no PDF).</em>`;
    return;
  }
  if (liq <= 0 || taxa >= 100) {
    box.textContent = "Informe um valor válido.";
    return;
  }
  const bruto = liq / (1 - taxa / 100);
  const parc = bruto / 12;
  box.innerHTML = `Você recebe líquido: <strong>${fmtBRL(liq)}</strong> &nbsp;|&nbsp; No PDF: <strong>até 12x de ${fmtBRL(parc)} (com acréscimo de taxas)</strong> &nbsp;|&nbsp; <em>(Ref. cobrança link Nubank PJ: ${fmtBRL(bruto)})</em>`;
}

// ---------------- MOTOR PDF (PDF-LIB NO NAVEGADOR) ----------------
function parseRichTokens(text) {
  const parts = String(text).split(/(\*\*.*?\*\*)/g);
  const tokens = [];
  for (const part of parts) {
    if (!part) continue;
    const isBold = part.startsWith("**") && part.endsWith("**") && part.length >= 4;
    const clean = isBold ? part.slice(2, -2) : part;
    const words = clean.match(/\S+\s*|\s+/g) || [];
    for (const w of words) tokens.push({ text: w, bold: isBold });
  }
  return tokens;
}

function wrapRichLines(text, maxWidth, size, fontReg, fontBold) {
  const measure = (t, b) => (b ? fontBold : fontReg).widthOfTextAtSize(t, size);
  const lines = [];
  for (const rawLine of String(text).split("\n")) {
    const tokens = parseRichTokens(rawLine);
    let current = [];
    let currW = 0;
    for (const tok of tokens) {
      const w = measure(tok.text, tok.bold);
      if (current.length > 0 && currW + w > maxWidth && tok.text.trim()) {
        lines.push(current);
        const lstrip = tok.text.replace(/^\s+/, "");
        current = [{ text: lstrip, bold: tok.bold }];
        currW = measure(lstrip, tok.bold);
      } else {
        current.push(tok);
        currW += w;
      }
    }
    lines.push(current);
  }
  return lines;
}

function drawTitle(page, text, x, topBaselineY, size, font) {
  page.drawText(text, {
    x,
    y: 810 - topBaselineY,
    size,
    font,
    color: PDFLib.rgb(1, 1, 1),
  });
}

function drawRichParagraph(page, text, x, topBaselineY, maxWidth, size, lineHeight, fontReg, fontBold) {
  const lines = wrapRichLines(text, maxWidth, size, fontReg, fontBold);
  let yTop = topBaselineY;
  for (const line of lines) {
    let cx = x;
    for (let i = 0; i < line.length; i++) {
      let seg = line[i].text;
      const isBold = line[i].bold;
      if (i === line.length - 1) seg = seg.replace(/\s+$/, "");
      if (!seg) continue;
      const f = isBold ? fontBold : fontReg;
      page.drawText(seg, {
        x: cx,
        y: 810 - yTop,
        size,
        font: f,
        color: PDFLib.rgb(1, 1, 1),
      });
      const advanceStr = i === line.length - 1 ? seg : line[i].text;
      cx += f.widthOfTextAtSize(advanceStr, size);
    }
    yTop += lineHeight;
  }
  return yTop;
}

function drawBullets(page, items, x, topBaselineY, maxWidth, size, lineHeight, itemGap, fontReg, fontBold) {
  let yTop = topBaselineY;
  const indent = 36.8;
  for (const item of items) {
    const clean = item.trim().replace(/^\s*[•\-]\s*/, "");
    if (!clean) continue;
    page.drawText("•", {
      x,
      y: 810 - yTop,
      size,
      font: fontReg,
      color: PDFLib.rgb(1, 1, 1),
    });
    yTop = drawRichParagraph(page, clean, x + indent, yTop, maxWidth - indent, size, lineHeight, fontReg, fontBold);
    yTop += itemGap;
  }
  return yTop;
}

async function gerarPDFNoNavegador() {
  const btn = document.getElementById("btn-gerar-pdf");
  btn.disabled = true;
  btn.textContent = "Gerando PDF...";

  try {
    const [baseBytes, regBytes, boldBytes] = await Promise.all([
      fetch("assets/base_oro_studio.pdf").then((r) => {
        if (!r.ok) throw new Error("Não foi possível carregar base_oro_studio.pdf");
        return r.arrayBuffer();
      }),
      fetch("assets/GARA.TTF").then((r) => r.arrayBuffer()),
      fetch("assets/GARABD.TTF").then((r) => r.arrayBuffer()),
    ]);

    const pdfDoc = await PDFLib.PDFDocument.load(baseBytes);
    pdfDoc.registerFontkit(fontkit);
    const fontReg = await pdfDoc.embedFont(regBytes);
    const fontBold = await pdfDoc.embedFont(boldBytes);

    const pages = pdfDoc.getPages();
    const formato = document.getElementById("formato-pdf").value; // "enxuto" ou "completo"
    const cliente = document.getElementById("cliente").value.trim() || "Cliente";
    const valorLiq = parseFloat(document.getElementById("valor_liquido").value || 0);
    const parcelamentoAtivo = isParcelamentoAtivo();
    const taxa = parseFloat(document.getElementById("taxa_nubank_pct").value || 12.38);
    const bruto = valorLiq / (1 - taxa / 100);
    const parcela = bruto / 12;

    const getLines = (id) =>
      document
        .getElementById(id)
        .value.split("\n")
        .map((s) => s.trim())
        .filter(Boolean);

    // Slide 2: OBJETIVO
    drawTitle(pages[1], "OBJETIVO", 176.3, 227.4, 57.5, fontReg);
    drawRichParagraph(pages[1], document.getElementById("objetivo").value.trim(), 176.6, 335.6, 1140, 41.4, 49.7, fontReg, fontBold);

    // Slide 3: INFORMAÇÕES
    drawTitle(pages[2], document.getElementById("titulo_informacoes").value.trim() || "INFORMAÇÕES", 176.7, 228.2, 56.6, fontReg);
    drawBullets(pages[2], getLines("informacoes"), 178.5, 354.6, 1140, 43.4, 52.0, 4.0, fontReg, fontBold);

    // Slide 4: EQUIPE E EQUIPAMENTOS (apenas no modo completo)
    if (formato === "completo") {
      drawTitle(pages[3], "EQUIPE E EQUIPAMENTOS", 179.5, 226.5, 54.0, fontReg);
      drawBullets(pages[3], getLines("equipe"), 180.8, 355.0, 1120, 43.4, 52.0, 2.0, fontReg, fontBold);
    }

    // Slide 5: AGENDA
    drawTitle(pages[4], "AGENDA", 182.6, 102.0, 56.8, fontReg);
    const agendaLines = getLines("agenda");
    const agendaSize = agendaLines.join(" ").length > 360 ? 41.5 : 43.4;
    drawBullets(pages[4], agendaLines, 180.8, 188.0, 1150, agendaSize, agendaSize * 1.2, 44.0, fontReg, fontBold);

    // Slide 6: ENTREGAS
    const entItems = getLines("entregas_itens");
    const yTitle6 = entItems.length >= 4 ? 225.0 : 263.5;
    const ySub6 = entItems.length >= 4 ? 335.0 : 376.0;
    drawTitle(pages[5], "ENTREGAS", 147.2, yTitle6, 56.6, fontReg);
    const nextY6 = drawRichParagraph(
      pages[5],
      `**${document.getElementById("entregas_destaque").value.trim()}**`,
      149.3,
      ySub6,
      1160,
      43.4,
      52.0,
      fontReg,
      fontBold
    );
    drawBullets(pages[5], entItems, 149.3, nextY6 + 6.0, 1160, 42.5, 51.0, 2.0, fontReg, fontBold);

    // Slide 7 (Investimento) & Slide 8 (Condições de Pagamento)
    const obsInv = document.getElementById("investimento_obs").value.trim();
    if (formato === "enxuto") {
      drawTitle(pages[6], "INVESTIMENTO", 146.8, 185.0, 55.0, fontReg);
      let yInv = drawRichParagraph(pages[6], `**Valor total: ${fmtBRL(valorLiq)}**`, 148.5, 292.0, 1160, 43.4, 52.0, fontReg, fontBold);
      const linhasEnxuto = parcelamentoAtivo
        ? [
            "**À vista (Pix):** 50% para reserva de data e 50% após entrega final.",
            `**Cartão de crédito:** Parcelamento em até **12x de ${fmtBRL(parcela)}** (com acréscimo de taxas).`,
          ]
        : ["50% para reserva de data e 50% após entrega final."];
      yInv = drawBullets(
        pages[6],
        linhasEnxuto,
        148.5,
        yInv + 12.0,
        1180,
        42.4,
        51.0,
        8.0,
        fontReg,
        fontBold
      );
      if (obsInv) {
        drawRichParagraph(pages[6], obsInv, 148.5, yInv + 34.0, 1180, 42.4, 50.5, fontReg, fontBold);
      }
    } else {
      // Modo completo (10 slides): Investimento no slide 7, Condições no slide 8
      drawTitle(pages[6], "INVESTIMENTO", 146.8, 179.5, 55.0, fontReg);
      let y7 = drawRichParagraph(pages[6], "**Valor total:**", 148.5, 282.0, 1160, 42.4, 50.5, fontReg, fontBold);
      const linhas7 = parcelamentoAtivo
        ? [`**${fmtBRL(valorLiq)}** à vista`, `Ou em até **12x de ${fmtBRL(parcela)}** (com acréscimo de taxas)`]
        : [`**${fmtBRL(valorLiq)}**`];
      drawBullets(
        pages[6],
        linhas7,
        148.5,
        y7 + 4.0,
        1180,
        42.4,
        50.8,
        4.0,
        fontReg,
        fontBold
      );

      drawTitle(pages[7], "CONDIÇÕES DE PAGAMENTO", 146.6, 260.0, 52.7, fontReg);
      const linhas8 = parcelamentoAtivo
        ? [
            "À vista (Pix): 50% para reserva de data e 50% após entrega final.",
            `Cartão de crédito: Parcelamento em até **12x de ${fmtBRL(parcela)}** via link de pagamento (com acréscimo de taxas).`,
          ]
        : ["50% para reserva de data e 50% após entrega final."];
      let y8 = drawBullets(
        pages[7],
        linhas8,
        148.5,
        364.0,
        1160,
        42.4,
        51.0,
        8.0,
        fontReg,
        fontBold
      );
      if (obsInv) {
        drawRichParagraph(pages[7], obsInv, 148.5, y8 + 20.0, 1160, 42.4, 50.5, fontReg, fontBold);
      }
    }

    // Slide 10 (índice 9): CONTATOS
    const frase = document.getElementById("frase_final").value.trim() || `Será um prazer colaborar com a ${cliente} neste projeto.`;
    drawRichParagraph(pages[9], `**${frase}**`, 254.25, 489.5, 460, 28.7, 29.5, fontReg, fontBold);

    // No modo Enxuto, remove Condições de Pagamento (7) e Equipe (3)
    if (formato === "enxuto") {
      pdfDoc.removePage(7);
      pdfDoc.removePage(3);
    }

    const outBytes = await pdfDoc.save();
    const blob = new Blob([outBytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeName = cliente.replace(/[<>:"/\\|?*]/g, "").trim();
    a.href = url;
    a.download = `Proposta Comercial - ORO Studio - ${safeName}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  } catch (err) {
    alert("Erro ao gerar PDF: " + err.message);
    console.error(err);
  } finally {
    btn.disabled = false;
    btn.textContent = "Gerar e Baixar Proposta em PDF";
  }
}

// ---------------- INIT ----------------
window.addEventListener("DOMContentLoaded", () => {
  initAuth();
  renderAllTables();
  bindCalculatorEvents();
  atualizarSimuladorNubank();

  document.getElementById("btn-logout").addEventListener("click", () => {
    sessionStorage.removeItem(AUTH_KEY);
    location.reload();
  });

  document.getElementById("formato-pdf").addEventListener("change", (e) => {
    document.getElementById("card-equipe").classList.toggle("hidden", e.target.value !== "completo");
  });

  ["valor_liquido", "taxa_nubank_pct"].forEach((id) =>
    document.getElementById(id).addEventListener("input", atualizarSimuladorNubank)
  );
  document.getElementById("oferecer_parcelamento").addEventListener("change", (e) => {
    const taxaInput = document.getElementById("taxa_nubank_pct");
    if (!e.target.checked) {
      taxaInput.dataset.prev = taxaInput.value;
      taxaInput.value = "";
    } else if (taxaInput.value === "") {
      taxaInput.value = taxaInput.dataset.prev || "12.38";
    }
    atualizarSimuladorNubank();
  });

  document.getElementById("cliente").addEventListener("input", (e) => {
    document.getElementById("frase_final").value = `Será um prazer colaborar com a ${e.target.value} neste projeto.`;
  });

  document.getElementById("proposal-form").addEventListener("submit", (e) => {
    e.preventDefault();
    gerarPDFNoNavegador();
  });
});
