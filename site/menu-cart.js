(() => {
  'use strict';
  const key = 'porukam-menu-cart-v1', legacy = ['porukam-kitchen-cart-v1', 'porukam-bar-cart-v1'];
  const byId = new Map();
  for (const [groups, source] of [[window.KITCHEN_MENU, 'Кухня'], [window.BAR_MENU, 'Бар']]) {
    for (const group of groups || []) for (const section of group.sections) for (const item of section.items) {
      for (const variant of item.variants) byId.set(variant.id, {...variant, name:item.name, photo:variant.photo || item.photo, source});
    }
  }
  const clean = value => {
    const result = {};
    if (value && typeof value === 'object' && !Array.isArray(value)) for (const [id, n] of Object.entries(value)) {
      if (byId.has(id) && Number.isInteger(n) && n > 0 && n <= 99) result[id] = n;
    }
    return result;
  };
  let memory = {};
  const parse = value => { try { return clean(JSON.parse(value)); } catch { return {}; } };
  function read() {
    try { const raw = localStorage.getItem(key); if (raw !== null) memory = parse(raw); } catch {}
    return {...memory};
  }
  function save(cart) {
    memory = clean(cart);
    try { localStorage.setItem(key, JSON.stringify(memory)); } catch {}
    return {...memory};
  }
  try {
    if (localStorage.getItem(key) === null) {
      for (const oldKey of legacy) Object.assign(memory, parse(localStorage.getItem(oldKey)));
      localStorage.setItem(key, JSON.stringify(memory));
      for (const oldKey of legacy) localStorage.removeItem(oldKey);
    }
  } catch {}
  // Store individual servings so that a set and three separate taps cost the same.
  const money = n => n.toLocaleString('ru-RU') + ' ₽';
  function amount(item, count) {
    const free = item.freeEvery ? Math.floor(count / item.freeEvery) : 0;
    return (count - free) * item.price;
  }
  function totals(cart) {
    let count = 0, sum = 0;
    for (const [id, n] of Object.entries(cart)) {
      count += n;
      sum += amount(byId.get(id), n);
    }
    return {count, sum};
  }
  function linePrice(item, count) {
    const regular = item.price * count, total = amount(item, count);
    if (total === regular) return money(total);
    return `<span class="set-price"><s>${money(regular)}</s> <strong>${money(total)}</strong><small>${item.freeEvery - 1}+1 · Экономия ${money(regular - total)}</small></span>`;
  }
  function bundleButton(item, esc) {
    if (!item.freeEvery) return '';
    const n = item.freeEvery, size = n + ' × ' + item.volume;
    return `<button type="button" class="variant bundle" data-bundle="${esc(item.id)}" aria-label="Добавить ${esc(item.name)}, ${esc(size)} за ${money(amount(item,n))} вместо ${money(item.price*n)}"><span>${esc(size)}</span>${linePrice(item,n)}<span class="plus" aria-hidden="true">+</span></button>`;
  }
  window.PorukamCart = {
    byId, read, totals, amount, linePrice, bundleButton,
    change(id, step) {
      const cart = read();
      const item = byId.get(id);
      if (!item || !(step === 1 || step === -1 || (item.freeEvery && step === item.freeEvery))) return cart;
      const n = Math.max(0, (cart[id] || 0) + step);
      if (n > 99) return cart;
      if (n) cart[id] = n; else delete cart[id];
      return save(cart);
    },
    clear: () => save({}),
    subscribe(fn) {
      window.addEventListener('porukam-cart-changed', () => fn(read()));
      window.addEventListener('storage', event => { if (event.key === key || event.key === null) { if (event.newValue === null) memory = {}; fn(read()); } });
      window.addEventListener('pageshow', () => fn(read()));
    }
  };
})();
