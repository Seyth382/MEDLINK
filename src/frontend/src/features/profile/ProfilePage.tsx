import { useLayoutEffect, useRef, useState } from 'react';
import type { useProfile } from './useProfile';
import {
  STEPS,
  type Data,
  type Profile,
  type ResponseState,
  type Section,
} from './api';

type Controller = ReturnType<typeof useProfile>;
const TITLES = [
  '¿Cómo te gustaría que te llamemos?',
  '¿Cuál es tu fecha de nacimiento?',
  '¿Tienes alguna alergia que conozcas?',
  '¿Tienes alguna enfermedad o condición de salud que quieras registrar?',
  'Medicamentos y otros tratamientos',
  '¿Conoces tu grupo sanguíneo?',
  'Revisa tu perfil',
];
const LABELS = [
  'Nombre para mostrar',
  'Fecha de nacimiento',
  'Alergias',
  'Condiciones de salud',
  'Medicamentos y otros tratamientos',
  'Grupo sanguíneo',
];
const STATES: Record<ResponseState, string> = {
  unanswered: 'Sin responder',
  unknown: 'No lo sé',
  none: 'Declaro no tener',
  provided: 'Información ingresada',
};
const BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export function ProfilePage({
  controller,
  logout,
}: {
  controller: Controller;
  logout?: boolean;
}) {
  const { view, loading, error, blocked, edit, save, go } = controller;
  const heading = useRef<HTMLHeadingElement>(null);
  const alert = useRef<HTMLParagraphElement>(null);
  const index = view?.index;
  const decision = view?.decision ?? null;
  useLayoutEffect(() => {
    document.title = `${index === undefined ? 'Perfil' : TITLES[index]} | MEDLINK`;
    heading.current?.focus();
  }, [index, loading, decision]);
  useLayoutEffect(() => {
    if (error) alert.current?.focus();
  }, [error]);
  if (loading || !view)
    return (
      <>
        <p role="status" className="mt-8">
          {error ? 'El perfil no está disponible.' : 'Consultando tu perfil…'}
        </p>
        {error && (
          <p role="alert" className="notice error">
            {error}
          </p>
        )}
        {!loading && (
          <button className="primary mt-6" onClick={controller.retry}>
            Consultar de nuevo
          </button>
        )}
      </>
    );
  const draft = view.draft;
  return (
    <div className="profile">
      <p className="mt-8 text-sm text-teal-800">
        Tu perfil ·{' '}
        {view.index < STEPS.length
          ? `Paso ${view.index + 1} de ${STEPS.length}`
          : 'Revisión'}
      </p>
      <h2
        ref={heading}
        tabIndex={-1}
        className="mt-2 text-2xl font-semibold leading-snug"
      >
        {decision !== null ? 'Tienes cambios sin guardar' : TITLES[view.index]}
      </h2>
      {view.index === 0 && (
        <p className="mt-4 text-slate-600">
          Preparemos tu espacio en MEDLINK. Cuéntanos un poco sobre ti para
          empezar tu resumen de salud. Puedes responder lo que sepas y completar
          el resto después.
        </p>
      )}
      {error && (
        <p ref={alert} tabIndex={-1} role="alert" className="notice error">
          {error}
        </p>
      )}
      {view.conflict && (
        <button
          className="secondary mt-4"
          disabled={blocked}
          onClick={controller.recover}
        >
          Recuperar la versión vigente
        </button>
      )}
      {blocked && (
        <p role="status" className="notice">
          Operación pendiente. Espera la confirmación; si no llega, consulta el
          estado guardado.
        </p>
      )}
      {blocked && !loading && (
        <button
          className="secondary mt-4"
          disabled={logout}
          onClick={controller.retry}
        >
          Consultar estado guardado
        </button>
      )}
      {decision !== null ? (
        <div
          className="mt-6 space-y-3"
          role="group"
          aria-label="Decidir sobre cambios pendientes"
        >
          <p>
            Escribir no guarda. Puedes guardar este paso, descartar los cambios
            locales o seguir editando.
          </p>
          <button
            className="primary w-full"
            disabled={blocked || view.conflict}
            onClick={() => void save(decision)}
          >
            Guardar cambios y continuar
          </button>
          <button
            className="secondary w-full"
            disabled={blocked}
            onClick={controller.discard}
          >
            Descartar cambios y continuar
          </button>
          <button
            className="secondary w-full"
            disabled={blocked}
            onClick={controller.cancel}
          >
            Seguir editando
          </button>
        </div>
      ) : (
        <>
          {draft ? (
            <form
              className="mt-6 space-y-6"
              onSubmit={(event) => {
                event.preventDefault();
                void save(view.index + 1);
              }}
            >
              <fieldset
                disabled={blocked || view.conflict}
                className="min-w-0 space-y-6"
              >
                <Questions
                  key={STEPS[view.index]}
                  data={draft}
                  edit={edit}
                  step={STEPS[view.index]}
                />
                <p className="text-sm text-slate-600" role="status">
                  {view.dirty
                    ? 'Cambios sin guardar.'
                    : 'Solo se guardará al pulsar Guardar y continuar.'}
                </p>
                <button className="primary w-full" type="submit">
                  Guardar y continuar
                </button>
              </fieldset>
            </form>
          ) : (
            <Review
              profile={view.profile}
              edit={(target) => go(target)}
              blocked={blocked}
            />
          )}
          <nav
            className="mt-6 flex flex-wrap gap-3"
            aria-label="Navegación del perfil"
          >
            {view.index > 0 && (
              <button
                className="secondary"
                disabled={blocked}
                onClick={() => go(view.index - 1)}
              >
                Volver
              </button>
            )}
            {draft && (
              <button
                className="secondary"
                disabled={blocked}
                onClick={() => go(view.index + 1)}
              >
                Responder después
              </button>
            )}
            {!draft && (
              <button
                className="primary"
                disabled={blocked}
                onClick={() => go('complete')}
              >
                Finalizar
              </button>
            )}
            <button
              className="secondary"
              disabled={blocked}
              onClick={() => go('omit')}
            >
              Omitir por ahora
            </button>
            <button
              className="secondary"
              disabled={blocked}
              onClick={() => go('home')}
            >
              Volver al inicio
            </button>
            <button
              className="secondary"
              disabled={blocked}
              onClick={() => go('logout')}
            >
              Cerrar sesión
            </button>
          </nav>
        </>
      )}
    </div>
  );
}
function Questions({
  data,
  edit,
  step,
}: {
  data: Data;
  edit: (data: Data) => void;
  step: string;
}) {
  if ('display_name' in data)
    return (
      <div>
        <label htmlFor="display-name" className="block font-medium">
          Nombre para mostrar
        </label>
        <p id="name-help" className="help">
          Puede ser tu nombre o el nombre que prefieras usar.
        </p>
        <input
          id="display-name"
          aria-describedby="name-help"
          className="profile-input"
          autoComplete="off"
          maxLength={80}
          value={data.display_name}
          onChange={(event) => edit({ display_name: event.target.value })}
        />
      </div>
    );
  if ('birth_date' in data)
    return (
      <div>
        <label htmlFor="birth-date" className="block font-medium">
          Fecha de nacimiento
        </label>
        <p id="birth-help" className="help">
          Nos permitiría mostrar tu edad actualizada en el resumen.
        </p>
        <input
          id="birth-date"
          aria-describedby="birth-help"
          className="profile-input"
          type="date"
          value={data.birth_date ?? ''}
          onChange={(event) => edit({ birth_date: event.target.value || null })}
        />
        <button
          type="button"
          className="secondary mt-3"
          onClick={() => edit({ birth_date: null })}
        >
          Retirar fecha
        </button>
      </div>
    );
  if ('medications' in data)
    return (
      <>
        <ListQuestion
          id="medications"
          title="¿Tomas algún medicamento actualmente?"
          help="Puedes empezar por su nombre y completar los detalles después."
          value={data.medications}
          change={(medications) => edit({ ...data, medications })}
        />
        <ListQuestion
          id="therapies"
          title="¿Sigues algún otro tratamiento o terapia?"
          help="Por ejemplo, fisioterapia."
          value={data.therapies}
          change={(therapies) => edit({ ...data, therapies })}
        />
      </>
    );
  if ('value' in data)
    return (
      <div>
        <label htmlFor="blood-group" className="block font-medium">
          Grupo sanguíneo
        </label>
        <p id="blood-help" className="help">
          Si no lo sabes, puedes dejarlo pendiente.
        </p>
        <select
          id="blood-group"
          className="profile-input"
          aria-describedby="blood-help"
          value={
            data.state === 'provided'
              ? data.value
              : data.state === 'unknown'
                ? 'unknown'
                : ''
          }
          onChange={(event) =>
            edit(
              event.target.value === 'unknown'
                ? { state: 'unknown', value: '' }
                : event.target.value === ''
                  ? { state: 'unanswered', value: '' }
                  : { state: 'provided', value: event.target.value },
            )
          }
        >
          <option value="">Sin responder</option>
          <option value="unknown">No lo sé</option>
          {BLOOD.map((group) => (
            <option key={group}>{group}</option>
          ))}
        </select>
        <button
          type="button"
          className="secondary mt-3"
          onClick={() => edit({ state: 'unanswered', value: '' })}
        >
          Retirar grupo informado
        </button>
      </div>
    );
  return (
    <ListQuestion
      id="answer"
      title="Tu respuesta"
      help={
        step === 'allergies'
          ? 'Por ejemplo, a medicamentos, alimentos o látex.'
          : 'Puedes escribirla con tus propias palabras.'
      }
      value={data}
      change={edit}
    />
  );
}
function ListQuestion({
  id,
  title,
  help,
  value,
  change,
}: {
  id: string;
  title: string;
  help: string;
  value: Section;
  change: (value: Section) => void;
}) {
  const [removal, setRemoval] = useState<ResponseState | null>(null);
  const [chosen, setChosen] = useState(false);
  function select(state: ResponseState) {
    setChosen(true);
    if (value.entries.length && state !== 'provided') {
      setRemoval(state);
      return;
    }
    change({
      state,
      entries:
        state === 'provided'
          ? value.entries.length
            ? value.entries
            : [{ text: '' }]
          : [],
      discard_entries: value.discard_entries,
    });
  }
  return (
    <fieldset className="min-w-0">
      <legend className="font-medium">{title}</legend>
      <p className="help" id={`${id}-help`}>
        {help}
      </p>
      <div className="mt-3 grid gap-3" aria-describedby={`${id}-help`}>
        {(
          [
            ['provided', 'Sí'],
            ['none', 'No que yo sepa'],
            ['unknown', 'No estoy seguro'],
            ['unanswered', 'Responder después'],
          ] as const
        ).map(([state, label]) => (
          <label key={state} className="flex items-center gap-3">
            <input
              type="radio"
              name={`${id}-state`}
              checked={
                (value.state !== 'unanswered' || chosen) &&
                value.state === state
              }
              onChange={() => select(state)}
            />
            {label}
          </label>
        ))}
      </div>
      {removal && (
        <div role="group" aria-label="Confirmar retiro" className="notice">
          <p>
            Este cambio retirará las entradas de esta sección del perfil actual.
          </p>
          <button
            type="button"
            className="secondary mt-3"
            onClick={() => {
              change({ state: removal, entries: [], discard_entries: true });
              setRemoval(null);
            }}
          >
            Confirmar retiro de entradas
          </button>
          <button
            type="button"
            className="secondary mt-3"
            onClick={() => setRemoval(null)}
          >
            Conservar entradas
          </button>
        </div>
      )}
      {value.state === 'provided' && (
        <div className="mt-4 space-y-4">
          {value.entries.map((entry, index) => (
            <div key={entry.id ?? index}>
              <label
                htmlFor={`${id}-${index}`}
                className="block text-sm font-medium"
              >
                Respuesta {index + 1}
              </label>
              <textarea
                id={`${id}-${index}`}
                className="profile-input"
                rows={2}
                maxLength={200}
                required
                value={entry.text}
                onChange={(event) =>
                  change({
                    ...value,
                    entries: value.entries.map((item, position) =>
                      position === index
                        ? { ...item, text: event.target.value }
                        : item,
                    ),
                  })
                }
              />
              <button
                type="button"
                className="secondary mt-2"
                onClick={() => {
                  if (value.entries.length === 1) setRemoval('unanswered');
                  else
                    change({
                      ...value,
                      entries: value.entries.filter(
                        (_, position) => position !== index,
                      ),
                    });
                }}
              >
                Retirar respuesta {index + 1}
              </button>
            </div>
          ))}
          <button
            type="button"
            className="secondary"
            disabled={value.entries.length >= 20}
            onClick={() =>
              change({ ...value, entries: [...value.entries, { text: '' }] })
            }
          >
            Agregar respuesta
          </button>
          <p className="help">
            Hasta 20 respuestas de 200 caracteres cada una.
          </p>
        </div>
      )}
    </fieldset>
  );
}
function SectionReview({ value }: { value: Section }) {
  return (
    <>
      <p>{STATES[value.state]}</p>
      {value.entries.length > 0 && (
        <ul className="mt-2 list-disc space-y-2 pl-5">
          {value.entries.map((entry) => (
            <li key={entry.id} className="whitespace-pre-wrap break-words">
              {entry.text}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
function Review({
  profile,
  edit,
  blocked,
}: {
  profile: Profile;
  edit: (index: number) => void;
  blocked: boolean;
}) {
  return (
    <div className="mt-6 space-y-6">
      <p>
        Estos datos son declarados por ti. MEDLINK no los presenta como
        verificados. Puedes finalizar aunque queden preguntas pendientes.
      </p>
      {STEPS.map((step, index) => {
        const saved = profile.steps[step];
        const data = saved.data;
        return (
          <section
            key={step}
            className="min-w-0 rounded-xl border border-slate-200 p-4"
          >
            <h3 className="font-semibold">{LABELS[index]}</h3>
            <div className="mt-2 break-words">
              {'display_name' in data ? (
                <p>{data.display_name || 'Sin responder'}</p>
              ) : 'birth_date' in data ? (
                <p>
                  {data.birth_date
                    ? data.birth_date.split('-').reverse().join('/')
                    : 'Sin responder'}
                </p>
              ) : 'medications' in data ? (
                <>
                  <h4>Medicamentos</h4>
                  <SectionReview value={data.medications} />
                  <h4 className="mt-3">Otros tratamientos</h4>
                  <SectionReview value={data.therapies} />
                </>
              ) : 'value' in data ? (
                <p>
                  {data.state === 'provided' ? data.value : STATES[data.state]}
                </p>
              ) : (
                <SectionReview value={data} />
              )}
            </div>
            {saved.updated_at && (
              <p className="mt-3 text-sm text-slate-600">
                Declarado por ti · Última actualización:{' '}
                <time dateTime={saved.updated_at}>
                  {new Date(saved.updated_at).toLocaleString('es-CL')}
                </time>
              </p>
            )}
            <button
              className="secondary mt-3"
              disabled={blocked}
              onClick={() => edit(index)}
            >
              Editar {LABELS[index].toLowerCase()}
            </button>
          </section>
        );
      })}
    </div>
  );
}
