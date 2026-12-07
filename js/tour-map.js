/**
 * Tour map
 *
 * Plots each show from SHOWS on the US map (assets/images/us-map.svg) and
 * shows a small label on hover, keyboard focus or tap.
 *
 * To add a show, add an entry to SHOWS with the venue's latitude/longitude
 * (right-click the venue in Google Maps to copy them). `date` and `crowd`
 * are optional; the label leaves out whatever is missing.
 *
 * The map image uses the Albers USA projection at 975×610; `project` below
 * reproduces it for the lower 48 states, so dots line up with the outline.
 */

const SHOWS = [
    { venue: 'Skydeck on Broadway',  city: 'Nashville, TN', lat: 36.1612, lon: -86.7775,  date: null, crowd: 1600 },
    { venue: 'The Ritz',             city: 'Raleigh, NC',   lat: 35.8130, lon: -78.6170,  date: null, crowd: 1000 },
    { venue: 'Knitting Factory',     city: 'Spokane, WA',   lat: 47.6560, lon: -117.4260, date: null, crowd: 1000 },
    { venue: 'Baltimore Soundstage', city: 'Baltimore, MD', lat: 39.2853, lon: -76.6097,  date: null, crowd: 800 },
    { venue: 'The Masquerade',       city: 'Atlanta, GA',   lat: 33.7525, lon: -84.3915,  date: null, crowd: 800 },
];

// Albers equal-area conic, matching d3.geoAlbers().scale(1300).translate([487.5, 305])
const project = (function () {
    const rad = Math.PI / 180;
    const sy0 = Math.sin(29.5 * rad);
    const n = (sy0 + Math.sin(45.5 * rad)) / 2;
    const c = 1 + sy0 * (2 * n - sy0);
    const r0 = Math.sqrt(c) / n;
    const k = 1300;
    const raw = (lambda, phi) => {
        const r = Math.sqrt(c - 2 * n * Math.sin(phi)) / n;
        return [r * Math.sin(lambda * n), r0 - r * Math.cos(lambda * n)];
    };
    const centre = raw(-0.6 * rad, 38.7 * rad);
    return (lon, lat) => {
        const [x, y] = raw((lon + 96) * rad, lat * rad);
        return [487.5 + k * (x - centre[0]), 305 - k * (y - centre[1])];
    };
})();

if (typeof module !== 'undefined') module.exports = { project, SHOWS }; // for testing in Node

(function () {
    if (typeof document === 'undefined') return;
    const root = document.getElementById('tour-map');
    if (!root) return;

    const svg = root.querySelector('.tour-map-dots');
    const tip = root.querySelector('.tour-map-tip');
    const NS = 'http://www.w3.org/2000/svg';
    const maxCrowd = Math.max(...SHOWS.map((s) => s.crowd || 0), 1);
    let pinned = null; // dot opened by tap/click

    const dots = SHOWS.map((show, i) => {
        const [x, y] = project(show.lon, show.lat);
        const r = 6 + 6 * Math.sqrt((show.crowd || 0) / maxCrowd);

        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'tour-dot');
        g.setAttribute('tabindex', '0');
        g.setAttribute('role', 'button');
        g.setAttribute('aria-label', label(show).join(', '));
        g.dataset.index = i;

        const halo = document.createElementNS(NS, 'circle');
        halo.setAttribute('class', 'tour-dot-halo');
        halo.setAttribute('cx', x); halo.setAttribute('cy', y); halo.setAttribute('r', r + 7);

        const dot = document.createElementNS(NS, 'circle');
        dot.setAttribute('class', 'tour-dot-core');
        dot.setAttribute('cx', x); dot.setAttribute('cy', y); dot.setAttribute('r', r);

        // Invisible, larger tap target, sized in sizeDots() for small screens.
        const hit = document.createElementNS(NS, 'circle');
        hit.setAttribute('class', 'tour-dot-hit');
        hit.setAttribute('cx', x); hit.setAttribute('cy', y); hit.setAttribute('r', r + 7);

        g.append(halo, dot, hit);
        svg.appendChild(g);

        g.addEventListener('mouseenter', () => show_(i));
        g.addEventListener('mouseleave', () => { if (pinned !== i) hide(); });
        g.addEventListener('focus', () => show_(i));
        g.addEventListener('blur', () => { if (pinned !== i) hide(); });
        g.addEventListener('click', (e) => {
            e.stopPropagation();
            if (pinned === i) { pinned = null; hide(); } else { pinned = i; show_(i); }
        });
        g.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') { pinned = null; hide(); g.blur(); }
        });
        return { g, x, y, r, dot, halo, hit };
    });

    // Keep dots visible and tappable when the map is drawn small (phones):
    // at least 4px dots and 18px tap targets on screen.
    function sizeDots() {
        const scale = svg.clientWidth / 975 || 1;
        dots.forEach((d) => {
            const core = Math.max(d.r, 4 / scale);
            d.dot.setAttribute('r', core);
            d.halo.setAttribute('r', core + 7 / Math.min(scale, 1));
            d.hit.setAttribute('r', Math.max(d.r + 7, 18 / scale));
        });
    }
    sizeDots();
    window.addEventListener('resize', sizeDots);

    document.addEventListener('click', () => { if (pinned !== null) { pinned = null; hide(); } });

    // Hovering a row in the Notable shows table highlights its dot.
    document.querySelectorAll('.venues tbody tr').forEach((row) => {
        const name = row.cells[0]?.textContent.trim();
        const i = SHOWS.findIndex((s) => s.venue === name);
        if (i < 0) return;
        row.addEventListener('mouseenter', () => show_(i));
        row.addEventListener('mouseleave', () => { if (pinned !== i) hide(); });
    });

    function label(show) {
        const parts = [show.venue, show.city];
        if (show.date) parts.push(show.date);
        if (show.crowd) parts.push(`${show.crowd.toLocaleString()} attendance`);
        return parts;
    }

    function show_(i) {
        const show = SHOWS[i];
        const d = dots[i];
        dots.forEach((o, j) => o.g.classList.toggle('is-active', j === i));

        const [venue, city, ...rest] = label(show);
        tip.replaceChildren();
        const strong = document.createElement('strong');
        strong.textContent = venue;
        const line = document.createElement('span');
        line.textContent = [city, ...rest].join(' · ');
        tip.append(strong, line);

        // Position in % of the map so it scales with the image.
        const left = (d.x / 975) * 100;
        const top = ((d.y - d.r - 8) / 610) * 100;
        tip.style.left = `${left}%`;
        tip.style.top = `${top}%`;
        tip.classList.toggle('flip-right', left < 18);
        tip.classList.toggle('flip-left', left > 82);
        tip.classList.toggle('below', top < 14);
        if (tip.classList.contains('below')) tip.style.top = `${((d.y + d.r + 8) / 610) * 100}%`;
        tip.hidden = false;
    }

    function hide() {
        tip.hidden = true;
        dots.forEach((o) => o.g.classList.remove('is-active'));
    }
})();
