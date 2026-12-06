{
  // Robot filters on robots.html
  const btns = document.querySelectorAll('.filters button');
  const fams = document.querySelectorAll('section.fam');
  const apply = f => {
    btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === f)));
    fams.forEach(s => { s.hidden = !(f === 'all' || s.dataset.family === f); });
  };
  btns.forEach(b => b.addEventListener('click', () => {
    apply(b.dataset.f);
    history.replaceState(null, '', b.dataset.f === 'all' ? location.pathname : '#' + b.dataset.f);
  }));
  if (btns.length && ['core', 'trades', 'danger'].includes(location.hash.slice(1))) apply(location.hash.slice(1));

  // Contact form: builds a mailto link (static site, no backend)
  const form = document.getElementById('inq');
  if (form) {
    const pre = new URLSearchParams(location.search).get('type');
    const sel = form.querySelector('#f-type');
    const map = {pilot: 'Pilot customer', partners: 'Training partnership', investors: 'Investor materials'};
    const h = location.hash.slice(1);
    if (map[pre || h]) sel.value = map[pre || h];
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
