// ===== 새로고침해도 보던 위치 그대로 유지 =====
    // 인트로가 스크롤을 잠그는 구조라 브라우저 기본 복원이 맨 위로 튕기므로,
    // 스크롤 위치를 sessionStorage에 직접 저장했다가 "새로고침"일 때만 복원한다.
    // (새로고침으로 돌아온 경우 인트로 애니메이션은 건너뛴다)
    const PF_SCROLL_KEY = 'pf-scrollY:' + location.pathname;
    const pfResumeY = (function () {
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
      let isReload = false;
      try {
        const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
        isReload = nav ? nav.type === 'reload' : (performance.navigation && performance.navigation.type === 1);
      } catch (e) {}
      let saved = 0;
      try { saved = parseFloat(sessionStorage.getItem(PF_SCROLL_KEY)) || 0; } catch (e) {}
      const forceIntro = new URLSearchParams(location.search).has('intro');
      const y = (!forceIntro && isReload && saved > 0) ? saved : 0;
      if (forceIntro) window.scrollTo({top:0, behavior:'instant'});

      function save() { try { sessionStorage.setItem(PF_SCROLL_KEY, String(window.scrollY)); } catch (e) {} }
      let raf = null;
      window.addEventListener('scroll', () => {
        if (raf) return;
        raf = requestAnimationFrame(() => { raf = null; save(); });
      }, { passive: true });
      window.addEventListener('pagehide', save);

      if (y > 0) {
        // 이미지 로딩 등으로 레이아웃 높이가 바뀔 수 있어 몇 번 다시 맞춰준다.
        const restore = () => window.scrollTo(0, y);
        let userMoved = false;
        const stop = () => { userMoved = true; };
        window.addEventListener('wheel', stop, { passive: true, once: true });
        window.addEventListener('touchstart', stop, { passive: true, once: true });
        window.addEventListener('keydown', stop, { once: true });
        const safeRestore = () => { if (!userMoved) restore(); };
        restore();
        requestAnimationFrame(safeRestore);
        window.addEventListener('load', () => { safeRestore(); setTimeout(safeRestore, 300); });
      }
      return y;
    })();


    // Large project backgrounds load shortly before their section enters view.
    (function () {
      const sections = document.querySelectorAll('[data-background]');
      const load = section => {
        section.style.backgroundImage = 'url("' + section.dataset.background + '")';
        section.removeAttribute('data-background');
      };
      if (!('IntersectionObserver' in window)) { sections.forEach(load); return; }
      const backgrounds = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) { load(entry.target); backgrounds.unobserve(entry.target); }
        });
      }, { rootMargin:'900px 0px' });
      sections.forEach(section => backgrounds.observe(section));
    })();

    // 여러 섹션(hb-wrap 등)의 스크롤 진행도 계산에서 공용으로 쓰는 유틸
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

    // Water cover: scroll to enter the resume; the lens has no click effect.
    (function () {
      const introWrap=document.querySelector('.intro-wrap');
      const introPin=document.querySelector('.water-intro');
      if(!introWrap||!introPin)return;
      const root=document.documentElement;
      if(pfResumeY>0||['#about','#contact'].includes(location.hash))return;
      root.classList.add('intro-locked');
      let started=false,touchY=null;
      function removeListeners(){
        window.removeEventListener('wheel',onWheel);
        window.removeEventListener('keydown',onKey);
        window.removeEventListener('touchstart',onTouchStart);
        window.removeEventListener('touchmove',onTouchMove);
      }
      function revealResume(){
        if(started)return;started=true;removeListeners();
        window.dispatchEvent(new Event('water-intro-leaving'));
        const about=document.getElementById('about');
        if(!about){root.classList.remove('intro-locked');return;}
        const oldStyle=about.style.cssText,pinStyle=introPin.style.cssText;
        const computed=getComputedStyle(about),placeholder=document.createElement('div');
        placeholder.setAttribute('aria-hidden','true');
        Object.assign(placeholder.style,{height:about.offsetHeight+'px',marginTop:computed.marginTop,marginBottom:computed.marginBottom});
        about.before(placeholder);
        const finish=()=>{
          about.style.cssText=oldStyle;introPin.style.cssText=pinStyle;placeholder.remove();
          root.classList.remove('intro-locked');
          const align=()=>window.scrollTo({top:scrollY+about.getBoundingClientRect().top,behavior:'instant'});
          align();requestAnimationFrame(align);
          window.dispatchEvent(new Event('water-intro-settled'));
          window.dispatchEvent(new Event('scroll'));
        };
        if(typeof gsap==='undefined'||matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return;}
        Object.assign(about.style,{position:'fixed',inset:'0',width:'100%',height:'100svh',margin:'0',zIndex:'1300',overflow:'hidden',background:'#fff'});
        gsap.set(about,{xPercent:100});
        gsap.timeline({onComplete:finish})
          .to(introPin,{xPercent:-100,duration:1.25,ease:'power3.inOut'},0)
          .to(about,{xPercent:0,duration:1.25,ease:'power3.inOut'},0);
      }
      function onWheel(event){if(!event.ctrlKey&&event.deltaY>8){event.preventDefault();revealResume();}}
      function onKey(event){if(['ArrowDown','PageDown',' '].includes(event.key)&&!event.ctrlKey&&!event.metaKey){event.preventDefault();revealResume();}}
      function onTouchStart(event){touchY=event.touches[0]?.clientY??null;}
      function onTouchMove(event){if(touchY!==null&&touchY-(event.touches[0]?.clientY??touchY)>65)revealResume();}
      window.addEventListener('wheel',onWheel,{passive:false});
      window.addEventListener('keydown',onKey);
      window.addEventListener('touchstart',onTouchStart,{passive:true});
      window.addEventListener('touchmove',onTouchMove,{passive:true});
    })();

    // 그래픽 디자인: 카테고리 전환과 원본 이미지 확대
    (function () {
      const gallery = document.getElementById('graphic');
      if (!gallery) return;
      const tabs = Array.from(gallery.querySelectorAll('[role="tab"]'));
      const panels = Array.from(gallery.querySelectorAll('[role="tabpanel"]'));
      const dialog = document.querySelector('.graphic-lightbox');
      const fullImage = dialog.querySelector('.graphic-lightbox-image');
      const detailImage = dialog.querySelector('.graphic-lightbox-detail');
      const title = dialog.querySelector('.graphic-lightbox-title');
      let previousOverflow = '';
      const panelsContainer = gallery.querySelector('.graphic-panels');
      let panelHeightFrame = 0;
      function keepPanelHeight() {
        let tallest = 0;
        const width = panelsContainer.clientWidth;
        panels.forEach(panel => {
          const oldStyle = panel.style.cssText;
          panel.style.cssText += ';position:absolute;visibility:hidden;display:block;width:' + width + 'px;';
          tallest = Math.max(tallest, panel.offsetHeight);
          panel.style.cssText = oldStyle;
        });
        panelsContainer.style.minHeight = (tallest + parseFloat(getComputedStyle(panelsContainer).paddingTop)) + 'px';
      }
      function schedulePanelHeight() {
        cancelAnimationFrame(panelHeightFrame);
        panelHeightFrame = requestAnimationFrame(keepPanelHeight);
      }
      gallery.querySelectorAll('img').forEach(image => image.addEventListener('load', schedulePanelHeight));
      window.addEventListener('resize', schedulePanelHeight);
      if (document.fonts) document.fonts.ready.then(schedulePanelHeight);
      keepPanelHeight();
      function selectTab(tab, moveFocus) {
        tabs.forEach(item => {
          const selected = item === tab;
          item.setAttribute('aria-selected', String(selected));
          item.tabIndex = selected ? 0 : -1;
        });
        panels.forEach(panel => { panel.hidden = panel.id !== tab.getAttribute('aria-controls'); });
        if (moveFocus) tab.focus({ preventScroll:true });
      }
      tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => selectTab(tab, false));
        tab.addEventListener('keydown', event => {
          let next;
          if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
          if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
          if (event.key === 'Home') next = 0;
          if (event.key === 'End') next = tabs.length - 1;
          if (next !== undefined) { event.preventDefault(); selectTab(tabs[next], true); }
        });
      });
      const banner = gallery.querySelector('#graphic-panel-banner');
      const bannerRows = Array.from(banner.querySelectorAll('.graphic-banner-row'));
      const bannerToggle = banner.querySelector('.graphic-banner-toggle');
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      const bannerTracks = bannerRows.map(row => {
        const original = row.firstElementChild;
        const duplicate = original.cloneNode(true);
        duplicate.setAttribute('aria-hidden', 'true');
        duplicate.querySelectorAll('button').forEach(button => { button.tabIndex = -1; });
        row.append(duplicate);
        return { row, original, duplicate };
      });
      let bannerPlaying = !reducedMotion.matches;
      let bannerFrame = 0;
      let bannerVisible = false;
      let previousTime = 0;
      let fractionalPixels = 0;
      let bannerTouchTime = 0;
      function animateBanners(now) {
        const step = Math.min(now - (previousTime || now), 50) * 0.07;
        previousTime = now;
        const hovering = window.matchMedia('(hover: hover)').matches && bannerRows.some(row => row.matches(':hover'));
        if (!hovering && !bannerRows.some(row => row.matches(':focus-within')) &&
            !dialog.open && now > bannerTouchTime) {
          fractionalPixels += step;
          const pixels = Math.floor(fractionalPixels);
          fractionalPixels -= pixels;
          if (pixels) bannerTracks.forEach(({ row, original }) => {
            const cycle = original.getBoundingClientRect().width;
            if (cycle) row.scrollLeft = (row.scrollLeft + pixels) % cycle;
          });
        }
        bannerFrame = requestAnimationFrame(animateBanners);
      }
      function updateBannerMotion() {
        bannerToggle.textContent = bannerPlaying ? '자동 이동 멈추기' : '자동 이동 재생';
        if (bannerPlaying && bannerVisible && !document.hidden) {
          if (!bannerFrame) bannerFrame = requestAnimationFrame(animateBanners);
        } else if (bannerFrame) {
          cancelAnimationFrame(bannerFrame);
          bannerFrame = 0;
          previousTime = 0;
        }
      }
      bannerToggle.hidden = false;
      bannerToggle.addEventListener('click', () => {
        bannerPlaying = !bannerPlaying;
        updateBannerMotion();
      });
      bannerRows.forEach(row => {
        row.addEventListener('touchstart', () => { bannerTouchTime = Infinity; }, { passive:true });
        ['touchend', 'touchcancel'].forEach(event => {
          row.addEventListener(event, () => { bannerTouchTime = performance.now() + 1600; }, { passive:true });
        });
      });
      new IntersectionObserver(([entry]) => {
        bannerVisible = entry.isIntersecting;
        updateBannerMotion();
      }).observe(banner);
      document.addEventListener('visibilitychange', updateBannerMotion);
      reducedMotion.addEventListener('change', event => {
        bannerPlaying = !event.matches;
        updateBannerMotion();
      });

      (function setupPosterLoop() {
      const poster = gallery.querySelector('#graphic-panel-poster');
      const posterRows = Array.from(poster.querySelectorAll('.graphic-poster-row'));
      const posterToggle = poster.querySelector('.graphic-poster-toggle');
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      const posterTracks = posterRows.map(row => {
        const original = row.firstElementChild;
        const duplicate = original.cloneNode(true);
        duplicate.setAttribute('aria-hidden', 'true');
        duplicate.querySelectorAll('button').forEach(button => { button.tabIndex = -1; });
        row.append(duplicate);
        return { row, original, duplicate };
      });
      let posterPlaying = !reducedMotion.matches;
      let posterFrame = 0;
      let posterVisible = false;
      let previousTime = 0;
      let fractionalPixels = 0;
      let posterTouchTime = 0;
      function animatePosters(now) {
        const step = Math.min(now - (previousTime || now), 50) * 0.07;
        previousTime = now;
        const hovering = window.matchMedia('(hover: hover)').matches && posterRows.some(row => row.matches(':hover'));
        if (!hovering && !posterRows.some(row => row.matches(':focus-within')) &&
            !dialog.open && now > posterTouchTime) {
          fractionalPixels += step;
          const pixels = Math.floor(fractionalPixels);
          fractionalPixels -= pixels;
          if (pixels) posterTracks.forEach(({ row, original }) => {
            const cycle = original.getBoundingClientRect().width;
            if (cycle) row.scrollLeft = (row.scrollLeft + pixels) % cycle;
          });
        }
        posterFrame = requestAnimationFrame(animatePosters);
      }
      function updatePosterMotion() {
        posterToggle.textContent = posterPlaying ? '자동 이동 멈추기' : '자동 이동 재생';
        if (posterPlaying && posterVisible && !document.hidden) {
          if (!posterFrame) posterFrame = requestAnimationFrame(animatePosters);
        } else if (posterFrame) {
          cancelAnimationFrame(posterFrame);
          posterFrame = 0;
          previousTime = 0;
        }
      }
      posterToggle.hidden = false;
      posterToggle.addEventListener('click', () => {
        posterPlaying = !posterPlaying;
        updatePosterMotion();
      });
      posterRows.forEach(row => {
        row.addEventListener('touchstart', () => { posterTouchTime = Infinity; }, { passive:true });
        ['touchend', 'touchcancel'].forEach(event => {
          row.addEventListener(event, () => { posterTouchTime = performance.now() + 1600; }, { passive:true });
        });
      });
      new IntersectionObserver(([entry]) => {
        posterVisible = entry.isIntersecting;
        updatePosterMotion();
      }).observe(poster);
      document.addEventListener('visibilitychange', updatePosterMotion);
      reducedMotion.addEventListener('change', event => {
        posterPlaying = !event.matches;
        updatePosterMotion();
      });

      })();

      gallery.querySelectorAll('.graphic-card-button').forEach(button => {
        button.addEventListener('click', () => {
          fullImage.src = button.dataset.full;
          fullImage.alt = button.dataset.title;
          detailImage.hidden = !button.dataset.detail;
          if (button.dataset.detail) {
            detailImage.src = button.dataset.detail;
            detailImage.alt = button.dataset.title + ' 전체';
          } else {
            detailImage.removeAttribute('src');
            detailImage.alt = '';
          }
          title.textContent = button.dataset.title;
          previousOverflow = document.body.style.overflow;
          dialog.showModal();
          dialog.scrollTop = 0;
          document.body.style.overflow = 'hidden';
        });
      });
      dialog.querySelector('.graphic-lightbox-close').addEventListener('click', () => dialog.close());
      dialog.addEventListener('click', event => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
      });
      dialog.addEventListener('close', () => {
        document.body.style.overflow = previousOverflow;
        fullImage.removeAttribute('src');
        detailImage.removeAttribute('src');
        detailImage.hidden = true;
      });
      gallery.querySelector('.graphic-top').addEventListener('click', () => {
        gallery.scrollIntoView({ behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block:'start' });
      });
    })();


    // Index project navigation
    (function () {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
      document.querySelectorAll('.index a.proj').forEach(card => {
        card.addEventListener('click', event => {
          if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          const target = document.getElementById(card.dataset.previewTarget);
          if (!target) return;
          event.preventDefault();
          target.scrollIntoView({ behavior:reduced.matches ? 'auto' : 'smooth', block:'start' });
        });
      });
    })();
    // 목차: 스크롤로 진입하면 항목들이 아래에서 순서대로 스르륵 등장
    const indexSec = document.querySelector('.index');
    if (indexSec) {
      const ioIndex = new IntersectionObserver((entries) => {
        entries.forEach(e => { if (e.isIntersecting) { indexSec.classList.add('reveal'); ioIndex.disconnect(); } });
      }, { threshold: 0.15 });
      ioIndex.observe(indexSec);
    }

    // 이력 항목: 화면에 들어오는 순서대로 한 번씩 부드럽게 등장
    (function () {
      const resume = document.querySelector('.resume');
      if (!resume) return;
      const blocks = Array.from(resume.querySelectorAll('.block')).sort((a, b) => parseInt(a.querySelector('.resume-number').textContent) - parseInt(b.querySelector('.resume-number').textContent));
      const targets = [resume.querySelector('.left'), ...blocks].filter(Boolean);
      const observer = new IntersectionObserver(entries => {
        const entering = entries.filter(entry => entry.isIntersecting)
          .sort((a, b) => targets.indexOf(a.target) - targets.indexOf(b.target));
        entering.forEach((entry, index) => {
          entry.target.style.transitionDelay = (index * 220) + 'ms';
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      }, { threshold:.12, rootMargin:'0px 0px -40px 0px' });
      targets.forEach(target => observer.observe(target));
    })();

    // 프로젝트 상세(Honeybrown / MAC 등): 섹션이 고정된 채 노트북 화면 이미지가
    // 위→아래 끝까지 스크롤되고, 다 내려가면 고정이 풀리며 다음 섹션으로 넘어감
    document.querySelectorAll('.hb-wrap').forEach((wrap) => {
      const fade = wrap.querySelector('.hb-fade');
      const screen = wrap.querySelector('.hb-screen');
      const screenImg = screen ? screen.querySelector('img') : null;

      function render() {
        const vh = window.innerHeight;
        const wrapTop = wrap.offsetTop;
        const pinDist = wrap.offsetHeight - vh;

        // 진입 그라데이션
        const enter = clamp((window.scrollY - (wrapTop - vh)) / vh, 0, 1);
        if (fade) fade.style.opacity = String(1 - enter);

        // 고정 구간 진행도 0 → 1
        const p = clamp((window.scrollY - wrapTop) / pinDist, 0, 1);

        // 화면 이미지: 처음(헤더)을 잠깐 보여준 뒤 중간 구간에서 끝까지 스크롤
        const t = clamp((p - 0.12) / 0.82, 0, 1);
        if (screenImg) {
          const max = screenImg.offsetHeight - screen.clientHeight;
          if (max > 0) screenImg.style.transform = `translateY(${-t * max}px)`;
        }
      }
      window.addEventListener('scroll', () => requestAnimationFrame(render), { passive: true });
      window.addEventListener('resize', render);
      if (screenImg && screenImg.complete) render();
      else if (screenImg) screenImg.addEventListener('load', render);
      else render();
    });

    // 상단 네비게이션: 인트로를 지나면 등장 + 부드러운 스크롤 이동 + 현재 섹션 표시
    (function () {
      const nav = document.getElementById('topNav');
      if (!nav) return;
      const introWrap = document.querySelector('.intro-wrap');
      const links = Array.from(nav.querySelectorAll('.top-nav-link'));
      const targets = links
        .map(a => ({ link: a, el: document.getElementById(a.dataset.target) }))
        .filter(t => t.el);

      // 클릭 시 부드럽게 이동 (로고 포함)
      Array.from(nav.querySelectorAll('a[data-target]')).forEach(a => {
        a.addEventListener('click', (e) => {
          const el = document.getElementById(a.dataset.target);
          if (!el) return;
          e.preventDefault();
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      });

      function update() {
        // 인트로 섹션이 화면 위로 지나가면(=표지를 내리면) 네비게이션 표시
        if (document.body.dataset.page !== 'home') { nav.classList.add('show'); return; }
        const show = introWrap
          ? introWrap.getBoundingClientRect().bottom <= window.innerHeight * 0.6
          : window.scrollY > window.innerHeight * 0.6;
        nav.classList.toggle('show', show);

        // 뷰포트 40% 선을 기준으로 현재 섹션 판별
        // (섹션이 변형된 컨테이너 안에 있어 offsetTop이 부정확하므로 rect 사용)
        // CONTACT 타겟은 ABOUT 섹션 내부에 있어 문서상 WORK/GRAPHIC보다 앞서 나오므로,
        // 링크 배열 순서가 아니라 "선을 넘은 섹션 중 선에 가장 가까운(top이 가장 큰) 섹션"을
        // 고르는 방식으로 판별해야 순서와 무관하게 정확한 현재 섹션이 나온다.
        const line = window.innerHeight * 0.4;
        let current = null;
        let bestTop = -Infinity;
        targets.forEach(t => {
          const top = t.el.getBoundingClientRect().top;
          if (top <= line && top > bestTop) { bestTop = top; current = t.link; }
        });
        links.forEach(a => a.classList.toggle('active', a === current));
      }
      window.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
      window.addEventListener('resize', update);
      update();
    })();
  