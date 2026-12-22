/*
 * Copyright © 2026 Ioannis Papagiannis.
 * All rights reserved for original material; third-party rights and licences remain unaffected.
 * https://papagiai.github.io/
 */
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
  const focusable = [toggle, ...Array.from(sidebar.querySelectorAll('a[href], summary, button:not([disabled]), select')).filter(el => el.getClientRects().length && !el.hidden)];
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
        const temporary = !target.hasAttribute('tabindex');
        if (temporary) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
        if (temporary) target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
      }
    }
  });
});

const navGroups = [...document.querySelectorAll('.nav-group')];
for (const group of navGroups) group.addEventListener('toggle', () => {
  if (group.open) for (const other of navGroups) if (other !== group) other.open = false;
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
  const chapters = document.getElementById('book-chapters');
  const activeId = current.id === 'publications' && !chapters.hidden && chapters.getBoundingClientRect().top <= threshold ? 'book-chapters' : current.id;
  for (const link of sectionLinks) {
    if (link.hash === `#${activeId}`) {
      const changed = !link.hasAttribute('aria-current');
      link.setAttribute('aria-current', 'location');
      if (changed) {
        const group = link.closest('.nav-group');
        if (group) group.open = true;
      }
    } else link.removeAttribute('aria-current');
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
  const list = document.getElementById('career-list');
  const logo = document.getElementById('career-logo');
  const viewButtons = [...section.querySelectorAll('[data-career-view]')];
  const filterButtons = [...section.querySelectorAll('[data-career-filter]')];
  let view = mobile.matches ? 'list' : 'timeline';
  let viewChosen = false;
  let filter = 'all';
  let selected = null;
  let highlighted = null;
  let activated = false;

  function selectRecord(record, explicit = true) {
    if (selected) [selected.button, selected.listButton].forEach(btn => btn.setAttribute('aria-pressed', 'false'));
    selected = record;
    activated = explicit;
    [record.button, record.listButton].forEach(btn => btn.setAttribute('aria-pressed', 'true'));
    const sourceLogo = record.item.querySelector('.org-logo-wrap img');
    logo.hidden = !sourceLogo;
    if (sourceLogo) logo.src = sourceLogo.getAttribute('src');
    if (!sourceLogo) logo.hidden = true;
    title.textContent = record.role;
    organisation.textContent = record.organisation;
    dates.textContent = record.date;
    dates.hidden = false;
    details.href = '#' + record.id;
    details.hidden = false;
  }

  function activate(record) {
    if (selected === record && activated) showFullDetails(record);
    else selectRecord(record);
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
  const nowInRange = currentMonth >= start && currentMonth < start + duration;
  if (nowInRange) {
    const today = make('span', 'career-today-label', 'Today');
    today.style.left = percentage(currentMonth + 0.5) + '%';
    axisTrack.append(today);
  }
  axis.append(axisTrack);
  chart.append(axis);

  for (const [group, label] of groupNames) {
    const entries = records.filter(record => record.group === group)
      .sort((a, b) => a.start - b.start || a.end - b.end);
    if (!entries.length) continue;
    const lane = make('div', 'career-lane');
    lane.dataset.kind = entries[0].kind;
    lane.append(make('div', 'career-lane-label', label));
    const laneTrack = make('div', 'career-lane-track');
    for (const year of ticks) {
      const line = make('span', 'career-year-line');
      line.style.left = percentage(year * 12) + '%';
      line.setAttribute('aria-hidden', 'true');
      laneTrack.append(line);
    }

    if (nowInRange) {
      const today = make('span', 'career-today-line');
      today.style.left = percentage(currentMonth + 0.5) + '%';
      today.setAttribute('aria-hidden', 'true');
      laneTrack.append(today);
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
      button.addEventListener('click', () => activate(entry));
      entry.button = button;
      track.element.append(button);

      const back = make('a', 'career-back-link', 'Back to Career Journey ↑');
      back.href = '#career-journey';
      back.addEventListener('click', event => {
        if (!unmodifiedClick(event)) return;
        event.preventDefault();
        if (filter !== 'all' && filter !== entry.kind) applyFilter('all');
        selectRecord(entry);
        if (highlighted) {
          highlighted.classList.remove('career-highlight');
          highlighted = null;
        }
        if (location.hash !== '#career-journey') location.hash = 'career-journey';
        section.scrollIntoView({block: 'start'});
        (view === 'list' ? entry.listButton : entry.button).focus({preventScroll: true});
        if (view === 'list') {
          entry.listButton.scrollIntoView({block: 'nearest'});
          return;
        }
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

  // The list uses the same records, selection and destinations as the timeline.
  const newestFirst = [...records].sort((a,b) => b.start - a.start || b.end - a.end);
  for (const entry of newestFirst) {
    const button = make('button', 'career-list-entry');
    button.type = 'button';
    button.dataset.kind = entry.kind;
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', entry.role + ', ' + entry.organisation + ', ' + entry.date);
    button.append(make('span', 'career-list-date', entry.date), make('strong', '', entry.role), make('span', 'career-list-org', entry.organisation));
    button.addEventListener('click', () => activate(entry));
    entry.listButton = button;
    list.append(button);
  }

  function applyView(next) {
    view = next;
    list.hidden = view !== 'list';
    scroller.hidden = view !== 'timeline';
    for (const button of viewButtons) button.setAttribute('aria-pressed', String(button.dataset.careerView === view));
    updateScrollHint();
    if (view === 'timeline' && mobile.matches) scroller.scrollLeft = scroller.scrollWidth;
  }
  function applyFilter(next) {
    filter = next;
    for (const button of filterButtons) button.setAttribute('aria-pressed', String(button.dataset.careerFilter === filter));
    for (const lane of chart.querySelectorAll('.career-lane')) lane.hidden = filter !== 'all' && lane.dataset.kind !== filter;
    for (const entry of records) entry.listButton.hidden = filter !== 'all' && entry.kind !== filter;
    if (!selected || (filter !== 'all' && selected.kind !== filter)) {
      const first = newestFirst.find(entry => filter === 'all' || entry.kind === filter);
      if (first) selectRecord(first, false);
    }
  }
  for (const button of viewButtons) button.addEventListener('click', () => {viewChosen = true; applyView(button.dataset.careerView);});
  for (const button of filterButtons) button.addEventListener('click', () => applyFilter(button.dataset.careerFilter));

  // A deep link to any existing CV entry also identifies the chart selection.
  function syncHash() {
    const record = records.find(entry => '#' + entry.id === location.hash);
    if (record) {
      if (filter !== 'all' && filter !== record.kind) applyFilter('all');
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
    hint.hidden = view !== 'timeline' || scroller.scrollWidth <= scroller.clientWidth + 2;
  }
  selectRecord(newestFirst.find(entry => entry.present) || newestFirst[0], false);
  applyView(view);
  mobile.addEventListener('change', () => {if (!viewChosen) applyView(mobile.matches ? 'list' : 'timeline');});
  window.addEventListener('resize', updateScrollHint);
  window.addEventListener('hashchange', syncHash);
  syncHash();
  if (location.hash === '#career-journey') section.scrollIntoView({block: 'start'});
}

function setupPortfolio() {
  const projects = [...document.querySelectorAll('[data-project]')];
  const publications = [...document.querySelectorAll('[data-topics]')];
  const projectFilter = document.getElementById('project-filters');
  const publicationFilter = document.getElementById('publication-filters');
  const text = el => el.textContent.trim();
  const projectMore = document.getElementById('project-more');
  const publicationMore = document.getElementById('publication-more');
  const euProjects = projects.filter(item => ['horizon','erasmus'].includes(item.dataset.project));
  let allProjects = false;
  let allPublications = false;
  let projectValue = 'all';
  let publicationValue = 'all';
  function apply(bar, items, value, attr) {
    for (const button of bar.querySelectorAll('[data-filter]')) button.setAttribute('aria-pressed', String(button.dataset.filter === value));
    if (attr === 'project') projectValue = value;
    else publicationValue = value;
    for (const [index, item] of items.entries()) {
      const match = value === 'all' || item.dataset[attr].split(' ').includes(value);
      const featured = attr === 'project'
        ? !item.closest('#projects') || item.dataset.featured === 'true'
        : index < 3;
      const expanded = attr === 'project' ? allProjects : allPublications;
      item.hidden = !match || (value === 'all' && !expanded && !featured);
    }
    const more = attr === 'project' ? projectMore : publicationMore;
    const expanded = attr === 'project' ? allProjects : allPublications;
    more.hidden = value !== 'all';
    more.setAttribute('aria-expanded', String(expanded));
    more.textContent = expanded ? 'Show featured ' + (attr === 'project' ? 'projects' : 'publications')
      : attr === 'project' ? 'View all ' + euProjects.length + ' EU projects + industrial R&D' : 'View all ' + publications.length + ' publications';
    const countedItems = attr === 'project' && value === 'all' ? items.filter(item => item.closest('#projects')) : items;
    const count = countedItems.filter(item => !item.hidden).length;
    bar.querySelector('.filter-status').textContent = count + ' of ' + countedItems.length + ' shown';
    if (attr === 'project') {
      for (const id of ['projects','code-projects']) {
        const group = document.getElementById(id);
        group.querySelector('.filter-empty').hidden = [...group.querySelectorAll('[data-project]')].some(item => !item.hidden);
      }
    } else {
      document.getElementById('book-chapters').hidden = !publications.some(item => item.tagName === 'ARTICLE' && !item.hidden);
      document.getElementById('journal-articles').hidden = !publications.some(item => item.tagName === 'LI' && !item.hidden);
    }
    updateActiveSection();
  }
  for (const [bar, items, attr] of [[projectFilter,projects,'project'], [publicationFilter,publications,'topics']]) {
    bar.hidden = false;
    for (const button of bar.querySelectorAll('[data-filter]')) button.addEventListener('click', () => apply(bar, items, button.dataset.filter, attr));
    apply(bar, items, 'all', attr);
  }
  projectMore.addEventListener('click', () => { allProjects = !allProjects; apply(projectFilter, projects, projectValue, 'project'); });
  publicationMore.addEventListener('click', () => { allPublications = !allPublications; apply(publicationFilter, publications, publicationValue, 'topics'); });
  document.querySelectorAll('[data-filter-reset]').forEach(a => a.addEventListener('click', () => apply(projectFilter, projects, 'all', 'project')));
  function revealTarget(hash) {
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    if (target.dataset.project) { allProjects = true; apply(projectFilter, projects, 'all', 'project'); }
    if (target.dataset.topics || ['book-chapters','journal-articles'].includes(target.id)) { allPublications = true; apply(publicationFilter, publications, 'all', 'topics'); }
  }
  // Reveal filtered items before fragment navigation, including links from the CV.
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', () => {
    if (a.matches('[data-keep-filter]')) return;
    if (['#projects','#code-projects'].includes(a.hash)) apply(projectFilter, projects, 'all', 'project');
    if (a.hash === '#publications') apply(publicationFilter, publications, 'all', 'topics');
    revealTarget(a.hash);
  }));
  window.addEventListener('hashchange', () => {
    const target = document.getElementById(location.hash.slice(1));
    const wasHidden = target && target.hidden;
    revealTarget(location.hash);
    if (wasHidden) target.scrollIntoView({block: 'start'});
  });
  revealTarget(location.hash);
  let printState;
  window.addEventListener('beforeprint', () => {
    if (printState) return;
    printState = { allProjects, allPublications, projectValue, publicationValue, openDetails: [...document.querySelectorAll('#projects details')].map(el => [el, el.open]) };
    allProjects = allPublications = true;
    apply(projectFilter, projects, 'all', 'project');
    apply(publicationFilter, publications, 'all', 'topics');
    for (const [el] of printState.openDetails) el.open = true;
  });
  window.addEventListener('afterprint', () => {
    if (!printState) return;
    ({ allProjects, allPublications, projectValue, publicationValue } = printState);
    apply(projectFilter, projects, projectValue, 'project');
    apply(publicationFilter, publications, publicationValue, 'topics');
    for (const [el, open] of printState.openDetails) el.open = open;
    printState = null;
  });
  document.getElementById('glance-projects').textContent = euProjects.length + ' EU projects';
  document.getElementById('glance-programmes').textContent = euProjects.filter(item => item.dataset.project === 'horizon').length + ' Horizon Europe · ' + euProjects.filter(item => item.dataset.project === 'erasmus').length + ' Erasmus+';
  const implementing = euProjects.filter(item => item.querySelector('.card-meta span:last-child').textContent.trim() === 'Implementation').length;
  document.getElementById('glance-stages').textContent = (euProjects.length - implementing) + ' in preparation · ' + implementing + ' in implementation';
  document.getElementById('glance-papers').textContent = publications.length + ' publications';
  for (const item of publications) {
    const cite = item.querySelector('.citation-details');
    const doi = item.querySelector('a[href^="https://doi.org/"]');
    const citation = [text(item.querySelector('.authors')), text(item.querySelector('h4')), text(item.querySelector('.venue')), doi.href].join('. ');
    cite.querySelector('.citation-text').textContent = citation;
    cite.hidden = false;
    const copy = cite.querySelector('.copy-citation');
    const status = cite.querySelector('.copy-status');
    if (!navigator.clipboard) copy.hidden = true;
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(citation); status.textContent = 'Copied'; }
      catch { status.textContent = 'Copy the citation text manually.'; }
    });
  }
}

function setupTheme() {
  const select = document.getElementById('theme-select');
  const root = document.documentElement;
  let stored = 'system';
  try { stored = localStorage.getItem('portfolio-theme') || 'system'; } catch {}
  select.value = ['system','light','dark'].includes(stored) ? stored : 'system';
  function apply(value) {
    if (value === 'system') root.removeAttribute('data-theme');
    else root.dataset.theme = value;
  }
  apply(select.value);
  select.addEventListener('change', () => {
    apply(select.value);
    try { localStorage.setItem('portfolio-theme', select.value); } catch {}
  });
  select.closest('.theme-switch').hidden = false;
}

setupPortfolio();
setupTheme();
initialiseCareerJourney();
updateActiveSection();

