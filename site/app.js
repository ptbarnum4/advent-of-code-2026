// Renders the progress page from progress.json (the same file `npm run readme` reads).
// Preview another moment of the event with ?now=2026-12-05T21:00 to see locked days and the countdown.

const STAR_SRC = 'assets/badges/bananostar.png';
const SVG_NS = 'http://www.w3.org/2000/svg';

const nowParam = new URLSearchParams(location.search).get('now');
const nowOffset = nowParam ? new Date(nowParam).getTime() - Date.now() : 0;
const now = () => new Date(Date.now() + (Number.isFinite(nowOffset) ? nowOffset : 0));

const $ = (selector) => document.querySelector(selector);
const pad = (n) => String(n).padStart(2, '0');

/** Build an element. Text always goes in through textContent / text nodes. */
const h = (tag, props = {}, ...children) => {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) {
      continue;
    }
    if (key === 'class') {
      el.className = value;
    } else if (key === 'text') {
      el.textContent = value;
    } else {
      el.setAttribute(key, value === true ? '' : String(value));
    }
  }
  el.append(...children.flat().filter((child) => child !== null && child !== undefined));
  return el;
};

const svg = (tag, attrs = {}) => {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'text') {
      el.textContent = value;
    } else {
      el.setAttribute(key, String(value));
    }
  }
  return el;
};

const lockIcon = () => {
  const icon = svg('svg', { class: 'lock', viewBox: '0 0 16 16', 'aria-hidden': 'true' });
  icon.append(svg('path', { d: 'M4 7V5a4 4 0 1 1 8 0v2h1v8H3V7h1Zm2 0h4V5a2 2 0 1 0-4 0v2Z' }));
  return icon;
};

// ───────────── Data ─────────────

/** "2026-12-03" is a local calendar date; "2026-12-03T06:12" is a local time. */
const parseWhen = (value) => {
  if (typeof value !== 'string') {
    return null;
  }
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(value);
  return Number.isNaN(date.getTime()) ? null : { date, hasTime: !dateOnly };
};

const normalize = (raw) => {
  const year = Number(raw.year);
  const days = (raw.days ?? [])
    .map((d) => {
      const parts = [d.part1, d.part2].map((p, i) =>
        p ? { part: i + 1, when: parseWhen(p.solved), answer: p.answer ?? null } : null,
      );
      return {
        day: Number(d.day),
        title: String(d.title ?? '').trim(),
        tags: Array.isArray(d.tags) ? d.tags.map(String) : [],
        parts,
        stars: parts.filter(Boolean).length,
        // Puzzles unlock at midnight EST (UTC-5).
        unlock: new Date(Date.UTC(year, 11, Number(d.day), 5)),
      };
    })
    .sort((a, b) => a.day - b.day);
  return { year, language: raw.language ?? '', links: raw.links ?? {}, days };
};

const statusOf = (d, t) => {
  if (d.stars === 2) {
    return 'done';
  }
  if (d.stars === 1) {
    return 'half';
  }
  return t < d.unlock ? 'locked' : 'open';
};

const fmtDay = (date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const fmtWhen = ({ date, hasTime }) =>
  hasTime
    ? `${fmtDay(date)}, ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
    : fmtDay(date);

const fmtCountdown = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const clock = `${pad(Math.floor((s % 86400) / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
  return d > 0 ? `${d}d ${clock}` : clock;
};

// ───────────── Header ─────────────

const renderHeader = (data) => {
  const total = data.days.length * 2;
  const earned = data.days.reduce((sum, d) => sum + d.stars, 0);
  const pct = total ? Math.round((earned / total) * 100) : 0;

  document.title = `Advent of Code ${data.year}`;
  $('.banner').alt = `Advent of Code ${data.year}`;
  $('#day-count').textContent = String(data.days.length);
  $('#language').textContent = data.language || 'code';
  $('#days-range').textContent = `01–${pad(data.days.length)}`;
  $('#stars-earned').textContent = String(earned);
  $('#stars-total').textContent = String(total);
  $('#pct').textContent = `${pct}%`;

  const bar = $('#bar');
  bar.setAttribute('aria-valuemax', String(total));
  bar.setAttribute('aria-valuenow', String(earned));
  requestAnimationFrame(() => {
    $('#bar-fill').style.width = `${pct}%`;
  });

  $('#hero').classList.toggle('complete', total > 0 && earned === total);

  for (const a of document.querySelectorAll('[data-link]')) {
    const href = data.links[a.dataset.link];
    if (href) {
      a.href = href;
    } else if (a.classList.contains('btn')) {
      a.hidden = true;
    }
  }
  if (data.links.github) {
    $('#data-link').href = `${data.links.github}/blob/main/progress.json`;
  }
};

// ───────────── Day cards ─────────────

const STATE_TEXT = { done: 'complete', open: 'not started' };

const renderCard = (d, data, t) => {
  const status = statusOf(d, t);
  const locked = status === 'locked';
  const nn = pad(d.day);
  const gh = data.links.github;

  const title = locked ? 'Locked' : d.title || (d.stars ? 'Untitled' : 'Not started');

  const stars = h('div', { class: 'stars' });
  if (locked) {
    stars.append(lockIcon(), h('span', { text: `Dec ${d.day}` }));
  } else {
    d.parts.forEach((p, i) => {
      const label = p
        ? `Part ${i + 1} solved${p.when ? `, ${fmtWhen(p.when)}` : ''}`
        : `Part ${i + 1} not solved yet`;
      stars.append(
        h('img', {
          class: p ? 'star-icon' : 'star-icon dim',
          src: STAR_SRC,
          alt: label,
          title: label,
          width: 20,
          height: 20,
        }),
      );
    });
    const state = STATE_TEXT[status] ?? `part ${d.parts[0] ? 2 : 1} in progress`;
    // An untitled open day already says "Not started" in its title.
    if (status !== 'open' || d.title) {
      stars.append(h('span', { class: 'state', text: state }));
    }
  }

  const tags = d.tags.length
    ? h(
        'ul',
        { class: 'tags' },
        d.tags.map((tag) => h('li', { text: tag })),
      )
    : null;

  const answered = d.parts.filter((p) => p && p.answer !== null && p.answer !== '');
  const answers = answered.length
    ? h(
        'details',
        { class: 'answers' },
        h('summary', { text: 'answers' }),
        h(
          'dl',
          {},
          answered.flatMap((p) => [
            h('dt', { text: `part ${p.part}` }),
            h('dd', { text: String(p.answer) }),
          ]),
        ),
      )
    : null;

  const link = (text, href, enabled) =>
    enabled && href ? h('a', { href, text }) : h('span', { class: 'off', text });

  const lastSolve = d.parts
    .map((p) => p?.when?.date)
    .filter(Boolean)
    .sort((a, b) => b - a)[0];

  const foot = h(
    'div',
    { class: 'card-foot' },
    link('puzzle', `https://adventofcode.com/${data.year}/day/${d.day}`, !locked),
    link('code', gh && `${gh}/blob/main/day${nn}/index.ts`, d.stars > 0),
    link('notes', gh && `${gh}/blob/main/day${nn}/README.md`, d.stars > 0),
    lastSolve ? h('span', { class: 'when', text: fmtDay(lastSolve) }) : null,
  );

  return h(
    'article',
    { class: `card ${status}`, id: `day-${d.day}`, 'aria-label': `Day ${d.day}` },
    h('span', { class: 'card-day', text: `DAY ${nn}` }),
    h('h3', { class: d.title && !locked ? 'card-title' : 'card-title placeholder', text: title }),
    stars,
    tags,
    answers,
    foot,
  );
};

const renderGrid = (data, t) => {
  $('#grid').replaceChildren(...data.days.map((d) => renderCard(d, data, t)));
};

/** Returns the next unlock time, if one is still ahead. */
const renderUnlockStatus = (data, t) => {
  const el = $('#unlock-status');
  const next = data.days.find((d) => d.unlock > t);
  if (next) {
    el.textContent = `next unlock: Day ${next.day} · in ${fmtCountdown(next.unlock - t)}`;
    return next.unlock;
  }
  const total = data.days.length * 2;
  const earned = data.days.reduce((sum, d) => sum + d.stars, 0);
  el.textContent =
    earned === total ? `all ${total} stars collected` : `all ${data.days.length} puzzles unlocked`;
  return null;
};

// ───────────── Stars over time ─────────────

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const addDays = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
const daysBetween = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / 86400000);
const maxDate = (...dates) => dates.reduce((a, b) => (b > a ? b : a));

const buildSeries = (data, t) => {
  const start = new Date(data.year, 11, 1);
  if (t < data.days[0]?.unlock) {
    return null;
  }

  const solves = data.days.flatMap((d) =>
    d.parts.filter((p) => p?.when).map((p) => ({ day: d.day, part: p.part, date: p.when.date })),
  );
  const undated = data.days.reduce((n, d) => n + d.parts.filter((p) => p && !p.when).length, 0);

  const today = startOfDay(t);
  const lastSolve = solves.length ? startOfDay(maxDate(...solves.map((s) => s.date))) : start;
  const eventEnd = new Date(data.year, 11, data.days.length);
  const inDecember = t.getFullYear() === data.year && t.getMonth() === 11;
  // The axis always spans the whole event; the lines stop at today (or the last solve).
  const axisEnd = maxDate(eventEnd, lastSolve, inDecember ? today : eventEnd);
  // Day 1 unlocks before local midnight west of EST, so "today" can still be Nov 30.
  const dataEnd = maxDate(start, lastSolve, today < axisEnd ? today : axisEnd);

  const points = [];
  for (let i = 0; i <= daysBetween(start, dataEnd); i++) {
    const date = addDays(start, i);
    const cutoff = Math.min(addDays(date, 1).getTime(), t.getTime());
    points.push({
      date,
      earned: solves.filter((s) => s.date < addDays(date, 1)).length,
      unlocked: 2 * data.days.filter((d) => d.unlock.getTime() <= cutoff).length,
      solved: solves
        .filter((s) => daysBetween(s.date, date) === 0)
        .sort((a, b) => a.date - b.date || a.day - b.day || a.part - b.part),
    });
  }
  return {
    start,
    axisDays: daysBetween(start, axisEnd) + 1,
    points,
    undated,
    dated: solves.length,
  };
};

const renderTable = (series) => {
  const head = h(
    'thead',
    {},
    h(
      'tr',
      {},
      ['Date', 'Earned', 'Unlocked', 'Solved that day'].map((c) => h('th', { text: c })),
    ),
  );
  const body = h(
    'tbody',
    {},
    series.points.map((p) =>
      h(
        'tr',
        {},
        h('td', { text: fmtDay(p.date) }),
        h('td', { text: String(p.earned) }),
        h('td', { text: String(p.unlocked) }),
        h('td', { text: p.solved.map((s) => `Day ${s.day} part ${s.part}`).join(', ') || '—' }),
      ),
    ),
  );
  $('#chart-table').replaceChildren(head, body);
};

const renderChart = (data, t) => {
  const series = buildSeries(data, t);
  $('#timeline').hidden = !series;
  if (!series) {
    return;
  }

  const container = $('#chart');
  const width = Math.max(300, Math.round(container.clientWidth));
  const height = 220;
  const m = { top: 12, right: 40, bottom: 26, left: 30 };
  const iw = width - m.left - m.right;
  const ih = height - m.top - m.bottom;
  const total = data.days.length * 2;
  const n = series.axisDays;
  const x = (i) => m.left + (n > 1 ? (i / (n - 1)) * iw : 0);
  const y = (v) => m.top + ih - (total ? v / total : 0) * ih;
  const pts = series.points;
  const last = pts[pts.length - 1];
  const L = pts.length - 1;

  const root = svg('svg', {
    viewBox: `0 0 ${width} ${height}`,
    width,
    height,
    role: 'img',
    tabindex: 0,
    'aria-label': `Stars over time: ${last.earned} of ${total} earned by ${fmtDay(last.date)}, ${last.unlocked} unlocked. Use the arrow keys to step through days, or open the table below.`,
  });

  // Gridlines and y ticks.
  for (const v of [0, total / 2, total]) {
    root.append(
      svg('line', { class: 'grid-line', x1: m.left, x2: width - m.right, y1: y(v), y2: y(v) }),
    );
    root.append(
      svg('text', { class: 'tick', x: m.left - 8, y: y(v) + 4, 'text-anchor': 'end', text: v }),
    );
  }

  // X ticks: "Dec 1", then bare day numbers, spaced so labels never touch.
  const pxPerDay = n > 1 ? iw / (n - 1) : iw;
  const step = [1, 2, 3, 5, 7, 10, 14].find((s) => s * pxPerDay >= 40) ?? 14;
  for (let i = 0; i < n; i += step) {
    // "Dec 1" is wider than a bare day number, so keep the next tick clear of it.
    if (i > 0 && x(i) - x(0) < 52) {
      continue;
    }
    const date = addDays(series.start, i);
    root.append(
      svg('text', {
        class: 'tick',
        x: x(i),
        y: height - 6,
        'text-anchor': i === 0 ? 'start' : 'middle',
        text: i === 0 ? fmtDay(date) : date.getDate(),
      }),
    );
  }

  const stepPath = (key) =>
    pts.map((p, i) => (i === 0 ? `M${x(0)},${y(p[key])}` : `H${x(i)}V${y(p[key])}`)).join('');

  root.append(svg('path', { class: 'earned-area', d: `${stepPath('earned')}V${y(0)}H${x(0)}Z` }));
  root.append(svg('path', { class: 'unlocked-line', d: stepPath('unlocked') }));
  root.append(svg('path', { class: 'earned-line', d: stepPath('earned') }));
  root.append(svg('circle', { class: 'end-dot', cx: x(L), cy: y(last.earned), r: 4 }));

  // End values. The unlocked number is dropped when it would collide with the earned one.
  root.append(
    svg('text', {
      class: 'end-label',
      x: x(L) + 9,
      y: y(last.earned) + 4,
      fill: 'var(--text)',
      text: last.earned,
    }),
  );
  if (Math.abs(y(last.unlocked) - y(last.earned)) >= 14) {
    root.append(
      svg('text', {
        class: 'end-label',
        x: x(L) + 9,
        y: y(last.unlocked) + 4,
        fill: 'var(--muted)',
        text: last.unlocked,
      }),
    );
  }

  // Hover / keyboard layer.
  const crosshair = svg('line', {
    class: 'crosshair',
    y1: m.top,
    y2: m.top + ih,
    visibility: 'hidden',
  });
  const hoverDot = svg('circle', { class: 'hover-dot', r: 4, visibility: 'hidden' });
  const hit = svg('rect', { x: m.left - 6, y: 0, width: iw + 12, height, fill: 'transparent' });
  root.append(crosshair, hoverDot, hit);

  const tooltip = h('div', { class: 'tooltip', hidden: true, 'aria-hidden': 'true' });
  let active = null;

  const show = (i) => {
    active = Math.max(0, Math.min(L, i));
    const p = pts[active];
    const cx = x(active);
    crosshair.setAttribute('x1', cx);
    crosshair.setAttribute('x2', cx);
    crosshair.setAttribute('visibility', 'visible');
    hoverDot.setAttribute('cx', cx);
    hoverDot.setAttribute('cy', y(p.earned));
    hoverDot.setAttribute('visibility', 'visible');

    const row = (value, label, keyClass) =>
      h(
        'div',
        { class: 'tt-row' },
        h('i', { class: `key ${keyClass}` }),
        h('b', { text: String(value) }),
        h('span', { text: label }),
      );
    tooltip.replaceChildren(
      h('div', {
        class: 'tt-date',
        text: p.date.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        }),
      }),
      row(p.earned, 'earned', 'key-earned'),
      row(p.unlocked, 'unlocked', 'key-unlocked'),
      p.solved.length
        ? h(
            'ul',
            { class: 'tt-solves' },
            p.solved.map((s) => h('li', { text: `★ Day ${s.day} · part ${s.part}` })),
          )
        : null,
    );
    tooltip.hidden = false;

    const scale = container.clientWidth / width;
    const left = cx * scale;
    const tipWidth = tooltip.offsetWidth;
    const placeLeft = left + 14 + tipWidth > container.clientWidth;
    tooltip.style.transform = `translate(${placeLeft ? left - 14 - tipWidth : left + 14}px, ${m.top * scale}px)`;
  };

  const hide = () => {
    active = null;
    tooltip.hidden = true;
    crosshair.setAttribute('visibility', 'hidden');
    hoverDot.setAttribute('visibility', 'hidden');
  };

  root.addEventListener('pointermove', (event) => {
    const box = root.getBoundingClientRect();
    const px = ((event.clientX - box.left) / box.width) * width;
    show(Math.round(((px - m.left) / iw) * (n - 1)));
  });
  root.addEventListener('pointerleave', hide);
  root.addEventListener('focus', () => show(active ?? L));
  root.addEventListener('blur', hide);
  root.addEventListener('keydown', (event) => {
    const moves = { ArrowLeft: -1, ArrowRight: 1, Home: -Infinity, End: Infinity };
    if (event.key in moves) {
      event.preventDefault();
      show((active ?? L) + moves[event.key]);
    } else if (event.key === 'Escape') {
      hide();
    }
  });

  container.replaceChildren(root, tooltip);

  const notes = [];
  if (!series.dated) {
    notes.push('No dated stars yet. The gold line climbs as solved dates land in progress.json.');
  }
  if (series.undated) {
    notes.push(
      `${series.undated} star${series.undated === 1 ? '' : 's'} without a solved date ${series.undated === 1 ? 'is' : 'are'} not plotted.`,
    );
  }
  $('#chart-note').hidden = !notes.length;
  $('#chart-note').textContent = notes.join(' ');

  renderTable(series);
};

// ───────────── Boot ─────────────

let timer = null;

const render = (data) => {
  const t = now();
  renderHeader(data);
  renderGrid(data, t);
  renderChart(data, t);
  const nextUnlock = renderUnlockStatus(data, t);

  clearInterval(timer);
  if (nextUnlock) {
    timer = setInterval(() => {
      if (now() >= nextUnlock) {
        render(data);
      } else {
        renderUnlockStatus(data, now());
      }
    }, 1000);
  }
};

const main = async () => {
  let data;
  try {
    const res = await fetch('progress.json', { cache: 'no-cache' });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    data = normalize(await res.json());
  } catch (err) {
    $('#notice').textContent = `Couldn't load progress.json (${err.message}).`;
    return;
  }

  render(data);

  let lastWidth = $('#chart').clientWidth;
  new ResizeObserver(() => {
    const width = $('#chart').clientWidth;
    if (width !== lastWidth) {
      lastWidth = width;
      renderChart(data, now());
    }
  }).observe($('#chart'));
};

main();
