// One-time entrances for Darkeden, Honeybrown and MAC; no scroll interception.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches || !('IntersectionObserver' in window)) return;
  const nodes = [];
  document.querySelectorAll('[data-case-motion]').forEach(section => {
    section.querySelectorAll('.hb-text,.process-over,.process-title,.pcard,.tobe-title,.tobe-sub,.tobe-shot,.dsys-title,.ds-card').forEach(el => {
      el.classList.add('case-motion-pending');
      if (el.matches('.ds-card')) {
        el.style.setProperty('--case-delay', Math.min([...el.parentElement.children].indexOf(el), 3) * 140 + 'ms');
      }
      nodes.push(el);
    });
  });
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.remove('case-motion-pending');
      entry.target.classList.add('case-motion-enter');
      observer.unobserve(entry.target);
    });
  }, {threshold:.06,rootMargin:'0px 0px -4% 0px'});
  nodes.forEach(el => observer.observe(el));
  reduced.addEventListener('change', e => {
    if (!e.matches) return;
    observer.disconnect();
    nodes.forEach(el => el.classList.remove('case-motion-pending','case-motion-enter'));
  });
})();

// Every To-Be annotation starts independently as its own scroll position is reached.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const items = [...document.querySelectorAll('.tobe .tb-item')];
  if (reduced.matches || !('IntersectionObserver' in window)) return;
  items.forEach(item => item.classList.add('tobe-awaiting'));
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const item = entry.target;
      [...item.querySelectorAll('.tb-head, li')].forEach((line, index) => {
        line.style.setProperty('--tobe-delay', index * 130 + 'ms');
      });
      item.classList.remove('tobe-awaiting');
      item.classList.add('tobe-arrived');
      observer.unobserve(item);
    });
  }, {threshold:.18, rootMargin:'0px 0px -14% 0px'});
  items.forEach(item => observer.observe(item));
  reduced.addEventListener('change', event => {
    if (!event.matches) return;
    observer.disconnect();
    items.forEach(item => item.classList.remove('tobe-awaiting','tobe-arrived'));
  });
})();
