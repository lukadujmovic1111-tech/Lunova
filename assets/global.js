/* =============================================================
   LUNOVA — global.js
   Vanilla JS, no dependencies.
   ============================================================= */
(function () {
  'use strict';

  const root = document.documentElement;
  const body = document.body;

  /* ---------- Utilities ---------- */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  function lockScroll(lock) {
    body.classList.toggle('scroll-locked', lock);
  }

  function imageUrl(url, width) {
    if (!url) return '';
    if (url.indexOf('?') === -1) return url + '?width=' + width;
    if (/[?&]width=/.test(url)) return url.replace(/([?&])width=\d+/, '$1width=' + width);
    return url + '&width=' + width;
  }

  /* ---------- Money formatting ---------- */
  function formatMoney(cents, format) {
    if (typeof cents === 'string') cents = cents.replace('.', '');
    const fmt = format || window.LunovaMoneyFormat || '{{amount}} €';
    function num(value, precision, thousands, decimal) {
      precision = precision == null ? 2 : precision;
      thousands = thousands == null ? ',' : thousands;
      decimal = decimal == null ? '.' : decimal;
      if (isNaN(value) || value == null) return '0';
      value = (value / 100.0).toFixed(precision);
      const parts = value.split('.');
      const dollars = parts[0].replace(/(\d)(?=(\d\d\d)+(?!\d))/g, '$1' + thousands);
      const centsPart = parts[1] ? decimal + parts[1] : '';
      return dollars + centsPart;
    }
    return fmt.replace(/\{\{\s*(\w+)\s*\}\}/, function (m, key) {
      switch (key) {
        case 'amount': return num(cents, 2, ',', '.');
        case 'amount_no_decimals': return num(cents, 0, ',', '.');
        case 'amount_with_comma_separator': return num(cents, 2, '.', ',');
        case 'amount_no_decimals_with_comma_separator': return num(cents, 0, '.', ',');
        case 'amount_with_space_separator': return num(cents, 2, ' ', ',');
        case 'amount_no_decimals_with_space_separator': return num(cents, 0, ' ', '');
        case 'amount_with_apostrophe_separator': return num(cents, 2, "'", '.');
        default: return num(cents, 2, ',', '.');
      }
    });
  }
  window.LunovaFormatMoney = formatMoney;

  /* ---------- Overlay / panel manager ---------- */
  let overlay = $('#drawer-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'drawer-overlay';
    overlay.className = 'drawer-overlay';
    body.appendChild(overlay);
  }
  let activePanel = null;

  function openPanel(panel) {
    if (!panel) return;
    if (activePanel && activePanel !== panel) closePanel();
    activePanel = panel;
    panel.classList.add('is-open');
    panel.setAttribute('aria-hidden', 'false');
    overlay.classList.add('is-open');
    lockScroll(true);
    const focusable = panel.querySelector('[autofocus], input, button, a');
    if (focusable) setTimeout(() => focusable.focus({ preventScroll: true }), 60);
  }
  function closePanel() {
    if (!activePanel) return;
    activePanel.classList.remove('is-open');
    activePanel.setAttribute('aria-hidden', 'true');
    activePanel = null;
    overlay.classList.remove('is-open');
    lockScroll(false);
  }
  window.LunovaClosePanel = closePanel;

  overlay.addEventListener('click', closePanel);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanel(); });

  document.addEventListener('click', (e) => {
    const openTrigger = e.target.closest('[data-panel-open]');
    if (openTrigger) {
      const sel = openTrigger.getAttribute('data-panel-open');
      const panel = $(sel);
      if (panel) { e.preventDefault(); openPanel(panel); }
      return;
    }
    if (e.target.closest('[data-panel-close]')) { e.preventDefault(); closePanel(); }
  });

  /* ---------- Header scroll state ---------- */
  const headerWrap = $('.header-wrap');
  if (headerWrap) {
    const onScroll = () => headerWrap.classList.toggle('is-scrolled', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- Announcement dismiss ---------- */
  $$('[data-announcement-dismiss]').forEach((btn) => {
    const bar = btn.closest('[data-announcement]');
    const key = 'lunova-announce-' + (bar?.dataset.announcementId || '1');
    if (bar && localStorage.getItem(key) === 'dismissed') bar.style.display = 'none';
    btn.addEventListener('click', () => {
      if (bar) { bar.style.display = 'none'; localStorage.setItem(key, 'dismissed'); }
    });
  });

  /* ---------- Cart API ---------- */
  const Cart = {
    async get() {
      const r = await fetch('/cart.js', { headers: { 'Accept': 'application/json' } });
      return r.json();
    },
    async add(formData) {
      const r = await fetch('/cart/add.js', {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: formData
      });
      if (!r.ok) { const err = await r.json(); throw err; }
      return r.json();
    },
    async change(line, quantity) {
      const r = await fetch('/cart/change.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ line, quantity })
      });
      return r.json();
    }
  };
  window.LunovaCart = Cart;

  function updateCartCount(count) {
    $$('.cart-count').forEach((el) => {
      el.textContent = count;
      el.hidden = count < 1;
    });
  }

  /* ---------- Cart Drawer ---------- */
  class CartDrawer extends HTMLElement {
    constructor() {
      super();
      this.body = this.querySelector('[data-cart-body]');
      this.footer = this.querySelector('[data-cart-footer]');
      this.money = this.dataset.moneyFormat || window.LunovaMoneyFormat;
    }
    connectedCallback() {
      this.addEventListener('click', (e) => {
        const remove = e.target.closest('[data-line-remove]');
        if (remove) { e.preventDefault(); this.changeLine(remove.dataset.line, 0); }
        const step = e.target.closest('[data-line-step]');
        if (step) {
          const current = parseInt(step.parentNode.querySelector('input').value, 10);
          const next = step.dataset.lineStep === 'up' ? current + 1 : current - 1;
          this.changeLine(step.dataset.line, Math.max(0, next));
        }
      });
    }
    async open() { openPanel(this); await this.refresh(); }
    async changeLine(line, qty) {
      this.classList.add('is-loading');
      const cart = await Cart.change(parseInt(line, 10), qty);
      this.render(cart);
      updateCartCount(cart.item_count);
      this.classList.remove('is-loading');
    }
    async refresh() {
      const cart = await Cart.get();
      this.render(cart);
      updateCartCount(cart.item_count);
    }
    render(cart) {
      if (!this.body) return;
      if (cart.item_count === 0) {
        this.body.innerHTML = `<div class="cart-drawer__empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h2.2l2.2 12.4a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 2-1.6L21 7H6"/></svg>
          <p>${this.dataset.emptyText || 'Dein Warenkorb ist leer.'}</p>
          <button class="btn btn--outline btn--sm" data-panel-close type="button">${this.dataset.continueText || 'Weiter stöbern'}</button>
        </div>`;
        if (this.footer) this.footer.hidden = true;
        return;
      }
      if (this.footer) this.footer.hidden = false;
      this.body.innerHTML = cart.items.map((item, i) => this.lineHtml(item, i + 1)).join('');
      const subtotalEl = this.querySelector('[data-cart-subtotal]');
      if (subtotalEl) subtotalEl.textContent = formatMoney(cart.items_subtotal_price, this.money);
    }
    lineHtml(item, line) {
      const img = item.image ? `<img src="${imageUrl(item.image, 160)}" alt="${item.product_title}" loading="lazy" width="76" height="76">` : '';
      const compare = (item.original_line_price > item.final_line_price)
        ? `<span class="price__compare">${formatMoney(item.original_line_price, this.money)}</span>` : '';
      const variant = (item.variant_title && item.variant_title !== 'Default Title')
        ? `<p class="line-item__variant">${item.variant_title}</p>` : '';
      return `<div class="line-item" data-line-item>
        <a class="line-item__media" href="${item.url}">${img}</a>
        <div class="line-item__content">
          <a href="${item.url}"><p class="line-item__title">${item.product_title}</p></a>
          ${variant}
          <div class="line-item__row">
            <div class="qty">
              <button type="button" data-line-step="down" data-line="${line}" aria-label="Menge verringern">&minus;</button>
              <input type="text" value="${item.quantity}" readonly aria-label="Menge">
              <button type="button" data-line-step="up" data-line="${line}" aria-label="Menge erhöhen">&plus;</button>
            </div>
            <div class="line-item__price">${compare} ${formatMoney(item.final_line_price, this.money)}</div>
          </div>
          <button class="line-item__remove" type="button" data-line-remove data-line="${line}">${this.dataset.removeText || 'Entfernen'}</button>
        </div>
      </div>`;
    }
  }
  customElements.define('cart-drawer', CartDrawer);

  function getCartDrawer() { return $('cart-drawer'); }

  // open cart triggers
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-cart-open]');
    if (!t) return;
    const drawer = getCartDrawer();
    if (drawer && root.dataset.cartType !== 'page') { e.preventDefault(); drawer.open(); }
  });

  /* ---------- Product form (add to cart) ---------- */
  class ProductForm extends HTMLElement {
    constructor() {
      super();
      this.form = this.querySelector('form');
      this.button = this.querySelector('[type="submit"]');
      if (this.form) this.form.addEventListener('submit', this.onSubmit.bind(this));
    }
    async onSubmit(e) {
      if (this.dataset.ajax === 'false') return;
      e.preventDefault();
      if (this.button) { this.button.classList.add('is-loading'); this.button.setAttribute('aria-disabled', 'true'); }
      try {
        const data = new FormData(this.form);
        const drawer = getCartDrawer();
        if (drawer) data.append('sections_url', window.location.pathname);
        await Cart.add(data);
        const cart = await Cart.get();
        updateCartCount(cart.item_count);
        if (drawer && root.dataset.cartType !== 'page') {
          drawer.render(cart); openPanel(drawer);
        } else {
          window.location.href = '/cart';
        }
      } catch (err) {
        this.showError(err && err.description ? err.description : 'Ein Fehler ist aufgetreten.');
      } finally {
        if (this.button) { this.button.classList.remove('is-loading'); this.button.removeAttribute('aria-disabled'); }
      }
    }
    showError(msg) {
      let el = this.querySelector('[data-form-error]');
      if (!el) { el = document.createElement('p'); el.className = 'form-status'; el.style.color = 'var(--color-accent)'; el.setAttribute('data-form-error', ''); this.appendChild(el); }
      el.textContent = msg;
    }
  }
  customElements.define('product-form', ProductForm);

  /* ---------- Quantity inputs (generic) ---------- */
  document.addEventListener('click', (e) => {
    const step = e.target.closest('[data-qty-step]');
    if (!step) return;
    const wrap = step.closest('.qty');
    const input = wrap && wrap.querySelector('input');
    if (!input) return;
    const min = parseInt(input.getAttribute('min') || '1', 10);
    let val = parseInt(input.value, 10) || min;
    val = step.dataset.qtyStep === 'up' ? val + 1 : Math.max(min, val - 1);
    input.value = val;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });

  /* ---------- Variant selection ---------- */
  class VariantSelector extends HTMLElement {
    constructor() {
      super();
      this.variants = JSON.parse(this.querySelector('[data-variants-json]')?.textContent || '[]');
      this.idInput = this.querySelector('[data-variant-id]');
      this.priceEl = this.querySelector('[data-variant-price]');
      this.compareEl = this.querySelector('[data-variant-compare]');
      this.button = this.querySelector('[data-add-button]');
      this.money = this.dataset.moneyFormat || window.LunovaMoneyFormat;
      this.addEventListener('change', this.onChange.bind(this));
    }
    get selectedOptions() {
      return $$('[data-option-input]:checked, select[data-option-input]', this).map((el) => el.value);
    }
    onChange() {
      const opts = this.selectedOptions;
      const match = this.variants.find((v) => v.options.every((o, i) => o === opts[i]));
      if (!match) { this.setUnavailable(); return; }
      if (this.idInput) this.idInput.value = match.id;
      if (this.priceEl) this.priceEl.innerHTML = this.priceHtml(match);
      this.updateButton(match);
      this.updateUrl(match);
      this.dispatchEvent(new CustomEvent('variant:change', { bubbles: true, detail: { variant: match } }));
    }
    priceHtml(v) {
      if (v.compare_at_price && v.compare_at_price > v.price) {
        return `<span class="price__sale">${formatMoney(v.price, this.money)}</span> <span class="price__compare">${formatMoney(v.compare_at_price, this.money)}</span>`;
      }
      return formatMoney(v.price, this.money);
    }
    updateButton(v) {
      if (!this.button) return;
      if (v.available) { this.button.disabled = false; this.button.querySelector('[data-add-text]').textContent = this.button.dataset.addText || 'In den Warenkorb'; }
      else { this.button.disabled = true; this.button.querySelector('[data-add-text]').textContent = this.button.dataset.soldoutText || 'Ausverkauft'; }
    }
    setUnavailable() {
      if (this.button) { this.button.disabled = true; this.button.querySelector('[data-add-text]').textContent = 'Nicht verfügbar'; }
    }
    updateUrl(v) {
      if (!v || this.dataset.updateUrl === 'false') return;
      window.history.replaceState({}, '', `${this.dataset.url}?variant=${v.id}`);
    }
  }
  customElements.define('variant-selector', VariantSelector);

  /* ---------- Product gallery ---------- */
  $$('[data-gallery]').forEach((gallery) => {
    const main = gallery.querySelector('[data-gallery-main] img');
    gallery.querySelectorAll('[data-gallery-thumb]').forEach((thumb) => {
      thumb.addEventListener('click', () => {
        gallery.querySelectorAll('[data-gallery-thumb]').forEach((t) => t.classList.remove('is-active'));
        thumb.classList.add('is-active');
        if (main) { main.src = thumb.dataset.full || thumb.querySelector('img').src; main.alt = thumb.querySelector('img').alt; }
      });
    });
  });

  /* ---------- Sliders ---------- */
  $$('[data-slider]').forEach((wrap) => {
    const track = wrap.querySelector('.slider');
    const prev = wrap.querySelector('[data-slider-prev]');
    const next = wrap.querySelector('[data-slider-next]');
    if (!track) return;
    const scrollAmount = () => {
      const first = track.children[0];
      const gap = parseFloat(getComputedStyle(track).columnGap || '16');
      return first ? first.getBoundingClientRect().width + gap : 320;
    };
    const update = () => {
      if (!prev || !next) return;
      prev.disabled = track.scrollLeft < 6;
      next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 6;
    };
    prev && prev.addEventListener('click', () => track.scrollBy({ left: -scrollAmount(), behavior: 'smooth' }));
    next && next.addEventListener('click', () => track.scrollBy({ left: scrollAmount(), behavior: 'smooth' }));
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  });

  /* ---------- Before / After ---------- */
  $$('[data-beforeafter]').forEach((el) => {
    const range = el.querySelector('input[type="range"]');
    if (!range) return;
    const set = () => el.style.setProperty('--pos', range.value + '%');
    range.addEventListener('input', set);
    set();
  });

  /* ---------- Exclusive accordions (mobile menu / FAQ optional) ---------- */
  $$('[data-accordion-exclusive]').forEach((group) => {
    group.addEventListener('toggle', (e) => {
      const item = e.target;
      if (item.open) {
        group.querySelectorAll('details[open]').forEach((d) => { if (d !== item) d.open = false; });
      }
    }, true);
  });

  /* ---------- Reveal on scroll ---------- */
  if (root.dataset.animations !== 'false' && 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.classList.add('reveals-armed');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    const observe = () => $$('.reveal:not(.is-visible)').forEach((el) => io.observe(el));
    observe();
    document.addEventListener('shopify:section:load', observe);
  } else {
    $$('.reveal').forEach((el) => el.classList.add('is-visible'));
  }

  /* ---------- Newsletter inline status (Shopify customer form) ---------- */
  $$('[data-newsletter-form]').forEach((form) => {
    if (window.location.search.indexOf('customer_posted=true') !== -1) {
      const status = form.querySelector('[data-newsletter-status]');
      if (status) { status.textContent = form.dataset.successText || 'Vielen Dank!'; status.classList.add('form-status--success'); }
    }
  });

})();
