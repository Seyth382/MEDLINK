import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import logo from '@/shared/assets/5328d.svg';
import type { useProfile } from './useProfile';
import { ProfileAvatar } from './ProfileAvatar';
import {
  STEPS,
  AVATARS,
  AVATAR_LABELS,
  savedSection,
  type EditableSection,
  type Data,
  type Profile,
  type ResponseState,
  type Section,
} from './api';
import './profile.css';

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
const LABELS: Record<EditableSection, string> = {
  name: 'Nombre para mostrar',
  birth: 'Fecha de nacimiento',
  profession: 'Profesión declarada',
  avatar: 'Avatar',
  allergies: 'Alergias',
  conditions: 'Condiciones de salud',
  treatments: 'Medicamentos y otros tratamientos',
  blood: 'Grupo sanguíneo',
};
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
  const { view, loading, error, blocked, edit, save, go, mode } = controller;
  const heading = useRef<HTMLHeadingElement>(null);
  const alert = useRef<HTMLParagraphElement>(null);
  const index = view?.index;
  const section = view?.section;
  const decision = view?.decision ?? null;
  const title =
    mode === 'overview'
      ? 'Mi perfil'
      : mode === 'editor' && section
        ? `Editar ${LABELS[section].toLowerCase()}`
        : index === undefined
          ? 'Configuración del perfil'
          : TITLES[index];
  useLayoutEffect(() => {
    document.title = `${title} | MEDLINK`;
    heading.current?.focus();
  }, [title, loading, decision]);
  useLayoutEffect(() => {
    if (error) alert.current?.focus();
  }, [error]);
  const draft = view?.draft;
  const tooLong =
    draft && 'profession' in draft && [...draft.profession.trim()].length > 100;
  return (
    <div className="medlink-visual profile-shell">
      <header className="profile-header">
        <button
          onClick={() => go('home')}
          disabled={blocked}
          aria-label="MEDLINK · Volver al inicio"
        >
          <img src={logo} alt="MEDLINK" />
        </button>
        <nav aria-label="Navegación principal">
          <button onClick={() => go('home')} disabled={blocked}>
            Inicio
          </button>
          <button
            onClick={() => go('/perfil')}
            disabled={blocked}
            aria-current={mode === 'overview' ? 'page' : undefined}
          >
            Mi perfil
          </button>
          <button onClick={() => go('logout')} disabled={blocked}>
            Cerrar sesión
          </button>
        </nav>
      </header>
      <main className="profile-content">
        <p className="profile-eyebrow">TU ESPACIO PERSONAL · PRIVADO</p>
        <h1 ref={heading} tabIndex={-1}>
          {decision !== null ? 'Tienes cambios sin guardar' : title}
        </h1>
        {loading || !view ? (
          <div className="profile-panel">
            <p role="status">
              {error
                ? 'El perfil no está disponible.'
                : 'Consultando tu perfil…'}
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
          </div>
        ) : (
          <>
            {error && (
              <p
                ref={alert}
                tabIndex={-1}
                role="alert"
                className="notice error"
              >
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
              <div className="notice">
                <p role="status">
                  Operación pendiente. Espera la confirmación; si no llega,
                  consulta el estado guardado.
                </p>
                <button
                  className="secondary mt-4"
                  disabled={logout}
                  onClick={controller.retry}
                >
                  Consultar estado guardado
                </button>
              </div>
            )}
            {decision !== null ? (
              <div
                className="profile-panel space-y-3"
                role="group"
                aria-label="Decidir sobre cambios pendientes"
              >
                <p>
                  Escribir no guarda. Puedes guardar esta sección, descartar los
                  cambios locales o seguir editando.
                </p>
                <button
                  className="primary w-full"
                  disabled={blocked || view.conflict || !!tooLong}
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
            ) : mode === 'overview' ? (
              <section
                className="profile-sheet"
                aria-labelledby="profile-sheet-title"
              >
                <header className="profile-sheet-heading">
                  <ProfileAvatar
                    avatar={view.profile.avatar.data.avatar}
                    size={72}
                  />
                  <div className="profile-sheet-heading-copy">
                    <p className="profile-sheet-kicker">
                      MEDLINK · INFORMACIÓN PERSONAL
                    </p>
                    <h2 id="profile-sheet-title">Ficha personal de salud</h2>
                    <div className="profile-sheet-avatar-actions">
                      <span>
                        Icono:{' '}
                        <span>
                          {AVATAR_LABELS[view.profile.avatar.data.avatar]}
                        </span>
                      </span>
                      <button
                        className="secondary"
                        disabled={blocked}
                        onClick={() => go('/perfil/editar/avatar')}
                      >
                        Cambiar icono
                      </button>
                    </div>
                  </div>
                  <svg
                    className="profile-sheet-emblem"
                    viewBox="0 0 64 76"
                    fill="none"
                    aria-hidden="true"
                  >
                    <rect
                      x="10"
                      y="9"
                      width="46"
                      height="62"
                      rx="6"
                      fill="#e9f2fa"
                    />
                    <rect
                      x="7"
                      y="6"
                      width="46"
                      height="62"
                      rx="5"
                      fill="white"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <path
                      d="M23 9V6a7 7 0 0 1 14 0v3"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <rect
                      x="19"
                      y="6"
                      width="22"
                      height="8"
                      rx="3"
                      fill="currentColor"
                    />
                    <circle cx="30" cy="29" r="9" fill="#e9f2fa" />
                    <path
                      d="M30 25v8m-4-4h8M17 47h26M17 54h26M17 61h17"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </header>
                <Review
                  profile={view.profile}
                  edit={(target) => go(`/perfil/editar/${target}`)}
                  blocked={blocked}
                  overview
                />
                <footer className="profile-sheet-settings">
                  <div>
                    <h2>Opciones del perfil</h2>
                    <p>
                      Gestiona cómo encontrarte y qué información de salud
                      mostrar.
                    </p>
                  </div>
                  <nav
                    className="profile-sheet-setting-actions"
                    aria-label="Configuración del perfil"
                  >
                    <button
                      className="secondary"
                      disabled={blocked}
                      onClick={() => go('/perfil/usuario')}
                    >
                      Gestionar usuario
                    </button>
                    <button
                      className="secondary"
                      disabled={blocked}
                      onClick={() => go('/perfil/visibilidad')}
                    >
                      Configurar visibilidad
                    </button>
                    <button
                      className="secondary"
                      disabled={blocked}
                      onClick={() => go('/perfil/visibilidad/vista-previa')}
                    >
                      Ver vista previa
                    </button>
                  </nav>
                  <p className="profile-sheet-setting-help">
                    Sin nombre de usuario, tu perfil no es consultable por otras
                    cuentas.
                  </p>
                  {view.profile.journey.status !== 'completed' && (
                    <div className="profile-sheet-questionnaire">
                      <p>
                        <strong>Completa tu ficha a tu ritmo.</strong> Responde
                        lo que sepas y deja el resto para después.
                      </p>
                      <button
                        className="secondary"
                        disabled={blocked}
                        onClick={() => go('/perfil/configuracion')}
                      >
                        {view.profile.journey.status === 'pending'
                          ? 'Configurar perfil'
                          : 'Retomar configuración'}
                      </button>
                    </div>
                  )}
                </footer>
              </section>
            ) : (
              <div className="profile-panel profile-editor">
                {mode === 'questionnaire' && (
                  <p className="profile-progress">
                    {view.index < STEPS.length
                      ? `Paso ${view.index + 1} de ${STEPS.length}`
                      : 'Revisión'}{' '}
                    · Configuración opcional
                  </p>
                )}
                {mode === 'questionnaire' && view.index === 0 && (
                  <p className="mt-4 text-slate-600">
                    Preparemos tu espacio en MEDLINK. Cuéntanos un poco sobre ti
                    para empezar tu resumen de salud. Puedes responder lo que
                    sepas y completar el resto después.
                  </p>
                )}
                {draft && section ? (
                  <form
                    className="mt-6 space-y-6"
                    onSubmit={(event) => {
                      event.preventDefault();
                      if (!tooLong)
                        void save(
                          mode === 'editor' ? '/perfil' : view.index + 1,
                        );
                    }}
                  >
                    <fieldset
                      disabled={blocked || view.conflict}
                      className="min-w-0 space-y-6"
                    >
                      <Questions
                        key={section}
                        data={draft}
                        edit={edit}
                        step={section}
                      />
                      {tooLong && (
                        <p role="alert" className="notice error">
                          La profesión admite hasta 100 caracteres después de
                          recortar espacios externos.
                        </p>
                      )}
                      <p className="text-sm text-slate-600" role="status">
                        {view.dirty
                          ? 'Cambios sin guardar.'
                          : mode === 'editor'
                            ? 'Solo se guardará al pulsar Guardar cambios.'
                            : 'Solo se guardará al pulsar Guardar y continuar.'}
                      </p>
                      <button
                        className="primary w-full"
                        type="submit"
                        disabled={!!tooLong}
                      >
                        {mode === 'editor'
                          ? 'Guardar cambios'
                          : 'Guardar y continuar'}
                      </button>
                    </fieldset>
                  </form>
                ) : (
                  <Review
                    profile={view.profile}
                    edit={(target) =>
                      go(STEPS.indexOf(target as (typeof STEPS)[number]))
                    }
                    blocked={blocked}
                  />
                )}
                <nav
                  className="mt-6 flex flex-wrap gap-3"
                  aria-label="Navegación del perfil"
                >
                  {mode === 'editor' ? (
                    <button
                      className="secondary"
                      disabled={blocked}
                      onClick={() => go('/perfil')}
                    >
                      Cancelar
                    </button>
                  ) : (
                    <>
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
                        onClick={() => go('/perfil')}
                      >
                        Ver mi perfil
                      </button>
                    </>
                  )}
                  <button
                    className="secondary"
                    disabled={blocked}
                    onClick={() => go('home')}
                  >
                    Volver al inicio
                  </button>
                </nav>
              </div>
            )}
          </>
        )}
      </main>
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
  if ('avatar' in data)
    return (
      <div>
        <div
          className="profile-avatar-preview"
          aria-label={`Vista previa: ${AVATAR_LABELS[data.avatar]}`}
        >
          <ProfileAvatar avatar={data.avatar} size={96} />
          <span>{AVATAR_LABELS[data.avatar]}</span>
        </div>
        <fieldset aria-describedby="avatar-help">
          <legend className="font-medium">Elige tu icono</legend>
          <p id="avatar-help" className="help">
            Es una elección visual. No cambia tu profesión ni acredita
            credenciales médicas.
          </p>
          <div className="profile-avatar-options">
            {(
              [
                ...AVATARS.filter((value) => value !== 'default'),
                'default',
              ] as const
            ).map((avatar) => (
              <label key={avatar} className="profile-avatar-option">
                <ProfileAvatar avatar={avatar} size={52} />
                <span>
                  {avatar === 'default'
                    ? 'Usar icono predeterminado'
                    : AVATAR_LABELS[avatar]}
                </span>
                <input
                  type="radio"
                  name="avatar"
                  value={avatar}
                  checked={data.avatar === avatar}
                  onChange={() => edit({ avatar })}
                />
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    );
  if ('profession' in data)
    return (
      <div>
        <label htmlFor="profession" className="block font-medium">
          Profesión declarada
        </label>
        <p id="profession-help" className="help">
          Es opcional. Puedes retirarla dejando el campo vacío. MEDLINK no
          verifica credenciales profesionales.
        </p>
        <input
          id="profession"
          className="profile-input"
          aria-describedby="profession-help"
          autoComplete="off"
          value={data.profession}
          onChange={(event) => edit({ profession: event.target.value })}
        />
        <p className="help">
          {[...data.profession.trim()].length}/100 caracteres
        </p>
      </div>
    );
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
      {value.state !== 'provided' && <p>{STATES[value.state]}</p>}
      {value.entries.length > 0 && (
        <ul className="list-disc space-y-2 pl-5">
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
  overview = false,
}: {
  profile: Profile;
  edit: (section: EditableSection) => void;
  blocked: boolean;
  overview?: boolean;
}) {
  const Heading = 'h3';
  const Subheading = 'h4';
  return (
    <div className={overview ? 'profile-record' : 'profile-sections'}>
      <p className="profile-disclaimer">
        Estos datos son declarados por ti. MEDLINK no los presenta como
        verificados.
        {!overview && ' Puedes finalizar aunque queden preguntas pendientes.'}
      </p>
      {(overview
        ? ([
            'name',
            'birth',
            'profession',
            'blood',
            'allergies',
            'conditions',
            'treatments',
          ] as const)
        : STEPS
      ).map((step) => {
        const saved = savedSection(profile, step);
        const data = saved.data;
        return (
          <Fragment key={step}>
            {overview && step === 'name' && (
              <h2 className="profile-record-title">Datos personales</h2>
            )}
            {overview && step === 'blood' && (
              <h2 className="profile-record-title">Antecedentes de salud</h2>
            )}
            <section className="profile-section">
              <Heading className="font-semibold">{LABELS[step]}</Heading>
              <div className="profile-field-value mt-2 break-words">
                {'avatar' in data ? null : 'profession' in data ? (
                  <p>{data.profession || 'Sin informar'}</p>
                ) : 'display_name' in data ? (
                  <p>{data.display_name || 'Sin responder'}</p>
                ) : 'birth_date' in data ? (
                  <p>
                    {data.birth_date
                      ? data.birth_date.split('-').reverse().join('/')
                      : 'Sin responder'}
                  </p>
                ) : 'medications' in data ? (
                  <>
                    <Subheading>Medicamentos</Subheading>
                    <SectionReview value={data.medications} />
                    <Subheading className="mt-3">Otros tratamientos</Subheading>
                    <SectionReview value={data.therapies} />
                  </>
                ) : 'value' in data ? (
                  <p>
                    {data.state === 'provided'
                      ? data.value
                      : STATES[data.state]}
                  </p>
                ) : (
                  <SectionReview value={data} />
                )}
              </div>
              <button
                className="profile-field-edit secondary mt-3"
                aria-label={`Editar ${LABELS[step].toLowerCase()}`}
                disabled={blocked}
                onClick={() => edit(step)}
              >
                {overview ? 'Editar' : `Editar ${LABELS[step].toLowerCase()}`}
              </button>
            </section>
          </Fragment>
        );
      })}
    </div>
  );
}
