/* Resume -> works: a deliberate downward scroll at the end changes the page. */
(() => {
  if (document.body.dataset.page !== 'home') return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let leaving = false, boundarySince = 0, wheelTotal = 0, lastWheel = 0, touchY = null, touchAtEnd = false;
  const atEnd = () => scrollY + innerHeight >= document.documentElement.scrollHeight - 8;
  let scene = null;
  function prepareScene() {
    if (scene || reduced.matches) return;
    scene = document.createElement('div');
    scene.className = 'work-space-stage';
    scene.setAttribute('aria-hidden', 'true');
    document.body.append(scene);
  }
  function updateBoundary() {
    if (scrollY + innerHeight > document.documentElement.scrollHeight - 400) prepareScene();
    if (!atEnd()) { boundarySince = 0; wheelTotal = 0; }
    else if (!boundarySince) boundarySince = performance.now();
  }
  function openWorks() {
    if (leaving || document.documentElement.classList.contains('intro-locked')) return;
    leaving = true;
    if (reduced.matches) { location.assign('work.html'); return; }
    prepareScene();
    let navigated = false;
    const go = () => {
      if (navigated) return;
      navigated = true;
      try { sessionStorage.setItem('pf-enter-work', 'blackout'); } catch (_) {}
      location.assign('work.html');
    };
    scene.addEventListener('transitionend', event => {
      if (event.target === scene && event.propertyName === 'opacity') go();
    });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      scene.classList.add('is-playing');
      document.body.classList.add('space-departing');
      setTimeout(go, 700);
    }));
  }
  function nestedScroller(target, dx, dy) {
    for (let el = target instanceof Element ? target : null; el && el !== document.body; el = el.parentElement) {
      const css = getComputedStyle(el);
      if (/(auto|scroll)/.test(css.overflowY) && el.scrollHeight > el.clientHeight + 2 && el.scrollTop + el.clientHeight < el.scrollHeight - 2) return true;
      if (Math.abs(dx) > Math.abs(dy) && /(auto|scroll)/.test(css.overflowX) && el.scrollWidth > el.clientWidth) return true;
    }
    return false;
  }
  window.addEventListener('scroll', updateBoundary, {passive:true});
  window.addEventListener('wheel', event => {
    updateBoundary();
    if (event.ctrlKey || event.deltaY <= 0 || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !atEnd() || nestedScroller(event.target,event.deltaX,event.deltaY)) { wheelTotal = 0; return; }
    const now = performance.now();
    if (now - boundarySince < 300) return;
    if (now-lastWheel > 350) wheelTotal = 0;
    lastWheel = now;
    wheelTotal += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
    if (wheelTotal >= 65) openWorks();
  }, {passive:true});
  window.addEventListener('touchstart', event => {
    touchY = event.touches[0]?.clientY ?? null;
    touchAtEnd = atEnd() && !nestedScroller(event.target,0,1);
  }, {passive:true});
  window.addEventListener('touchend', event => {
    if (touchAtEnd && touchY !== null && touchY-(event.changedTouches[0]?.clientY ?? touchY) > 65) openWorks();
    touchY = null;
  }, {passive:true});
  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || !atEnd()) return;
    if (event.target.closest('a,button,input,textarea,select,[contenteditable="true"]')) return;
    if (['ArrowDown','PageDown',' '].includes(event.key)) { event.preventDefault(); openWorks(); }
  });
  window.addEventListener('pageshow', () => {
    leaving = false; boundarySince = 0; wheelTotal = 0;
    document.body.classList.remove('space-departing');
    scene?.remove(); scene = null;
    updateBoundary();
  });
  updateBoundary();
})();
