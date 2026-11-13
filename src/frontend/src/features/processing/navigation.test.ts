import { expect, it, vi } from 'vitest';
import {
  guardUnsavedReview,
  installReviewNavigationGuard,
} from '@/shared/unsavedNavigation';

it('cancelar Atrás impide que un consumidor posterior retire el formulario y restaura la entrada', () => {
  installReviewNavigationGuard();
  window.history.replaceState({ idx: 1 }, '');
  const go = vi.spyOn(window.history, 'go').mockImplementation(() => {});
  const consumer = vi.fn();
  window.addEventListener('popstate', consumer);
  const release = guardUnsavedReview(() => false);
  window.dispatchEvent(new PopStateEvent('popstate', { state: { idx: 0 } }));
  expect(consumer).not.toHaveBeenCalled();
  expect(go).toHaveBeenCalledWith(1);
  window.dispatchEvent(new PopStateEvent('popstate', { state: { idx: 1 } }));
  expect(consumer).not.toHaveBeenCalled();
  release();
  window.dispatchEvent(new PopStateEvent('popstate', { state: { idx: 0 } }));
  expect(consumer).toHaveBeenCalledOnce();
  window.removeEventListener('popstate', consumer);
  go.mockRestore();
});
