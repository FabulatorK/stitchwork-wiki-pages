(() => {
  const box = document.querySelector('.lookup[data-lookup="traps"]');
  const data = window.STITCHWORK_TRAPS, textEl = document.getElementById('traps-text');
  if (!box || !data || !textEl) return;
  const t = JSON.parse(textEl.textContent), ui = t.ui || {}, moments = t.moments || {};
  const MAX = 100;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fmt = (s, v) => String(s || '').replace(/\{(\w+)\}/g, (_, k) => v[k]);

  const md = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, a, u) => `<a href="${u.replace(/\.md(#|$)/, '.html$1')}">${a}</a>`);

  const norm = s => s.toLowerCase().replace(/(\D)\d+$/, '$1');

  const rows = [...data.checked.map(r => ({ ...r, checked: true })), ...data.scanned.map(r => ({ ...r, evidence: 'scanned' }))];
  for (const r of rows) {
    const m = moments[r.id] || {}, parts = [r.id, m.name, ...(r.names || []), (ui.types || {})[r.trap], ...(r.scenes || [])];
    for (const p of [r.expected, ...r.real]) if (p) parts.push(p.place, p.stem, p.path, ...(p.clips || []), ...(p.examples || []));
    r.hay = parts.filter(Boolean).join(' ').toLowerCase();
  }

  const types = Object.keys(ui.types || {}).filter(k => rows.some(r => r.trap === k));
  box.innerHTML = `<input type="search" class="lookup-input" style="width:100%;max-width:32em" aria-label="${esc(ui.label)}" placeholder="${esc(ui.search)}">
<div class="lookup-filters" role="group">${['', ...types].map(k =>
    `<button type="button" data-type="${k}" aria-pressed="${k ? 'false' : 'true'}">${esc(k ? ui.types[k] : ui.all)}</button>`).join(' ')}</div>
<p class="lookup-status" aria-live="polite"></p><ul class="lookup-results"></ul>`;
  const input = box.querySelector('input'), status = box.querySelector('.lookup-status'), list = box.querySelector('ul');
  let type = '';

  const place = p => `${esc(p.place)}${p.stem ? ` · <code>${esc(p.stem)}${p.frames ? ` ${p.frames[0]}–${p.frames[1]}` : ''}</code>` : ''}`;
  const item = r => {
    const m = moments[r.id] || {}, title = m.name || (r.real[0].stem ? r.real[0].stem : r.real[0].place);
    const real = r.real.map(p => `<li>${place(p)}${p.path ? `<br><code style="overflow-wrap:anywhere">${esc(p.path)}</code> <button type="button" data-copy="${esc(p.path)}">${esc(ui.copy)}</button>` : ''}` +
      `${p.clips && p.clips.length ? `<br><small>${esc(ui.clips)}: ${p.clips.map(esc).join(', ')}</small>` : ''}` +
      `${p.examples && p.examples.length ? `<br><small>${esc(ui.names)}: ${p.examples.slice(0, 6).map(esc).join(', ')}${p.examples.length > 6 ? ' …' : ''}</small>` : ''}</li>`).join('');
    return `<li><strong>${md(title)}</strong> <small>· ${esc((ui.types || {})[r.trap] || r.trap)} · ${esc((ui.evidence || {})[r.evidence] || r.evidence)}</small>` +
      `${m.note ? `<br>${md(m.note)}` : ''}` +
      `${r.expected ? `<br><small>${esc(ui.look)}: ${place(r.expected)}</small>` : ''}` +
      `<br><small>${esc(ui.real)}:</small><ul>${real}</ul>` +
      `${r.scenes && r.scenes.length ? `<small>${esc(ui.scenes)}: ${r.scenes.map(esc).join(', ')}</small>` : ''}</li>`;
  };

  const show = () => {
    const words = input.value.trim().split(/\s+/).filter(Boolean).map(norm);

    const hits = rows.filter(r => (!type || r.trap === type) && (words.length ? words.every(w => r.hay.includes(w)) : r.checked || type));
    list.innerHTML = hits.slice(0, MAX).map(item).join('');
    status.textContent = !hits.length ? ui.none : hits.length > MAX ? fmt(ui.more, { shown: MAX, n: hits.length })
      : hits.length === 1 ? ui.one : fmt(ui.count, { n: hits.length });
  };

  input.addEventListener('input', show);
  box.querySelector('.lookup-filters').addEventListener('click', e => {
    const b = e.target.closest('button[data-type]');
    if (!b) return;
    type = b.dataset.type;
    for (const x of box.querySelectorAll('.lookup-filters button')) x.setAttribute('aria-pressed', String(x === b));
    show();
  });
  list.addEventListener('click', e => {
    const b = e.target.closest('button[data-copy]');
    if (!b) return;
    const done = () => { b.textContent = ui.copied; setTimeout(() => { b.textContent = ui.copy; }, 1500); };
    const fallback = () => {
      const a = document.createElement('textarea'); a.value = b.dataset.copy; document.body.appendChild(a); a.select();
      document.execCommand('copy'); a.remove(); done();
    };
    if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copy).then(done, fallback); else fallback();
  });
  show();
})();
