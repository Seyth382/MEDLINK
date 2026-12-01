import { useState } from 'react';
import type { HistoryAccess } from '@/features/history/useTreatments';
import type { AppointmentCommand } from './api';

export function usePendingAppointment(session: HistoryAccess['session']) {
  const [pending, setPending] = useState<{
    owner: number;
    command: AppointmentCommand;
  } | null>(null);
  const owner = session.kind === 'account' ? session.account.id : null;
  if (
    pending &&
    (session.kind === 'guest' || (owner !== null && pending.owner !== owner))
  )
    setPending(null);

  return {
    command:
      owner !== null && pending?.owner === owner ? pending.command : null,
    begin(command: AppointmentCommand) {
      if (owner !== null) setPending({ owner, command });
    },
    finish(command: AppointmentCommand) {
      setPending((current) =>
        current?.command === command && current.owner === owner
          ? null
          : current,
      );
    },
  };
}

export type PendingAppointment = ReturnType<typeof usePendingAppointment>;
