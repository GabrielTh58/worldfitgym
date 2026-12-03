/* =========================================================
   WORLD FIT | comportamento da página
   Cada bloco abaixo cuida de uma coisa e roda só se o elemento existir.
   ========================================================= */
(function () {
  'use strict';

  /* ---------- Configuração (edite aqui) ---------- */
  var WHATSAPP = 'https://wa.me/5541998562103';
  var DEFAULT_MSG = 'Olá! Vim pelo site da World Fit e gostaria de mais informações.';
  var HEADER_SOLID_AFTER = 60;   // px de rolagem para o header ficar sólido
  var SLIDE_INTERVAL = 5500;     // ms entre as fotos do carrossel

  /* ---------- Utilitários ---------- */
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- WhatsApp: cada botão abre com uma mensagem pronta ---------- */
  function initWhatsAppLinks() {
    function link(a, msg) {
      a.href = WHATSAPP + '?text=' + encodeURIComponent(msg);
      a.target = '_blank';
      a.rel = 'noopener';
    }
    // botões de plano: data-plan e data-price
    $$('.js-plan').forEach(function (a) {
      var price = a.dataset.price ? ' (' + a.dataset.price + ')' : '';
      link(a, 'Olá! Vim pelo site e tenho interesse no plano ' + a.dataset.plan + price +
        ' da World Fit. Como faço para me matricular?');
    });
    // demais botões: data-msg (ou a mensagem padrão)
    $$('.js-wa').forEach(function (a) { link(a, a.dataset.msg || DEFAULT_MSG); });
  }

  /* ---------- Header: fica sólido ao rolar + menu do celular ---------- */
  function initHeader() {
    var header = $('#header'), burger = $('#burger'), nav = $('#nav');

    function onScroll() { header.classList.toggle('is-solid', window.scrollY > HEADER_SOLID_AFTER); }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    function closeMenu() { burger.setAttribute('aria-expanded', 'false'); nav.classList.remove('is-open'); }
    burger.addEventListener('click', function () {
      var open = burger.getAttribute('aria-expanded') !== 'true';
      burger.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
    });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', closeMenu); });
  }

  /* ---------- Parallax do hero (só desktop com mouse) ---------- */
  function initParallax() {
    var heroBg = $('#heroBg');
    var canParallax = !reduced && window.matchMedia('(hover:hover) and (pointer:fine)').matches;
    if (!heroBg || !canParallax) return;

    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        if (window.scrollY < window.innerHeight * 1.2) {
          heroBg.style.transform = 'translateY(' + (window.scrollY * 0.3) + 'px)';
        }
        ticking = false;
      });
    }, { passive: true });
    // depois do zoom inicial, o transform passa a ser controlado só pelo parallax
    heroBg.addEventListener('animationend', function () { heroBg.style.animation = 'none'; });
  }

  /* ---------- Surgimento dos blocos ao rolar (.reveal -> .is-visible) ---------- */
  function initReveal() {
    var items = $$('.reveal');
    if (reduced || !hasIO) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-visible');
        io.unobserve(e.target);
      });
    }, { threshold: 0.15 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- FAQ: uma pergunta aberta por vez ---------- */
  function initFaq() {
    var questions = $$('.faq__q');

    function setOpen(q, open) {
      var panel = document.getElementById(q.getAttribute('aria-controls'));
      var isOpen = q.getAttribute('aria-expanded') === 'true';
      if (open === isOpen) return;
      q.setAttribute('aria-expanded', String(open));
      panel.ontransitionend = null;
      if (open) {
        panel.style.height = panel.scrollHeight + 'px';
        if (reduced) { panel.style.height = 'auto'; return; }
        // depois da animação vira auto, assim a altura acompanha qualquer mudança de largura
        panel.ontransitionend = function () {
          if (q.getAttribute('aria-expanded') === 'true') panel.style.height = 'auto';
        };
      } else {
        panel.style.height = panel.scrollHeight + 'px';
        void panel.offsetHeight; // força o reflow antes de fechar
        panel.style.height = '0px';
      }
    }

    questions.forEach(function (q) {
      q.addEventListener('click', function () {
        var willOpen = q.getAttribute('aria-expanded') !== 'true';
        questions.forEach(function (other) { if (other !== q) setOpen(other, false); });
        setOpen(q, willOpen);
      });
    });
  }

  /* ---------- Vídeo da hero ----------
     Só carrega em tela maior, sem economia de dados/conexão lenta e sem reduced-motion.
     Sem assets/hero.mp4 (erro de carga), o vídeo continua invisível e o poster aparece. */
  function initHeroVideo() {
    var video = $('#heroVideo');
    if (!video) return;

    var conn = navigator.connection || {};
    var slow = conn.saveData || /^(slow-2g|2g|3g)$/.test(conn.effectiveType || '');
    var small = window.matchMedia('(max-width: 760px)').matches;
    if (reduced || slow || small) return;

    function safePlay(fn) { var p = fn(); if (p && p.catch) p.catch(function () {}); }

    video.muted = true;
    video.addEventListener('playing', function () { video.classList.add('is-playing'); });
    video.addEventListener('error', function () {
      video.classList.remove('is-playing');
      video.removeAttribute('src');
      video.load();
    });
    video.src = video.dataset.src;
    safePlay(function () { return video.play(); });

    // pausa quando a hero sai da tela
    if (hasIO) {
      new IntersectionObserver(function (entries) {
        if (!video.getAttribute('src')) return;
        safePlay(function () { return entries[0].isIntersecting ? video.play() : video.pause(); });
      }).observe($('.hero'));
    }
  }

  /* ---------- WhatsApp flutuante: sai de cena quando passaria por cima de botão/rodapé ---------- */
  function initWhatsAppFloat() {
    var wf = $('#waFloat');
    if (!wf || !hasIO) return;

    var blocking = new Set(), observer, resizeTimer;

    function setup() {
      if (observer) observer.disconnect();
      blocking.clear();
      wf.classList.remove('is-hidden');
      if (getComputedStyle(wf).display === 'none') return;

      observer = new IntersectionObserver(function (entries) {
        var fr = wf.getBoundingClientRect();
        entries.forEach(function (e) {
          var r = e.target.getBoundingClientRect();
          var overlapX = e.target.classList.contains('footer') || (r.right > fr.left - 8 && r.left < fr.right + 8);
          if (e.isIntersecting && overlapX) blocking.add(e.target); else blocking.delete(e.target);
        });
        wf.classList.toggle('is-hidden', blocking.size > 0);
      }, { rootMargin: '-' + Math.max(window.innerHeight - 96, 0) + 'px 0px 0px 0px' });

      $$('.btn, .faq__q, .footer').forEach(function (el) { observer.observe(el); });
    }

    setup();
    window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(setup, 200); });
  }

  /* ---------- Mapa: se o Google Maps for bloqueado ou estiver sem internet, mostra o mapa de reserva ---------- */
  function initMapFallback() {
    var box = $('#map');
    if (!box) return;

    function block() { box.classList.add('is-blocked'); }
    document.addEventListener('securitypolicyviolation', function (e) {
      var directive = e.effectiveDirective || e.violatedDirective || '';
      if (/^https?:\/\/(www\.)?google\.com/.test(e.blockedURI || '') || /frame-src|child-src|default-src/.test(directive)) block();
    });
    if (!navigator.onLine) block();
    window.addEventListener('offline', block);
  }

  /* ---------- Carrossel do Sobre ---------- */
  function initSlider() {
    var slider = $('#slider');
    if (!slider) return;

    var slides = $$('.slide', slider), dotsBox = $('#sDots');
    var current = 0, timer, touchX = null;

    function show(i) {
      current = (i + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('is-active', k === current); });
      dots.forEach(function (d, k) { d.classList.toggle('is-active', k === current); });
    }
    function restart() {
      clearInterval(timer);
      if (!reduced) timer = setInterval(function () { show(current + 1); }, SLIDE_INTERVAL);
    }

    // uma bolinha por foto
    slides.forEach(function (s, i) {
      var b = document.createElement('button');
      b.setAttribute('aria-label', 'Ir para a foto ' + (i + 1));
      b.addEventListener('click', function () { show(i); restart(); });
      dotsBox.appendChild(b);
    });
    var dots = $$('button', dotsBox);

    $('#sPrev').addEventListener('click', function () { show(current - 1); restart(); });
    $('#sNext').addEventListener('click', function () { show(current + 1); restart(); });
    slider.addEventListener('mouseenter', function () { clearInterval(timer); });
    slider.addEventListener('mouseleave', restart);

    // arrastar no celular
    slider.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
    slider.addEventListener('touchend', function (e) {
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 40) { show(current + (dx < 0 ? 1 : -1)); restart(); }
    });

    show(0);
    restart();
  }

  initWhatsAppLinks();
  initHeader();
  initParallax();
  initReveal();
  initFaq();
  initHeroVideo();
  initWhatsAppFloat();
  initMapFallback();
  initSlider();
})();
