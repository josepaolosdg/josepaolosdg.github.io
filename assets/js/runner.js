/**
 * Workflow runner: each Automation Lab workflow can be "run" to trace its
 * execution. A packet travels the signal line, each step activates in turn,
 * and the status readout reports progress. The error-handling step is a
 * branch: it stays on standby during a normal run.
 *
 * The steps are ordinary list items; this only adds a visual walkthrough.
 * Under reduced motion the steps still highlight in order, but the packet
 * does not travel and each step holds a little longer.
 */

const STEP_MS = 700;

export function initRunner() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('.flow').forEach((flow, i) => {
    const list = flow.querySelector('.flow__steps');
    const steps = [...(list?.querySelectorAll('.flow__step') ?? [])];
    const path = steps.filter((s) => !s.classList.contains('flow__step--guard'));
    if (path.length < 2) return;

    const head = flow.querySelector('.flow__head');
    const bar = document.createElement('div');
    bar.className = 'flow__run';
    bar.innerHTML = `
      <button type="button" class="flow__run-btn" aria-describedby="flow-status-${i}">
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 3v10l8.5-5z" fill="currentColor"/></svg>
        <span>Run workflow</span>
      </button>
      <span class="flow__status" id="flow-status-${i}">
        <span class="flow__status-text" role="status">Idle</span>
        <span class="flow__progress" aria-hidden="true">${path.length} steps</span>
      </span>`;
    head.append(bar);

    const packet = document.createElement('li');
    packet.className = 'flow__packet';
    packet.setAttribute('aria-hidden', 'true');
    packet.setAttribute('role', 'presentation');
    list.append(packet);

    const btn = bar.querySelector('button');
    const label = btn.querySelector('span');
    const status = bar.querySelector('.flow__status-text');
    const progress = bar.querySelector('.flow__progress');
    let running = false;
    let timer = 0;

    const reset = () => {
      clearTimeout(timer);
      steps.forEach((s) => s.classList.remove('is-active', 'is-done', 'is-standby'));
      flow.classList.remove('is-running', 'is-complete');
      packet.classList.remove('is-moving');
      list.style.setProperty('--run-progress', '0px');
    };

    // Packet y position: the centre of a step's node.
    const nodeY = (step) => step.offsetTop + 0.45 * 16 + 5.5;

    btn.addEventListener('click', () => {
      if (running) return;
      running = true;
      reset();
      flow.classList.add('is-running');
      // aria-disabled (not disabled) so keyboard focus stays on the button.
      btn.setAttribute('aria-disabled', 'true');
      label.textContent = 'Running…';
      status.textContent = 'Running';
      progress.textContent = `0/${path.length}`;
      packet.style.transform = `translateY(${nodeY(path[0])}px)`;
      // Force the start position before enabling the travel transition.
      void packet.offsetWidth;
      if (!reduce) packet.classList.add('is-moving');

      let k = 0;
      const advance = () => {
        if (k > 0) path[k - 1].classList.replace('is-active', 'is-done');
        if (k === path.length) {
          finish();
          return;
        }
        const step = path[k];
        step.classList.add('is-active');
        packet.style.transform = `translateY(${nodeY(step)}px)`;
        list.style.setProperty('--run-progress', `${Math.max(0, nodeY(step) - 9.6)}px`);
        k += 1;
        // Progress is visual only; the live region announces start and finish.
        progress.textContent = `${k}/${path.length}`;
        timer = setTimeout(advance, reduce ? STEP_MS * 1.3 : STEP_MS);
      };

      const finish = () => {
        flow.classList.remove('is-running');
        flow.classList.add('is-complete');
        packet.classList.remove('is-moving');
        steps.filter((s) => s.classList.contains('flow__step--guard')).forEach((s) => s.classList.add('is-standby'));
        status.textContent = 'Completed';
        progress.textContent = `${path.length}/${path.length} steps`;
        label.textContent = 'Run again';
        btn.removeAttribute('aria-disabled');
        running = false;
      };

      timer = setTimeout(advance, 250);
    });
  });
}
