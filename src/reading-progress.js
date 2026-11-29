import { logReadingPages, matchesReadingGoal, pageCount, readReadingGoal, readingBlockFor, readingSessionKey, remainingReadingText } from './reading-goal.js';

export function connectReadingProgress(root) {
  const heading = root.querySelector('#reading-progress-title');
  const summary = root.querySelector('#reading-progress-summary');
  const entry = root.querySelector('#reading-entry');
  const entryLabel = root.querySelector('#reading-entry-label');
  const form = root.querySelector('form');
  const pages = root.querySelector('#reading-pages-read');
  const status = root.querySelector('#reading-progress-status');
  const save = form.querySelector('button');
  let confirmed;
  let goal;
  let session;
  let saving = false;

  function render() {
    root.hidden = !goal;
    session = null;
    if (!goal) return;
    const block = readingBlockFor(goal, confirmed);
    if (block) session = readingSessionKey(confirmed.input.day, block.id);
    const logged = goal.entries.find(entry => entry.key === session)?.pages || 0;
    heading.textContent = `Reading goal · ${goal.title}`;
    const remaining = remainingReadingText(goal, block ? block.end - block.start : goal.minutes);
    const needsConfirmation = goal.pagesLeft && !block &&
      confirmed.plan.blocks.some(item => item.kind === 'task' && matchesReadingGoal(goal, item));
    summary.textContent = logged ? `You logged ${pageCount(logged)} for this session. ${remaining}`
      : needsConfirmation ? `${remaining} Confirm a plan with your saved reading task to log pages.` : remaining;
    entry.hidden = !session || (!goal.pagesLeft && !logged);
    entryLabel.textContent = logged ? 'Edit pages read' : 'Log pages read';
    pages.min = String(Math.max(logged ? 0 : 1, goal.pagesLeft + logged - 10000));
    pages.max = String(Math.min(goal.pagesLeft + logged, 10000));
    pages.value = logged || '';
    root.querySelector('#reading-entry-hint').hidden = pages.min !== '0';
    save.disabled = saving;
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!session || saving) return;
    const active = confirmed;
    saving = true;
    save.disabled = true;
    status.textContent = '';
    try {
      const updated = await logReadingPages(active, goal, pages.valueAsNumber);
      if (confirmed === active) {
        goal = updated;
        entry.open = false;
        render();
        status.textContent = 'Reading progress saved.';
        entryLabel.focus();
      }
    } catch (error) {
      if (confirmed === active) status.textContent = error.message;
    } finally {
      saving = false;
      save.disabled = false;
    }
  });

  return value => {
    confirmed = value;
    goal = readReadingGoal(value.input.sample);
    status.textContent = '';
    entry.open = false;
    render();
  };
}
