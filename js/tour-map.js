/**
 * Tour map
 *
 * Plots each show from SHOWS on the US map (assets/images/us-map.svg) and
 * shows a small label on hover, keyboard focus or tap.
 *
 * To add a show, add an entry to SHOWS with the venue's latitude/longitude
 * (right-click the venue in Google Maps to copy them) and its dates. `crowd`
 * is optional; the label leaves it out when missing.
 *
 * The map image uses the Albers USA projection at 975×610; `project` below
 * reproduces it for the lower 48 states, so dots line up with the outline.
 */

// One entry per venue; a venue played more than once lists every date.
// Dates are YYYY-MM-DD.
const SHOWS = [
    { venue: 'The Broadberry',          city: 'Richmond, VA',      lat: 37.5560, lon: -77.4600,  dates: ['2024-02-24', '2024-10-26'] },
    { venue: 'Union Stage',             city: 'Washington, DC',    lat: 38.8790, lon: -77.0230,  dates: ['2024-03-22'] },
    { venue: 'Mississippi State',       city: 'Starkville, MS',    lat: 33.4550, lon: -88.7890,  dates: ['2024-11-01'] },
    { venue: 'Water Street Music Hall', city: 'Rochester, NY',     lat: 43.1590, lon: -77.6130,  dates: ['2024-12-31'] },
    { venue: 'Cornerstone',             city: 'Berkeley, CA',      lat: 37.8670, lon: -122.2590, dates: ['2025-01-17'] },
    { venue: 'The Newberry',            city: 'Great Falls, MT',   lat: 47.5050, lon: -111.2990, dates: ['2025-02-01'] },
    { venue: 'Baltimore Soundstage',    city: 'Baltimore, MD',     lat: 39.2853, lon: -76.6097,  dates: ['2025-02-22'], crowd: 800 },
    { venue: 'Palladium',               city: 'Worcester, MA',     lat: 42.2630, lon: -71.8010,  dates: ['2025-03-07'] },
    { venue: 'Empire Live',             city: 'Albany, NY',        lat: 42.6520, lon: -73.7530,  dates: ['2025-03-08'] },
    { venue: 'The Senate',              city: 'Columbia, SC',      lat: 34.0000, lon: -81.0270,  dates: ['2025-04-12'] },
    { venue: 'Georgia Theatre',         city: 'Athens, GA',        lat: 33.9590, lon: -83.3760,  dates: ['2025-04-18'] },
    { venue: 'Knitting Factory',        city: 'Spokane, WA',       lat: 47.6560, lon: -117.4260, dates: ['2025-04-19'], crowd: 1000 },
    { venue: 'The Webster',             city: 'Hartford, CT',      lat: 41.7470, lon: -72.6930,  dates: ['2025-06-06'] },
    { venue: 'House of Independents',   city: 'Asbury Park, NJ',   lat: 40.2200, lon: -74.0080,  dates: ['2025-06-07'] },
    { venue: 'Red Flag',                city: 'St. Louis, MO',     lat: 38.6340, lon: -90.2220,  dates: ['2025-06-21'] },
    { venue: 'The Ritz',                city: 'Raleigh, NC',       lat: 35.8130, lon: -78.6170,  dates: ['2025-06-27'], crowd: 1000 },
    { venue: 'The Underground',         city: 'Charlotte, NC',     lat: 35.2390, lon: -80.8350,  dates: ['2025-06-28'] },
    { venue: 'The Masquerade',          city: 'Atlanta, GA',       lat: 33.7525, lon: -84.3915,  dates: ['2025-07-19'], crowd: 800 },
    { venue: 'Iron City',               city: 'Birmingham, AL',    lat: 33.5170, lon: -86.8130,  dates: ['2025-09-12'] },
    { venue: 'Mars Music Hall',         city: 'Huntsville, AL',    lat: 34.7270, lon: -86.5900,  dates: ['2025-09-13'] },
    { venue: 'The Signal',              city: 'Chattanooga, TN',   lat: 35.0300, lon: -85.3130,  dates: ['2025-10-24', '2026-10-30'] },
    { venue: 'Minglewood Hall',         city: 'Memphis, TN',       lat: 35.1300, lon: -89.9900,  dates: ['2025-10-25'] },
    { venue: 'Skydeck on Broadway',     city: 'Nashville, TN',     lat: 36.1612, lon: -86.7775,  dates: ['2026-10-31'], crowd: 1600 },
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
    const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    let pinned = null; // dot opened by tap/click

    const dots = SHOWS.map((show, i) => {
        const [x, y] = project(show.lon, show.lat);
        const r = show.dates.length > 1 ? 7 : 5.5; // venues played twice are a little larger

        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'tour-dot');
        g.setAttribute('tabindex', '0');
        g.setAttribute('role', 'button');
        g.setAttribute('aria-label', label(show).join(', '));
        g.dataset.index = i;

        const halo = document.createElementNS(NS, 'circle');
        halo.setAttribute('class', 'tour-dot-halo');
        halo.setAttribute('cx', x); halo.setAttribute('cy', y); halo.setAttribute('r', r + 6);

        const dot = document.createElementNS(NS, 'circle');
        dot.setAttribute('class', 'tour-dot-core');
        dot.setAttribute('cx', x); dot.setAttribute('cy', y); dot.setAttribute('r', r);

        // Invisible, larger tap target, sized in sizeDots() for small screens.
        const hit = document.createElementNS(NS, 'circle');
        hit.setAttribute('class', 'tour-dot-hit');
        hit.setAttribute('cx', x); hit.setAttribute('cy', y); hit.setAttribute('r', r + 4);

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
            d.halo.setAttribute('r', core + 6 / Math.min(scale, 1));
            d.hit.setAttribute('r', Math.max(d.r + 4, 14 / scale));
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

    function fmtDate(iso) {
        const [y, m, d] = iso.split('-').map(Number);
        return `${MONTHS[m - 1]} ${d}, ${y}`;
    }

    function label(show) {
        const parts = [show.venue, show.city, show.dates.map(fmtDate).join(' and ')];
        if (show.crowd) parts.push(`${show.crowd.toLocaleString()} attendance`);
        return parts;
    }

    function show_(i) {
        const show = SHOWS[i];
        const d = dots[i];
        dots.forEach((o, j) => o.g.classList.toggle('is-active', j === i));

        tip.replaceChildren();
        const strong = document.createElement('strong');
        strong.textContent = show.venue;
        const where = document.createElement('span');
        where.textContent = show.crowd ? `${show.city} · ${show.crowd.toLocaleString()} attendance` : show.city;
        tip.append(strong, where);
        show.dates.forEach((iso) => {
            const when = document.createElement('span');
            when.className = 'tour-map-date';
            when.textContent = fmtDate(iso);
            tip.appendChild(when);
        });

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
