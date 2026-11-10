// Registrar antes de BrowserRouter: su listener no debe desmontar una revisión
// antes de que podamos advertir sobre cambios locales y reponer la entrada.
let active: { index: number; confirm: () => boolean } | null = null;
let restoring: number | null = null;
let installed = false;

export function installReviewNavigationGuard() {
  if (installed) return;
  installed = true;
  window.addEventListener(
    'popstate',
    (event: PopStateEvent) => {
      const next: unknown = event.state?.idx;
      if (restoring !== null && next === restoring) {
        restoring = null;
        event.stopImmediatePropagation();
        return;
      }
      const guard = active;
      if (!guard || typeof next !== 'number' || next === guard.index) return;
      if (guard.confirm()) return;
      event.stopImmediatePropagation();
      restoring = guard.index;
      window.history.go(guard.index - next);
    },
    true,
  );
}

export function guardUnsavedReview(confirm: () => boolean) {
  installReviewNavigationGuard();
  const index: unknown = window.history.state?.idx;
  if (typeof index !== 'number') return () => {};
  const guard = { index, confirm };
  active = guard;
  return () => {
    if (active === guard) active = null;
  };
}
