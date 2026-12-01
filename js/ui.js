/**
 * UI — общие компоненты интерфейса: модальные окна, подтверждения,
 * опции выпадающих списков, пагинация, пустые состояния, графики.
 */
const UI = (() => {
  const { esc, icon } = Utils;
  const t = (k, p) => I18n.t(k, p);

  /** Собирает значения полей формы в объект. */
  const formData = (form) => {
    const out = {};
    Array.from(form.elements).forEach((el) => {
      if (!el.name) return;
      if (el.type === 'checkbox') {
        if (el.dataset.multi !== undefined) {
          out[el.name] = out[el.name] || [];
          if (el.checked) out[el.name].push(el.value);
        } else out[el.name] = el.checked;
      } else if (el.type === 'radio') {
        if (el.checked) out[el.name] = el.value;
      } else if (el.type === 'number') {
        out[el.name] = el.value === '' ? '' : Number(el.value);
      } else out[el.name] = typeof el.value === 'string' ? el.value.trim() : el.value;
    });
    return out;
  };

  /**
   * Модальное окно с формой.
   * onSubmit(data, ctx) — ctx.close(), ctx.error(msg). Возврат false оставляет окно открытым.
   */
  const modal = ({ title, body, submitText, cancelText, wide = false, onSubmit, onOpen, onClose, footerLeft = '', hideSubmit = false, danger = false }) => {
    const root = document.getElementById('modal-root');
    const wrap = document.createElement('div');
    wrap.className = 'modal-backdrop';
    wrap.innerHTML = `
      <form class="modal ${wide ? 'wide' : ''}" novalidate>
        <div class="modal-header">
          <h3>${esc(title)}</h3>
          <button type="button" class="icon-btn sm" data-close aria-label="Close">${icon('x')}</button>
        </div>
        <div class="modal-body">
          <div class="form-error hidden" data-error></div>
          ${body}
        </div>
        <div class="modal-footer">
          ${footerLeft ? `<div class="left">${footerLeft}</div>` : ''}
          <button type="button" class="btn btn-ghost" data-close>${esc(cancelText || t('action.cancel'))}</button>
          ${hideSubmit ? '' : `<button type="submit" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-submit>${esc(submitText || t('action.save'))}</button>`}
        </div>
      </form>`;
    root.appendChild(wrap);
    const form = wrap.querySelector('form');
    const errBox = wrap.querySelector('[data-error]');
    const submitBtn = wrap.querySelector('[data-submit]');
    let busy = false;

    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      document.removeEventListener('keydown', onKey);
      wrap.remove();
      if (onClose) onClose();
    };
    const error = (msg) => {
      if (!msg) { errBox.classList.add('hidden'); return; }
      errBox.innerHTML = msg;
      errBox.classList.remove('hidden');
      errBox.scrollIntoView({ block: 'nearest' });
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);

    wrap.addEventListener('mousedown', (e) => { if (e.target === wrap) close(); });
    wrap.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (busy || !onSubmit) { if (!onSubmit) close(); return; }
      busy = true;
      if (submitBtn) submitBtn.disabled = true;
      error('');
      try {
        const res = await onSubmit(formData(form), { close, error, form });
        if (res !== false) close();
      } catch (err) {
        console.error(err);
        error(esc(err.message || String(err)));
      } finally {
        busy = false;
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    const ctx = { close, error, form, root: wrap };
    if (onOpen) onOpen(form, ctx);
    const first = form.querySelector('.modal-body input:not([type=hidden]):not([type=checkbox]), .modal-body select, .modal-body textarea');
    if (first && window.innerWidth > 640) setTimeout(() => first.focus(), 30);
    return ctx;
  };

  const confirm = (message, { okText, danger = true, title } = {}) =>
    new Promise((resolve) => {
      let ok = false;
      modal({
        title: title || t('confirm.title'),
        body: `<p class="mt-0">${esc(message)}</p>`,
        submitText: okText || t('action.delete'),
        danger,
        onSubmit: () => { ok = true; },
        onClose: () => resolve(ok)
      });
    });

  /** Опции для <select>. */
  const options = (items, selected, { value = (x) => x.id, label = (x) => x.name, empty } = {}) => {
    const sel = selected == null ? '' : String(selected);
    let html = empty !== undefined ? `<option value="">${esc(empty)}</option>` : '';
    items.forEach((it) => {
      const v = String(value(it));
      html += `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(label(it))}</option>`;
    });
    return html;
  };

  const field = (label, control, { hint = '', full = false } = {}) =>
    `<div class="field ${full ? 'full' : ''}"><label>${esc(label)}</label>${control}${hint ? `<div class="hint">${hint}</div>` : ''}</div>`;

  const empty = (text, ic = 'calendar') => `<div class="empty">${icon(ic)}<div>${esc(text)}</div></div>`;

  /** Пагинация: возвращает срез и HTML футера. */
  const paginate = (items, page, size = 10) => {
    const pages = Math.max(1, Math.ceil(items.length / size));
    const p = Math.min(Math.max(1, page), pages);
    const from = (p - 1) * size;
    const slice = items.slice(from, from + size);
    const shown = items.length ? `${from + 1}–${from + slice.length}` : '0';
    let btns = `<button data-page="${p - 1}" ${p === 1 ? 'disabled' : ''}>‹</button>`;
    for (let i = 1; i <= pages; i++) {
      if (pages > 7 && i !== 1 && i !== pages && Math.abs(i - p) > 1) {
        if (i === 2 || i === pages - 1) btns += '<button disabled>…</button>';
        continue;
      }
      btns += `<button data-page="${i}" class="${i === p ? 'active' : ''}">${i}</button>`;
    }
    btns += `<button data-page="${p + 1}" ${p === pages ? 'disabled' : ''}>›</button>`;
    const footer = `<div class="table-footer"><span>${esc(t('table.shown', { range: shown, total: items.length }))}</span><div class="pager">${btns}</div></div>`;
    return { slice, footer, page: p, offset: from };
  };

  // ---------- Графики (Chart.js) ----------
  const charts = new Map();
  const destroyCharts = () => { charts.forEach((c) => c.destroy()); charts.clear(); };
  const chart = (canvas, config) => {
    if (!window.Chart || !canvas) {
      if (canvas) canvas.parentElement.innerHTML = empty(t('chart.unavailable'), 'chart');
      return null;
    }
    const id = canvas.id || Utils.uid('c');
    if (charts.has(id)) charts.get(id).destroy();
    const text = Utils.cssVar('--text-2');
    const grid = Utils.cssVar('--border');
    Chart.defaults.font.family = "'Inter', system-ui, sans-serif";
    Chart.defaults.color = text;
    Chart.defaults.borderColor = grid;
    config.options = Object.assign({ responsive: true, maintainAspectRatio: false, animation: { duration: 400 } }, config.options || {});
    config.options.plugins = Object.assign({ legend: { labels: { boxWidth: 12, boxHeight: 12, usePointStyle: true } } }, config.options.plugins || {});
    const c = new Chart(canvas, config);
    charts.set(id, c);
    return c;
  };

  const progress = (value, max, { invert = false } = {}) => {
    const p = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
    let tone = 'success';
    if (!invert) { if (p > 100 || value > max) tone = 'danger'; else if (p >= 90) tone = 'warning'; }
    return `<div class="progress ${tone}"><span style="width:${p}%"></span></div>`;
  };

  return { formData, modal, confirm, options, field, empty, paginate, chart, destroyCharts, progress };
})();
