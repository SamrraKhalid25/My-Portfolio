/* =========================================================
   PARALLAX ENGINE — Samra Khalid Portfolio
   Scroll parallax + pointer depth + scroll reveals
   ========================================================= */

(() => {
    'use strict';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(pointer: fine)');

    const progressBar = document.getElementById('scrollProgress');
    const talkFab = document.getElementById('talkFab');
    const footerEl = document.querySelector('footer');
    const marqueeTrack = document.querySelector('[data-parallax-x]');
    const marqueeGroup = marqueeTrack?.querySelector('.marquee-group');

    let bgLayers = [];
    let parallaxEls = [];
    let mouseEls = [];
    let marqueeWidth = 0;
    let ticking = false;

    /* ---------- Measure element positions in the document ----------
       Uses the current --py offset so re-measuring on resize stays exact. */
    function measure() {
        const vh = window.innerHeight;
        parallaxEls.forEach((el) => {
            const currentPy = parseFloat(el.style.getPropertyValue('--py')) || 0;
            el._baseTop = el.getBoundingClientRect().top + window.scrollY - currentPy;
        });
        marqueeWidth = marqueeGroup ? marqueeGroup.getBoundingClientRect().width : 0;
        updateScroll();
    }

    /* ---------- Scroll parallax ---------- */
    function updateScroll() {
        ticking = false;
        const scrollY = window.scrollY;
        const vh = window.innerHeight;
        const maxScroll = document.documentElement.scrollHeight - vh;

        if (progressBar) {
            progressBar.style.width = `${maxScroll > 0 ? (scrollY / maxScroll) * 100 : 0}%`;
        }
        if (talkFab && footerEl) {
            talkFab.classList.toggle('is-hidden', footerEl.getBoundingClientRect().top < vh - 10);
        }
        if (reducedMotion.matches) return;

        // Fixed layers drift slowly behind the page
        bgLayers.forEach((el) => {
            const speed = parseFloat(el.dataset.bgParallax) || 0;
            el.style.setProperty('--py', `${(scrollY * speed).toFixed(1)}px`);
        });

        // In-flow layers move at different speeds relative to viewport center
        parallaxEls.forEach((el) => {
            const speed = parseFloat(el.dataset.parallax) || 0;
            const centerOffset = (el._baseTop + el.offsetHeight / 2 - (scrollY + vh / 2)) / vh;
            const clamped = Math.max(-2, Math.min(2, centerOffset));
            el.style.setProperty('--py', `${(-clamped * speed * 130).toFixed(1)}px`);
        });

        // Scroll-driven horizontal marquee (seamless loop over two identical groups)
        if (marqueeTrack && marqueeWidth > 0) {
            const speed = parseFloat(marqueeTrack.dataset.parallaxX) || 0;
            const px = -((scrollY * speed) % marqueeWidth);
            marqueeTrack.style.setProperty('--px', `${px.toFixed(1)}px`);
        }
    }

    function onScroll() {
        if (!ticking) {
            ticking = true;
            requestAnimationFrame(updateScroll);
        }
    }

    /* ---------- Pointer parallax (smoothed) ---------- */
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let mouseRaf = null;

    function renderMouse() {
        currentX += (targetX - currentX) * 0.09;
        currentY += (targetY - currentY) * 0.09;

        mouseEls.forEach((el) => {
            const depth = parseFloat(el.dataset.mouse) || 0;
            el.style.setProperty('--mx', `${(currentX * depth).toFixed(1)}px`);
            el.style.setProperty('--my', `${(currentY * depth).toFixed(1)}px`);
        });

        if (Math.abs(targetX - currentX) > 0.002 || Math.abs(targetY - currentY) > 0.002) {
            mouseRaf = requestAnimationFrame(renderMouse);
        } else {
            mouseRaf = null;
        }
    }

    if (finePointer.matches) {
        window.addEventListener('pointermove', (e) => {
            if (reducedMotion.matches) return;
            targetX = (e.clientX / window.innerWidth - 0.5) * 2;
            targetY = (e.clientY / window.innerHeight - 0.5) * 2;
            if (!mouseRaf) mouseRaf = requestAnimationFrame(renderMouse);
        }, { passive: true });

        document.addEventListener('pointerleave', () => {
            targetX = 0;
            targetY = 0;
            if (!mouseRaf) mouseRaf = requestAnimationFrame(renderMouse);
        });
    }

    /* ---------- Scroll reveal ---------- */
    function initReveals() {
        const items = document.querySelectorAll('[data-reveal]');
        if (reducedMotion.matches || !('IntersectionObserver' in window)) {
            items.forEach((el) => el.classList.add('is-visible'));
            return;
        }

        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const el = entry.target;
                const siblings = Array.from(el.parentElement.children).filter((n) => n.hasAttribute('data-reveal'));
                const delay = Math.min(siblings.indexOf(el), 6) * 70;
                setTimeout(() => el.classList.add('is-visible'), delay);
                obs.unobserve(el);
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

        items.forEach((el) => observer.observe(el));
    }

    /* ---------- Custom cursor ---------- */
    function initCursor() {
        const dot = document.getElementById('cursorDot');
        const ring = document.getElementById('cursorRing');
        const ripple = document.getElementById('cursorRipple');
        if (!dot || !ring || !finePointer.matches || reducedMotion.matches) return;

        const root = document.documentElement;
        const interactive = 'a, button, .skill-card, .project-card, .contact-item, .sticker';
        root.classList.add('custom-cursor');

        let tx = 0;
        let ty = 0;
        let dx = 0;
        let dy = 0;
        let rx = 0;
        let ry = 0;
        let ready = false;
        let running = false;

        function frame() {
            dx += (tx - dx) * 0.38;
            dy += (ty - dy) * 0.38;
            rx += (tx - rx) * 0.16;
            ry += (ty - ry) * 0.16;

            dot.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
            ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;

            if (Math.abs(tx - dx) > 0.1 || Math.abs(ty - dy) > 0.1 ||
                Math.abs(tx - rx) > 0.1 || Math.abs(ty - ry) > 0.1) {
                requestAnimationFrame(frame);
            } else {
                running = false;
            }
        }

        function animate() {
            if (!running) {
                running = true;
                requestAnimationFrame(frame);
            }
        }

        function hide() {
            root.classList.remove('cursor-visible');
        }

        window.addEventListener('pointermove', (e) => {
            tx = e.clientX;
            ty = e.clientY;
            if (!ready) {
                ready = true;
                dx = rx = tx;
                dy = ry = ty;
                dot.style.transform = ring.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
                root.classList.add('cursor-visible');
            }
            animate();
        }, { passive: true });

        document.addEventListener('pointerover', (e) => {
            if (e.target instanceof Element && e.target.closest(interactive)) ring.classList.add('hover');
        });

        document.addEventListener('pointerout', (e) => {
            const next = e.relatedTarget;
            if (!(next instanceof Element) || !next.closest(interactive)) ring.classList.remove('hover');
        });

        document.addEventListener('pointerdown', (e) => {
            ring.classList.add('down');
            if (ripple) {
                ripple.style.left = `${e.clientX}px`;
                ripple.style.top = `${e.clientY}px`;
                ripple.classList.remove('pulse');
                void ripple.offsetWidth;
                ripple.classList.add('pulse');
            }
        });

        document.addEventListener('pointerup', () => ring.classList.remove('down'));
        document.addEventListener('pointerleave', hide);
        window.addEventListener('blur', hide);
    }

    /* ---------- Init ---------- */
    function cacheElements() {
        bgLayers = Array.from(document.querySelectorAll('[data-bg-parallax]'));
        parallaxEls = Array.from(document.querySelectorAll('[data-parallax]'));
        mouseEls = Array.from(document.querySelectorAll('[data-mouse]'));
    }

    cacheElements();
    initReveals();
    initCursor();
    measure();

    window.addEventListener('scroll', onScroll, { passive: true });

    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(measure, 150);
    });

    window.addEventListener('load', measure);
    document.fonts?.ready.then(measure);

    reducedMotion.addEventListener('change', () => {
        if (reducedMotion.matches) {
            document.documentElement.classList.remove('custom-cursor', 'cursor-visible');
            document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-visible'));
            mouseEls.forEach((el) => {
                el.style.removeProperty('--mx');
                el.style.removeProperty('--my');
            });
        } else {
            initCursor();
        }
        measure();
    });
})();
