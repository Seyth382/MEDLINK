import type { Profile } from '@/features/profile/api';

export function profileFixture(): Profile {
  const meta = {
    version: 0,
    operation_id: null,
    updated_at: null,
    source: null,
  } as const;
  return {
    initialized: false,
    offered_at: '2026-11-02T12:00:00Z',
    offer_operation_id: 'existing-offer',
    journey: {
      status: 'pending',
      last_saved_step: '',
      version: 0,
      operation_id: null,
      action: '',
    },
    profession: { data: { profession: '' }, ...meta },
    avatar: { data: { avatar: 'default' }, ...meta },
    steps: {
      name: { ...meta, data: { display_name: '' } },
      birth: { ...meta, data: { birth_date: null } },
      allergies: { ...meta, data: { state: 'unanswered', entries: [] } },
      conditions: { ...meta, data: { state: 'unanswered', entries: [] } },
      treatments: {
        ...meta,
        data: {
          medications: { state: 'unanswered', entries: [] },
          therapies: { state: 'unanswered', entries: [] },
        },
      },
      blood: { ...meta, data: { state: 'unanswered', value: '' } },
    },
  };
}
