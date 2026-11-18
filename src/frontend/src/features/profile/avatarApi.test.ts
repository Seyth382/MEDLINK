import { afterEach, expect, it, vi } from 'vitest';
import { profileFixture } from '@/test/profileFixture';
import { readProfile, writeProfile } from './api';

afterEach(() => vi.unstubAllGlobals());

it.each(['read', 'avatar', 'profession', 'offer'])(
  '%s rechaza un bloque de avatar ausente o inválido sin convertirlo en neutro',
  async (route) => {
    for (const avatar of [
      undefined,
      null,
      { data: { avatar: 'invalid' } },
      { ...profileFixture().avatar, data: { avatar: true } },
    ]) {
      const profile = { ...profileFixture(), avatar };
      vi.stubGlobal(
        'fetch',
        vi.fn(
          async () =>
            new Response(
              JSON.stringify(
                route === 'offer' ? { granted: true, profile } : profile,
              ),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
        ),
      );
      await expect(
        route === 'read'
          ? readProfile()
          : writeProfile(route, {}, 'csrf-ficticio'),
      ).rejects.toMatchObject({ code: 'invalid_response' });
    }
  },
);
