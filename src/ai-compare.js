// Optional AI comparison of the plan options on screen. The scheduler's numbers
// are sent as facts; the reply is rendered as plain text.

export function comparisonPayload(draft) {
  const previous = draft.previous;
  return {
    window: { start: draft.start, end: draft.end },
    available: draft.available,
    change: previous ? {
      from: toMinutes(previous.input.start), to: draft.start,
      availableBefore: previous.plan.available, availableAfter: draft.available,
    } : null,
    options: draft.plans.map(plan => ({
      title: plan.title,
      keep: [...plan.required, ...plan.kept].map(task => task.title),
      later: plan.deferred.map(task => task.title),
      open: plan.open,
      longest: plan.longest,
      schedule: [
        ...plan.blocks.map(block => ({ start: block.start, end: block.end, kind: block.kind, label: block.title })),
        ...plan.openIntervals.map(([start, end]) => ({ start, end, kind: 'open', label: 'Open time' })),
      ].sort((a, b) => a.start - b.start),
    })),
  };
}

function toMinutes(value) {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

// Splits the reply into paragraphs and separates a leading option title or the
// closing "In one line:" label so they can be emphasized.
export function reportParts(report, titles) {
  const longestFirst = [...titles].sort((a, b) => b.length - a.length);
  const parts = [];
  for (const line of report.split(/\n+/)) {
    const part = line.trim().replace(/^option\s+\d+\s*[:.\-—–]\s*/i, '');
    if (!part) continue;
    const title = longestFirst.find(name => part.startsWith(name));
    const verdict = part.match(/^(In one line:)\s*/i);
    const previous = parts.at(-1);
    if (title) parts.push({ label: title, body: part.slice(title.length).replace(/^\s*[—–:-]\s*/, ''), verdict: false });
    else if (verdict) parts.push({ label: verdict[1], body: part.slice(verdict[0].length), verdict: true });
    // A line without a label continues the paragraph above it.
    else if (previous && !previous.verdict) previous.body += (cjk.test(previous.body.at(-1)) || cjk.test(part[0]) ? '' : ' ') + part;
    else parts.push({ label: '', body: part, verdict: false });
  }
  return parts;
}

const cjk = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/;

const messages = {
  rate_limited: 'You asked for several comparisons in a row. Try again in a few minutes.',
  unavailable: 'AI comparison isn’t available right now. The cards above show every trade-off.',
  busy: 'The AI service is busy. Try again in a minute.',
  timeout: 'The comparison took too long. Try again.',
  network: 'The comparison couldn’t connect. Check your connection and try again.',
  default: 'The AI couldn’t write a comparison this time. The cards above still show every trade-off.',
};

export function setupAiCompare({ section, button, status, report, error, getDraft, fetchImpl = (...args) => fetch(...args) }) {
  function render(draft) {
    const state = draft?.ai || { phase: 'idle' };
    section.hidden = !draft || draft.plans.length < 2;
    section.setAttribute('aria-busy', String(state.phase === 'loading'));
    button.hidden = state.phase === 'done';
    button.disabled = state.phase === 'loading';
    button.textContent = state.phase === 'loading' ? 'Writing…' : state.phase === 'error' ? 'Try again' : 'Compare with AI';
    status.textContent = state.phase === 'loading' ? 'Writing a comparison of these options…' : '';
    report.classList.toggle('is-loading', state.phase === 'loading');
    report.hidden = !['loading', 'done'].includes(state.phase);
    report.replaceChildren();
    if (state.phase === 'loading') {
      for (let i = 0; i < 3; i++) report.append(Object.assign(document.createElement('span'), { className: 'ai-skeleton' }));
    }
    if (state.phase === 'done') {
      for (const part of reportParts(state.text, draft.plans.map(plan => plan.title))) {
        const paragraph = document.createElement('p');
        if (part.verdict) paragraph.className = 'ai-verdict';
        if (part.label) {
          const label = document.createElement('strong');
          label.textContent = part.label;
          paragraph.append(label, ' ');
        }
        paragraph.append(part.body);
        report.append(paragraph);
      }
      const note = document.createElement('p');
      note.className = 'hint';
      note.textContent = 'Written by AI from the times above. The timeline is the source of truth.';
      report.append(note);
    }
    error.textContent = state.phase === 'error' ? messages[state.error] || messages.default : '';
    error.hidden = state.phase !== 'error';
  }

  button.addEventListener('click', async () => {
    const draft = getDraft();
    if (!draft || draft.ai?.phase === 'loading' || draft.plans.length < 2) return;
    draft.ai = { phase: 'loading' };
    render(draft);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 35_000);
    let next;
    try {
      const response = await fetchImpl('/api/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(comparisonPayload(draft)),
        signal: controller.signal,
      });
      const body = await response.json().catch(() => ({}));
      next = response.ok && typeof body.report === 'string' && body.report.trim()
        ? { phase: 'done', text: body.report }
        : { phase: 'error', error: body.error };
    } catch (failure) {
      next = { phase: 'error', error: failure?.name === 'AbortError' ? 'timeout' : 'network' };
    } finally {
      clearTimeout(timer);
    }
    draft.ai = next;
    // Ignore the reply if the person has moved on to a different draft.
    if (getDraft() === draft) {
      render(draft);
      if (next.phase === 'error') button.focus();
    }
  });

  return { render };
}
