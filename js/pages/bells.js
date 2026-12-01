/**
 * Звонки — расписание звонков для 1-й и 2-й смены, перемены,
 * автозаполнение по длительности урока и перемен.
 */
(() => {
  const { esc, icon } = Utils;
  const t = (k, p) => I18n.t(k, p);

  const validate = (rows) => {
    for (let i = 0; i < rows.length; i++) {
      const s = Utils.toMin(rows[i].start), e = Utils.toMin(rows[i].end);
      if (!rows[i].start || !rows[i].end || e <= s) throw new Error(t('bells.errRange', { n: i + 1 }));
      if (i > 0 && s < Utils.toMin(rows[i - 1].end)) throw new Error(t('bells.errOrder', { n: i + 1 }));
    }
  };

  const table = (shift, rows, editable) => `
    <div class="card">
      <div class="card-header"><h3>${esc(t('filter.shift', { n: shift }))}</h3>
        ${editable ? `<div style="display:flex;gap:8px"><button class="btn btn-ghost btn-sm" data-auto="${shift}">${icon('wand')} ${esc(t('bells.auto'))}</button>
        <button class="btn btn-ghost btn-sm" data-addrow="${shift}">${icon('plus')}</button></div>` : ''}</div>
      <div class="table-wrap"><table class="table">
        <thead><tr><th>${esc(t('tt.lesson'))}</th><th>${esc(t('bells.start'))}</th><th>${esc(t('bells.end'))}</th><th>${esc(t('bells.duration'))}</th><th>${esc(t('bells.break'))}</th>${editable ? '<th></th>' : ''}</tr></thead>
        <tbody>${rows.map((r, i) => {
          const dur = Utils.toMin(r.end) - Utils.toMin(r.start);
          const brk = rows[i + 1] ? Utils.toMin(rows[i + 1].start) - Utils.toMin(r.end) : null;
          return `<tr>
            <td><b>${i + 1}</b></td>
            <td>${editable ? `<input type="time" class="input" style="max-width:130px" data-shift="${shift}" data-i="${i}" data-k="start" value="${esc(r.start)}">` : esc(r.start)}</td>
            <td>${editable ? `<input type="time" class="input" style="max-width:130px" data-shift="${shift}" data-i="${i}" data-k="end" value="${esc(r.end)}">` : esc(r.end)}</td>
            <td>${dur > 0 ? `${dur} ${esc(t('unit.min'))}` : '—'}</td>
            <td>${brk !== null ? `<span class="badge ${brk >= 15 ? 'success' : brk < 5 ? 'danger' : 'muted'}">${brk} ${esc(t('unit.min'))}</span>` : '—'}</td>
            ${editable ? `<td><button class="icon-btn sm danger" data-delrow="${shift}" data-i="${i}">${icon('trash')}</button></td>` : ''}
          </tr>`;
        }).join('')}</tbody></table></div>
    </div>`;

  const render = (view) => {
    const editable = Store.canEdit();
    const s = Store.settings();
    const draft = { 1: JSON.parse(JSON.stringify(s.bells1 || [])), 2: JSON.parse(JSON.stringify(s.bells2 || [])) };
    const usesShift2 = Store.get('classes').some((c) => Number(c.shift) === 2);

    const paint = () => {
      view.innerHTML = `
        <div class="stack">
          <div class="grid grid-2">${table(1, draft[1], editable)}${table(2, draft[2], editable)}</div>
          ${!usesShift2 ? `<div class="insight">${icon('info')} ${esc(t('bells.shift2Hint'))}</div>` : ''}
          ${editable ? `<div><button class="btn btn-primary" data-save>${icon('check')} ${esc(t('action.save'))}</button></div>` : ''}
        </div>`;
      view.querySelectorAll('input[data-k]').forEach((inp) => {
        inp.onchange = () => { draft[inp.dataset.shift][Number(inp.dataset.i)][inp.dataset.k] = inp.value; paint(); };
      });
      view.querySelectorAll('[data-addrow]').forEach((b) => {
        b.onclick = () => {
          const rows = draft[b.dataset.addrow];
          const last = rows[rows.length - 1];
          const st = last ? Utils.toMin(last.end) + 10 : 480;
          rows.push({ start: Utils.fromMin(st), end: Utils.fromMin(st + 45) });
          paint();
        };
      });
      view.querySelectorAll('[data-delrow]').forEach((b) => { b.onclick = () => { draft[b.dataset.delrow].splice(Number(b.dataset.i), 1); paint(); }; });
      view.querySelectorAll('[data-auto]').forEach((b) => { b.onclick = () => autoModal(Number(b.dataset.auto), draft, paint); });
      const save = view.querySelector('[data-save]');
      if (save) save.onclick = async () => {
        try { validate(draft[1]); validate(draft[2]); } catch (e) { Utils.toast(e.message, 'error'); return; }
        if (draft[1].length < Store.lessonsPerDay()) { Utils.toast(t('bells.errCount', { n: Store.lessonsPerDay() }), 'error'); return; }
        await Store.save('settings', { ...Store.settings(), id: 'main', bells1: draft[1], bells2: draft[2] });
        Utils.toast(t('toast.saved'));
      };
    };
    paint();
  };

  const autoModal = (shift, draft, paint) => {
    UI.modal({
      title: t('bells.auto'),
      body: `<div class="form-grid">
        ${UI.field(t('bells.firstStart'), `<input type="time" class="input" name="start" value="${shift === 2 ? '13:00' : '08:00'}">`)}
        ${UI.field(t('bells.count'), `<input type="number" class="input" name="count" min="1" max="12" value="${Math.max(Store.lessonsPerDay(), 8)}">`)}
        ${UI.field(t('bells.duration'), `<input type="number" class="input" name="dur" min="20" max="90" value="45">`)}
        ${UI.field(t('bells.break'), `<input type="number" class="input" name="brk" min="0" max="60" value="10">`)}
        ${UI.field(t('bells.bigBreak'), `<input type="number" class="input" name="big" min="0" max="60" value="20">`)}
        ${UI.field(t('bells.bigAfter'), `<input type="number" class="input" name="after" min="1" max="12" value="3">`)}
      </div>`,
      submitText: t('action.apply'),
      onSubmit: (f, ctx) => {
        if (!f.start || !(f.count >= 1) || !(f.dur >= 20)) { ctx.error(esc(t('valid.required'))); return false; }
        const rows = [];
        let m = Utils.toMin(f.start);
        for (let i = 1; i <= f.count; i++) {
          rows.push({ start: Utils.fromMin(m), end: Utils.fromMin(m + f.dur) });
          m += f.dur + (i === Number(f.after) ? Number(f.big) : Number(f.brk));
        }
        if (m > 24 * 60) { ctx.error(esc(t('bells.errDay'))); return false; }
        draft[shift] = rows;
        paint();
      }
    });
  };

  Router.register('bells', { icon: 'bell', roles: ['admin', 'teacher', 'student', 'pending'], render });
})();
