(function () {
  const fmt = n => n.toLocaleString('ru-RU').replace(/ | /g, ' ') + ' тг';
  const $ = id => document.getElementById(id);
  const itemsEl = $('items'), cartEl = $('cart'), msgEl = $('msg');

  let state = { products: [], revenue: 0, last: null, sales: [] };
  const cart = {};      // id товара -> целое количество
  const invalid = {};   // id товара -> true, если введено не целое число >= 0
  let shortIds = new Set();
  const rows = {};

  function csrf() {
    const m = document.cookie.match(/(?:^|; )csrftoken=([^;]+)/);
    return m ? decodeURIComponent(m[1]) : '';
  }
  async function post(url, body) {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrf() },
      body: JSON.stringify(body || {}),
    });
    return r.json();
  }

  function setQty(id, raw) {
    const s = String(raw).trim();
    if (s === '') { cart[id] = 0; invalid[id] = false; return; }
    const n = Number(s);
    if (Number.isInteger(n) && n >= 0 && n <= 9999) { cart[id] = n; invalid[id] = false; }
    else { cart[id] = 0; invalid[id] = true; }
  }
  const total = () => state.products.reduce((s, p) => s + p.price * (cart[p.id] || 0), 0);
  const lines = () => state.products.filter(p => cart[p.id] > 0)
    .map(p => ({ id: p.id, name: p.name, qty: cart[p.id], price: p.price, sum: p.price * cart[p.id] }));

  function clearMsg() { msgEl.hidden = true; shortIds = new Set(); }
  function showMsg(type, html) { msgEl.className = 'msg ' + type; msgEl.innerHTML = html; msgEl.hidden = false; }

  function buildRows() {
    itemsEl.innerHTML = '';
    state.products.forEach(p => {
      cart[p.id] = cart[p.id] || 0;
      const row = document.createElement('div');
      row.className = 'item';
      row.innerHTML = `<div><div class="name">${p.name}</div>
        <div class="meta"><span class="num">${fmt(p.price)}</span> за штуку · на столе <b class="num" data-stock>0</b> шт.</div></div>
        <div class="stepper"><button type="button" data-dec aria-label="Убрать ${p.name}">−</button>
          <input id="qty-${p.id}" type="number" inputmode="numeric" min="0" step="1" value="0" aria-label="Количество: ${p.name}">
          <button type="button" data-inc aria-label="Добавить ${p.name}">+</button></div>
        <div class="line num" data-line></div>`;
      itemsEl.appendChild(row);
      const input = row.querySelector('input');
      rows[p.id] = { row, input, stock: row.querySelector('[data-stock]'), line: row.querySelector('[data-line]') };
      input.addEventListener('input', () => { setQty(p.id, input.value); clearMsg(); render(); });
      input.addEventListener('change', () => { if (!invalid[p.id]) input.value = cart[p.id]; render(); });
      row.querySelector('[data-inc]').addEventListener('click', () => step(p.id, 1));
      row.querySelector('[data-dec]').addEventListener('click', () => step(p.id, -1));
    });
  }
  function step(id, d) {
    const cur = invalid[id] ? 0 : cart[id];
    setQty(id, Math.max(0, cur + d));
    rows[id].input.value = cart[id];
    clearMsg(); render();
  }

  function receiptHTML(s) {
    return `<table>${s.lines.map(l => `<tr><td>${l.name} × ${l.qty}</td><td class="num">${fmt(l.sum)}</td></tr>`).join('')}
      <tr class="total"><td>Итого</td><td class="num">${fmt(s.total)}</td></tr></table>`;
  }

  function render() {
    state.products.forEach(p => {
      const r = rows[p.id]; if (!r) return;
      r.stock.textContent = p.stock;
      if (document.activeElement !== r.input && !invalid[p.id]) r.input.value = cart[p.id];
      const q = cart[p.id];
      r.row.classList.toggle('invalid', !!invalid[p.id]);
      r.row.classList.toggle('short', shortIds.has(p.id));
      if (invalid[p.id]) r.line.textContent = 'Введите целое число от 0.';
      else if (shortIds.has(p.id)) r.line.textContent = `Не хватает: на столе только ${p.stock} шт.`;
      else r.line.textContent = q > 0 ? `${q} × ${fmt(p.price)} = ${fmt(q * p.price)}` : '';
    });
    const ls = lines();
    cartEl.innerHTML = ls.length
      ? `<table>${ls.map(l => `<tr><td>${l.name} <span class="meta">${l.qty} × ${fmt(l.price)}</span></td><td class="num">${fmt(l.sum)}</td></tr>`).join('')}<tr class="total"><td>Сумма</td><td class="num">${fmt(total())}</td></tr></table>`
      : '<p class="empty">Корзина пуста. Выберите количество товаров слева.</p>';
    $('revenue').textContent = fmt(state.revenue);

    const lastEl = $('last');
    if (state.last) {
      lastEl.innerHTML = `<div class="receipt"><div class="head"><span>Последний чек № ${state.last.n}</span><span class="tag live">можно отменить</span></div>${receiptHTML(state.last)}</div>
        <button class="btn ghost" id="undo" type="button" style="margin-top:12px">Отменить последний чек</button>`;
      $('undo').onclick = undo;
    } else {
      lastEl.innerHTML = `<p class="hint">${state.sales.length ? 'Последний чек уже отменён. Отмена станет доступна после следующей продажи.' : 'Отмена станет доступна после первой продажи.'}</p>`;
    }
    $('history').innerHTML = state.sales.length
      ? [...state.sales].reverse().map(s => `<li><span class="${s.cancelled ? 'x' : ''}">№ ${s.n} · ${s.lines.map(l => l.name.toLowerCase() + ' × ' + l.qty).join(', ')}</span><span class="num ${s.cancelled ? 'x' : ''}">${fmt(s.total)} ${s.cancelled ? '<span class="tag">отменён</span>' : ''}</span></li>`).join('')
      : '<li class="empty">Продаж пока не было.</li>';
  }

  function applyState(s) {
    const first = !state.products.length;
    state = s;
    if (first) buildRows();
    render();
  }

  $('confirm').addEventListener('click', async () => {
    if (state.products.some(p => invalid[p.id])) {
      showMsg('warn', '<strong>Проверьте количество</strong>Укажите целое число от 0 в отмеченных полях.');
      return render();
    }
    const items = {};
    state.products.forEach(p => { items[p.id] = cart[p.id] || 0; });
    const r = await post('/api/confirm', { items });
    if (r.state) state = r.state;
    if (r.ok) {
      shortIds = new Set();
      state.products.forEach(p => { cart[p.id] = 0; rows[p.id].input.value = 0; });
      showMsg('ok', `<strong>Покупка оформлена, чек № ${state.sales[state.sales.length - 1].n}</strong>${receiptHTML(state.sales[state.sales.length - 1])}`);
    } else if (r.reason === 'empty') {
      shortIds = new Set();
      showMsg('warn', '<strong>Корзина пуста</strong>Выберите хотя бы один товар.');
    } else if (r.reason === 'short') {
      const names = new Set(r.short.map(x => x.name));
      shortIds = new Set(state.products.filter(p => names.has(p.name)).map(p => p.id));
      showMsg('bad', `<strong>Продажа отклонена, остатки не изменились</strong><ul>${r.short.map(x => `<li>${x.name}: запрошено ${x.asked}, доступно ${x.available}</li>`).join('')}</ul>`);
    } else {
      showMsg('warn', '<strong>Проверьте количество</strong>Укажите целое число от 0.');
    }
    render();
  });

  async function undo() {
    const r = await post('/api/undo');
    const cancelled = state.last;
    if (r.state) state = r.state;
    if (r.ok && cancelled) showMsg('warn', `<strong>Чек № ${cancelled.n} отменён</strong>Товары вернулись на стол, ${fmt(cancelled.total)} вычтено из выручки.`);
    render();
  }

  $('reset').addEventListener('click', async () => {
    const r = await post('/api/reset');
    state = r.state;
    state.products.forEach(p => { cart[p.id] = 0; invalid[p.id] = false; rows[p.id].input.value = 0; });
    clearMsg(); render();
  });

  fetch('/api/state').then(r => r.json()).then(applyState);
})();
