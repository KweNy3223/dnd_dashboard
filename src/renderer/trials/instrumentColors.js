const palettes = new WeakMap();

export function instrumentColors(canvas) {
  const theme = canvas.closest('[data-theme]')?.dataset.theme;
  const previous = palettes.get(canvas);
  if (previous && previous.theme === theme) return previous.colors;

  const style = getComputedStyle(canvas);
  const token = name => style.getPropertyValue(name).trim();
  const colors = {
    face: token('--bg-hover'),
    recess: token('--bg-app'),
    edge: token('--text-muted'),
    text: token('--text-title'),
    muted: token('--text-muted'),
    target: token('--initiative-ac-text'),
    ready: token('--initiative-hp-text'),
    heat: theme === 'light' ? '#af622b' : '#dd9458'
  };
  palettes.set(canvas, { theme, colors });
  return colors;
}
