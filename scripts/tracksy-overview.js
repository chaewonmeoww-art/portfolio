(() => {
  const title = document.querySelector('.proc-tracksy .tov-title');
  const description = document.querySelector('.proc-tracksy .tov-desc');
  if (!title || !description) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches || !('IntersectionObserver' in window)) return;

  title.setAttribute('aria-label', title.innerText.replace(/\s+/g, ' ').trim());
  const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  const letters = [];
  nodes.forEach(node => {
    const fragment = document.createDocumentFragment();
    Array.from(node.textContent).forEach(letter => {
      const span = document.createElement('span');
      span.className = 'tov-typed-char';
      span.setAttribute('aria-hidden', 'true');
      span.textContent = letter;
      letters.push(span);
      fragment.append(span);
    });
    node.replaceWith(fragment);
  });
  const lines = description.innerHTML.split(/<br\s*\/?\s*>/i);
  description.replaceChildren();
  lines.forEach((line, i) => {
    const span = document.createElement('span');
    span.className = 'tov-description-line';
    span.style.setProperty('--line', i);
    span.innerHTML = line;
    description.append(span);
  });
  description.classList.add('is-preparing');
  const character = document.querySelector('.proc-tracksy .tov-char');
  character?.classList.add('is-awaiting-typing');
  let readyTimer;
  const revealCharacter = () => {
    character?.classList.add('is-character-revealed');
    clearTimeout(readyTimer);
    readyTimer = setTimeout(() => {
      title.closest('.proc-tracksy').dataset.overviewReady = 'true';
      window.dispatchEvent(new Event('tracksy-overview-ready'));
    }, motion.matches ? 0 : 1150);
  };
  let started = false, frame, previous = 0;
  const finish = () => {
    cancelAnimationFrame(frame);
    letters.forEach(letter => { letter.classList.add('is-visible'); letter.classList.remove('is-caret'); });
    description.classList.add('is-revealed');
    title.dataset.typing = 'complete';
    revealCharacter();
  };
  const observer = new IntersectionObserver(entries => {
    if (started || !entries.some(entry => entry.isIntersecting)) return;
    started = true;
    observer.disconnect();
    title.dataset.typing = 'running';
    const start = performance.now();
    const type = now => {
      const count = Math.min(letters.length, Math.floor((now - start) / 70) + 1);
      if (previous) letters[previous - 1].classList.remove('is-caret');
      for (let i = previous; i < count; i++) letters[i].classList.add('is-visible');
      if (count) letters[count - 1].classList.add('is-caret');
      previous = count;
      if (count < letters.length) frame = requestAnimationFrame(type);
      else {
        description.classList.add('is-revealed');
        title.dataset.typing = 'complete';
    revealCharacter();
        setTimeout(() => letters.at(-1)?.classList.remove('is-caret'), 650);
      }
    };
    frame = requestAnimationFrame(type);
  }, { threshold: 0.45 });
  observer.observe(title);
  motion.addEventListener('change', event => { if (event.matches) { observer.disconnect(); finish(); } });
})();

(() => {
  const section = document.querySelector('.tky-background');
  const title = document.getElementById('tracksyBackgroundTitle');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!section || !title || !('IntersectionObserver' in window) || motion.matches) return;
  const cards = Array.from(section.querySelectorAll('.tky-background-card'));
  section.classList.add('is-chat-ready');
  title.setAttribute('aria-label', title.innerText.replace(/\s+/g, ' ').trim());
  const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  const letters = [];
  nodes.forEach(node => {
    const fragment = document.createDocumentFragment();
    Array.from(node.textContent).forEach(text => {
      const span = document.createElement('span');
      span.className = 'tky-background-letter';
      span.setAttribute('aria-hidden', 'true');
      span.textContent = text;
      letters.push(span);
      fragment.append(span);
    });
    node.replaceWith(fragment);
  });
  let started = false, complete = false, frame, count = 0;
  const reached = new Set();
  const revealReached = () => {
    if (!complete) return;
    cards.forEach((card, i) => {
      if (reached.has(i)) card.classList.add('is-message-visible');
    });
  };
  const finish = () => {
    cancelAnimationFrame(frame);
    complete = true;
    letters.forEach(letter => {letter.classList.add('is-visible');letter.classList.remove('is-caret');});
    title.dataset.typing = 'complete';
    revealReached();
  };
  const titleObserver = new IntersectionObserver(entries => {
    if (started || !entries.some(entry => entry.isIntersecting)) return;
    started = true;
    titleObserver.disconnect();
    title.dataset.typing = 'running';
    const start = performance.now();
    const type = now => {
      const next = Math.min(letters.length, Math.floor((now - start) / 55) + 1);
      if (count) letters[count - 1].classList.remove('is-caret');
      for (let i = count; i < next; i++) letters[i].classList.add('is-visible');
      count = next;
      if (count < letters.length) {
        letters[count - 1]?.classList.add('is-caret');
        frame = requestAnimationFrame(type);
      } else finish();
    };
    frame = requestAnimationFrame(type);
  }, {threshold:0.4});
  const cardObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const index = cards.indexOf(entry.target);
      for (let i = 0; i <= index; i++) reached.add(i);
      cardObserver.unobserve(entry.target);
    });
    // Keep direct jumps below the title readable without requiring a scroll back.
    if (!started && title.getBoundingClientRect().bottom < 0) {
      started = true;
      titleObserver.disconnect();
      finish();
    }
    revealReached();
  }, {threshold:0.16,rootMargin:'0px 0px -12% 0px'});
  titleObserver.observe(title);
  cards.forEach(card => cardObserver.observe(card));
  motion.addEventListener('change', event => {
    if (!event.matches) return;
    titleObserver.disconnect();cardObserver.disconnect();
    cards.forEach((_, i) => reached.add(i));finish();
  });
})();

(() => {
  const section = document.querySelector('.tky-architecture');
  const overview = document.querySelector('.proc-tracksy');
  const title = overview?.querySelector('.tov-title');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!section || !('IntersectionObserver' in window) || motion.matches) return;
  let inView = false, done = false;
  section.classList.add('is-architecture-pending');
  const reveal = () => {
    if (!inView || done) return;
    // A direct jump below the overview should still show the diagram.
    const skipped = !title?.dataset.typing && overview?.getBoundingClientRect().bottom <= 0;
    if (overview && overview.dataset.overviewReady !== 'true' && !skipped && !motion.matches) return;
    done = true;
    section.classList.add('is-architecture-visible');
    observer.disconnect();
    window.removeEventListener('tracksy-overview-ready', reveal);
  };
  const observer = new IntersectionObserver(entries => {
    inView = entries.some(entry => entry.isIntersecting);
    reveal();
  }, { threshold: 0.12 });
  window.addEventListener('tracksy-overview-ready', reveal);
  motion.addEventListener('change', event => { if (event.matches) {
    section.classList.add('is-architecture-visible');
    done = true;
    observer.disconnect();
    window.removeEventListener('tracksy-overview-ready', reveal);
  } });
  observer.observe(section);
})();


// Tracksy case-study motion: each content type has its own entrance rhythm.
(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches || !('IntersectionObserver' in window)) return;
  const pending = new Set();
  const timers = new Set();
  let problemReadyAt = 0;
  const observe = (selector, effect, step = 140, afterProblem = false) => {
    const nodes = [...document.querySelectorAll(selector)];
    if (!nodes.length) return;
    nodes.forEach(node => { node.classList.add('tky-motion-pending'); node.dataset.tkyMotion = effect; pending.add(node); });
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      let wait = afterProblem ? Math.max(0, problemReadyAt - performance.now()) : 0;
      if (effect === 'problem') problemReadyAt = performance.now() + (nodes.length - 1) * step + 700;
      nodes.forEach((node, index) => {
        const timer = setTimeout(() => {
          timers.delete(timer);
          node.classList.remove('tky-motion-pending');
          node.classList.add('tky-motion-enter');
          pending.delete(node);
        }, wait + index * step);
        timers.add(timer);
      });
    }, {threshold:0.12, rootMargin:'0px 0px -5% 0px'});
    nodes.forEach(node => observer.observe(node));
    motion.addEventListener('change', event => {
      if (!event.matches) return;
      observer.disconnect();
      timers.forEach(clearTimeout);
      pending.forEach(node => node.classList.remove('tky-motion-pending'));
      pending.clear();
    });
  };
  observe('.tky-problem-summary-heading', 'heading');
  observe('.tky-problem-summary-grid article', 'problem', 190);
  observe('.tky-solution-inner', 'solution', 0, true);
  observe('.tky-process-intro', 'heading');
  observe('.tky-process-phones figure', 'phone', 160);
  observe('.tky-process-details article', 'detail', 180);
  observe('.tky-usability-copy > .tky-usability-label, .tky-usability-copy > h2', 'heading', 100);
  observe('.tky-usability-phones img', 'pair', 200);
  observe('.tky-usability-list li', 'detail', 230);
  observe('.tky-record-flow-heading', 'heading');
  observe('.tky-record-flow-steps figure', 'flow', 240);
  observe('.tky-record-flow-result', 'result', 0);
  observe('.tky-core-heading', 'heading');
  observe('.tky-core-phones figure', 'core', 170);
})();
