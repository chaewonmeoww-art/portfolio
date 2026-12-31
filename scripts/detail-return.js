(() => {
  const hint=document.querySelector('.detail-return');
  if(!hint) return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let amount=0,lastInput=0,boundarySince=0,leaving=false,touchY=null,touchReady=false,resetTimer=0;
  const atEnd=()=>scrollY+innerHeight>=document.documentElement.scrollHeight-8;
  const blocked=()=>!!document.querySelector('dialog[open]');
  function clear(){amount=0;hint.style.setProperty('--return-progress','0');}
  function boundary(){
    if(!atEnd()){boundarySince=0;clear();}
    else if(!boundarySince)boundarySince=performance.now();
  }
  function advance(delta){
    if(leaving||blocked()||!atEnd())return;
    const now=performance.now();
    if(now-lastInput>1400)amount=0;
    lastInput=now;amount=Math.min(240,amount+Math.min(delta,160));
    hint.style.setProperty('--return-progress',String(amount/240));
    clearTimeout(resetTimer);
    if(amount<240){resetTimer=setTimeout(clear,1600);return;}
    leaving=true;
    document.body.classList.add('detail-returning');
    setTimeout(()=>location.assign('work.html'),reduced.matches?0:260);
  }
  window.addEventListener('scroll',boundary,{passive:true});
  window.addEventListener('wheel',event=>{
    if(event.ctrlKey||event.metaKey||blocked()||Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
    if(event.deltaY<=0){clear();return;}
    boundary();
    if(!boundarySince||performance.now()-boundarySince<250)return;
    const unit=event.deltaMode===1?16:event.deltaMode===2?innerHeight:1;
    advance(event.deltaY*unit);
  },{passive:true});
  window.addEventListener('touchstart',event=>{
    touchY=event.touches[0]?.clientY??null;touchReady=atEnd()&&!blocked();
  },{passive:true});
  window.addEventListener('touchend',event=>{
    if(touchReady&&touchY!==null){const delta=touchY-(event.changedTouches[0]?.clientY??touchY);if(delta>40)advance(delta*2);else if(delta<0)clear();}
    touchY=null;
  },{passive:true});
  window.addEventListener('keydown',event=>{
    if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||blocked()||!atEnd())return;
    if(event.target.closest('a,button,input,textarea,select,[contenteditable="true"]'))return;
    if(['ArrowDown','PageDown',' '].includes(event.key)){event.preventDefault();advance(120);}
    else if(['ArrowUp','PageUp'].includes(event.key))clear();
  });
  window.addEventListener('pageshow',()=>{leaving=false;boundarySince=0;clearTimeout(resetTimer);clear();document.body.classList.remove('detail-returning');boundary();});
  new IntersectionObserver(entries=>{
    if(!entries.some(entry=>entry.isIntersecting))return;
    const prefetch=document.createElement('link');prefetch.rel='prefetch';prefetch.href='work.html';document.head.append(prefetch);
  },{threshold:.1}).observe(hint);
  boundary();
})();
