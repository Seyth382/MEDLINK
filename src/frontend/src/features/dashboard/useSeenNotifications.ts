import { useCallback, useState } from 'react';
import type { useAccess } from '@/features/auth/useAccess';

export type SeenNotifications = {
  keys: ReadonlySet<string>;
  mark: (keys: readonly string[]) => void;
};

const empty: ReadonlySet<string> = new Set();

export function useSeenNotifications(
  session: ReturnType<typeof useAccess>['session'],
): SeenNotifications {
  const [seen, setSeen] = useState<{
    owner: number;
    keys: ReadonlySet<string>;
  } | null>(null);
  const owner = session.kind === 'account' ? session.account.id : null;
  if (
    seen &&
    (session.kind === 'guest' || (owner !== null && owner !== seen.owner))
  )
    setSeen(null);

  const mark = useCallback(
    (keys: readonly string[]) => {
      if (owner === null || keys.length === 0) return;
      setSeen((current) => {
        const previous = current?.owner === owner ? current.keys : empty;
        if (keys.every((key) => previous.has(key))) return current;
        return { owner, keys: new Set([...previous, ...keys]) };
      });
    },
    [owner],
  );

  return { keys: seen?.owner === owner ? seen.keys : empty, mark };
}
