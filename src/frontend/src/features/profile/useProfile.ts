import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useBeforeUnload, useLocation, useNavigate } from 'react-router';
import type { useAccess } from '@/features/auth/useAccess';
import { AccessError } from '@/shared/http';
import {
  readProfile,
  savedSection,
  editorSection,
  profileMode,
  type EditableSection,
  resume,
  STEPS,
  writeProfile,
  type Data,
  type Profile,
} from './api';

type Access = ReturnType<typeof useAccess>;
type Destination =
  | number
  | 'home'
  | 'omit'
  | 'complete'
  | 'logout'
  | '/perfil'
  | '/perfil/configuracion'
  | '/perfil/usuario'
  | '/perfil/visibilidad'
  | '/perfil/visibilidad/vista-previa'
  | `/perfil/editar/${EditableSection}`;
type View = {
  owner: number;
  location: string;
  profile: Profile;
  index: number;
  section: EditableSection | null;
  draft: Data | null;
  baseVersion: number;
  dirty: boolean;
  message: string;
  conflict: boolean;
  decision: Destination | null;
};
type Attempt = {
  owner: number;
  route: string;
  body: Record<string, unknown>;
  index: number;
  section?: EditableSection | null;
  destination?: Destination;
};
function fresh(
  owner: number,
  location: { key: string; pathname: string },
  profile: Profile,
  index = resume(profile),
): View {
  const questionnaire = profileMode(location.pathname) === 'questionnaire';
  const section =
    editorSection(location.pathname) ??
    (questionnaire ? (STEPS[index] ?? null) : null);
  const saved = section ? savedSection(profile, section) : null;
  return {
    owner,
    location: location.key,
    profile,
    index: questionnaire ? index : STEPS.length,
    section,
    draft: saved ? structuredClone(saved.data) : null,
    baseVersion: saved?.version ?? 0,
    dirty: false,
    message: '',
    conflict: false,
    decision: null,
  };
}
function confirmed(profile: Profile, attempt: Attempt) {
  const op = attempt.body.operation_id;
  if (attempt.route === 'offer') return profile.offer_operation_id === op;
  if (attempt.route === 'journey')
    return (
      profile.journey.operation_id === op &&
      profile.journey.version === Number(attempt.body.version) + 1
    );
  return (
    savedSection(profile, attempt.section!).operation_id === op &&
    savedSection(profile, attempt.section!).version ===
      Number(attempt.body.version) + 1
  );
}
function message(error: unknown) {
  if (error instanceof AccessError && error.code === 'csrf_failed')
    return 'La protección se renovó. Vuelve a enviar cuando quieras continuar.';
  if (error instanceof AccessError && Object.keys(error.errors).length)
    return Object.values(error.errors).flat().join(' ');
  return error instanceof Error
    ? error.message
    : 'No pudimos confirmar la operación. Consulta el estado guardado.';
}
function uncertain(error: unknown) {
  return (
    !(error instanceof AccessError) ||
    [
      'connection_error',
      'invalid_response',
      'unexpected_error',
      'unavailable',
    ].includes(error.code)
  );
}

// Permanece montado junto al coordinador de acceso; los borradores solo viven en memoria.
export function useProfile(access: Access) {
  const location = useLocation();
  const navigate = useNavigate();
  const [view, setView] = useState<View | null>(null);
  const [confirmedSession, setConfirmedSession] = useState<
    Access['session'] | null
  >(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState<{
    count: number;
    offer: boolean;
    owner: number | null;
  }>({ count: 0, offer: true, owner: null });
  const attempt = useRef<Attempt | null>(null);
  const [unresolved, setUnresolved] = useState(false);
  const remember = useCallback((value: Attempt | null) => {
    attempt.current = value;
    setUnresolved(value !== null);
  }, []);
  // Una revalidación de sesión no constituye autorización para repetir un POST.
  const offerAttempts = useRef(new Map<number, number>());
  const generation = useRef(0);
  const latest = useRef({ access, view, location });
  useLayoutEffect(() => {
    latest.current = { access, view, location };
  });
  const account =
    access.session.kind === 'account' ? access.session.account.id : null;
  useLayoutEffect(() => {
    const query = ++generation.current;
    let cancelled = false;
    const valid = () => !cancelled && generation.current === query;
    const load = async () => {
      if (account === null) return;
      try {
        let profile = await readProfile();
        if (!valid()) return;
        setConfirmedSession(session);
        const previous = latest.current.view;
        if (attempt.current && attempt.current.owner !== account)
          remember(null);
        const pending = attempt.current;
        if (pending && pending.owner === account) {
          remember(null);
          // La consulta resuelve el bloqueo, pero no reenvía ni navega por un intento antiguo.
          const matched = confirmed(profile, pending);
          setView(
            !matched &&
              previous &&
              previous.owner === account &&
              previous.location === location.key &&
              previous.dirty
              ? { ...previous, profile, conflict: true, decision: null }
              : fresh(account, location, profile),
          );
          setError(
            confirmed(profile, pending)
              ? 'La operación quedó confirmada. Se recuperó el perfil guardado.'
              : 'No se puede confirmar el intento anterior. Revisa la versión vigente.',
          );
        } else {
          setView(
            previous &&
              previous.owner === account &&
              previous.location === location.key &&
              previous.dirty
              ? {
                  ...previous,
                  profile,
                  conflict:
                    previous.baseVersion !==
                    savedSection(profile, previous.section!).version,
                  decision: null,
                }
              : fresh(
                  account,
                  location,
                  profile,
                  previous &&
                    previous.owner === account &&
                    previous.location === location.key
                    ? previous.index
                    : resume(profile),
                ),
          );
        }
        if (
          (location.pathname === '/inicio' ||
            profileMode(location.pathname) === 'questionnaire') &&
          !pending &&
          !profile.offered_at &&
          !['omitted', 'completed'].includes(profile.journey.status) &&
          (!offerAttempts.current.has(account) ||
            (refresh.offer &&
              refresh.owner === account &&
              offerAttempts.current.get(account) !== refresh.count)) &&
          !latest.current.access.busy
        ) {
          const offer: Attempt = {
            owner: account,
            route: 'offer',
            body: { operation_id: crypto.randomUUID() },
            index: 0,
          };
          offerAttempts.current.set(account, refresh.count);
          remember(offer);
          const result = await latest.current.access.privateWrite(
            async (csrf) => {
              try {
                return await writeProfile('offer', offer.body, csrf);
              } catch (failure) {
                if (!uncertain(failure)) throw failure;
                const recovered = await readProfile();
                if (!recovered.offered_at)
                  throw new AccessError(
                    'No se confirmó el ofrecimiento. Reintenta cuando quieras.',
                    'offer_uncertain',
                  );
                return {
                  profile: recovered,
                  granted: confirmed(recovered, offer),
                };
              }
            },
          );
          remember(null);
          if (!valid() || !result.current) return;
          profile = result.value.profile;
          setView(fresh(account, location, profile));
          if (result.value.granted && location.pathname === '/inicio')
            void navigate('/perfil/configuracion', { replace: true });
        } else if (
          (location.pathname === '/inicio' ||
            profileMode(location.pathname) === 'questionnaire') &&
          !pending &&
          !profile.offered_at &&
          !['omitted', 'completed'].includes(profile.journey.status) &&
          offerAttempts.current.has(account)
        ) {
          setError(
            'El ofrecimiento inicial no está confirmado. Puedes reintentarlo o abrir el perfil voluntariamente.',
          );
        }
      } catch (failure) {
        if (!valid()) return;
        if (!uncertain(failure)) remember(null);
        if (
          failure instanceof AccessError &&
          failure.code === 'session_required'
        )
          latest.current.access.retry();
        setError(message(failure));
      } finally {
        if (valid()) setLoading(false);
      }
    };
    const session = access.session;
    queueMicrotask(() => {
      if (!valid()) return;
      if (session.kind === 'guest') {
        setView(null);
        remember(null);
      }
      if (
        account === null ||
        !(location.pathname === '/inicio' || profileMode(location.pathname))
      )
        return;
      setLoading(true);
      setError('');
      void load();
    });
    return () => {
      cancelled = true;
    };
  }, [account, access.session, location, refresh, navigate, remember]);

  useLayoutEffect(() => {
    const clear = () => {
      ++generation.current;
      setView(null);
    };
    window.addEventListener('pagehide', clear);
    return () => window.removeEventListener('pagehide', clear);
  }, []);
  useBeforeUnload((event) => {
    if (view?.dirty || access.busy) {
      event.preventDefault();
      event.returnValue = '';
    }
  });

  function applyDestination(destination: Destination, profile: Profile) {
    const current = latest.current.view;
    if (!current || account === null) return;
    if (typeof destination === 'number')
      setView(fresh(account, location, profile, destination));
    else if (destination.startsWith('/perfil')) void navigate(destination);
    else if (destination === 'home') void navigate('/inicio');
    else if (destination === 'logout') {
      setView(null);
      void access
        .mutate('logout', {})
        .catch((failure: unknown) => setError(message(failure)));
    } else if (destination === 'omit' || destination === 'complete')
      void transition(destination, profile);
  }
  async function execute(command: Attempt) {
    const query = generation.current;
    const valid = () => query === generation.current;
    remember(command);
    setError('');
    try {
      const result = await access.privateWrite(async (csrf) => {
        try {
          return {
            profile: (await writeProfile(command.route, command.body, csrf))
              .profile,
            conflict: false,
          };
        } catch (failure) {
          if (
            failure instanceof AccessError &&
            failure.code === 'version_conflict'
          )
            return { profile: await readProfile(), conflict: true };
          if (!uncertain(failure)) throw failure;
          const profile = await readProfile();
          return { profile, conflict: !confirmed(profile, command) };
        }
      });
      remember(null);
      if (!valid() || !result.current) return;
      const { profile, conflict } = result.value;
      if (conflict) {
        setView((old) =>
          old ? { ...old, profile, conflict: true, decision: null } : old,
        );
        setError(
          'No se confirmó este intento: el estado guardado es distinto. Recupera la versión vigente antes de guardar.',
        );
        return;
      }
      setView(fresh(command.owner, location, profile, command.index));
      if (command.destination !== undefined)
        applyDestination(command.destination, profile);
      else void navigate('/inicio');
    } catch (failure) {
      if (!uncertain(failure)) remember(null);
      if (!valid()) return;
      if (failure instanceof AccessError && failure.code === 'session_required')
        access.retry();
      setError(message(failure));
    }
  }
  async function save(destination: Destination) {
    if (!view || !view.draft || access.busy || view.conflict || attempt.current)
      return;
    const step = view.section;
    if (!step) return;
    let route = `steps/${step}`;
    if (step === 'profession' || step === 'avatar') route = step;
    else if (
      profileMode(location.pathname) === 'editor' &&
      (step === 'medications' || step === 'therapies')
    )
      route = `sections/${step}`;
    await execute({
      owner: view.owner,
      index: view.index,
      section: step,
      route,
      body: {
        version: view.baseVersion,
        operation_id: crypto.randomUUID(),
        data: view.draft,
      },
      destination,
    });
  }
  async function transition(action: 'omit' | 'complete', profile?: Profile) {
    const current = latest.current.view;
    if (!current || access.busy || attempt.current) return;
    await execute({
      owner: current.owner,
      index: current.index,
      route: 'journey',
      body: {
        version: (profile ?? current.profile).journey.version,
        operation_id: crypto.randomUUID(),
        action,
      },
    });
  }
  function go(destination: Destination) {
    if (!view || access.busy || attempt.current) return;
    if (view.dirty) setView({ ...view, decision: destination });
    else applyDestination(destination, view.profile);
  }
  return {
    mode: profileMode(location.pathname) ?? 'overview',
    view:
      account !== null &&
      confirmedSession === access.session &&
      view?.owner === account &&
      view.location === location.key
        ? view
        : null,
    loading,
    error,
    blocked: access.busy || unresolved,
    retry: () =>
      setRefresh((value) => ({
        count: value.count + 1,
        offer: false,
        owner: account,
      })),
    retryOffer: () =>
      setRefresh((value) => ({
        count: value.count + 1,
        offer: true,
        owner: account,
      })),
    edit: (draft: Data) =>
      setView((old) => (old ? { ...old, draft, dirty: true } : old)),
    save,
    go,
    recover: () => {
      if (view) {
        setView(fresh(view.owner, location, view.profile, view.index));
        setError('');
      }
    },
    cancel: () => setView((old) => (old ? { ...old, decision: null } : old)),
    discard: () => {
      if (view?.decision !== null && view)
        applyDestination(view.decision, view.profile);
    },
  };
}
