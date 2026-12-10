(() => {
  'use strict';
  const groups = window.KITCHEN_MENU, shared = window.PorukamCart, byId = shared.byId, $ = s => document.querySelector(s);
  let cart = shared.read(), active = -1, menuGroups = [], scrollFrame = 0;
  const navigation = $('.navigation'), categories = $('#categories');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const money = value => value.toLocaleString('ru-RU') + ' ₽';
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const normalized = value => value.toLocaleLowerCase('ru').replace(/ё/g, 'е');
  const sections = groups.flatMap(group => group.sections);
  const sectionVariants = title => sections.filter(section => section.title === title)
    .flatMap(section => section.items.flatMap(item => item.variants));
  const burgerIds = new Set(sectionVariants('БУРГЕРЫ И СЭНДВИЧИ')
    .map(variant => variant.id).filter(id => id.split('-').includes('burger')));
  const friesId = 'kitchen-kartofel-fri';
  const sides = sectionVariants('ГАРНИРЫ').map(variant => variant.id)
    .sort((a, b) => Number(b === friesId) - Number(a === friesId));
  const addonSteps = [
    {kind:'side', title:'Добавить гарнир?', skip:'Без гарнира', ids:sides},
    {kind:'sauce', title:'Добавить соус?', skip:'Без соуса', ids:sectionVariants('СОУСЫ').map(variant => variant.id)}
  ];
  const addonsDialog = $('#burger-addons'), addonsTitle = $('#burger-addons-title');
  const addonOptions = $('#burger-addons-options'), addonsSkip = $('#burger-addons-skip');
  let addonStep = -1, addonOpener;
  categories.innerHTML = groups.map((group, index) => `<button type="button" data-category="${index}" aria-controls="category-${index}" aria-pressed="false">${esc(group.title)}</button>`).join('');
  function setActive(index) {
    if (active === index) return;
    active = index;
    for (const button of categories.querySelectorAll('[data-category]')) {
      const current = Number(button.dataset.category) === index;
      button.setAttribute('aria-pressed', String(current));
      if (current) button.setAttribute('aria-current', 'location');
      else button.removeAttribute('aria-current');
    }
    const button = categories.querySelector(`[data-category="${index}"]`);
    if (!button) return;
    const buttonRect = button.getBoundingClientRect(), navRect = categories.getBoundingClientRect();
    const left = buttonRect.left < navRect.left + 8 ? buttonRect.left - navRect.left - 8
      : buttonRect.right > navRect.right - 8 ? buttonRect.right - navRect.right + 8 : 0;
    if (left) categories.scrollBy({left, behavior:reducedMotion.matches ? 'auto' : 'smooth'});
  }
  function syncActive() {
    scrollFrame = 0;
    if ($('#search').value.trim() || !menuGroups.length) { setActive(-1); return; }
    const edge = navigation.getBoundingClientRect().bottom + 24;
    let current = menuGroups[0];
    for (const group of menuGroups) {
      if (group.getBoundingClientRect().top > edge) break;
      current = group;
    }
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) current = menuGroups[menuGroups.length - 1];
    setActive(Number(current.dataset.menuCategory));
  }
  function scheduleActive() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(syncActive);
  }
  function measureNavigation() {
    document.documentElement.style.setProperty('--menu-scroll-offset', `${navigation.offsetHeight + 20}px`);
    scheduleActive();
  }
  function renderMenu() {
    const query = normalized($('#search').value.trim());
    let result = '';
    for (const [gi, group] of groups.entries()) {
      let groupContent = '';
      for (const [si, section] of group.sections.entries()) {
        const items = section.items.filter(item => !query || normalized([item.name, item.description, group.title, section.title, ...item.variants.map(v => v.volume)].join(' ')).includes(query));
        if (!items.length) continue;
        groupContent += `<section aria-labelledby="section-${gi}-${si}"><div class="section-heading"><h2 id="section-${gi}-${si}">${esc(section.title)}</h2><span>${items.length}</span></div>${section.photo ? `<img class="section-photo" src="${esc(section.photo)}" alt="${esc(section.title)} — общая подача" width="960" height="640" loading="lazy" decoding="async">` : ''}<div class="grid">`;
        groupContent += items.map(item => {
          const variant = item.variants[0], selectId = 'choice-' + variant.id;
          const choice = item.variants.length > 1 ? `<label class="portion" for="${esc(selectId)}">Выберите вариант<select id="${esc(selectId)}">${item.variants.map(v => `<option value="${esc(v.id)}">${esc(v.volume)} · ${money(v.price)}</option>`).join('')}</select></label>` : `<span class="portion-weight">${esc(variant.volume)}</span>`;
          return `<article class="dish" data-detail="${esc(variant.id)}">${item.photo ? `<div class="dish-photo"><img src="${esc(item.photo)}" alt="${esc(item.name)}" loading="lazy" decoding="async" width="960" height="640"></div>` : ''}<h3><button type="button" class="detail-open" aria-haspopup="dialog">${esc(item.name)}</button></h3>${item.description ? `<p class="description">${esc(item.description)}</p>` : ''}<div class="dish-choice">${choice}<button type="button" class="add-dish" data-add="${esc(variant.id)}" aria-label="Добавить ${esc(item.name)}, ${esc(variant.volume)}, ${variant.price} рублей"><span>Добавить</span><strong>${money(variant.price)}</strong><span class="plus" aria-hidden="true">+</span></button></div></article>`;
        }).join('') + '</div></section>';
      }
      if (groupContent) result += `<div class="menu-group" id="category-${gi}" data-menu-category="${gi}">${groupContent}</div>`;
    }
    $('#menu').innerHTML = result || '<p class="empty-search" role="status">Ничего не нашли. Попробуйте другое название.</p>';
    menuGroups = Array.from($('#menu').querySelectorAll('[data-menu-category]'));
    syncActive();
  }
  function totals() {
    return Object.entries(cart).reduce((total, [id, count]) => ({count:total.count + count, sum:total.sum + count * byId.get(id).price}), {count:0, sum:0});
  }
  function update() {
    const total = totals();
    $('#basket-count').textContent = total.count; $('#basket-total').textContent = money(total.sum); $('#total').textContent = money(total.sum);
    $('#show-waiter').disabled = !total.count; $('#clear-cart').hidden = !total.count;
  }
  function renderCart() {
    $('#cart-items').innerHTML = Object.entries(cart).map(([id, count]) => {
      const item = byId.get(id);
      return `<article class="cart-row"><div><h3>${esc(item.name)}</h3><p>${esc(item.source)} · ${esc(item.volume)} · ${money(item.price)} за порцию</p></div><div class="quantity"><button type="button" data-change="${esc(id)}" data-step="-1" aria-label="Убрать одну порцию ${esc(item.name)}">−</button><span>${count} шт.</span><button type="button" data-change="${esc(id)}" data-step="1" aria-label="Добавить одну порцию ${esc(item.name)}" ${count >= 99 ? 'disabled' : ''}>+</button></div><div class="line-total">${money(item.price * count)}</div></article>`;
    }).join('') || '<p>Список пока пуст. Добавьте блюда и напитки из меню.</p>';
    update();
  }
  function addDish(id) {
    const before = shared.read()[id] || 0;
    cart = shared.change(id, 1);
    update();
    if ((cart[id] || 0) <= before) return false;
    $('#status').textContent = 'Добавлено: ' + byId.get(id).name + '. В списке ' + totals().count;
    return true;
  }
  function nextAddonStep() {
    const saved = shared.read();
    while (++addonStep < addonSteps.length) {
      const {kind, title, skip, ids} = addonSteps[addonStep];
      const available = ids.filter(id => (saved[id] || 0) < 99);
      if (!available.length) continue;

      addonsTitle.textContent = title;
      addonsSkip.textContent = skip;
      addonOptions.dataset.kind = kind;
      addonOptions.innerHTML = available.map(id => {
        const {name, photo, price, volume} = byId.get(id);
        const thumbnail = kind === 'side' && photo ? `<img src="${esc(photo)}" alt="" width="72" height="48">` : '';
        return `<button class="burger-addon" type="button" data-addon="${esc(id)}" aria-label="Добавить ${esc(name)}, ${esc(volume)}, ${price} рублей">
          ${thumbnail}<span class="burger-addon-info"><strong>${esc(name)}</strong><small>${esc(volume)}</small></span>
          <strong class="burger-addon-price">${money(price)}</strong>
        </button>`;
      }).join('');
      if (!addonsDialog.open) addonsDialog.showModal();
      addonsDialog.scrollTop = 0;
      addonsTitle.focus();
      return;
    }
    if (addonsDialog.open) addonsDialog.close();
  }
  function offerBurgerAddons(id, opener) {
    if (!addonsDialog || addonsDialog.open || !burgerIds.has(id)) return;
    addonOpener = opener;
    addonStep = -1;
    $('#burger-addons-context').textContent = 'В корзине: ' + byId.get(id).name;
    nextAddonStep();
  }
  addonOptions?.addEventListener('click', event => {
    const button = event.target.closest('[data-addon]');
    if (!button) return;
    if (addDish(button.dataset.addon)) {
      nextAddonStep();
    } else {
      button.disabled = true;
      addonsSkip.focus();
    }
  });
  addonsSkip?.addEventListener('click', nextAddonStep);
  $('#close-burger-addons')?.addEventListener('click', () => addonsDialog.close());
  addonsDialog?.addEventListener('click', event => {
    if (event.target !== addonsDialog) return;
    const rect = addonsDialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) addonsDialog.close();
  });
  addonsDialog?.addEventListener('close', () => {
    if (addonOpener?.isConnected && !addonOpener.disabled) addonOpener.focus({preventScroll:true});
  });
  document.addEventListener('porukam-dish-added', event => offerBurgerAddons(event.detail.id, event.target));
  $('#categories').addEventListener('click', event => {
    const button = event.target.closest('[data-category]'); if (!button) return;
    const index = Number(button.dataset.category);
    if ($('#search').value) { $('#search').value = ''; renderMenu(); }
    measureNavigation();
    setActive(index);
    button.focus({preventScroll:true});
    $(`#category-${index}`).scrollIntoView({block:'start', behavior:reducedMotion.matches ? 'auto' : 'smooth'});
  });
  $('#search').addEventListener('input', () => {
    const wasSticky = navigation.getBoundingClientRect().top <= 0;
    renderMenu();
    if (wasSticky) navigation.scrollIntoView({block:'start'});
    scheduleActive();
  });
  window.addEventListener('scroll', scheduleActive, {passive:true});
  window.addEventListener('resize', measureNavigation);
  if ('ResizeObserver' in window) {
    new ResizeObserver(measureNavigation).observe(navigation);
    new ResizeObserver(scheduleActive).observe($('#menu'));
  }
  $('#menu').addEventListener('change', event => {
    if (!event.target.matches('select')) return;
    const item = byId.get(event.target.value), button = event.target.closest('.dish').querySelector('[data-add]');
    const image = event.target.closest('.dish').querySelector('.dish-photo img');
    if (image && item.photo) image.src = item.photo;
    button.dataset.add = item.id; button.querySelector('strong').textContent = money(item.price);
    button.setAttribute('aria-label', `Добавить ${item.name}, ${item.volume}, ${item.price} рублей`);
  });
  $('#menu').addEventListener('click', event => {
    const button = event.target.closest('[data-add]'); if (!button) return;
    const id = button.dataset.add;
    if (byId.has(id) && addDish(id)) offerBurgerAddons(id, button);
  });
  $('#cart-items').addEventListener('click', event => {
    const button = event.target.closest('[data-change]'); if (!button) return;
    const id = button.dataset.change; cart = shared.change(id, Number(button.dataset.step)); renderCart();
    const next = $('#cart-items').querySelector(`[data-change="${id}"][data-step="${button.dataset.step}"]`);
    (next || $('#close-cart')).focus();
  });
  function mode(waiter) {
    $('#cart').classList.toggle('waiter', waiter); $('#cart-title').textContent = waiter ? 'Для официанта' : 'Общая корзина';
    $('#show-waiter').hidden = waiter; $('#edit-cart').hidden = !waiter;
  }
  $('#basket').addEventListener('click', () => { mode(false); renderCart(); $('#cart').showModal(); $('#close-cart').focus(); });
  $('#close-cart').addEventListener('click', () => $('#cart').close());
  $('#cart').addEventListener('click', event => {
    if (event.target !== $('#cart')) return;
    const rect = event.target.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) event.target.close();
  });
  $('#show-waiter').addEventListener('click', () => { mode(true); $('#cart').scrollTop = 0; $('#edit-cart').focus({preventScroll:true}); });
  $('#edit-cart').addEventListener('click', () => { mode(false); $('#show-waiter').focus(); });
  $('#clear-cart').addEventListener('click', () => { if (confirm('Убрать все блюда и напитки из корзины?')) { cart = shared.clear(); renderCart(); } });
  shared.subscribe(saved => { cart = saved; renderCart(); });
  measureNavigation(); renderMenu(); update();
})();


