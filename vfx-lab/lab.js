'use strict';

const byId = id => document.getElementById(id);
const storageKey = 'coin-drop-vfx-lab-presets-v1';
const spriteById = new Map(artworks.map(sprite => [sprite.id, sprite]));
const renderer = new EffectsRenderer(byId('original').getContext('2d'), byId('enhanced').getContext('2d'));
const expanded = new Set();
let config = defaults(true);
let category = 'Particles';
let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
let time = 0;
let impactTime = -Infinity;
let lastFrame;
let needsDraw = true;
let messageTimer;

function element(tag, attributes = {}, label = '') {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  node.textContent = label;
  return node;
}

function announce(message) {
  byId('status').textContent = message;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => { byId('status').textContent = ''; }, 3500);
}

function updateLibrary() {
  byId('pixel').checked = config.pixelSnap;
  for (const button of byId('sprites').children) {
    button.setAttribute('aria-pressed', button.dataset.sprite === config.sprite);
  }
  needsDraw = true;
}

for (const sprite of artworks) {
  const button = element('button', { 'data-sprite': sprite.id });
  const icon = element('canvas', { width: 52, height: 48, 'aria-hidden': 'true' });
  const ctx = icon.getContext('2d');
  ctx.scale(.82, .82);
  drawArt(ctx, sprite, 0, 26 / .82, 24 / .82);
  button.append(icon, element('span', {}, sprite.name));
  button.addEventListener('click', () => {
    config.sprite = sprite.id;
    updateLibrary();
  });
  byId('sprites').append(button);
}
byId('sprite-count').textContent = artworks.length + ' sprites';

for (const name of Object.keys(groups)) {
  const button = element('button', { 'data-category': name }, name);
  button.addEventListener('click', () => {
    category = name;
    renderControls();
  });
  byId('categories').append(button);
}

function parameterControl(id, key, definition) {
  const effect = config.effects[id];
  const inputId = id + '-' + key;
  const row = element('div', { class: 'parameter' });
  const input = element('input', { id: inputId, type: typeof definition.value === 'string' ? 'color' : 'range' });
  const output = element('output', { for: inputId });
  row.append(element('label', { for: inputId }, definition.label));
  if (input.type === 'range') {
    input.min = definition.min;
    input.max = definition.max;
    input.step = definition.step;
    output.value = effect[key];
    row.append(output);
  }
  input.value = effect[key];
  input.addEventListener('input', () => {
    effect[key] = input.type === 'range' ? input.valueAsNumber : input.value;
    output.value = effect[key];
    needsDraw = true;
  });
  row.append(input);
  return row;
}

function renderControls() {
  for (const button of byId('categories').children) {
    button.setAttribute('aria-pressed', category === button.dataset.category);
  }
  const rows = Object.entries(groups[category]).map(([id, [name, parameters]]) => {
    const row = element('section', { class: 'effect' });
    const header = element('div', { class: 'effect-head' });
    const enabled = element('input', { type: 'checkbox', id: 'enable-' + id });
    const panel = element('div', { class: 'parameters', id: 'settings-' + id });
    const configure = element('button', { 'aria-controls': panel.id, 'aria-label': name + ' settings' }, 'Adjust');
    const isOpen = () => expanded.has(id);
    const setExpanded = () => {
      configure.setAttribute('aria-expanded', isOpen());
      panel.hidden = !isOpen();
    };
    enabled.checked = config.effects[id].enabled;
    enabled.addEventListener('change', () => {
      config.effects[id].enabled = enabled.checked;
      if (enabled.checked) expanded.add(id);
      setExpanded();
      needsDraw = true;
    });
    configure.addEventListener('click', () => {
      if (isOpen()) expanded.delete(id);
      else expanded.add(id);
      setExpanded();
    });
    const reset = element('button', { 'aria-label': 'Reset ' + name }, 'Reset');
    reset.addEventListener('click', () => {
      const current = config.effects[id];
      Object.assign(current, defaults().effects[id], { enabled: current.enabled });
      renderControls();
      byId('settings-' + id).lastElementChild.focus();
      needsDraw = true;
    });
    for (const [key, definition] of Object.entries(parameters)) panel.append(parameterControl(id, key, definition));
    panel.append(reset);
    header.append(enabled, element('label', { for: enabled.id }, name), configure);
    row.append(header, panel);
    setExpanded();
    return row;
  });
  byId('controls').replaceChildren(...rows);
}

function restartPreview() {
  time = 0;
  impactTime = -Infinity;
  needsDraw = true;
}

function setPaused(value) {
  paused = value;
  byId('pause').textContent = paused ? 'Play' : 'Pause';
  byId('pause').setAttribute('aria-pressed', paused);
  byId('preview-title').closest('.preview').classList.toggle('paused', paused);
}

function compare(enabled) {
  byId('original-panel').hidden = !enabled;
  byId('stage').classList.toggle('solo', !enabled);
  byId('compare').setAttribute('aria-pressed', enabled);
  byId('solo').setAttribute('aria-pressed', !enabled);
}

byId('compare').addEventListener('click', () => compare(true));
byId('solo').addEventListener('click', () => compare(false));
byId('pause').addEventListener('click', () => setPaused(!paused));
byId('pixel').addEventListener('change', event => {
  config.pixelSnap = event.target.checked;
  needsDraw = true;
});
byId('impact').addEventListener('click', () => {
  if (!['explosion', 'flash', 'dissolve'].some(id => config.effects[id].enabled)) {
    config.effects.flash.enabled = true;
    if (category === 'Animation') renderControls();
  }
  impactTime = time;
  needsDraw = true;
});
byId('reset-all').addEventListener('click', () => {
  config = defaults();
  expanded.clear();
  compare(true);
  updateLibrary();
  renderControls();
  restartPreview();
  announce('All effects reset.');
});

function normalizePreset(raw) {
  const normalized = defaults();
  if (!raw || raw.version !== normalized.version || !spriteById.has(raw.sprite)) return null;
  normalized.sprite = raw.sprite;
  normalized.pixelSnap = raw.pixelSnap !== false;
  for (const [id, [, parameters]] of Object.entries(definitions)) {
    const effect = raw.effects?.[id];
    if (!effect) continue;
    normalized.effects[id].enabled = effect.enabled === true;
    for (const [key, definition] of Object.entries(parameters)) {
      const value = effect[key];
      if (typeof definition.value === 'string') {
        if (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) normalized.effects[id][key] = value;
      } else if (typeof value === 'number' && Number.isFinite(value)) {
        const digits = (String(definition.step).split('.')[1] || '').length;
        const steps = Math.round((value - definition.min) / definition.step);
        const aligned = Number((definition.min + steps * definition.step).toFixed(digits));
        normalized.effects[id][key] = Math.min(definition.max, Math.max(definition.min, aligned));
      }
    }
  }
  return normalized;
}

function readPresets() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(data)) return data.filter(p => typeof p?.name === 'string' && normalizePreset(p.config));
  } catch {
    // The editor and JSON export still work when storage is unavailable.
  }
  return [];
}

function refreshPresets(selected = '') {
  const presets = readPresets();
  byId('presets').replaceChildren(
    element('option', { value: '' }, presets.length ? 'Choose a preset' : 'No saved presets'),
    ...presets.map(p => element('option', { value: p.name }, p.name))
  );
  byId('presets').value = selected;
  byId('load').disabled = !byId('presets').value;
}

byId('presets').addEventListener('change', event => { byId('load').disabled = !event.target.value; });
byId('save').addEventListener('click', () => {
  byId('preset-name').value = '';
  byId('save-dialog').showModal();
});
byId('cancel-save').addEventListener('click', () => byId('save-dialog').close());
byId('save-form').addEventListener('submit', event => {
  event.preventDefault();
  const name = byId('preset-name').value.trim();
  if (!name) {
    byId('preset-name').value = '';
    byId('preset-name').reportValidity();
    return;
  }
  const presets = readPresets();
  const existing = presets.findIndex(preset => preset.name === name);
  if (existing < 0) presets.push({ name, config });
  else presets[existing] = { name, config };
  try {
    localStorage.setItem(storageKey, JSON.stringify(presets));
    refreshPresets(name);
    announce(existing < 0 ? 'Preset saved.' : 'Preset updated.');
  } catch {
    announce('Saving is unavailable. Export JSON to keep this configuration.');
  }
  byId('save-dialog').close();
});

byId('load').addEventListener('click', () => {
  const preset = readPresets().find(p => p.name === byId('presets').value);
  if (!preset) {
    refreshPresets();
    return;
  }
  config = normalizePreset(preset.config);
  expanded.clear();
  updateLibrary();
  renderControls();
  restartPreview();
  announce('Preset loaded.');
});

byId('export').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(config, null, 2) + '\n'], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = element('a', { href: url, download: 'coin-drop-' + config.sprite + '-vfx.json' });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  announce('JSON exported.');
});

function frame(now) {
  if (!paused && lastFrame !== undefined) time += Math.min((now - lastFrame) / 1000, .05);
  lastFrame = now;
  if (!paused || needsDraw) {
    renderer.draw(spriteById.get(config.sprite), config, time, impactTime);
    needsDraw = false;
  }
  requestAnimationFrame(frame);
}

updateLibrary();
renderControls();
refreshPresets();
setPaused(paused);
requestAnimationFrame(frame);
