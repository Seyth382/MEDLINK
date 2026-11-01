import { useId, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { AccessError, type FieldErrors } from './api';

type Props = {
  mode: 'login' | 'register';
  submit: (body: Record<string, string>) => Promise<void>;
  busy: boolean;
  notice: string;
};

export function AccessForm({ mode, submit, busy, notice }: Props) {
  const register = mode === 'register';
  const id = useId();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState('');
  const lock = useRef(false);
  const summary = useRef<HTMLParagraphElement>(null);
  const title = register ? 'Crear tu cuenta' : 'Iniciar sesión';
  const mounted = useRef(true);
  useLayoutEffect(() => {
    document.title = `${title} | MEDLINK`;
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, [title]);
  return (
    <>
      <h2
        tabIndex={-1}
        ref={focusHeading}
        className="mt-8 text-2xl font-semibold"
      >
        {title}
      </h2>
      <p className="mt-2 text-slate-600">
        {register
          ? 'Usa tu correo y una contraseña personal.'
          : 'Accede con el correo de tu cuenta.'}
      </p>
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      <form
        className="mt-6 space-y-5"
        onSubmit={async (event) => {
          event.preventDefault();
          if (lock.current || busy) return;
          const form = event.currentTarget;
          const values = new FormData(form);
          const body: Record<string, string> = {
            email: String(values.get('email')),
            password: String(values.get('password')),
          };
          if (register)
            body.password_confirmation = String(
              values.get('password_confirmation'),
            );
          setErrors({});
          setMessage('');
          if (register && body.password !== body.password_confirmation) {
            setErrors({
              password_confirmation: ['Las contraseñas no coinciden.'],
            });
            setMessage('Revisa los campos indicados.');
            summary.current?.focus();
            return;
          }
          lock.current = true;
          try {
            await submit(body);
          } catch (error) {
            if (!mounted.current) return;
            const failure =
              error instanceof AccessError
                ? error
                : new AccessError(
                    'No se pudo completar la operación.',
                    'unexpected_error',
                  );
            setErrors(failure.errors);
            setMessage(
              failure.message +
                (failure.retryAfter
                  ? ` Vuelve a intentar en ${failure.retryAfter} segundos.`
                  : ''),
            );
            summary.current?.focus();
          } finally {
            lock.current = false;
          }
        }}
      >
        <p
          ref={summary}
          tabIndex={-1}
          role={message ? 'alert' : undefined}
          className={message ? 'notice error' : 'sr-only'}
        >
          {message}
        </p>
        {(
          [
            'email',
            'password',
            ...(register ? ['password_confirmation'] : []),
          ] as const
        ).map((field) => (
          <div key={field}>
            <label htmlFor={`${id}-${field}`} className="block font-medium">
              {field === 'email'
                ? 'Correo electrónico'
                : field === 'password'
                  ? 'Contraseña'
                  : 'Confirmar contraseña'}
            </label>
            <input
              id={`${id}-${field}`}
              name={field}
              type={field === 'email' ? 'email' : 'password'}
              required
              disabled={busy}
              autoComplete={
                field === 'email'
                  ? 'email'
                  : register
                    ? 'new-password'
                    : 'current-password'
              }
              maxLength={field === 'email' ? 254 : undefined}
              aria-invalid={Boolean(errors[field])}
              aria-describedby={
                [
                  ...(errors[field] ? [`${id}-${field}-error`] : []),
                  ...(register && field === 'password' ? [`${id}-policy`] : []),
                ].join(' ') || undefined
              }
              className="mt-2 w-full rounded-lg border border-slate-400 bg-white px-3 py-3 disabled:opacity-60"
            />
            {errors[field] && (
              <p
                id={`${id}-${field}-error`}
                className="mt-2 text-sm text-red-800"
              >
                {errors[field].join(' ')}
              </p>
            )}
          </div>
        ))}
        {register && (
          <p id={`${id}-policy`} className="text-sm text-slate-600">
            Entre 12 y 128 caracteres. Puedes usar espacios y Unicode. Evita
            contraseñas comunes, solo numéricas o similares a tu correo. El
            correo no se verifica en esta etapa.
          </p>
        )}
        <button className="primary w-full" disabled={busy} type="submit">
          {busy ? 'Procesando…' : title}
        </button>
      </form>
      {busy ? (
        <span className="mt-6 block text-slate-600" aria-disabled="true">
          {register ? 'Ya tengo cuenta. Iniciar sesión' : 'Crear una cuenta'}
        </span>
      ) : (
        <Link
          className="mt-6 block text-teal-800 underline underline-offset-4"
          to={register ? '/ingresar' : '/registro'}
        >
          {register ? 'Ya tengo cuenta. Iniciar sesión' : 'Crear una cuenta'}
        </Link>
      )}
    </>
  );
}

function focusHeading(node: HTMLHeadingElement | null) {
  node?.focus();
}
