/** Optional playback is view state only. The selected step still goes
 * through the ordinary input event and validated state engine. */
export type PlaybackOptions = { interval: number };

export function parsePlayback(value: unknown): PlaybackOptions | undefined {
  if (value === undefined || value === false) return undefined;
  if (value === true) return { interval: 1000 };
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Diagram: invalid playback');
  const options = value as Record<string, unknown>;
  if (Object.keys(options).some(key => key !== 'interval')) throw new Error('Diagram: unknown playback property');
  const interval = options.interval ?? 1000;
  if (typeof interval !== 'number' || !Number.isInteger(interval) || interval < 400 || interval > 10000) {
    throw new Error('Diagram: playback interval must be 400–10000 ms');
  }
  return { interval };
}

export function renderPlayback(interval: number, index: number, count: number, ru: boolean): string {
  const label = (english: string, russian: string) => ru ? russian : english;
  const button = (action: string, text: string, name: string, disabled = false) =>
    '<button type="button" data-playback-action="' + action + '" aria-label="' + name + '"' +
    (disabled ? ' disabled' : '') + '>' + text + '</button>';
  return '<div class="book-step-playback" data-step-playback data-interval="' + interval + '">' +
    button('first', '«', label('First step', 'Первый шаг'), index === 0) +
    '<button type="button" data-playback-action="play" aria-label="' + label('Play', 'Воспроизвести') +
    '" data-play-label="' + label('Play', 'Воспроизвести') + '" data-pause-label="' + label('Pause', 'Пауза') +
    '" aria-pressed="false"' + (count < 2 ? ' disabled' : '') + '>▶</button>' +
    button('last', '»', label('Last step', 'Последний шаг'), index === count - 1) +
    '<input type="range" data-playback-seek min="0" max="' + (count - 1) + '" step="1" value="' + index +
    '" aria-label="' + label('Seek step', 'Перейти к шагу') + '">' +
    '<select data-playback-speed aria-label="' + label('Playback speed', 'Скорость воспроизведения') +
    '"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></div>';
}

export function enhancePlayback(container: HTMLElement) {
  type Player = { panel: HTMLElement; select: HTMLSelectElement; timer?: number; playing: boolean; automatic: boolean };
  const players = new Map<HTMLElement, Player>();
  const owner = container.ownerDocument;
  const view = owner.defaultView;
  if (!view) return () => {};

  function update(player: Player) {
    const { panel, select } = player;
    const play = panel.querySelector<HTMLButtonElement>('[data-playback-action="play"]');
    if (play) {
      const symbol = player.playing ? 'Ⅱ' : '▶';
      if (play.textContent !== symbol) play.textContent = symbol;
      play.setAttribute('aria-pressed', String(player.playing));
      play.setAttribute('aria-label', (player.playing ? play.dataset.pauseLabel : play.dataset.playLabel) ?? '');
    }
    const first = panel.querySelector<HTMLButtonElement>('[data-playback-action="first"]');
    const last = panel.querySelector<HTMLButtonElement>('[data-playback-action="last"]');
    const seek = panel.querySelector<HTMLInputElement>('[data-playback-seek]');
    if (first) first.disabled = select.selectedIndex === 0;
    if (last) last.disabled = select.selectedIndex === select.options.length - 1;
    if (seek) seek.value = String(select.selectedIndex);
  }

  function stop(player: Player) {
    if (player.timer !== undefined) view!.clearTimeout(player.timer);
    player.timer = undefined;
    player.playing = false;
    update(player);
  }

  function available(player: Player) {
    const slot = player.panel.closest<HTMLElement>('[data-diagram-control-slot]');
    return container.contains(player.panel) && !owner.hidden && !slot?.hidden && !slot?.inert && !player.select.disabled;
  }

  function move(player: Player, index: number) {
    if (!available(player)) return;
    const bounded = Math.max(0, Math.min(player.select.options.length - 1, index));
    player.automatic = true;
    try {
      player.select.selectedIndex = bounded;
      player.select.dispatchEvent(new Event('input', { bubbles: true }));
    } finally {
      player.automatic = false;
    }
    update(player);
  }

  function schedule(player: Player) {
    if (player.timer !== undefined) view!.clearTimeout(player.timer);
    if (!player.playing || !available(player) || player.select.selectedIndex >= player.select.options.length - 1) {
      stop(player);
      return;
    }
    const speed = Number(player.panel.querySelector<HTMLSelectElement>('[data-playback-speed]')?.value ?? 1);
    const interval = Number(player.panel.dataset.interval ?? 1000);
    player.timer = view!.setTimeout(() => {
      if (!available(player)) { stop(player); return; }
      const before = player.select.selectedIndex;
      move(player, before + 1);
      if (player.select.selectedIndex === before) stop(player);
      else schedule(player);
    }, interval / ([.5, 1, 2].includes(speed) ? speed : 1));
  }

  // Article HTML can be inserted or replaced after the runtime is mounted.
  // Resolve players on demand and discard timers for detached controls.
  function reconcilePlayers() {
    for (const [panel, player] of players) {
      if (!container.contains(panel) || !container.contains(player.select)) {
        stop(player);
        players.delete(panel);
      }
    }
    for (const panel of container.querySelectorAll<HTMLElement>('[data-step-playback]')) {
      if (players.has(panel)) continue;
      const select = panel.closest<HTMLElement>('[data-diagram-control-slot]')?.querySelector<HTMLSelectElement>('select[data-diagram-control]');
      if (!select) continue;
      const player = { panel, select, playing: false, automatic: false };
      players.set(panel, player);
      update(player);
    }
  }

  function click(event: MouseEvent) {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>('[data-playback-action]');
    const panel = button?.closest<HTMLElement>('[data-step-playback]');
    if (!panel) return;
    reconcilePlayers();
    const player = players.get(panel);
    if (!button || button.disabled || !player || !available(player)) return;
    if (button.dataset.playbackAction === 'play') {
      if (player.playing) { stop(player); return; }
      if (player.select.selectedIndex === player.select.options.length - 1) move(player, 0);
      player.playing = true;
      update(player);
      schedule(player);
    } else {
      stop(player);
      move(player, button.dataset.playbackAction === 'first' ? 0 : player.select.options.length - 1);
    }
  }

  function input(event: Event) {
    if (!(event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement)) return;
    const target = event.target;
    reconcilePlayers();
    for (const player of players.values()) {
      if (target === player.select) {
        if (!player.automatic) stop(player);
        else update(player);
      } else if (player.panel.contains(target)) {
        if (target.hasAttribute('data-playback-seek')) { stop(player); move(player, Number(target.value)); }
        else if (target.hasAttribute('data-playback-speed') && player.playing) schedule(player);
      }
    }
  }

  reconcilePlayers();
  const observer = new MutationObserver(() => {
    reconcilePlayers();
    for (const player of players.values()) if (player.playing && !available(player)) stop(player);
  });
  observer.observe(container, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'inert', 'disabled'] });
  function visibility() { if (owner.hidden) for (const player of players.values()) stop(player); }
  container.addEventListener('click', click);
  container.addEventListener('input', input);
  owner.addEventListener('visibilitychange', visibility);
  return () => {
    observer.disconnect();
    for (const player of players.values()) stop(player);
    players.clear();
    container.removeEventListener('click', click);
    container.removeEventListener('input', input);
    owner.removeEventListener('visibilitychange', visibility);
  };
}


/** A playable range is a clock, not a list of discrete transitions.
 * Its value still passes through the ordinary input validation pipeline.
 * The time base is monotonic and skipped frames do not slow the model. */
export function enhanceRangePlayback(container: HTMLElement) {
  type Player = { button: HTMLButtonElement; input: HTMLInputElement; origin: number; started: number;
    last: number; rate: number; automatic: boolean; frame?: number };
  const owner = container.ownerDocument;
  const view = owner.defaultView;
  if (!view) return () => {};
  const players = new Map<HTMLButtonElement, Player>();

  function available(player: Player) {
    return !owner.hidden && container.contains(player.button) && container.contains(player.input) &&
      !player.input.disabled && !player.button.disabled &&
      !player.button.closest('[hidden], [inert]');
  }

  function pressed(button: HTMLButtonElement, playing: boolean) {
    button.setAttribute('aria-pressed', String(playing));
    button.textContent = (playing ? button.dataset.pauseLabel : button.dataset.playLabel) ?? '';
  }

  function stop(player: Player) {
    if (player.frame !== undefined) view!.cancelAnimationFrame(player.frame);
    player.frame = undefined;
    players.delete(player.button);
    pressed(player.button, false);
  }

  function move(player: Player, value: number) {
    // A native range snaps to its declared step and bounds. Use the
    // resulting numeric value so even decimal steps remain valid.
    player.input.value = String(value);
    const next = player.input.valueAsNumber;
    if (next === player.last) return;
    player.last = next;
    player.automatic = true;
    try {
      player.input.dispatchEvent(new Event('input', { bubbles: true }));
    } finally {
      player.automatic = false;
    }
    // State validation can restore the previous input value.
    if (player.input.valueAsNumber !== next) stop(player);
  }

  function tick(player: Player, now: number) {
    if (!available(player) || player.input.valueAsNumber !== player.last) {
      stop(player);
      return;
    }
    const end = Number(player.input.max);
    const next = Math.min(end, player.origin + Math.max(0, now - player.started) * player.rate / 1000);
    move(player, next);
    if (!players.has(player.button)) return;
    if (next >= end || player.last >= end) stop(player);
    else player.frame = view!.requestAnimationFrame(time => tick(player, time));
  }

  function click(event: MouseEvent) {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>('button[data-range-playback]');
    if (!button) {
      const action = event.target.closest('[data-diagram-action], [data-visual-action]');
      const figure = action?.closest('[data-diagram-source]');
      if (figure) for (const player of players.values()) if (figure.contains(player.button)) stop(player);
      return;
    }
    const current = players.get(button);
    if (current) { stop(current); return; }
    const input = button.closest('[data-diagram-control-slot]')?.querySelector<HTMLInputElement>('input[type="range"][data-diagram-control]');
    const rate = Number(button.dataset.rate);
    if (!input || input.dataset.diagramControl !== button.dataset.rangePlayback || !Number.isFinite(rate) || rate <= 0) return;
    const player: Player = { button, input, origin: input.valueAsNumber, started: view!.performance.now(),
      last: input.valueAsNumber, rate, automatic: false };
    if (!available(player)) return;
    players.set(button, player);
    if (player.origin >= Number(input.max)) {
      player.origin = Number(input.min);
      move(player, player.origin);
    }
    if (!players.has(button)) return;
    pressed(button, true);
    player.frame = view!.requestAnimationFrame(time => tick(player, time));
  }

  function input(event: Event) {
    for (const player of players.values()) {
      if (event.target === player.input && !player.automatic) stop(player);
    }
  }

  function visibility() { if (owner.hidden) for (const player of players.values()) stop(player); }
  function reconcile() { for (const player of players.values()) if (!available(player)) stop(player); }
  const observer = new MutationObserver(reconcile);
  observer.observe(container, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'inert', 'disabled'] });
  container.addEventListener('click', click);
  container.addEventListener('input', input);
  owner.addEventListener('visibilitychange', visibility);
  return () => {
    observer.disconnect();
    for (const player of players.values()) stop(player);
    container.removeEventListener('click', click);
    container.removeEventListener('input', input);
    owner.removeEventListener('visibilitychange', visibility);
  };
}
