(() => {
  const isPreview = new URLSearchParams(location.search).has('preview');
  const arriving = !isPreview && document.documentElement.classList.contains('work-arriving');
  if (!isPreview) { try { sessionStorage.removeItem('pf-enter-work'); } catch (_) {} }
  const reel = document.querySelector('.work-reel');
  if (!reel) return;
  const track = reel.querySelector('.work-track'), group = track.querySelector('.work-group');
  const originals = [...group.children];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'), key = 'pf-work-gallery-position';
  const compact = matchMedia('(max-width:600px)');
  const colors = {tracksy:'#26212e',buja:'#20292e',darkeden:'#2c2021',honeybrown:'#2e2721',mac:'#252525',graphic:'#2d2623'};
  const accents = {tracksy:'#bd96ff',buja:'#9fc6d6',darkeden:'#bd4545',honeybrown:'#c9a477',mac:'#e6e3df',graphic:'#e4b990'};
  let groupWidth = 0, current = 0, target = 0, paused = true, hovered = false, focused = false;
  let dragging = false, moved = false, startX = 0, startScroll = 0, resumeAt = 0, snapAt = 0;
  let last = 0, selected = null;
  for (const side of ['before','after']) {
    const clone = group.cloneNode(true); clone.setAttribute('aria-hidden','true');
    clone.querySelectorAll('a').forEach(a => a.tabIndex = -1);
    side === 'before' ? track.prepend(clone) : track.append(clone);
  }
  const cards = [...track.querySelectorAll('.work-card')];
  const centeredPosition = card => card.offsetLeft + card.offsetWidth / 2 - reel.clientWidth / 2;
  function nearest(position) {
    return cards.reduce((best,card) => Math.abs(centeredPosition(card)-position) < Math.abs(centeredPosition(best)-position) ? card : best, cards[0]);
  }
  function save() {
    if (!groupWidth || isPreview) return;
    try { sessionStorage.setItem(key,String(((current-groupWidth)%groupWidth+groupWidth)%groupWidth/groupWidth)); } catch (_) {}
  }
  function measure() {
    const previous = groupWidth ? (current-groupWidth)/groupWidth : null;
    cards.forEach(card => { const art=card.querySelector('.original-intro'); if (art) art.style.setProperty('--intro-scale',String(art.clientWidth/1920)); });
    groupWidth = group.offsetWidth + parseFloat(getComputedStyle(track).gap);
    let position=previous;
    if (position===null) {
      try { const stored=sessionStorage.getItem(key); if(stored!==null) position=Number(stored); } catch (_) {}
      if(position===null || !Number.isFinite(position)) position=-(reel.clientWidth-originals[0].offsetWidth)/2/groupWidth;
    }
    current=target=groupWidth+position*groupWidth;
    if(previous!==null && selected){
      const sameProject=cards.filter(card=>card.dataset.project===selected.dataset.project);
      const closest=sameProject.reduce((a,b)=>Math.abs(centeredPosition(a)-current)<Math.abs(centeredPosition(b)-current)?a:b);
      current=target=centeredPosition(closest);
    }
    reel.scrollLeft=current;
    snapAt=performance.now()+100;
  }
  function interact() { resumeAt=performance.now()+1800; snapAt=performance.now()+380; }
  function step(direction) {
    const base=nearest(target), index=cards.indexOf(base);
    const next=cards[Math.max(0,Math.min(cards.length-1,index+direction))];
    target=centeredPosition(next); interact();
  }
  window.addEventListener('wheel',event=>{
    if(event.ctrlKey || event.metaKey || document.querySelector('dialog[open]')) return;
    const delta=Math.abs(event.deltaX)>Math.abs(event.deltaY)?event.deltaX:event.deltaY;
    if(!delta) return;
    event.preventDefault();
    target+=delta*(event.deltaMode===1?16:event.deltaMode===2?reel.clientWidth:1)*.68;
    interact();
  },{passive:false});
  reel.addEventListener('mouseenter',()=>hovered=true);
  reel.addEventListener('mouseleave',()=>hovered=false);
  reel.addEventListener('focusin',event=>{
    focused=true;
    const card=event.target.closest('.work-card');
    if(card){target=centeredPosition(card);interact();}
  });
  reel.addEventListener('focusout',()=>queueMicrotask(()=>focused=reel.contains(document.activeElement)));
  reel.addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();step(event.key==='ArrowRight'?1:-1);}});
  reel.addEventListener('pointerdown',event=>{
    if(event.button!==0) return;
    dragging=true;moved=false;startX=event.clientX;startScroll=target;
  });
  reel.addEventListener('pointermove',event=>{
    if(!dragging) return;
    const delta=event.clientX-startX;
    if(Math.abs(delta)>6){
      if(!moved){reel.setPointerCapture(event.pointerId);moved=true;reel.classList.add('is-dragging');}
      target=startScroll-delta; snapAt=0;
    }
  });
  function release(){if(!dragging)return;dragging=false;reel.classList.remove('is-dragging');interact();}
  reel.addEventListener('pointerup',release);reel.addEventListener('pointercancel',release);reel.addEventListener('lostpointercapture',release);window.addEventListener('pointerup',release);
  reel.addEventListener('dragstart',event=>event.preventDefault());
  reel.addEventListener('click',event=>{
    if(moved){event.preventDefault();moved=false;return;}
    if(event.target.closest('a'))save();
  },true);
  window.addEventListener('pagehide',save);
  document.addEventListener('visibilitychange',()=>last=0);
  reduced.addEventListener('change',()=>{if(reduced.matches)paused=true;});
  new ResizeObserver(measure).observe(reel);measure();
  function frame(time){
    const dt=last?Math.min((time-last)/1000,.05):1/60;last=time;
    if(!paused&&!hovered&&!focused&&!dragging&&!document.hidden&&time>resumeAt)target+=42*dt;
    if(snapAt&&time>snapAt&&!dragging){target=centeredPosition(nearest(target));snapAt=0;}
    current=reduced.matches?target:current+(target-current)*(1-Math.exp(-dt*(dragging?12:5.5)));
    if(Math.abs(target-current)<.08)current=target;
    if(!dragging&&groupWidth){
      const shift=current<groupWidth*.5?groupWidth:current>groupWidth*1.5?-groupWidth:0;
      if(shift){current+=shift;target+=shift;}
    }
    reel.scrollLeft=current;
    const centerCard=nearest(current);
    if(centerCard!==selected){
      selected=centerCard;
      cards.forEach(card=>card.classList.toggle('is-selected',card===selected));
      const slug=selected.dataset.project;
      document.documentElement.style.setProperty('--gallery-bg',colors[slug]||'#232120');
      document.documentElement.style.setProperty('--gallery-accent',accents[slug]||'#bd96ff');

    }
    // Size follows the distance continuously, instead of starting a new animation
    // when a different card crosses the selection boundary.
    const stride=Math.abs(originals[1].offsetLeft-originals[0].offsetLeft)||reel.clientWidth;
    const growth=compact.matches ? .23 : .37;
    cards.forEach(card=>{
      const signedDistance=(centeredPosition(card)-current)/stride;
      const distance=Math.abs(signedDistance)*stride;
      const t=Math.max(0,1-distance/stride);
      const focus=t*t*(3-2*t);
      card.style.setProperty('--card-scale',String(.75+growth*focus));
      card.style.setProperty('--card-angle',String(Math.max(-12,Math.min(12,signedDistance*6)))+'deg');
      card.style.setProperty('--card-lift',String(32*(1-focus))+'px');
      card.style.setProperty('--card-brightness',String(.48+.52*focus));
      card.style.setProperty('--card-saturation',String(.88+.12*focus));
      card.style.setProperty('--stack',String(20-Math.round(Math.min(1,distance/reel.clientWidth)*10)));
    });
    requestAnimationFrame(frame);
  }
  if(arriving){
    // Keep the solid cover through navigation, until the actual introduction frames
    // are ready, then reveal the gallery once without a second live preview.
    const frames=[...group.querySelectorAll('iframe')];
    const ready=Promise.all(frames.map(frame=>new Promise(resolve=>{
      try {
        if(frame.contentDocument?.readyState==='complete' && frame.contentDocument.URL!=='about:blank'){resolve();return;}
      } catch (_) {}
      frame.addEventListener('load',resolve,{once:true});
    })));
    Promise.race([ready,new Promise(resolve=>setTimeout(resolve,1600))]).then(()=>{
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        document.documentElement.classList.add('work-arrival-reveal');
        setTimeout(()=>document.documentElement.classList.remove('work-arriving','work-arrival-reveal'),650);
      }));
    });
  }
  requestAnimationFrame(frame);
})();
