const goalKey = 'parallel-days-reading-goal';
let sampleGoal = null;

const validInteger = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
export const pageCount = value => `${value} ${value === 1 ? 'page' : 'pages'}`;

export function readingProjection(minutes, pagesLeft, pagesPerHour, sessionsPerWeek) {
  if (!validInteger(minutes, 1, 240) || !validInteger(pagesLeft, 1, 10000) ||
      !validInteger(pagesPerHour, 1, 300) || !validInteger(sessionsPerWeek, 1, 7)) return null;

  const pagesPerBlock = minutes * pagesPerHour;
  const sessions = Math.ceil(pagesLeft * 60 / pagesPerBlock);
  return {
    pages: Math.min(pagesLeft, Math.floor(pagesPerBlock / 60)),
    sessions,
    week: Math.ceil(sessions / sessionsPerWeek),
  };
}

export function matchesReadingGoal(goal, task) {
  return Boolean(goal && task && goal.title.toLowerCase() === task.title.trim().toLowerCase());
}

function makeGoal(task, settings) {
  return {
    id: crypto.randomUUID(), revision: 0, title: task.title.trim(), taskId: task.id,
    minutes: Number(task.duration), ...settings, entries: [], requiresPlanLink: true,
  };
}

export function resetSampleReadingGoal(task) {
  sampleGoal = makeGoal(task, { pagesLeft: 200, pagesPerHour: 20, sessionsPerWeek: 3 });
}

function parseGoal(raw) {
  const value = JSON.parse(raw);
  if (!value || typeof value.id !== 'string' || !validInteger(value.revision, 0, Number.MAX_SAFE_INTEGER) ||
      typeof value.title !== 'string' || !value.title.trim() || value.title.length > 60 ||
      typeof value.taskId !== 'string' ||
      (value.requiresPlanLink !== undefined && typeof value.requiresPlanLink !== 'boolean') ||
      !validInteger(value.minutes, 15, 240) || !validInteger(value.pagesLeft, 0, 10000) ||
      !validInteger(value.pagesPerHour, 1, 300) || !validInteger(value.sessionsPerWeek, 1, 7) ||
      !Array.isArray(value.entries) || !value.entries.every(entry =>
        entry && typeof entry.key === 'string' && validInteger(entry.pages, 1, 10000)) ||
      new Set(value.entries.map(entry => entry.key)).size !== value.entries.length) return null;
  return value;
}

export function readReadingGoal(sample = false) {
  if (sample) return sampleGoal;
  try { return parseGoal(localStorage.getItem(goalKey)); } catch { return null; }
}

async function writeGoal(sample, expected, update) {
  function write() {
    const current = readReadingGoal(sample);
    if (current?.id !== expected?.id || current?.revision !== expected?.revision) {
      throw new Error('Your reading goal changed. Open this view again to see the latest progress.');
    }
    const next = update(current);
    if (sample) sampleGoal = next;
    else {
      try { localStorage.setItem(goalKey, JSON.stringify(next)); }
      catch { throw new Error('Your browser couldn’t save the reading goal. Your previous progress is still available.'); }
    }
    return next;
  }
  return !sample && navigator.locks ? navigator.locks.request(goalKey, write) : write();
}

export function saveReadingGoal(sample, expected, task, settings) {
  const minutes = Number(task.duration);
  return writeGoal(sample, expected, current => {
    if (!validInteger(minutes, 15, 240) || !readingProjection(minutes, settings.pagesLeft, settings.pagesPerHour, settings.sessionsPerWeek)) {
      throw new Error('Enter the pages left, your reading pace, and how often you want to read.');
    }
    if (!matchesReadingGoal(current, task) || current.pagesLeft === 0) return makeGoal(task, settings);
    return { ...current, ...settings, minutes, taskId: task.id, revision: current.revision + 1 };
  });
}

export function reviseReadingEntry(goal, session, pages) {
  const previous = goal.entries.find(entry => entry.key === session)?.pages || 0;
  const available = goal.pagesLeft + previous;
  const min = Math.max(previous ? 0 : 1, available - 10000);
  const max = Math.min(available, 10000);
  if (!validInteger(pages, min, max)) {
    throw new Error(`Enter a whole number from ${min} to ${max}.`);
  }
  const entries = goal.entries.filter(entry => entry.key !== session);
  if (pages) entries.push({ key: session, pages });
  return { ...goal, entries, pagesLeft: available - pages, revision: goal.revision + 1 };
}

export function readingBlockFor(goal, confirmed) {
  if (!goal) return null;
  if (confirmed.readingGoalId === undefined ? goal.requiresPlanLink : confirmed.readingGoalId !== goal.id) return null;
  const tasks = confirmed.input.tasks;
  const namedTasks = tasks.filter(task => matchesReadingGoal(goal, task));
  const knownTask = tasks.find(task => task.id === goal.taskId);
  const reading = knownTask || (namedTasks.length === 1 ? namedTasks[0] : null);
  if (!matchesReadingGoal(goal, reading)) return null;
  return confirmed.plan.blocks.find(block => block.kind === 'task' && block.id === reading.id) || null;
}

export const readingSessionKey = (day, taskId) => `${day}:${taskId}`;

export function logReadingPages(confirmed, expected, pages) {
  return writeGoal(confirmed.input.sample, expected, current => {
    const block = readingBlockFor(current, confirmed);
    if (!block) throw new Error('Confirm a plan with this reading goal before logging pages.');
    return reviseReadingEntry(current, readingSessionKey(confirmed.input.day, block.id), pages);
  });
}

export function remainingReadingText(goal, minutes = goal.minutes) {
  if (!goal.pagesLeft) return 'Reading goal complete.';
  const projection = readingProjection(minutes, goal.pagesLeft, goal.pagesPerHour, goal.sessionsPerWeek);
  const estimate = projection.sessions === 1 ? 'about one more session' : `about ${projection.sessions} more sessions`;
  return `${pageCount(goal.pagesLeft)} to go · ${estimate} at your pace.`;
}
