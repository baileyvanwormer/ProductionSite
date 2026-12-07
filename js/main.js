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

// YouTube embeds: <div class="video-frame" data-youtube-id="VIDEO_ID">.
// Uses the YouTube IFrame API on youtube-nocookie.com. If YouTube refuses to
// play the video on other sites (embedding turned off, or a copyright claim
// limits playback), the frame is replaced with the video's thumbnail linking
// to YouTube, instead of YouTube's "Video unavailable" box.
(function () {
    const frames = Array.from(document.querySelectorAll('.video-frame[data-youtube-id]'))
        .filter((el) => /^[\w-]{11}$/.test(el.dataset.youtubeId.trim()));
    if (!frames.length) return;

    function showFallback(el, id) {
        const link = document.createElement('a');
        link.className = 'video-fallback';
        link.href = `https://www.youtube.com/watch?v=${id}`;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.innerHTML = `
            <img src="https://i.ytimg.com/vi/${id}/maxresdefault.jpg" alt="" loading="lazy"
                 onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/${id}/hqdefault.jpg'">
            <span class="video-fallback-label"><span class="video-fallback-play" aria-hidden="true"></span>Watch on YouTube ↗</span>`;
        link.setAttribute('aria-label', `${el.dataset.title || 'Video'} (opens YouTube)`);
        el.replaceChildren(link);
        el.classList.add('is-loaded');
    }

    function build() {
        frames.forEach((el) => {
            const id = el.dataset.youtubeId.trim();
            const mount = document.createElement('div');
            el.replaceChildren(mount);
            el.classList.add('is-loaded');
            new window.YT.Player(mount, {
                host: 'https://www.youtube-nocookie.com',
                videoId: id,
                playerVars: { rel: 0, origin: window.location.origin },
                events: {
                    onReady: (e) => {
                        const iframe = e.target.getIframe();
                        iframe.title = el.dataset.title || 'Video';
                    },
                    // 100: removed or private; 101/150: playback on other sites not allowed
                    onError: (e) => {
                        if ([100, 101, 150].includes(e.data)) showFallback(el, id);
                    },
                },
            });
        });
    }

    if (window.YT && window.YT.Player) { build(); return; }
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (previous) previous(); build(); };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => frames.forEach((el) => showFallback(el, el.dataset.youtubeId.trim()));
    document.head.appendChild(script);
})();
