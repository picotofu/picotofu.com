export const MONO_FONT_STACK =
  'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace';

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}
