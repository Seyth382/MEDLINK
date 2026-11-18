import type { Avatar } from './api';

/** Dibujos locales de presentación; la elección no representa una acreditación. */
export function ProfileAvatar({
  avatar,
  size = 36,
}: {
  avatar: Avatar;
  size?: number;
}) {
  if (avatar === 'default')
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        data-avatar={avatar}
      >
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
      </svg>
    );
  const woman = avatar === 'woman' || avatar === 'doctor_woman';
  const doctor = avatar === 'doctor_man' || avatar === 'doctor_woman';
  const hair = woman ? '#554055' : '#31445b';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      data-avatar={avatar}
    >
      <circle
        cx="24"
        cy="24"
        r="24"
        fill={doctor ? '#e1f1ee' : woman ? '#f4e8f1' : '#e3ecfa'}
      />
      {woman && (
        <path d="M12 20C12 8 17 5 24 5s12 4 12 15v15H12Z" fill={hair} />
      )}
      <path
        d="M6 46v-5c0-8 8-12 18-12s18 4 18 12v5"
        fill={doctor ? '#f8fbff' : woman ? '#8a65ac' : '#5482bb'}
      />
      <path d="M19 26h10v7c-3 4-7 4-10 0Z" fill="#e7ad8d" />
      <ellipse cx="24" cy="19" rx="10" ry="12" fill="#f4c5a5" />
      {woman ? (
        <path
          d="M14 20V16c0-8 5-11 10-11 8 0 12 5 12 13-5-1-9-4-11-8-2 5-6 8-11 10Z"
          fill={hair}
        />
      ) : (
        <path
          d="M14 19v-5C14 7 20 5 25 6c8-2 11 6 9 13l-3-5c-5 2-9 0-11-2Z"
          fill={hair}
        />
      )}
      <path
        d="M19 20h.1M29 20h.1"
        stroke="#493d3f"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M21 25c2 2 4 2 6 0"
        stroke="#b46f60"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {doctor && (
        <>
          <path d="m19 31 5 6 5-6v15H19Z" fill="#5c9caa" />
          <path d="m17 31 7 6-6 4-4-8m17-2-7 6 6 4 4-8" fill="#e0e8f1" />
          <path
            d="M16 33v5a4 4 0 0 0 8 0v-1m8-4v8"
            stroke="#335d72"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle cx="32" cy="42" r="2.4" fill="#335d72" />
          <circle cx="32" cy="42" r="1" fill="#cce6ec" />
        </>
      )}
    </svg>
  );
}
