import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '@/app/App';

describe('Página inicial de MEDLINK', () => {
  it('identifica la aplicación y comunica el alcance de la versión inicial', () => {
    render(<App />);

    const main = within(screen.getByRole('main'));

    expect(
      main.getByRole('heading', { level: 1, name: 'MEDLINK' }),
    ).toBeVisible();
    expect(main.getByText('Historial médico personal')).toBeVisible();
    expect(
      main.getByText(/esta versión inicial todavía no permite gestionar/i),
    ).toBeVisible();
  });
});
