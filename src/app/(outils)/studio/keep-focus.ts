/** A control that goes away, or stops working, with the state it belonged to leaves the keyboard nowhere: `target` then takes the focus, and is read out. */
export function keepFocus(target: () => HTMLElement | null | undefined) {
  requestAnimationFrame(() => {
    const active = document.activeElement;
    if (!active || active === document.body || active.matches(':disabled')) target()?.focus();
  });
}
