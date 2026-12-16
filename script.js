const COLORS = ['av-0','av-1','av-2','av-3','av-4'];
const DEFAULT_NAMES = Array.from({ length: 26 }, (_, idx) => String.fromCharCode(65 + idx));

let people = [
  { id: 0, name: '' },
  { id: 1, name: '' },
];
let items = [];
let nextPersonId = 2;
let nextItemId = 0;

function getDefaultPersonName(idx) {
  return DEFAULT_NAMES[idx] || `P${idx + 1}`;
}

function getLabel(p) {
  const idx = people.indexOf(p);
  return p.name.trim() || getDefaultPersonName(idx);
}

function getColor(idx) { return COLORS[idx % COLORS.length]; }

// ── Render people ──────────────────────────────────────────────
function renderPeople() {
  const grid = document.getElementById('peopleGrid');
  grid.innerHTML = '';
  people.forEach((p, idx) => {
    const chip = document.createElement('div');
    chip.className = 'person-chip';
    const defaultName = getDefaultPersonName(idx);
    chip.innerHTML = `
      <div class="person-avatar ${getColor(idx)}">${defaultName}</div>
      <input class="person-name-input" type="text" maxlength="12"
        placeholder="${defaultName}"
        value="${p.name}"
        data-id="${p.id}">
      ${people.length > 2 ? `<button class="remove-person" data-id="${p.id}" title="Remove">×</button>` : ''}
    `;
    grid.appendChild(chip);
  });

  grid.querySelectorAll('.person-name-input').forEach(inp => {
    inp.addEventListener('input', e => {
      const id = +e.target.dataset.id;
      const person = people.find(p => p.id === id);
      if (person) person.name = e.target.value.replace(/[''‚‛]/g, "'");
      renderItemsHeader();
      renderSummary();
    });
  });

  grid.querySelectorAll('.remove-person').forEach(btn => {
    btn.addEventListener('click', e => {
      const id = +e.target.dataset.id;
      people = people.filter(p => p.id !== id);
      items.forEach(item => delete item.checked[id]);
      renderAll();
    });
  });
}

// ── Render items header ────────────────────────────────────────
function renderItemsHeader() {
  const header = document.getElementById('itemsHeader');
  while (header.children.length > 2) header.removeChild(header.children[2]);

  people.forEach(p => {
    const th = document.createElement('th');
    th.className = 'center';
    th.textContent = getLabel(p);
    th.style.minWidth = '48px';
    header.appendChild(th);
  });

  header.appendChild(document.createElement('th'));
}

// ── Render items body ──────────────────────────────────────────
function renderItemsBody() {
  const tbody = document.getElementById('itemsBody');
  tbody.innerHTML = '';
  items.forEach(item => {
    const tr = document.createElement('tr');
    tr.className = 'item-row';
    tr.dataset.id = item.id;

    // Name cell
    const tdName = document.createElement('td');
    const nameInp = document.createElement('input');
    nameInp.className = 'input-field item-name-input';
    nameInp.type = 'text';
    nameInp.placeholder = 'Item name';
    nameInp.value = item.name;
    nameInp.addEventListener('input', e => { item.name = e.target.value.replace(/[''‚‛]/g, "'"); renderSummary(); });
    tdName.appendChild(nameInp);
    tr.appendChild(tdName);

    // Amount cell
    const tdAmt = document.createElement('td');
    const amtInp = document.createElement('input');
    amtInp.className = 'input-field input-amount';
    amtInp.type = 'number';
    amtInp.inputMode = 'decimal';
    amtInp.min = '0';
    amtInp.step = '0.01';
    amtInp.placeholder = '0.00';
    amtInp.value = item.amount || '';
    amtInp.addEventListener('input', e => { item.amount = parseFloat(e.target.value) || 0; renderSummary(); });
    tdAmt.appendChild(amtInp);
    tr.appendChild(tdAmt);

    // Checkboxes for each person
    people.forEach(p => {
      const tdCb = document.createElement('td');
      tdCb.className = 'checkbox-cell';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'custom-cb';
      cb.checked = !!item.checked[p.id];
      cb.addEventListener('change', e => { item.checked[p.id] = e.target.checked; renderSummary(); });
      tdCb.appendChild(cb);
      tr.appendChild(tdCb);
    });

    // Remove cell
    const tdRm = document.createElement('td');
    const rmBtn = document.createElement('button');
    rmBtn.className = 'remove-item';
    rmBtn.innerHTML = '×';
    rmBtn.title = 'Remove item';
    rmBtn.addEventListener('click', () => {
      items = items.filter(i => i.id !== item.id);
      renderItemsBody();
      renderSummary();
    });
    tdRm.appendChild(rmBtn);
    tr.appendChild(tdRm);

    tbody.appendChild(tr);
  });
}

// ── Compute totals ─────────────────────────────────────────────
function computeTotals() {
  const tax = parseFloat(document.getElementById('taxInput').value) || 0;
  const roundOff = parseFloat(document.getElementById('roundOffInput').value) || 0;
  const extraPerPerson = people.length > 0 ? (tax + roundOff) / people.length : 0;
  const taxPerPerson = people.length > 0 ? tax / people.length : 0;
  const roundOffPerPerson = people.length > 0 ? roundOff / people.length : 0;

  const totals = {};
  const breakdowns = {};
  people.forEach(p => { totals[p.id] = 0; breakdowns[p.id] = []; });

  items.forEach(item => {
    if (!item.amount) return;
    const participants = people.filter(p => item.checked[p.id]);
    if (participants.length === 0) return;
    const share = item.amount / participants.length;
    participants.forEach(p => {
      totals[p.id] += share;
      breakdowns[p.id].push(`${item.name || 'Item'} ₹${share.toFixed(2)}`);
    });
  });

  people.forEach(p => {
    totals[p.id] += extraPerPerson;
    if (taxPerPerson > 0) breakdowns[p.id].push(`Tax ₹${taxPerPerson.toFixed(2)}`);
    if (roundOffPerPerson) breakdowns[p.id].push(`Round off ₹${roundOffPerPerson.toFixed(2)}`);
  });

  // Round to whole paise so displayed shares add up exactly to the grand total
  const rawTotal = Object.values(totals).reduce((a, b) => a + b, 0);
  const targetCents = Math.round(rawTotal * 100);
  const cents = {};
  let used = 0;
  people.forEach(p => { cents[p.id] = Math.floor(totals[p.id] * 100 + 1e-6); used += cents[p.id]; });
  const order = [...people].sort((a, b) =>
    (totals[b.id] * 100 - cents[b.id]) - (totals[a.id] * 100 - cents[a.id]));
  for (let i = 0; used < targetCents && order.length; i++, used++) cents[order[i % order.length].id]++;
  people.forEach(p => { totals[p.id] = cents[p.id] / 100; });

  const grandTotal = targetCents / 100;
  return { totals, breakdowns, grandTotal };
}


// ── Render summary ─────────────────────────────────────────────
function renderSummary() {
  const { totals, breakdowns, grandTotal } = computeTotals();
  const grid = document.getElementById('summaryGrid');
  grid.innerHTML = '';

  people.forEach((p, idx) => {
    const div = document.createElement('div');
    div.className = 'summary-person';
    div.innerHTML = `
      <div class="summary-avatar ${getColor(idx)}">${getLabel(p).slice(0,2)}</div>
      <div class="summary-details">
        <div class="summary-name">${getLabel(p)}</div>
        <div class="summary-items">${breakdowns[p.id].join(' · ') || '—'}</div>
      </div>
      <div style="text-align:right">
        <div class="summary-amount">₹${totals[p.id].toFixed(2)}</div>
      </div>
    `;
    grid.appendChild(div);
  });

  document.getElementById('grandTotal').textContent = `₹${grandTotal.toFixed(2)}`;
}

// ── Copy summary ───────────────────────────────────────────────
document.getElementById('copyBtn').addEventListener('click', () => {
  const { totals, grandTotal } = computeTotals();
  let text = '🧾 Bill Split Summary\n\n';
  people.forEach(p => {
    text += `${getLabel(p)}: ₹${totals[p.id].toFixed(2)}\n`;
  });
  text += `\nTotal: ₹${grandTotal.toFixed(2)}`;
  navigator.clipboard.writeText(text).then(() => {
    const btn = document.getElementById('copyBtn');
    btn.textContent = 'Copied!';
    setTimeout(() => btn.textContent = 'Copy Summary', 1800);
  });
});

// ── Add person ─────────────────────────────────────────────────
document.getElementById('addPersonBtn').addEventListener('click', () => {
  people.push({ id: nextPersonId++, name: '' });
  renderAll();
});

// ── ChatGPT Import ─────────────────────────────────────────────
function toNumber(v) {
  if (typeof v === 'number') return isFinite(v) ? v : NaN;
  if (typeof v !== 'string') return NaN;
  let s = v.trim();
  const neg = /^\(.*\)$/.test(s) || /^-|−/.test(s);
  s = s.replace(/[^\d.,]/g, '');
  if (/,\d{1,2}$/.test(s) && !/\./.test(s)) s = s.replace(',', '.');
  s = s.replace(/,/g, '');
  const n = parseFloat(s);
  return isNaN(n) ? NaN : (neg ? -n : n);
}

// Pull a JSON value out of arbitrary text (code fences, prose, trailing commas, comments)
function parseLooseJSON(text) {
  let s = text.trim()
    .replace(/[“”„‟]/g, '"')
    .replace(/[‘’‚‛]/g, "'")
    .replace(/^\uFEFF/, '');
  try { return JSON.parse(s); } catch (e) { /* fall through */ }

  const fence = s.match(/```(?:json|JSON)?\s*([\s\S]*?)```/);
  if (fence) s = fence[1].trim();

  const candidates = [s];
  const firstObj = s.indexOf('{'), lastObj = s.lastIndexOf('}');
  const firstArr = s.indexOf('['), lastArr = s.lastIndexOf(']');
  if (firstObj !== -1 && lastObj > firstObj) candidates.push(s.slice(firstObj, lastObj + 1));
  if (firstArr !== -1 && lastArr > firstArr) candidates.push(s.slice(firstArr, lastArr + 1));

  for (const c of candidates) {
    const cleaned = c
      .replace(/("(?:[^"\\]|\\.)*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m, str) => str || '')
      .replace(/("(?:[^"\\]|\\.)*")|,(\s*[}\]])/g, (m, str, close) => str || close)
      .replace(/([{,]\s*)([A-Za-z_][\w]*)(\s*:)/g, '$1"$2"$3')
      .replace(/:\s*'([^']*)'/g, ': "$1"');
    for (const attempt of [c, cleaned]) {
      try { return JSON.parse(attempt); } catch (e) { /* try next */ }
    }
  }
  throw new Error('invalid');
}

function pick(obj, keys) {
  if (!obj || typeof obj !== 'object') return undefined;
  const lower = {};
  Object.keys(obj).forEach(k => { lower[k.toLowerCase().replace(/[\s_-]/g, '')] = obj[k]; });
  for (const k of keys) if (lower[k] !== undefined) return lower[k];
  return undefined;
}

function importItemsFromJSON(jsonText, mode) {
  const errorEl = document.getElementById('importError');
  errorEl.style.display = 'none';
  errorEl.textContent = '';

  let parsed;
  try {
    parsed = parseLooseJSON(jsonText);
  } catch (e) {
    errorEl.textContent = 'Invalid JSON — make sure you copied the full response from ChatGPT.';
    errorEl.style.display = 'block';
    return;
  }

  // Unwrap single-key wrappers like {"bill": {...}} and accept a bare array
  while (parsed && !Array.isArray(parsed) && typeof parsed === 'object' &&
         pick(parsed, ['items', 'lineitems', 'products', 'entries', 'orders']) === undefined &&
         Object.keys(parsed).length === 1 && typeof Object.values(parsed)[0] === 'object') {
    parsed = Object.values(parsed)[0];
  }
  const rawItems = Array.isArray(parsed)
    ? parsed
    : pick(parsed, ['items', 'lineitems', 'products', 'entries', 'orders']);

  if (!Array.isArray(rawItems)) {
    errorEl.textContent = 'JSON must have an "items" array. Check that ChatGPT followed the prompt format.';
    errorEl.style.display = 'block';
    return;
  }

  const validItems = [];
  const skipped = [];

  rawItems.forEach((entry, idx) => {
    let name, amount;
    if (Array.isArray(entry)) {
      name = entry[0];
      amount = toNumber(entry[1]);
    } else if (entry && typeof entry === 'object') {
      name = pick(entry, ['name', 'item', 'itemname', 'description', 'title', 'product']);
      const qty = toNumber(pick(entry, ['quantity', 'qty']));
      const total = toNumber(pick(entry, ['amount', 'total', 'price', 'cost', 'linetotal', 'value']));
      amount = total;
      if (isNaN(amount)) {
        const unit = toNumber(pick(entry, ['unitprice', 'rate']));
        if (!isNaN(unit)) amount = unit * (isNaN(qty) ? 1 : qty);
      }
    }
    name = typeof name === 'string' ? name.trim() : (typeof name === 'number' ? String(name) : '');
    if (!name || isNaN(amount)) {
      skipped.push(idx + 1);
      return;
    }
    validItems.push({ id: nextItemId++, name, amount, checked: {} });
  });

  if (validItems.length === 0) {
    errorEl.textContent = 'No valid items found in the JSON. Each item needs a "name" and a numeric "amount".';
    errorEl.style.display = 'block';
    return;
  }

  if (mode === 'replace') {
    items = validItems;
  } else {
    items = items.concat(validItems);
  }

  const meta = Array.isArray(parsed) ? {} : parsed;
  const taxVal = toNumber(pick(meta, ['tax', 'taxes', 'gst', 'servicecharge', 'charges']));
  const roundVal = toNumber(pick(meta, ['roundoff', 'rounding', 'roundingadjustment', 'adjustment']));
  const billTotal = toNumber(pick(meta, ['total', 'grandtotal', 'billtotal', 'totalamount', 'amountpayable', 'netamount']));

  const taxInput = document.getElementById('taxInput');
  const roundInput = document.getElementById('roundOffInput');
  const tax = !isNaN(taxVal) && taxVal > 0 ? taxVal : 0;
  if (!isNaN(taxVal)) taxInput.value = tax || '';

  let roundOff = !isNaN(roundVal) ? roundVal : 0;
  if (!isNaN(billTotal) && billTotal > 0) {
    // Reconcile with the printed total (covers restaurant rounding)
    const itemsSum = items.reduce((a, it) => a + (it.amount || 0), 0);
    roundOff = Math.round((billTotal - itemsSum - (parseFloat(taxInput.value) || 0)) * 100) / 100;
  }
  if (!isNaN(roundVal) || !isNaN(billTotal)) roundInput.value = roundOff || '';

  renderItemsBody();
  renderSummary();

  if (skipped.length > 0) {
    errorEl.textContent = `Imported ${validItems.length} item(s). Skipped ${skipped.length} item(s) missing a name or amount (rows: ${skipped.join(', ')}).`;
    errorEl.style.display = 'block';
    errorEl.style.background = '#1e2f1e';
    errorEl.style.borderColor = '#2d5c2d';
    errorEl.style.color = '#6ee7b7';
  } else {
    // Auto-collapse on clean import
    document.getElementById('importBody').style.display = 'none';
    document.getElementById('importChevron').style.transform = '';
    document.getElementById('jsonInput').value = '';
  }
}

// ── Import card toggle ─────────────────────────────────────────
document.getElementById('importToggle').addEventListener('click', () => {
  const body = document.getElementById('importBody');
  const chevron = document.getElementById('importChevron');
  const isOpen = body.style.display !== 'none';
  body.style.display = isOpen ? 'none' : 'block';
  chevron.style.transform = isOpen ? '' : 'rotate(180deg)';
});

// ── Copy prompt ────────────────────────────────────────────────
document.getElementById('copyPromptBtn').addEventListener('click', () => {
  const promptText = document.getElementById('chatgptPrompt').textContent;
  navigator.clipboard.writeText(promptText).then(() => {
    const btn = document.getElementById('copyPromptBtn');
    btn.textContent = 'Copied!';
    setTimeout(() => { btn.textContent = 'Copy Prompt'; }, 1800);
  });
});

// ── Import button ──────────────────────────────────────────────
document.getElementById('importBtn').addEventListener('click', () => {
  const jsonText = document.getElementById('jsonInput').value;
  const mode = document.querySelector('input[name="importMode"]:checked').value;
  importItemsFromJSON(jsonText, mode);
});

// ── Add item ───────────────────────────────────────────────────
document.getElementById('addItemBtn').addEventListener('click', () => {
  items.push({ id: nextItemId++, name: '', amount: 0, checked: {} });
  renderItemsBody();
  renderSummary();
});

// ── Tax change ─────────────────────────────────────────────────
document.getElementById('roundOffInput').addEventListener('input', renderSummary);
document.getElementById('taxInput').addEventListener('input', renderSummary);

// ── Render all ─────────────────────────────────────────────────
function renderAll() {
  renderPeople();
  renderItemsHeader();
  renderItemsBody();
  renderSummary();
}

// Init with 2 default items
items.push({ id: nextItemId++, name: '', amount: 0, checked: {} });
items.push({ id: nextItemId++, name: '', amount: 0, checked: {} });
renderAll();
