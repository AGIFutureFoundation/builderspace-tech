{
  // Robot catalog: group filters, dangerous-job filter and search (robots.html)
  const btns = [...document.querySelectorAll('.filters button')];
  const secs = [...document.querySelectorAll('section.fam')];
  const q = document.getElementById('q');
  const count = document.getElementById('count');
  let cur = 'all';
  const apply = () => {
    const term = (q && q.value || '').trim().toLowerCase();
    let shown = 0;
    secs.forEach(sec => {
      let n = 0;
      sec.querySelectorAll('.robot').forEach(card => {
        const ok = (cur === 'all' || cur === sec.dataset.group || (cur === 'hazard' && card.dataset.haz === '1')) &&
                   (!term || card.dataset.q.includes(term));
        card.hidden = !ok; if (ok) n++;
      });
      sec.hidden = n === 0; shown += n;
    });
    btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === cur)));
    if (count) count.textContent = `Showing ${shown} robot${shown === 1 ? '' : 's'}.`;
  };
  btns.forEach(b => b.addEventListener('click', () => {
    cur = b.dataset.f; apply();
    history.replaceState(null, '', cur === 'all' ? location.pathname : '#' + cur);
  }));
  if (q) q.addEventListener('input', apply);
  if (btns.length) {
    const h = location.hash.slice(1);
    if (btns.some(b => b.dataset.f === h)) cur = h;
    apply();
  }

  // Contact form: builds a mailto link (static site, no backend)
  const form = document.getElementById('inq');
  if (form) {
    const sel = form.querySelector('#f-type');
    const map = {pilot: 'Pilot customer', partners: 'Training partnership', investors: 'Investor materials'};
    const h = location.hash.slice(1);
    if (map[h]) sel.value = map[h];
    const want = new URLSearchParams(location.search).get('robot');
    const rsel = form.querySelector('#f-robot');
    if (want && rsel) { const o = [...rsel.options].find(o => o.dataset.key === want); if (o) rsel.value = o.value; }
    form.addEventListener('submit', ev => {
      ev.preventDefault();
      const v = n => (form.elements[n].value || '').trim();
      const out = document.getElementById('f-out');
      if (!v('name') || !v('msg')) { out.textContent = 'Please add your name and a few words about the work.'; return; }
      const subject = `${v('type')} inquiry from ${v('name')}${v('org') ? ', ' + v('org') : ''}`;
      const body = `Name: ${v('name')}\nOrganization: ${v('org')}\nLocation: ${v('loc')}\nRobot of interest: ${v('robot')}\n\n${v('msg')}\n`;
      location.href = `mailto:${form.dataset.to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      out.textContent = `Your email app should open now. If it does not, write to ${form.dataset.to}.`;
    });
  }
}
