/* Moschini Construções — animações com GSAP + ScrollTrigger + Lenis.
   Se as bibliotecas não carregarem, a página continua legível (sem animação). */
(function () {
    'use strict';

    var doc = document.documentElement;
    var reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ======== Recursos simples (não dependem de biblioteca) ======== */
    var ano = document.getElementById('ano');
    if (ano) ano.textContent = new Date().getFullYear();

    // Menu do celular
    var burger = document.getElementById('burger');
    function fechaMenu() {
        doc.classList.remove('menu-aberto');
        if (burger) burger.setAttribute('aria-expanded', 'false');
    }
    if (burger) {
        burger.addEventListener('click', function () {
            var aberto = doc.classList.toggle('menu-aberto');
            burger.setAttribute('aria-expanded', aberto ? 'true' : 'false');
        });
    }

    // Menu: destaca a seção atual
    var links = document.querySelectorAll('.nav-link');
    if ('IntersectionObserver' in window) {
        var mapa = {};
        links.forEach(function (a) {
            var id = (a.getAttribute('href') || '').replace('#', '');
            if (id && document.getElementById(id)) mapa[id] = a;
        });
        var obs = new IntersectionObserver(function (es) {
            es.forEach(function (e) {
                if (mapa[e.target.id]) mapa[e.target.id].classList.toggle('active', e.isIntersecting);
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        Object.keys(mapa).forEach(function (id) { obs.observe(document.getElementById(id)); });
    }

    // Se o GSAP não carregou ou a pessoa prefere menos movimento: mostra tudo sem animar
    if (!window.gsap || !window.ScrollTrigger) {
        doc.classList.remove('js');
        return;
    }

    gsap.registerPlugin(ScrollTrigger);

    /* ======== Rolagem suave (Lenis) ======== */
    var lenis = null;
    if (!reduz && window.Lenis) {
        lenis = new Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); } });
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
        gsap.ticker.lagSmoothing(0);
    }

    // Links de âncora
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
        a.addEventListener('click', function (ev) {
            var id = a.getAttribute('href');
            var alvo = id.length > 1 && document.querySelector(id);
            if (!alvo) return;
            ev.preventDefault();
            fechaMenu();
            if (lenis) lenis.scrollTo(alvo, { offset: id === '#inicio' ? 0 : -50 });
            else alvo.scrollIntoView({ behavior: reduz ? 'auto' : 'smooth' });
        });
    });

    /* ======== Cabeçalho + barra de progresso ======== */
    var topo = document.getElementById('topo');
    var barra = document.querySelector('.scroll-progress');
    var ultimo = 0;
    ScrollTrigger.create({
        start: 0,
        end: 'max',
        onUpdate: function (self) {
            var y = self.scroll();
            if (barra) barra.style.setProperty('--p', self.progress.toFixed(4));
            topo.classList.toggle('fundo', y > 40);
            if (!doc.classList.contains('menu-aberto')) {
                if (y > ultimo && y > 200) topo.classList.add('oculto');
                else if (y < ultimo - 3 || y <= 200) topo.classList.remove('oculto');
            }
            ultimo = y;
        }
    });

    if (reduz) {
        doc.classList.remove('js');
        return;
    }

    /* ======== Textos divididos em palavras/letras ======== */
    function divide(el, modo) {
        var texto = el.textContent.trim();
        el.setAttribute('aria-label', texto);
        el.textContent = '';
        var alvos = [];
        texto.split(/\s+/).forEach(function (palavra, i, arr) {
            var w = document.createElement('span');
            w.className = 'sp-w';
            w.setAttribute('aria-hidden', 'true');
            if (modo === 'chars') {
                Array.from(palavra).forEach(function (ch) {
                    var c = document.createElement('span');
                    c.className = 'sp-c';
                    c.textContent = ch;
                    w.appendChild(c);
                    alvos.push(c);
                });
            } else {
                var s = document.createElement('span');
                s.textContent = palavra;
                w.appendChild(s);
                alvos.push(s);
            }
            el.appendChild(w);
            if (i < arr.length - 1) el.appendChild(document.createTextNode(' '));
        });
        el.classList.add('pronto');
        return alvos;
    }

    /* ======== ABERTURA: contagem, cortina e entrada do hero ======== */
    var intro = gsap.timeline({ defaults: { ease: 'power3.out' } });
    var numEl = document.querySelector('.abertura__num');
    var contador = { v: 0 };

    // trava a rolagem enquanto a abertura roda
    if (lenis) lenis.stop();
    doc.style.overflow = 'hidden';
    function fimAbertura() {
        var ab = document.querySelector('.abertura');
        if (ab) ab.style.display = 'none';
        doc.style.overflow = '';
        if (lenis) lenis.start();
        ScrollTrigger.refresh();
    }
    // segurança: se algo travar, libera o site depois de 7 segundos
    var seguranca = setTimeout(fimAbertura, 7000);

    document.querySelectorAll('[data-split]').forEach(function (el) {
        var hero = !!el.closest('.hero');
        var partes = divide(el, el.getAttribute('data-split'));
        gsap.set(partes, { yPercent: 170 });
        if (hero) {
            el._partes = partes;
        } else {
            gsap.to(partes, {
                yPercent: 0, duration: 1.1, ease: 'power4.out', stagger: 0.06,
                scrollTrigger: { trigger: el, start: 'top 88%', once: true }
            });
        }
    });

    gsap.set('.hero__foto', { scale: 1.35 });
    gsap.set('.hero__frase', { opacity: 0 });
    gsap.set('.hero__canto', { opacity: 0, scale: 0.4 });
    gsap.set('.hero__grade', { opacity: 0 });

    intro
        .fromTo('.abertura__logo', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6 }, 0.05)
        .fromTo('.abertura__info', { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0.15)
        .to('.abertura__barra i', { scaleX: 1, duration: 1.05, ease: 'power2.inOut' }, 0.1)
        .to(contador, {
            v: 100, duration: 1.05, ease: 'power2.inOut',
            onUpdate: function () { if (numEl) numEl.textContent = ('00' + Math.round(contador.v)).slice(-3); }
        }, 0.1)
        .to('.abertura__centro', { opacity: 0, y: -16, duration: 0.3, ease: 'power2.in' }, 1.2)
        .addLabel('cortina', 1.4)
        .to('.abertura__metade--cima', { yPercent: -100, duration: 0.85, ease: 'power4.inOut' }, 'cortina')
        .to('.abertura__metade--baixo', { yPercent: 100, duration: 0.85, ease: 'power4.inOut' }, 'cortina')
        .to('.hero__foto', { scale: 1.05, duration: 2.0, ease: 'power3.out' }, 'cortina-=0.1')
        .to('.hero__grade', { opacity: 0.7, duration: 1.1, ease: 'power2.out' }, 'cortina+0.1')
        .to('.hero__canto', { opacity: 0.8, scale: 1, duration: 0.7, stagger: 0.1, ease: 'back.out(2)' }, 'cortina+0.3');

    document.querySelectorAll('.hero [data-split]').forEach(function (el, i) {
        intro.to(el._partes, { yPercent: 0, duration: 0.95, ease: 'power4.out', stagger: 0.03 }, 'cortina+' + (0.1 + i * 0.12));
    });

    intro
        .fromTo('.hero__selo', { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.8 }, 'cortina+0.1')
        .fromTo('.hero__frase', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.8 }, 'cortina+0.5')
        .fromTo('.hero__botoes', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.8 }, 'cortina+0.65')
        .add(function () { clearTimeout(seguranca); fimAbertura(); }, 'cortina+0.7');

    // sai do hero: texto sobe e some, foto desce (parallax)
    gsap.to('.hero__conteudo', {
        yPercent: -14, opacity: 0, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: '12% top', end: 'bottom 20%', scrub: true }
    });
    gsap.to('.hero__fundo', {
        yPercent: 12, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });
    gsap.to('.hero__rolar', {
        opacity: 0, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: '5% top', end: '25% top', scrub: true }
    });

    /* ======== Revelar ao rolar ======== */
    gsap.utils.toArray('[data-reveal]').forEach(function (el) {
        gsap.fromTo(el, { opacity: 0, y: 40 }, {
            opacity: 1, y: 0, duration: 1, ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 92%', once: true }
        });
    });

    /* ======== Faixa que reage à velocidade da rolagem ======== */
    var faixa = document.querySelector('.faixa');
    if (faixa) {
        var seta = gsap.quickTo(faixa, 'skewX', { duration: 0.5, ease: 'power3.out' });
        ScrollTrigger.create({
            trigger: faixa, start: 'top bottom', end: 'bottom top',
            onUpdate: function (self) { seta(gsap.utils.clamp(-7, 7, self.getVelocity() / -300)); },
            onLeave: function () { seta(0); },
            onLeaveBack: function () { seta(0); }
        });
        ScrollTrigger.addEventListener('scrollEnd', function () { seta(0); });
    }

    /* ======== Foto: máscara + parallax interno ======== */
    gsap.utils.toArray('[data-imagem]').forEach(function (fig) {
        var img = fig.querySelector('img');
        gsap.fromTo(fig, { clipPath: 'inset(100% 0% 0% 0%)' }, {
            clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'power4.inOut',
            scrollTrigger: { trigger: fig, start: 'top 85%', once: true }
        });
        gsap.fromTo(img, { yPercent: 0, scale: 1.12 }, {
            yPercent: -14, scale: 1, ease: 'none',
            scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true }
        });
    });

    /* ======== Parágrafo que "acende" palavra por palavra ======== */
    var scrub = document.querySelector('.scrub');
    if (scrub) {
        var palavras = [];
        scrub.querySelectorAll('p').forEach(function (p) {
            var partes = p.textContent.trim().split(/\s+/);
            p.textContent = '';
            partes.forEach(function (t, i) {
                var s = document.createElement('span');
                s.className = 'w';
                s.textContent = t + (i < partes.length - 1 ? ' ' : '');
                p.appendChild(s);
                palavras.push(s);
            });
        });
        gsap.set(palavras, { opacity: 0.16 });
        gsap.to(palavras, {
            opacity: 1, ease: 'none', stagger: 0.12,
            scrollTrigger: { trigger: scrub, start: 'top 78%', end: 'bottom 55%', scrub: true }
        });
    }

    /* ======== Número que sobe (20+) ======== */
    document.querySelectorAll('[data-conta]').forEach(function (el) {
        var alvo = parseInt(el.getAttribute('data-conta'), 10);
        var o = { v: 0 };
        el.textContent = '0';
        gsap.to(o, {
            v: alvo, duration: 2, ease: 'power2.out',
            onUpdate: function () { el.textContent = Math.round(o.v); },
            scrollTrigger: { trigger: el, start: 'top 92%', once: true }
        });
    });

    /* ======== Serviços: cartões que se empilham ======== */
    var cartoes = gsap.utils.toArray('.cartao');
    cartoes.forEach(function (c, i) {
        c.style.setProperty('--i', i);
        gsap.from(c.querySelectorAll('.cartao__num, .cartao__corpo > *, .quadro, .cartao__icone'), {
            opacity: 0, y: 40, duration: 0.9, ease: 'power3.out', stagger: 0.08,
            scrollTrigger: { trigger: c, start: 'top 82%', once: true }
        });
        // ícones que se "desenham"
        var tracos = c.querySelectorAll('.cartao__icone path, .cartao__icone circle');
        if (tracos.length) {
            gsap.fromTo(tracos, { strokeDashoffset: 1 }, {
                strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut', stagger: 0.18,
                scrollTrigger: { trigger: c, start: 'top 80%', once: true }
            });
        }
    });
    ScrollTrigger.matchMedia({
        '(min-width: 961px)': function () {
            cartoes.forEach(function (c, i) {
                var prox = cartoes[i + 1];
                if (!prox) return;
                gsap.to(c, {
                    scale: 0.94, filter: 'brightness(0.4)', ease: 'none',
                    scrollTrigger: { trigger: prox, start: 'top 85%', end: 'top 20%', scrub: true }
                });
            });
        }
    });

    /* ======== Contato: fundo com parallax ======== */
    gsap.fromTo('.contato__fundo', { yPercent: -8 }, {
        yPercent: 8, ease: 'none',
        scrollTrigger: { trigger: '.contato', start: 'top bottom', end: 'bottom top', scrub: true }
    });

    /* ======== Botões magnéticos + cursor (só com mouse) ======== */
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        document.querySelectorAll('[data-magnetic]').forEach(function (el) {
            el.addEventListener('mousemove', function (ev) {
                var r = el.getBoundingClientRect();
                el.style.setProperty('--mx', ((ev.clientX - r.left - r.width / 2) * 0.28).toFixed(1) + 'px');
                el.style.setProperty('--my', ((ev.clientY - r.top - r.height / 2) * 0.35).toFixed(1) + 'px');
            });
            el.addEventListener('mouseleave', function () {
                el.style.setProperty('--mx', '0px');
                el.style.setProperty('--my', '0px');
            });
        });

        var cur = document.querySelector('.cursor');
        if (cur) {
            var qx = gsap.quickTo(cur, 'x', { duration: 0.35, ease: 'power3' });
            var qy = gsap.quickTo(cur, 'y', { duration: 0.35, ease: 'power3' });
            window.addEventListener('mousemove', function (ev) {
                cur.classList.add('on');
                qx(ev.clientX);
                qy(ev.clientY);
            }, { passive: true });
            document.addEventListener('mouseleave', function () { cur.classList.remove('on'); });
            document.querySelectorAll('a, button, .cartao').forEach(function (el) {
                el.addEventListener('mouseenter', function () { cur.classList.add('grande'); });
                el.addEventListener('mouseleave', function () { cur.classList.remove('grande'); });
            });
        }
    }

    /* ======== Recalcula posições quando tudo carregar ======== */
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
})();
