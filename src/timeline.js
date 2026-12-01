import { minutes, timelineDetails } from './scheduler.js';

export function timeLabel(value) {
  const total = typeof value === 'string' ? minutes(value) : value;
  const hour = Math.floor(total / 60);
  const minute = String(total % 60).padStart(2, '0');
  return `${hour % 12 || 12}:${minute} ${hour < 12 ? 'AM' : 'PM'}`;
}

// "1:33–2:48 PM", or "11:30 AM–12:15 PM" when the range crosses noon.
export function rangeLabel(start, end) {
  const [from, to] = [timeLabel(start), timeLabel(end)];
  return from.slice(-2) === to.slice(-2) ? `${from.slice(0, -3)}–${to}` : `${from}–${to}`;
}

export function openLabel(plan) {
  return plan.open ? `${plan.open} min open · ${plan.longest} min uninterrupted` : 'No open time';
}

export function changeSummary(previous, input, plan) {
  const old = new Map(previous.plan.blocks.filter(b => b.kind === 'task').map(b => [b.id, b]));
  const next = new Map(plan.blocks.filter(b => b.kind === 'task').map(b => [b.id, b]));
  const tasks = new Set(input.tasks.map(t => t.id));
  const done = new Set(input.completed);
  const details = [];
  for (const [label, matches] of [
    ['Marked finished', [...old.values()].filter(b => done.has(b.id))],
    ['Removed', [...old.values()].filter(b => !tasks.has(b.id))],
    ['Moved to later', [...old.values()].filter(b => tasks.has(b.id) && !done.has(b.id) && !next.has(b.id))],
    ['Now scheduled', [...next.values()].filter(b => !old.has(b.id))],
    ['Rescheduled', [...next.values()].filter(b => old.has(b.id) && (old.get(b.id).start !== b.start || old.get(b.id).end !== b.end))],
  ]) {
    if (matches.length) details.push(`${label}: ${matches.map(b => b.title).join(', ')}`);
  }
  const before = previous.input.start;
  const after = input.start;
  const difference = minutes(after) - minutes(before);
  const starts = difference === 0 ? `Same start · ${timeLabel(after)}`
    : `${Math.abs(difference)} min ${difference > 0 ? 'later' : 'earlier'} · ${timeLabel(before)} → ${timeLabel(after)}`;
  const available = previous.plan.available === plan.available
    ? `${plan.available} min available`
    : `${previous.plan.available} → ${plan.available} min available`;
  return { time: `${starts} · ${available}`, tasks: details.join(' · ') || 'The same tasks remain scheduled.' };
}

function timelineWindow(input, previous) {
  const start = minutes(input.start);
  const end = minutes(input.end);
  const previousStart = previous ? minutes(previous.input.start) : start;
  const origin = Math.min(previousStart, start);
  const limit = previous ? Math.max(minutes(previous.input.end), end) : end;
  return { start, end, previousStart, origin, limit };
}

function timelineEntries({ blocks, openIntervals }) {
  return [...blocks, ...openIntervals.map(([a, b]) => ({
    kind: 'open', title: 'Open time', start: a, end: b,
  }))].sort((a, b) => a.start - b.start);
}

function tickLabels(labels) {
  return labels.map(text => {
    const label = document.createElement('span');
    label.textContent = text;
    return label;
  });
}

function timeTrack(entries, { origin, limit }) {
  const track = document.createElement('span');
  track.className = 'time-track';
  track.setAttribute('aria-hidden', 'true');
  for (const block of entries) {
    const bar = document.createElement('span');
    bar.className = block.kind;
    bar.style.left = `${100 * (block.start - origin) / (limit - origin)}%`;
    bar.style.width = `${100 * (block.end - block.start) / (limit - origin)}%`;
    track.append(bar);
  }
  return track;
}

function legendItems(entries, { start, end, origin, limit }) {
  const items = [['task', 'Task'], ['fixed', 'Fixed'], ['protected', 'Protected'], ['open', 'Open']]
    .filter(([kind]) => entries.some(block => block.kind === kind));
  if (origin < start || end < limit) items.push(['outside', 'Outside this plan']);
  return items.map(([kind, label]) => {
    const item = document.createElement('span');
    item.className = kind;
    item.textContent = label;
    return item;
  });
}

export function renderComparisonTracks(scale, legend, input, plans, previous) {
  const range = timelineWindow(input, previous);
  const { origin, limit } = range;
  const ticks = limit - origin < 60 ? [origin, limit] : [origin, Math.round((origin + limit) / 2), limit];
  const entryLists = plans.map(timelineEntries);
  scale.replaceChildren(...tickLabels(ticks.map(timeLabel)));
  legend.replaceChildren(...legendItems(entryLists.flat(), range));
  return entryLists.map(entries => {
    const track = timeTrack(entries, range);
    track.classList.add('option-track');
    return track;
  });
}

export function renderTimeline(axis, list, input, plan, previous = null) {
  const range = timelineWindow(input, previous);
  const { start, end, previousStart, origin, limit } = range;
  const entries = timelineEntries(timelineDetails(plan.blocks, start, end));
  const scale = document.createElement('div');
  scale.className = 'axis-scale';
  scale.append(...tickLabels([
    origin < start ? `Previous start · ${timeLabel(origin)}` : timeLabel(origin),
    end < limit ? `Previous finish · ${timeLabel(limit)}` : timeLabel(limit),
  ]));

  const track = timeTrack(entries, range);

  const caption = document.createElement('p');
  caption.className = 'axis-caption';
  const shifted = previousStart !== start;
  caption.hidden = !shifted;
  if (shifted) {
    const marker = document.createElement('span');
    marker.className = 'start-marker';
    marker.style.left = `${100 * (start - origin) / (limit - origin)}%`;
    track.append(marker);
    caption.textContent = start < previousStart
      ? `This plan starts at ${timeLabel(start)} · Previously ${timeLabel(previousStart)}`
      : `This plan starts at ${timeLabel(start)}`;
  }

  const legend = document.createElement('div');
  legend.className = 'legend';
  legend.append(...legendItems(entries, range));
  axis.replaceChildren(caption, scale, track, legend);
  list.replaceChildren();
  for (const block of entries) {
    const row = document.createElement('li');
    row.className = block.kind;
    const time = document.createElement('span');
    time.className = 'interval';
    time.textContent = rangeLabel(block.start, block.end);
    const label = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = block.title;
    const detail = document.createElement('small');
    detail.textContent = {
      task: block.required ? 'Must do · scheduled' : 'Scheduled',
      fixed: 'Fixed commitment',
      protected: 'Protected time',
      open: `${block.end - block.start} min`,
    }[block.kind];
    label.append(title, detail);
    row.append(time, label);
    list.append(row);
  }
}
