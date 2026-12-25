/** A button that goes away with the state it belonged to leaves the keyboard nowhere: `target` then takes the focus, and is read out. */
export function keepFocus(target: () => HTMLElement | null | undefined) {
  requestAnimationFrame(() => { if (!document.activeElement || document.activeElement === document.body) target()?.focus(); });
}
