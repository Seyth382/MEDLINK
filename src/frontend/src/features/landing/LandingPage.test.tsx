import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';
import { LandingPage } from './LandingPage';

function renderLanding() {
  return render(
    <MemoryRouter>
      <LandingPage />
    </MemoryRouter>,
  );
}

function carousel() {
  return within(
    screen.getByRole('region', { name: '¿Qué puedes hacer con MEDLINK?' }),
  );
}

it('recorre las cuatro demostraciones y anuncia su posición en ambos extremos', (): void => {
  renderLanding();
  const region = carousel();
  const next = region.getByRole('button', { name: 'Siguiente' });
  const previous = region.getByRole('button', { name: 'Anterior' });
  const cards = [
    ['Organiza tus documentos', 'Resonancia magnética lumbar'],
    ['Consulta tu historia', 'Hemograma de control'],
    ['Resumen de salud', 'Polen'],
    ['Comparte con autorización', 'Consulta autorizada'],
  ];

  for (const [index, [title, preview]] of cards.entries()) {
    const card = region.getByRole('group', { name: title });
    expect(region.getAllByRole('group')).toEqual([card]);
    const indicators = card.querySelector('.landing-carousel-indicators');
    expect(indicators).toHaveAttribute('aria-hidden', 'true');
    expect(indicators?.children).toHaveLength(cards.length);
    expect(indicators?.querySelectorAll('[data-active="true"]')).toHaveLength(
      1,
    );
    expect(indicators?.children[index]).toHaveAttribute('data-active', 'true');
    expect(within(card).getByText('Demostración')).toBeVisible();
    expect(within(card).getByText(preview)).toBeVisible();
    expect(region.getByRole('status')).toHaveTextContent(
      String(index + 1) + ' de 4. ' + title,
    );
    fireEvent.click(next);
  }

  expect(region.getByRole('status')).toHaveTextContent(
    '1 de 4. Organiza tus documentos',
  );
  fireEvent.click(previous);
  expect(region.getByRole('status')).toHaveTextContent(
    '4 de 4. Comparte con autorización',
  );
});

it('usa las flechas desde los controles y mantiene el foco en el botón', () => {
  renderLanding();
  const region = carousel();
  const next = region.getByRole('button', { name: 'Siguiente' });
  const previous = region.getByRole('button', { name: 'Anterior' });

  act(() => next.focus());
  fireEvent.keyDown(next, { key: 'ArrowRight' });
  expect(region.getByRole('status')).toHaveTextContent('2 de 4');
  expect(next).toHaveFocus();

  act(() => previous.focus());
  fireEvent.keyDown(previous, { key: 'ArrowLeft' });
  expect(region.getByRole('status')).toHaveTextContent('1 de 4');
  expect(previous).toHaveFocus();
});

it('muestra el saludo como texto y la pose con carpeta en la tarjeta de documentos', () => {
  renderLanding();
  const region = carousel();
  expect(
    region.getByRole('img', { name: 'Mascota de MEDLINK saludando' }),
  ).toBeVisible();
  expect(
    region.getByText(/¡Hola! En MEDLINK puedes guardar tus exámenes/),
  ).toBeVisible();
  expect(
    within(region.getByRole('group')).getByRole('img', {
      name: 'Mascota de MEDLINK con una carpeta',
    }),
  ).toBeVisible();

  fireEvent.click(region.getByRole('button', { name: 'Siguiente' }));
  expect(
    region.queryByRole('img', { name: 'Mascota de MEDLINK con una carpeta' }),
  ).not.toBeInTheDocument();
  expect(
    region.getByRole('img', { name: 'Mascota de MEDLINK saludando' }),
  ).toBeVisible();
});

const firstTouch = {
  pointerType: 'touch',
  pointerId: 1,
  isPrimary: true,
  clientX: 190,
  clientY: 100,
};

it('cambia de tarjeta al terminar un gesto horizontal en cada sentido', () => {
  renderLanding();
  const region = carousel();
  const card = region.getByRole('group');
  fireEvent.pointerDown(card, firstTouch);
  fireEvent.pointerUp(card, { ...firstTouch, clientX: 90 });
  expect(region.getByRole('status')).toHaveTextContent('2 de 4');
  fireEvent.pointerDown(card, { ...firstTouch, clientX: 90 });
  fireEvent.pointerUp(card, firstTouch);
  expect(region.getByRole('status')).toHaveTextContent('1 de 4');
});

it('descarta gestos cortos, verticales, cancelados o con más de un dedo', () => {
  renderLanding();
  const region = carousel();
  const card = region.getByRole('group');
  const advance = { ...firstTouch, clientX: 80 };
  fireEvent.pointerDown(card, firstTouch);
  fireEvent.pointerUp(card, { ...firstTouch, clientX: 180 });
  fireEvent.pointerDown(card, firstTouch);
  fireEvent.pointerUp(card, { ...advance, clientY: 300 });
  fireEvent.pointerDown(card, firstTouch);
  fireEvent.pointerCancel(card, firstTouch);
  fireEvent.pointerUp(card, advance);
  fireEvent.pointerDown(card, firstTouch);
  fireEvent.pointerDown(card, {
    ...firstTouch,
    pointerId: 2,
    isPrimary: false,
  });
  fireEvent.pointerUp(card, advance);
  expect(region.getByRole('status')).toHaveTextContent('1 de 4');

  fireEvent.pointerDown(card, firstTouch);
  fireEvent.pointerUp(card, advance);
  expect(region.getByRole('status')).toHaveTextContent('2 de 4');
});

it('descarta un segundo contacto que empieza fuera de la tarjeta', () => {
  renderLanding();
  const region = carousel();
  const card = region.getByRole('group');
  fireEvent.pointerDown(card, firstTouch);
  fireEvent.pointerDown(screen.getByRole('heading', { level: 1 }), {
    ...firstTouch,
    pointerId: 2,
    isPrimary: false,
  });
  fireEvent.pointerUp(card, { ...firstTouch, clientX: 85 });
  expect(region.getByRole('status')).toHaveTextContent('1 de 4');
});

it('los elementos de la demostración de permisos se muestran como ilustraciones', () => {
  const { container } = renderLanding();
  const demo = screen.getByRole('region', { name: 'Tú decides qué compartes' });
  expect(within(demo).queryByRole('switch')).not.toBeInTheDocument();
  expect(within(demo).queryByRole('button')).not.toBeInTheDocument();
  expect(
    within(demo).getByText('Permiso activo para una cuenta autorizada.'),
  ).toBeVisible();
  const switches = container.querySelectorAll('.landing-demo-switch');
  expect(switches).toHaveLength(2);
  const before = demo.textContent;
  fireEvent.click(switches[0]);
  fireEvent.click(within(demo).getByText('Aceptar'));
  expect(demo.textContent).toBe(before);
  expect(switches[0]).not.toHaveFocus();
});
