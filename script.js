const COLORS = ['av-0','av-1','av-2','av-3','av-4'];
const DEFAULT_NAMES = Array.from({ length: 26 }, (_, idx) => String.fromCharCode(65 + idx));
const PARTICIPANT_THRESHOLD = 5;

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
function useDropdownParticipants() {
  return people.length > PARTICIPANT_THRESHOLD;
}

function getParticipantLabel(item) {
  const selected = people.filter(p => item.checked[p.id]);
  if (selected.length === 0) return 'Select people';
  return selected.map(getLabel).join(', ');
}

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
      if (person) person.name = e.target.value;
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

  if (useDropdownParticipants()) {
    const th = document.createElement('th');
    th.className = 'center';
    th.textContent = 'People';
    th.style.minWidth = '130px';
    header.appendChild(th);
  } else {
    people.forEach(p => {
      const th = document.createElement('th');
      th.className = 'center';
      th.textContent = getLabel(p);
      th.style.minWidth = '48px';
      header.appendChild(th);
    });
  }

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
    nameInp.addEventListener('input', e => { item.name = e.target.value; renderSummary(); });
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

    if (useDropdownParticipants()) {
      const tdParticipants = document.createElement('td');
      tdParticipants.className = 'participants-cell';

      const participantSelect = document.createElement('select');
      participantSelect.className = 'participant-select';
      participantSelect.multiple = true;
      participantSelect.size = Math.min(people.length, 6);
      participantSelect.title = 'Select people for this item';

      people.forEach(p => {
        const option = document.createElement('option');
        option.value = String(p.id);
        option.textContent = getLabel(p);
        option.selected = !!item.checked[p.id];
        participantSelect.appendChild(option);
      });

      participantSelect.addEventListener('change', () => {
        const rowItem = items.find(i => i.id === item.id);
        if (!rowItem) return;

        people.forEach(p => {
          rowItem.checked[p.id] = false;
        });

        Array.from(participantSelect.selectedOptions).forEach(option => {
          rowItem.checked[+option.value] = true;
        });

        renderSummary();
      });

      tdParticipants.appendChild(participantSelect);
      tr.appendChild(tdParticipants);
    } else {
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
    }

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
  const taxPerPerson = people.length > 0 ? tax / people.length : 0;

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
    totals[p.id] += taxPerPerson;
    if (taxPerPerson > 0) breakdowns[p.id].push(`Tax ₹${taxPerPerson.toFixed(2)}`);
  });

  const grandTotal = Object.values(totals).reduce((a, b) => a + b, 0);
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

// ── Add item ───────────────────────────────────────────────────
document.getElementById('addItemBtn').addEventListener('click', () => {
  items.push({ id: nextItemId++, name: '', amount: 0, checked: {} });
  renderItemsBody();
  renderSummary();
});

// ── Tax change ─────────────────────────────────────────────────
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
