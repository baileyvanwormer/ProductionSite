// Mobile menu and active-section highlighting for the header nav.
(function () {
    const toggle = document.querySelector('.menu-toggle');
    const nav = document.getElementById('site-nav');
    if (!toggle || !nav) return;

    function setOpen(open) {
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        nav.classList.toggle('is-open', open);
    }

    toggle.addEventListener('click', () => {
        setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    nav.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => setOpen(false));
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') setOpen(false);
    });

    // Highlight the nav link for the section currently in view.
    const links = new Map();
    nav.querySelectorAll('a[href^="#"]').forEach((a) => {
        const section = document.querySelector(a.getAttribute('href'));
        if (section) links.set(section, a);
    });

    const sections = Array.from(links.keys());
    const lastLink = links.get(sections[sections.length - 1]);
    let ticking = false;

    // Active section = the last one whose top has passed the middle of the
    // screen. The final section is too short to get there, so it becomes
    // active once the page is scrolled to the bottom.
    function update() {
        ticking = false;
        const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
        let active = null;
        if (atBottom) {
            active = lastLink;
        } else {
            const middle = window.innerHeight / 2;
            for (const section of sections) {
                if (section.getBoundingClientRect().top <= middle) active = links.get(section);
            }
        }
        nav.querySelectorAll('a.is-active').forEach((a) => { if (a !== active) a.classList.remove('is-active'); });
        if (active) active.classList.add('is-active');
    }

    window.addEventListener('scroll', () => {
        if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
})();
