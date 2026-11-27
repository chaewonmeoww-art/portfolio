// Scroll chapter transition; existing gallery controls and scrolling remain native.
(() => {
  const chapter = document.getElementById('graphicChapter');
  const gallery = document.getElementById('graphic');
  const heading = document.getElementById('graphicTitle');
  const pin = chapter?.querySelector('.graphic-chapter-pin');
  const overlay = chapter?.querySelector('.graphic-chapter-overlay');
  const title = chapter?.querySelector('.graphic-chapter-title');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!chapter || !gallery || !heading || reduced.matches) return;
  const content = [...gallery.querySelectorAll('.graphic-toolbar,.graphic-panels,.graphic-footer')];
  const clamp = value => Math.max(0,Math.min(1,value));
  const smooth = value => { value=clamp(value);return value*value*(3-2*value); };
  const lerp = (a,b,t) => a+(b-a)*t;
  let current=0, frame=0, geometry, entered=false;
  function measure() {
    const headingRect=heading.getBoundingClientRect(), pinRect=pin.getBoundingClientRect();
    const style=getComputedStyle(heading);
    chapter.style.setProperty('--chapter-content-height',Math.max(gallery.offsetHeight,innerHeight)+'px');
    geometry={x:headingRect.left-pinRect.left,y:headingRect.top-pinRect.top,font:parseFloat(style.fontSize),line:style.lineHeight};
    schedule();
  }
  function render() {
    frame=0;
    let chapterTop=chapter.getBoundingClientRect().top;
    if (chapterTop > innerHeight * .4) {
      entered=false;
      chapter.classList.remove('is-chapter-entered');
    }
    if (!entered && chapterTop <= innerHeight * .12 && chapterTop > -innerHeight * 1.6) {
      entered=true;
      chapter.classList.add('is-chapter-entered');
      if (chapterTop > 0) {
        window.scrollTo({top:window.scrollY+chapterTop,behavior:'instant'});
        chapterTop=0;
      }
    }
    const target=clamp(-chapterTop/(innerHeight*1.6));
    current+=(target-current)*0.045;
    if(Math.abs(target-current)<0.0001)current=target;
    const move=smooth((current-.12)/.68),color=smooth((current-.15)/.60);
    const reveal=smooth((current-.80)/.20);
    title.style.fontSize=lerp(innerWidth*.10,geometry.font,move)+'px';
    title.style.left=lerp(pin.clientWidth/2,geometry.x,move)+'px';
    title.style.top=lerp(innerHeight/2,geometry.y,move)+'px';
    title.style.transform=`translate(${-50*(1-move)}%,${-50*(1-move)}%)`;
    title.style.lineHeight=lerp(1,parseFloat(geometry.line)/geometry.font,move);
    const bg=Math.round(lerp(17,255,color)),ink=Math.round(lerp(255,0,color));
    overlay.style.backgroundColor=`rgb(${bg},${bg},${bg})`;
    title.style.color=`rgb(${ink},${ink},${ink})`;
    // The real title stays hidden until the moving title reaches its exact geometry.
    overlay.style.opacity=1-reveal;
    heading.style.opacity=reveal;
    content.forEach(el=>{el.style.opacity=reveal;el.style.transform=`translateY(${35*(1-reveal)}px)`;el.style.pointerEvents=reveal<.99?'none':'';});
    overlay.style.visibility=(!entered || current>=.999)?'hidden':'visible';
    if(current!==target)frame=requestAnimationFrame(render);
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(render);}
  chapter.classList.add('is-chapter-ready');
  measure();
  const resize=new ResizeObserver(measure);resize.observe(gallery);resize.observe(heading);
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',measure);
  document.fonts?.ready.then(measure);
  reduced.addEventListener('change',e=>{if(!e.matches)return;cancelAnimationFrame(frame);resize.disconnect();window.removeEventListener('scroll',schedule);window.removeEventListener('resize',measure);chapter.classList.remove('is-chapter-ready');heading.style.removeProperty('opacity');content.forEach(el=>{el.style.removeProperty('opacity');el.style.removeProperty('transform');el.style.removeProperty('pointer-events');});});
})();
