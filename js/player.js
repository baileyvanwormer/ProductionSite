/**
 * Portfolio track player
 *
 * One shared <audio> element drives every play button on the page and the
 * player bar at the bottom. Audio comes either from a file in this repo
 * (`src`) or from S3 through the /api/get-audio-url serverless function
 * (`s3Key`). While a track plays, a Web Audio AnalyserNode draws a live
 * spectrum in the player bar.
 *
 * To make a track playable, give it an `s3Key` (e.g. 'music/recursion.mp3')
 * or a `src` (e.g. 'assets/audio/recursion.mp3').
 *
 * `soundcloud` is a SoundCloud track URL, and `spotify` is a Spotify track ID
 * (the part after /track/ in a share link). Each adds a "Listen on ..." link
 * to the work. If the track has no `src` or `s3Key`, the play button opens
 * that service's embedded player under the work instead (SoundCloud first,
 * since it plays full tracks for everyone; Spotify plays full tracks only for
 * visitors signed in to Spotify, and a 30-second preview otherwise). A local
 * file is still preferred: it plays everywhere and drives the spectrum.
 *
 * Tracks with no audio source at all show a disabled play button.
 *
 * Note: the spectrum needs the S3 bucket to allow CORS GET requests from the
 * site's origin. If it doesn't, audio still plays and the spectrum is hidden.
 */

const TRACKS = {
    'musc-261':         { title: 'Live band recording',                     artist: 'MUSC 261 final project · UNC',    s3Key: null, src: 'assets/audio/musc-261-live-band.mp3', spotify: null },
    'recursion':        { title: 'Recursion',                               artist: 'Bailey Van Wormer',               s3Key: null, src: 'assets/audio/recursion.m4a', spotify: '1CAL22HowkPvnUVj4nHdHh' },
    'call-it-love':     { title: 'Call It Love (Bailey Van Wormer Rework)', artist: 'AMNES',                           s3Key: null, src: 'assets/audio/call-it-love.m4a', spotify: null, soundcloud: 'https://soundcloud.com/baileyvanwormer/callitlove' },
    'miss-me':          { title: 'Miss Me',                                 artist: 'Bailey Van Wormer & HESS',        s3Key: null, src: 'assets/audio/miss-me.m4a', spotify: '4p1CmiW2kVNSMe0VNnUoo1' },
    'falling':          { title: 'Falling',                                 artist: 'Bailey Van Wormer',               s3Key: null, src: 'assets/audio/falling.m4a', spotify: '6hRd4uUenwicLiTxUnXqEw' },
    'achordants':       { title: 'Recording the UNC Achordants',           artist: 'MUSC 161 recording project · UNC', s3Key: null, src: 'assets/audio/achordants-live.m4a', spotify: null },
    'drifting':         { title: 'Drifting in G Minor',                     artist: 'Bailey Van Wormer · Original score', s3Key: null, src: 'assets/audio/drifting.mp3', spotify: null },
    // Other Works
    'wanna-fall-in-love':       { title: 'Wanna Fall in Love', artist: 'Indie pop demo · with sample vocal', src: 'assets/audio/wanna-fall-in-love-vocal.m4a' },
    'wanna-fall-in-love-instr': { title: 'Wanna Fall in Love (instrumental)', artist: 'Indie pop demo · no vocal', src: 'assets/audio/wanna-fall-in-love-instrumental.m4a' },
    'in-his-arms':              { title: 'In His Arms', artist: 'Country demo', src: 'assets/audio/in-his-arms.m4a' },
    'long-way-home':            { title: 'Long Way Home', artist: 'Indie rock demo', src: 'assets/audio/long-way-home.m4a' },
};

const API_ENDPOINT = '/api/get-audio-url';

(function () {
    const bar = document.getElementById('player');
    if (!bar) return;

    const els = {
        toggle: document.getElementById('player-toggle'),
        title: document.getElementById('player-title'),
        artist: document.getElementById('player-artist'),
        seek: document.getElementById('player-seek'),
        current: document.getElementById('player-current'),
        duration: document.getElementById('player-duration'),
        viz: document.getElementById('player-viz'),
        status: document.getElementById('player-status'),
    };

    const buttons = Array.from(document.querySelectorAll('[data-track]'));
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let audio = null;          // current <audio> element
    let corsMode = true;       // false after a CORS failure: play without the analyser
    let currentId = null;
    let seeking = false;
    let playToken = 0;         // bumps on every playTrack call, so stale calls can bail out

    // Web Audio graph (created on first play, since browsers require a user gesture)
    let ctx = null;
    let analyser = null;
    let freqData = null;
    let rafId = null;

    const urlCache = new Map(); // trackId -> { url, expires }

    // ---------- Setup ----------

    buttons.forEach((btn) => {
        const track = TRACKS[btn.dataset.track];
        if (track && track.soundcloud) addServiceLink(btn, 'SoundCloud', track.soundcloud);
        if (track && track.spotify) addServiceLink(btn, 'Spotify', `https://open.spotify.com/track/${track.spotify}`);
        if (track && !track.s3Key && !track.src && (track.soundcloud || track.spotify)) {
            setupEmbed(btn, track);
            return;
        }
        if (!track || (!track.s3Key && !track.src)) {
            btn.disabled = true;
            btn.title = 'Audio coming soon';
            if (btn.classList.contains('play-btn')) {
                btn.setAttribute('aria-label', `${btn.getAttribute('aria-label') || 'Play'} (audio coming soon)`);
            }
            return;
        }
        btn.addEventListener('click', () => {
            if (btn.dataset.track === currentId) togglePlay();
            else playTrack(btn.dataset.track);
        });
    });

    els.toggle.addEventListener('click', togglePlay);

    // ---------- SoundCloud / Spotify embeds ----------

    function addServiceLink(btn, name, url) {
        const main = btn.closest('.work')?.querySelector('.work-main');
        if (!main) return;
        const link = document.createElement('a');
        link.className = 'text-link service-link';
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = `Listen on ${name} ↗`;
        main.appendChild(link);
    }

    function embedFrame(track) {
        const frame = document.createElement('iframe');
        frame.loading = 'lazy';
        frame.width = '100%';
        if (track.soundcloud) {
            const params = new URLSearchParams({
                url: track.soundcloud,
                color: '#111111',
                auto_play: 'true',          // the visitor just clicked play
                hide_related: 'true',
                show_comments: 'false',
                show_reposts: 'false',
                visual: 'false',
            });
            frame.src = `https://w.soundcloud.com/player/?${params}`;
            frame.height = '166';
            frame.allow = 'autoplay';
            frame.title = `${track.title} on SoundCloud`;
            frame.className = 'is-soundcloud';
        } else {
            frame.src = `https://open.spotify.com/embed/track/${track.spotify}?utm_source=generator&theme=0`;
            frame.height = '152';
            frame.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
            frame.title = `${track.title} on Spotify`;
        }
        return frame;
    }

    function setupEmbed(btn, track) {
        const work = btn.closest('.work');
        if (!work) return;
        const service = track.soundcloud ? 'SoundCloud' : 'Spotify';
        btn.dataset.mode = 'embed';
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-label', `Show ${service} player for ${track.title}`);

        let panel = null;
        btn.addEventListener('click', () => {
            const open = btn.getAttribute('aria-expanded') !== 'true';
            if (open && !panel) {
                panel = document.createElement('div');
                panel.className = 'work-embed';
                panel.appendChild(embedFrame(track));
                work.appendChild(panel);
            }
            // Closing removes the frame so its audio stops; reopening reloads it.
            if (!open && panel) { panel.remove(); panel = null; }
            // Only one audio source at a time: pause the site player.
            if (open && audio && !audio.paused) audio.pause();
            btn.setAttribute('aria-expanded', String(open));
            btn.setAttribute('aria-label', `${open ? 'Hide' : 'Show'} ${service} player for ${track.title}`);
            btn.classList.toggle('is-open', open);
        });
    }

    els.seek.addEventListener('input', () => {
        seeking = true;
        setSeekFill(els.seek.value / 10);
        if (audio && isFinite(audio.duration)) {
            els.current.textContent = formatTime((els.seek.value / 1000) * audio.duration);
        }
    });
    els.seek.addEventListener('change', () => {
        if (audio && isFinite(audio.duration)) {
            audio.currentTime = (els.seek.value / 1000) * audio.duration;
        }
        seeking = false;
    });

    // ---------- Audio element ----------

    function makeAudio(withCors) {
        const el = new Audio();
        el.preload = 'metadata';
        if (withCors) el.crossOrigin = 'anonymous';

        el.addEventListener('play', syncUI);
        el.addEventListener('pause', syncUI);
        el.addEventListener('ended', () => { el.currentTime = 0; syncUI(); });
        el.addEventListener('loadedmetadata', () => {
            els.duration.textContent = formatTime(el.duration);
        });
        el.addEventListener('timeupdate', () => {
            if (seeking || !isFinite(el.duration)) return;
            const pct = (el.currentTime / el.duration) * 100;
            els.seek.value = Math.round(pct * 10);
            setSeekFill(pct);
            els.current.textContent = formatTime(el.currentTime);
        });
        el.addEventListener('error', onAudioError);
        return el;
    }

    async function onAudioError(e) {
        const failed = e.target;
        if (failed !== audio || !currentId) return; // ignore a replaced element

        // A CORS-enabled load can fail when the bucket doesn't send CORS
        // headers. Retry once on a plain element and skip the visualizer.
        if (corsMode && failed.crossOrigin) {
            corsMode = false;
            failed.removeAttribute('src');
            audio = makeAudio(false);
            els.viz.classList.add('is-off');
            const id = currentId;
            currentId = null;
            playTrack(id);
            return;
        }
        failed.pause();
        showStatus('This track could not be loaded. Please try again later.');
        setLoading(currentId, false);
        syncUI();
    }

    async function resolveUrl(id) {
        const track = TRACKS[id];
        if (track.src) return track.src;

        const cached = urlCache.get(id);
        if (cached && cached.expires > Date.now()) return cached.url;

        const res = await fetch(`${API_ENDPOINT}?key=${encodeURIComponent(track.s3Key)}`);
        if (!res.ok) throw new Error(`Audio URL request failed (${res.status})`);
        const data = await res.json();
        // Refresh a minute before the pre-signed URL expires.
        const ttl = ((data.expiresIn || 3600) - 60) * 1000;
        urlCache.set(id, { url: data.url, expires: Date.now() + ttl });
        return data.url;
    }

    // ---------- Playback ----------

    async function playTrack(id) {
        const track = TRACKS[id];
        if (!track) return;

        if (!audio) audio = makeAudio(corsMode);
        audio.pause();

        const token = ++playToken;
        currentId = id;
        showStatus('');
        openBar(track);
        setLoading(id, true);
        syncUI();

        try {
            const url = await resolveUrl(id);
            if (token !== playToken) return; // another track (or a retry) took over
            audio.src = url;
            ensureAnalyser();
            await audio.play();
        } catch (err) {
            if (token !== playToken) return;
            // Errors from the element itself are handled in onAudioError.
            if (err && err.name !== 'AbortError' && !audio.error) {
                console.error(err);
                showStatus('This track could not be loaded. Please try again later.');
            }
        } finally {
            if (token === playToken) setLoading(id, false);
        }
    }

    function togglePlay() {
        if (!audio || !currentId) return;
        if (audio.paused) {
            if (ctx && ctx.state === 'suspended') ctx.resume();
            audio.play().catch(() => {});
        } else {
            audio.pause();
        }
    }

    // ---------- Visualizer ----------

    function ensureAnalyser() {
        if (!corsMode || analyser || !audio.crossOrigin) return;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) { els.viz.classList.add('is-off'); return; }

        ctx = new AC();
        const source = ctx.createMediaElementSource(audio);
        analyser = ctx.createAnalyser();
        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = 0.8;
        source.connect(analyser);
        analyser.connect(ctx.destination);
        freqData = new Uint8Array(analyser.frequencyBinCount);
        if (ctx.state === 'suspended') ctx.resume();
    }

    function startViz() {
        if (rafId || !analyser || reduceMotion) return;
        const canvas = els.viz;
        const g = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;
        const barCount = 32;
        const accent = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#111111';

        // Log-spaced bin edges so bass and treble get similar visual weight.
        const nyquist = ctx.sampleRate / 2;
        const binHz = nyquist / analyser.frequencyBinCount;
        const edges = [];
        for (let i = 0; i <= barCount; i++) {
            const hz = 40 * Math.pow(16000 / 40, i / barCount);
            edges.push(Math.min(analyser.frequencyBinCount - 1, Math.max(1, Math.round(hz / binHz))));
        }

        function draw() {
            const w = canvas.clientWidth;
            const h = canvas.clientHeight;
            if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
                canvas.width = w * dpr;
                canvas.height = h * dpr;
            }
            g.setTransform(dpr, 0, 0, dpr, 0, 0);
            g.clearRect(0, 0, w, h);

            analyser.getByteFrequencyData(freqData);
            const gap = 2;
            const barW = (w - gap * (barCount - 1)) / barCount;
            g.fillStyle = accent;

            for (let i = 0; i < barCount; i++) {
                let peak = 0;
                for (let b = edges[i]; b <= Math.max(edges[i], edges[i + 1] - 1); b++) {
                    if (freqData[b] > peak) peak = freqData[b];
                }
                const barH = Math.max(2, (peak / 255) * h);
                g.globalAlpha = 0.25 + 0.75 * (peak / 255);
                g.fillRect(i * (barW + gap), h - barH, barW, barH);
            }
            g.globalAlpha = 1;
            rafId = requestAnimationFrame(draw);
        }
        rafId = requestAnimationFrame(draw);
    }

    function stopViz() {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
    }

    // ---------- UI ----------

    function openBar(track) {
        els.title.textContent = track.title;
        els.artist.textContent = track.artist;
        els.current.textContent = '0:00';
        els.duration.textContent = '0:00';
        els.seek.value = 0;
        setSeekFill(0);
        bar.hidden = false;
        document.body.classList.add('player-open');
    }

    function syncUI() {
        const playing = !!audio && !audio.paused && !audio.ended;

        buttons.forEach((btn) => {
            if (btn.dataset.mode === 'embed') return;
            const active = btn.dataset.track === currentId;
            const isOn = active && playing;
            btn.classList.toggle('is-playing', isOn && btn.classList.contains('play-btn'));
            const card = btn.closest('.work');
            if (card) card.classList.toggle('is-playing', active);
            if (btn.classList.contains('play-btn')) {
                const name = TRACKS[btn.dataset.track]?.title || '';
                if (!btn.disabled) btn.setAttribute('aria-label', `${isOn ? 'Pause' : 'Play'} ${name}`);
            } else if (!btn.disabled) {
                // Text buttons: data-label names what they play, e.g. "instrumental version".
                const what = btn.dataset.label;
                btn.textContent = what ? `${isOn ? 'Pause' : 'Play'} ${what}` : (isOn ? 'Pause' : 'Listen');
            }
        });

        els.toggle.classList.toggle('is-playing', playing);
        els.toggle.setAttribute('aria-label', playing ? 'Pause' : 'Play');

        if (playing) startViz(); else stopViz();
    }

    function setLoading(id, on) {
        buttons.forEach((btn) => {
            if (btn.dataset.track === id) btn.classList.toggle('is-loading', on);
        });
    }

    function setSeekFill(pct) {
        els.seek.style.setProperty('--pct', `${pct}%`);
    }

    function showStatus(msg) {
        els.status.textContent = msg;
    }

    function formatTime(s) {
        if (!isFinite(s) || s < 0) return '0:00';
        const m = Math.floor(s / 60);
        const sec = Math.floor(s % 60);
        return `${m}:${String(sec).padStart(2, '0')}`;
    }
})();
