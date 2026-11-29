import { matchesReadingGoal, pageCount, readReadingGoal, readingProjection, readingSessionKey, remainingReadingText, saveReadingGoal } from './reading-goal.js';

function readingText(projection, pagesLeft, scheduled) {
  const headway = projection.pages === 0 ? 'make a start on the next page' : `get through about ${pageCount(projection.pages)}`;
  if (!scheduled) {
    return `Your book would still have ${pageCount(pagesLeft)} to go. A future session of this length could ${headway}. Pick the next time you could protect that block.`;
  }
  if (projection.sessions === 1) return `At the pace you entered, this session could take you through the final ${pageCount(pagesLeft)}. Save one idea you want to remember after you finish.`;
  return `This session could ${headway}. Repeat a block like this at your weekly target and you could finish in about ${projection.sessions} sessions, by week ${projection.week}.`;
}

function taskMilestone(plan) {
  const focus = plan.kept[0] || plan.required[0];
  if (!focus) return 'Give yourself a clear stopping point for today. An uninterrupted break can be an outcome in its own right.';
  if (/\b(?:draft|write|writing|essay)\b|写|草稿/i.test(focus.title)) {
    return `For “${focus.title}”, aim to leave one section you’d be willing to share. Jot down the next point while it’s fresh, so next time you can start with a sentence already in mind.`;
  }
  return `For “${focus.title}”, choose one outcome you can finish in this block. Leave a note with the first step for next time so it’s easier to pick up.`;
}

export function connectOutlook(root) {
  const get = id => root.querySelector('#' + id);
  const task = get('outlook-task');
  const pagesLeft = get('outlook-pages');
  const pace = get('outlook-pace');
  const weekly = get('outlook-weekly');
  const text = get('outlook-text');
  const takeaway = get('outlook-takeaway');
  const basis = get('outlook-basis');
  const goal = get('outlook-goal');
  const meter = get('outlook-meter');
  const quantities = get('outlook-quantities');
  const goalLabel = get('outlook-goal-label');
  const save = get('outlook-save');
  const status = get('outlook-save-status');
  const replacement = get('outlook-replace-note');
  const fields = [pagesLeft, pace, weekly];
  const edits = new Map();
  let draft;
  let plan;
  let choices = [];
  let savedGoal = null;
  let saving = false;

  function loadGoal() {
    const reading = choices.find(item => item.id === task.value);
    const values = edits.get(task.value) || (matchesReadingGoal(savedGoal, reading)
      ? [savedGoal.pagesLeft || '', savedGoal.pagesPerHour, savedGoal.sessionsPerWeek] : ['', '', '']);
    fields.forEach((field, index) => field.value = values[index]);
    status.textContent = '';
  }

  function settings() {
    return { pagesLeft: pagesLeft.valueAsNumber, pagesPerHour: pace.valueAsNumber, sessionsPerWeek: weekly.valueAsNumber };
  }

  function render() {
    const reading = draft.input.tasks.find(item => item.id === task.value);
    const block = plan.blocks.find(b => b.kind === 'task' && b.id === reading?.id);
    const values = settings();
    const projection = readingProjection(block ? block.end - block.start : Number(reading?.duration),
      values.pagesLeft, values.pagesPerHour, values.sessionsPerWeek);
    const matching = matchesReadingGoal(savedGoal, reading);
    const replacing = savedGoal && reading && (!matching || !savedGoal.pagesLeft);
    basis.hidden = true;
    meter.hidden = true;
    takeaway.hidden = true;
    quantities.hidden = !reading;
    save.disabled = saving || !projection;
    save.textContent = replacing ? 'Replace saved goal' : 'Save reading goal';
    replacement.hidden = !replacing;
    goalLabel.textContent = projection ? 'Edit reading goal' : 'Set a reading goal';
    for (const field of fields) field.setAttribute('aria-invalid', String(!field.validity.valid));
    get('outlook-goal-error').hidden = fields.every(field => field.validity.valid);

    const logged = matching && savedGoal.entries.find(entry => entry.key === readingSessionKey(draft.input.day, reading.id));
    if (logged) {
      text.textContent = `You logged ${pageCount(logged.pages)} for this reading session. ${remainingReadingText(savedGoal)}`;
      return;
    }

    if (reading && projection) {
      const pages = values.pagesLeft;
      text.textContent = readingText(projection, pages, Boolean(block));
      basis.textContent = `${draft.input.sample ? 'Estimate from example goal' : 'Estimate from your goal'} · ${pages} pages left · ${values.pagesPerHour} pages/hour · ${values.sessionsPerWeek} sessions/week. Each session is ${block ? block.end - block.start : reading.duration} minutes.`;
      basis.hidden = false;
      if (block) {
        const progress = get('outlook-progress');
        progress.max = pages;
        progress.value = projection.pages;
        get('outlook-progress-label').textContent = `Estimated progress this session · ${projection.pages ? `about ${projection.pages} of ${pageCount(pages)}` : 'less than one page'}`;
        meter.hidden = false;
        if (projection.sessions > 1) {
          takeaway.textContent = 'Before you stop, write one idea from memory that you could explain to someone tomorrow.';
          takeaway.hidden = false;
        }
      } else {
        takeaway.textContent = taskMilestone(plan);
        takeaway.hidden = false;
      }
      return;
    }

    if (matching && savedGoal.pagesLeft === 0 && pagesLeft.value === '') {
      text.textContent = 'You finished this reading goal. If you’re starting another book, enter the new pages left to set a new goal.';
      return;
    }
    if (reading) {
      text.textContent = block
        ? 'Give this reading session a clear finish: stop somewhere you can easily resume, and write down one idea you could explain tomorrow. Add your reading pace to see how far this block could take you.'
        : 'Choose when you can return to the book. Add your reading pace to see what a future session could contribute to your goal.';
      return;
    }

    text.textContent = taskMilestone(plan);
  }

  for (const field of fields) field.addEventListener('input', () => {
    if (task.value) edits.set(task.value, fields.map(input => input.value));
    status.textContent = '';
    render();
  });
  task.addEventListener('change', () => {
    loadGoal();
    render();
  });

  save.addEventListener('click', async () => {
    const reading = choices.find(item => item.id === task.value);
    if (saving || !reading) return;
    const onDraft = draft;
    const sample = draft.input.sample;
    saving = true;
    render();
    try {
      const updated = await saveReadingGoal(sample, savedGoal, reading, settings());
      edits.delete(reading.id);
      if (draft === onDraft) savedGoal = updated;
      if (draft === onDraft && task.value === reading.id) {
        loadGoal();
        status.textContent = sample ? 'Example goal saved for this session.' : 'Saved in this browser. Log pages from the confirmed plan after reading.';
      }
    } catch (error) {
      if (draft === onDraft) status.textContent = error.message;
    } finally {
      saving = false;
      render();
    }
  });

  function renderPlan(nextPlan, nextDraft) {
    const changedDraft = nextDraft !== draft;
    plan = nextPlan;
    draft = nextDraft;
    const tasks = draft.input.tasks.filter(item => !draft.input.completed.includes(item.id));
    if (changedDraft) {
      const latest = readReadingGoal(draft.input.sample);
      if (savedGoal?.id !== latest?.id || savedGoal?.revision !== latest?.revision) {
        if (matchesReadingGoal(latest, tasks.find(item => item.id === task.value))) edits.delete(task.value);
        savedGoal = latest;
        loadGoal();
      }
    }
    if (tasks.length !== choices.length || tasks.some((item, index) =>
      item.id !== choices[index].id || item.title !== choices[index].title)) {
      const previousChoice = task.value;
      const sameTask = tasks.some(item => item.id === previousChoice);
      const linkedTask = tasks.find(item => item.id === savedGoal?.taskId && matchesReadingGoal(savedGoal, item));
      choices = tasks;
      task.replaceChildren(new Option('Choose a task', ''), ...tasks.map(item => new Option(item.title, item.id)));
      task.value = sameTask ? previousChoice
        : (linkedTask || tasks.find(item => matchesReadingGoal(savedGoal, item)) ||
          tasks.find(item => /\b(?:read(?:ing)?|chapter)\b|阅读|读书|看书/i.test(item.title)))?.id || '';
      if (!sameTask) {
        loadGoal();
        goal.open = false;
      }
    }
    goal.hidden = tasks.length === 0;
    render();
  }

  return { renderPlan, goalId: () => savedGoal?.id ?? null };
}
