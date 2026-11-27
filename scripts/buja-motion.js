// Scroll entrances scoped to the Buja tour case study.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches || !('IntersectionObserver' in window)) return;
  const observers = [];
  const timers = new Set();
  const nodes = new Set();
  function group(selector, effect, stagger = 150) {
    const items = [...document.querySelectorAll(selector)];
    if (!items.length) return;
    items.forEach(el => { el.classList.add('buja-motion-pending'); el.dataset.bujaMotion = effect; nodes.add(el); });
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      items.forEach((el, i) => {
        const timer = setTimeout(() => {
          timers.delete(timer);
          el.classList.remove('buja-motion-pending');
          el.classList.add('buja-motion-enter');
        }, i * stagger);
        timers.add(timer);
      });
    }, {threshold:.14, rootMargin:'0px 0px -5% 0px'});
    items.forEach(el => observer.observe(el));
    observers.push(observer);
  }
  group('#proj-buja .hb-text', 'intro');
  group('.buja-prob-over,.buja-prob-title,.buja-prob-sub', 'title', 130);
  group('.buja-prob-line', 'line', 0);
  group('.buja-prob-card', 'card', 170);
  group('.buja-comp .buja-sec-over', 'title');
  group('.buja-table thead', 'title');
  group('.buja-table tbody tr', 'row', 130);
  group('.buja-comp-note', 'note');
  group('.buja-proc .buja-sec-over', 'title');
  group('.buja-step,.buja-step-arrow', 'step', 110);
  group('.dsys-buja .dsys-title', 'title');
  group('.dsys-buja .ds-card', 'system', 190);
  reduced.addEventListener('change', e => {
    if (!e.matches) return;
    observers.forEach(observer => observer.disconnect());
    timers.forEach(clearTimeout);
    nodes.forEach(el => { el.classList.remove('buja-motion-pending','buja-motion-enter'); });
  });
})();
