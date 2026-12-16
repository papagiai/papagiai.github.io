'use strict';

const sidebar = document.querySelector('#sidebar');
const toggle = document.querySelector('.menu-toggle');
const backdrop = document.querySelector('.menu-backdrop');
const mobile = window.matchMedia('(max-width: 768px)');
const sectionLinks = [...document.querySelectorAll('.sidebar-nav a')];
const sections = [...document.querySelectorAll('main > section')];

function setMenu(open, restoreFocus = false) {
  sidebar.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  backdrop.hidden = !open;
  document.body.classList.toggle('menu-is-open', open);
  sidebar.inert = mobile.matches && !open;
  if (restoreFocus) toggle.focus();
}

toggle.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  setMenu(open);
});
backdrop.addEventListener('click', () => setMenu(false, true));
mobile.addEventListener('change', () => setMenu(false));
setMenu(false);

document.addEventListener('keydown', (event) => {
  if (!mobile.matches || toggle.getAttribute('aria-expanded') !== 'true') return;
  if (event.key === 'Escape') {
    setMenu(false, true);
    return;
  }
  if (event.key !== 'Tab') return;
  const focusable = [toggle, ...sidebar.querySelectorAll('a[href], button:not([disabled])')];
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

// Native fragment links still work without JavaScript. Add focus management
// when a mobile drawer closes, so keyboard users arrive at the chosen section.
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', () => {
    const target = document.getElementById(link.hash.slice(1));
    if (mobile.matches && toggle.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      if (target) {
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
        target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
      }
    }
  });
});

let scheduled = false;
function updateActiveSection() {
  const threshold = mobile.matches ? 140 : 125;
  let current = sections[0];
  for (const section of sections) {
    if (!section.hidden && section.getBoundingClientRect().top <= threshold) current = section;
  }
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 5) {
    current = sections[sections.length - 1];
  }
  for (const link of sectionLinks) {
    if (link.hash === `#${current.id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  scheduled = false;
}
window.addEventListener('scroll', () => {
  if (!scheduled) {
    scheduled = true;
    window.requestAnimationFrame(updateActiveSection);
  }
}, { passive: true });
window.addEventListener('resize', updateActiveSection);
window.addEventListener('load', updateActiveSection);

/* Build Career Journey from the existing entries instead of a second CV. */
function initialiseCareerJourney() {
  const section = document.getElementById('career-journey');
  const nav = document.querySelector('.sidebar-nav a[href="#career-journey"]');
  const chart = document.getElementById('career-chart');
  if (!section || !nav || !chart) return;

  const months = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];
  const now = new Date();
  const currentMonth = now.getFullYear() * 12 + now.getMonth();
  const groupNames = new Map([
    ['eu-rd', 'EU R&D'],
    ['defence', 'Defence innovation'],
    ['industry', 'Industrial R&D'],
    ['research', 'Academic research'],
    ['other', 'Other experience'],
    ['education', 'Education']
  ]);

  function cleanText(element) {
    if (!element) return '';
    const copy = element.cloneNode(true);
    copy.querySelectorAll('.sr-only').forEach(node => node.remove());
    return copy.textContent.replace(/\s+/g, ' ').trim();
  }

  // Convert a visible date into its first and last possible calendar month.
  function readMonth(value) {
    const text = value.trim();
    if (/^present$/i.test(text)) {
      return {first: currentMonth, last: currentMonth, present: true};
    }
    const match = text.match(/^(?:\d{1,2}\s+)?([A-Za-z]+)?\s*(\d{4})$/);
    if (!match) return null;
    const year = Number(match[2]) * 12;
    if (!match[1]) return {first: year, last: year + 11, yearOnly: true};
    const month = months.findIndex(name =>
      name.toLowerCase() === match[1].toLowerCase() ||
      name.slice(0, 3).toLowerCase() === match[1].toLowerCase());
    return month < 0 ? null : {first: year + month, last: year + month};
  }

  function readPeriod(text) {
    const dates = text.replace(/^(Research period|Period):\s*/i, '')
      .split(/\s*[–—-]\s*/);
    if (dates.length !== 2) return null;
    const first = readMonth(dates[0]);
    const last = readMonth(dates[1]);
    if (!first || !last || first.first > last.last) return null;
    return {
      start: first.first, end: last.last + 1,
      present: !!last.present, yearOnly: !!(first.yearOnly && last.yearOnly)
    };
  }

  const records = [];
  const allItems = document.querySelectorAll('#experience > .timeline > li, #education > .timeline > li');
  for (const item of allItems) {
    const date = cleanText(item.querySelector('.date'));
    const organisation = cleanText(item.querySelector('h3'));
    const role = cleanText(item.querySelector('h4'));
    const period = readPeriod(date);
    if (!period || !organisation || !role) continue;
    const kind = item.closest('#education') ? 'study' : 'work';
    const group = kind === 'study' ? 'education' :
      groupNames.has(item.dataset.careerGroup) && item.dataset.careerGroup !== 'education'
        ? item.dataset.careerGroup : 'other';
    if (!item.id) {
      // New CV entries are included automatically; explicit IDs are preferred
      // for permanent deep links.
      const slug = (organisation + '-' + role).toLowerCase()
        .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'entry';
      const base = (kind === 'study' ? 'education-' : 'experience-') + slug;
      let id = base;
      let n = 2;
      while (document.getElementById(id)) id = base + '-' + n++;
      item.id = id;
    }
    item.dataset.careerGroup = group;
    item.setAttribute('tabindex', '-1');
    const label = item.dataset.careerLabel ||
      (kind === 'study' ? role.split(' ')[0] : organisation);
    records.push({item, id: item.id, group, kind, label, date, organisation, role, ...period});
  }

  // The PhD entry lists years; its matching research role supplies the months.
  // Only refine that range when the two entries still agree on the years.
  for (const record of records) {
    const related = records.find(entry => entry.id === record.item.dataset.careerPeriodRef);
    if (record.yearOnly && related &&
      Math.floor(record.start / 12) === Math.floor(related.start / 12) &&
      Math.floor((record.end - 1) / 12) === Math.floor((related.end - 1) / 12)) {
      record.start = related.start;
      record.end = related.end;
    }
  }

  if (!records.length) return;
  const firstYear = Math.floor(Math.min(...records.map(entry => entry.start)) / 12);
  const lastYear = Math.floor((Math.max(...records.map(entry => entry.end)) - 1) / 12);
  const start = firstYear * 12;
  const duration = (lastYear - firstYear + 1) * 12;
  const percentage = month => (month - start) / duration * 100;
  const ticks = [];
  const interval = lastYear - firstYear > 16 ? 4 : lastYear - firstYear > 7 ? 2 : 1;
  for (let year = firstYear; year <= lastYear; year += interval) ticks.push(year);

  document.getElementById('career-period').textContent =
    'Academic & professional timeline, ' + firstYear + '–' +
    (records.some(entry => entry.present) ? 'Present' : lastYear);

  function make(tag, className, content) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (content !== undefined) el.textContent = content;
    return el;
  }

  const scroller = section.querySelector('.career-scroll');
  const hint = section.querySelector('.career-mobile-hint');
  const title = document.getElementById('career-role');
  const organisation = document.getElementById('career-organisation');
  const dates = document.getElementById('career-dates');
  const details = document.getElementById('career-details');
  let selected = null;
  let highlighted = null;

  function selectRecord(record) {
    if (selected) selected.button.setAttribute('aria-pressed', 'false');
    selected = record;
    record.button.setAttribute('aria-pressed', 'true');
    title.textContent = record.role;
    organisation.textContent = record.organisation;
    dates.textContent = record.date;
    dates.hidden = false;
    details.href = '#' + record.id;
    details.hidden = false;
  }

  function showFullDetails(record) {
    if (highlighted) highlighted.classList.remove('career-highlight');
    highlighted = record.item;
    highlighted.classList.add('career-highlight');
    record.item.focus({preventScroll: true});
    if (location.hash === '#' + record.id) {
      record.item.scrollIntoView({block: 'start'});
    } else {
      location.hash = record.id;
    }
  }

  function unmodifiedClick(event) {
    return event.button === 0 && !event.ctrlKey && !event.metaKey &&
      !event.shiftKey && !event.altKey;
  }

  details.addEventListener('click', event => {
    if (!selected || !unmodifiedClick(event)) return;
    event.preventDefault();
    showFullDetails(selected);
  });

  const axis = make('div', 'career-axis');
  axis.append(make('div', 'career-axis-label', 'Field'));
  const axisTrack = make('div', 'career-axis-track');
  for (const year of ticks) {
    const tick = make('span', 'career-tick', String(year));
    tick.style.left = percentage(year * 12) + '%';
    axisTrack.append(tick);
  }
  axis.append(axisTrack);
  chart.append(axis);

  for (const [group, label] of groupNames) {
    const entries = records.filter(record => record.group === group)
      .sort((a, b) => a.start - b.start || a.end - b.end);
    if (!entries.length) continue;
    const lane = make('div', 'career-lane');
    lane.append(make('div', 'career-lane-label', label));
    const laneTrack = make('div', 'career-lane-track');
    for (const year of ticks) {
      const line = make('span', 'career-year-line');
      line.style.left = percentage(year * 12) + '%';
      line.setAttribute('aria-hidden', 'true');
      laneTrack.append(line);
    }

    // Stagger overlapping jobs in the same field onto separate tracks.
    const tracks = [];
    for (const entry of entries) {
      let track = tracks.find(row => row.end <= entry.start);
      if (!track) {
        track = {element: make('div', 'career-track'), end: entry.start};
        tracks.push(track);
        laneTrack.append(track.element);
      }
      track.end = entry.end;
      const button = make('button', 'career-bar');
      button.type = 'button';
      button.dataset.kind = entry.kind;
      button.dataset.target = entry.id;
      button.style.setProperty('--career-start', percentage(entry.start) + '%');
      button.style.setProperty('--career-width', (entry.end - entry.start) / duration * 100 + '%');
      button.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-label',
        entry.role + ', ' + entry.organisation + ', ' + entry.date);
      button.setAttribute('aria-describedby', 'career-instructions');
      button.setAttribute('aria-controls', 'career-selection-text');
      const barLabel = make('span', 'career-bar-label', entry.label);
      barLabel.setAttribute('aria-hidden', 'true');
      button.append(barLabel);
      if ((entry.end - entry.start) / duration < 0.075) {
        button.classList.add('career-bar-short');
        if (percentage(entry.end) > 85) button.classList.add('career-bar-label-before');
      }
      button.addEventListener('click', () => {
        if (selected === entry) showFullDetails(entry);
        else selectRecord(entry);
      });
      entry.button = button;
      track.element.append(button);

      const back = make('a', 'career-back-link', 'Back to Career Journey ↑');
      back.href = '#career-journey';
      back.addEventListener('click', event => {
        if (!unmodifiedClick(event)) return;
        event.preventDefault();
        selectRecord(entry);
        if (highlighted) {
          highlighted.classList.remove('career-highlight');
          highlighted = null;
        }
        if (location.hash !== '#career-journey') location.hash = 'career-journey';
        section.scrollIntoView({block: 'start'});
        entry.button.focus({preventScroll: true});
        const bounds = scroller.getBoundingClientRect();
        const bar = entry.button.getBoundingClientRect();
        const labelWidth = chart.querySelector('.career-lane-label').offsetWidth;
        if (bar.left < bounds.left + labelWidth || bar.right > bounds.right) {
          scroller.scrollLeft += bar.left - bounds.left - labelWidth - 10;
        }
      });
      entry.item.append(back);
    }
    lane.append(laneTrack);
    chart.append(lane);
  }

  // A deep link to any existing CV entry also identifies the chart selection.
  function syncHash() {
    const record = records.find(entry => '#' + entry.id === location.hash);
    if (record) {
      selectRecord(record);
      if (highlighted && highlighted !== record.item) highlighted.classList.remove('career-highlight');
      highlighted = record.item;
      highlighted.classList.add('career-highlight');
    } else if (highlighted) {
      highlighted.classList.remove('career-highlight');
      highlighted = null;
    }
  }

  section.hidden = false;
  nav.hidden = false;
  function updateScrollHint() {
    hint.style.display = scroller.scrollWidth > scroller.clientWidth + 2 ? 'block' : 'none';
  }
  updateScrollHint();
  window.addEventListener('resize', updateScrollHint);
  window.addEventListener('hashchange', syncHash);
  syncHash();
}

initialiseCareerJourney();
updateActiveSection();
