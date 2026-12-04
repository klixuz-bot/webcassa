(function () {
  const fmt = n => n.toLocaleString('ru-RU').replace(/[  ]/g, ' ') + ' ₸';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = id => document.getElementById(id);

  let state = { products: [], revenue: 0, last: null, sales: [] };
  const cart = {};   // id товара -> целое количество (только для показа; сервер всё проверяет заново)
  const cards = {};  // id товара -> элементы карточки
  let busy = false;
  let loaded = false;

  /* ---------- сеть ---------- */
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

  /* ---------- корзина ---------- */
  const lines = () => state.products.filter(p => cart[p.id] > 0)
    .map(p => ({ name: p.name, qty: cart[p.id], price: p.price, sum: p.price * cart[p.id] }));
  const total = () => lines().reduce((s, l) => s + l.sum, 0);

  function change(id, d) {
    const p = state.products.find(x => x.id === id);
    cart[id] = Math.min(p.stock, Math.max(0, (cart[id] || 0) + d));
    clearMsg();
    render();
  }

  /* ---------- сообщения ---------- */
  function clearMsg() { $('msg').hidden = true; }
  function showMsg(type, html) {
    const el = $('msg');
    el.className = 'msg ' + type;
    el.setAttribute('role', type === 'bad' ? 'alert' : 'status');
    el.innerHTML = html;
    el.hidden = false;
  }

  /* ---------- построение карточек ---------- */
  function buildCards() {
    const box = $('cards');
    box.innerHTML = '';
    state.products.forEach(p => {
      cart[p.id] = 0;
      const el = document.createElement('article');
      el.className = 'card';
      el.innerHTML = `<div class="name">${esc(p.name)}</div>
        <div class="price num">${fmt(p.price)} за штуку</div>
        <span class="badge" data-badge></span>
        <div class="stepper">
          <button class="step" type="button" data-dec aria-label="Убрать одну штуку: ${esc(p.name)}">−</button>
          <output class="qty num" data-qty aria-label="Выбрано: ${esc(p.name)}">0</output>
          <button class="step" type="button" data-inc aria-label="Добавить одну штуку: ${esc(p.name)}">+</button>
        </div>
        <div class="line-sum num" data-sum></div>`;
      box.appendChild(el);
      cards[p.id] = {
        el, stock: p.stock,
        badge: el.querySelector('[data-badge]'), qty: el.querySelector('[data-qty]'),
        dec: el.querySelector('[data-dec]'), inc: el.querySelector('[data-inc]'),
        sum: el.querySelector('[data-sum]'),
      };
      el.querySelector('[data-dec]').addEventListener('click', () => change(p.id, -1));
      el.querySelector('[data-inc]').addEventListener('click', () => change(p.id, 1));
    });
  }

  /* ---------- отрисовка ---------- */
  function render() {
    state.products.forEach(p => {
      const c = cards[p.id]; if (!c) return;
      const q = cart[p.id] || 0;
      c.el.classList.toggle('out', p.stock === 0);
      c.el.classList.toggle('low', p.stock >= 1 && p.stock <= 2);
      c.badge.textContent = p.stock === 0 ? 'Нет в наличии' : `Осталось: ${p.stock} шт.`;
      c.qty.textContent = q;
      c.dec.disabled = busy || q === 0;
      c.inc.disabled = busy || q >= p.stock;
      c.sum.textContent = q > 0 ? `${q} × ${fmt(p.price)} = ${fmt(p.price * q)}` : '';
    });

    const ls = lines();
    $('cart-body').innerHTML = ls.length
      ? `<table>${ls.map(l => `<tr><td>${esc(l.name)}<span class="meta">${l.qty} × ${fmt(l.price)}</span></td><td class="num">${fmt(l.sum)}</td></tr>`).join('')}</table>`
      : '<p class="empty">Корзина пуста. Выберите товары слева, и здесь появится заказ.</p>';
    const t = fmt(total());
    $('total').textContent = t;
    $('total-mobile').textContent = t;
    const empty = ls.length === 0;
    $('confirm').disabled = busy || empty;
    $('confirm-mobile').disabled = busy || empty;

    $('revenue').textContent = fmt(state.revenue);
    $('revenue-top').textContent = fmt(state.revenue);
    const done = state.sales.filter(s => !s.cancelled).length;
    const canc = state.sales.length - done;
    $('status').textContent = state.sales.length
      ? `Смена идёт · продаж: ${done}${canc ? ' · отменено: ' + canc : ''}`
      : 'Смена открыта · продаж пока нет';

    $('undo').disabled = busy || !state.last;
    $('undo-hint').textContent = state.last
      ? `Можно отменить чек № ${state.last.n} на ${fmt(state.last.total)}. Отмена доступна один раз.`
      : (state.sales.length ? 'Последний чек уже отменён. Отмена станет доступна после следующей продажи.'
        : 'Отмена станет доступна после первой продажи.');

    $('history').innerHTML = state.sales.length
      ? [...state.sales].reverse().map(s => `<li class="${s.cancelled ? 'cancelled' : ''}">
          <span class="no">Чек № ${s.n}</span>
          <span class="what">${s.lines.map(l => esc(l.name) + ' × ' + l.qty).join(', ')}</span>
          <span class="sum num">${fmt(s.total)}</span>
          <span class="time num">${esc(s.time)}</span>
          <span class="st">${s.cancelled ? '<span class="tag">Отменён</span>' : ''}</span></li>`).join('')
      : '<li class="empty">Продаж пока не было.</li>';
  }

  function applyState(s) {
    const prev = {};
    Object.keys(cards).forEach(id => { prev[id] = cards[id].stock; });
    state = s;
    if (!loaded) { buildCards(); loaded = true; }
    state.products.forEach(p => {
      if (cart[p.id] > p.stock) cart[p.id] = p.stock;   // корзина не может превышать остаток
      const c = cards[p.id];
      if (prev[p.id] !== undefined && prev[p.id] !== p.stock) {
        c.el.classList.remove('flash'); void c.el.offsetWidth; c.el.classList.add('flash');
      }
      c.stock = p.stock;
    });
    render();
  }

  /* ---------- действия ---------- */
  async function run(fn) {
    if (busy) return;
    busy = true; render();
    try { await fn(); }
    catch (e) { showMsg('bad', '<strong>Нет связи с сервером</strong>Проверьте, что сервер запущен, и повторите.'); }
    busy = false; render();
  }

  function confirmSale() {
    if (!lines().length) return;
    run(async () => {
      const items = {};
      state.products.forEach(p => { items[p.id] = cart[p.id] || 0; });
      const r = await post('/api/confirm', { items });
      if (r.state) applyState(r.state);
      if (r.ok) {
        state.products.forEach(p => { cart[p.id] = 0; });
        const s = state.sales[state.sales.length - 1];
        showMsg('ok', `<strong>Покупка оформлена. Чек № ${s.n}, ${fmt(s.total)}</strong>${s.lines.map(l => esc(l.name) + ' × ' + l.qty).join(', ')}`);
      } else if (r.reason === 'short') {
        showMsg('bad', `<strong>Заказ не оформлен, остатки не изменились</strong><ul>${r.short.map(x => `<li>${esc(x.message)}</li>`).join('')}</ul>`);
      } else {
        showMsg(r.reason === 'empty' ? 'warn' : 'bad', `<strong>Заказ не оформлен</strong>${esc(r.message || 'Попробуйте ещё раз.')}`);
      }
    });
  }

  function undo() {
    run(async () => {
      const cancelled = state.last;
      const r = await post('/api/undo');
      if (r.state) applyState(r.state);
      if (r.ok && cancelled) showMsg('warn', `<strong>Чек № ${cancelled.n} отменён</strong>Товары вернулись на склад, ${fmt(cancelled.total)} вычтено из выручки.`);
      else if (!r.ok) showMsg('bad', `<strong>Отмена невозможна</strong>${esc(r.message || '')}`);
    });
  }

  function resetShift() {
    run(async () => {
      const r = await post('/api/reset');
      state.products.forEach(p => { cart[p.id] = 0; });
      applyState(r.state);
      showMsg('warn', '<strong>Новая смена</strong>Чеки очищены, остатки вернулись к начальным.');
    });
  }

  $('confirm').addEventListener('click', confirmSale);
  $('confirm-mobile').addEventListener('click', confirmSale);
  $('undo').addEventListener('click', undo);

  const rc = $('reset-confirm');
  $('reset').addEventListener('click', () => { rc.hidden = !rc.hidden; if (!rc.hidden) $('reset-no').focus(); });
  $('reset-no').addEventListener('click', () => { rc.hidden = true; $('reset').focus(); });
  $('reset-yes').addEventListener('click', () => { rc.hidden = true; resetShift(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !rc.hidden) { rc.hidden = true; $('reset').focus(); } });

  fetch('/api/state').then(r => r.json()).then(applyState)
    .catch(() => showMsg('bad', '<strong>Нет связи с сервером</strong>Не удалось загрузить смену.'));
})();
