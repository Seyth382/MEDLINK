import type { CalendarDay, DailyIntake, DailyMedication } from './api';
import { offsetLabel } from './dates';

const stateLabels = {
  scheduled: 'Programado',
  unrecorded: 'Sin registrar',
  taken: 'Tomado',
};
const recordingFormat = new Intl.DateTimeFormat('es-CL', {
  dateStyle: 'short',
  timeStyle: 'medium',
});

function intakeLabel(intakes: DailyIntake[], intake: DailyIntake) {
  const hour = intake.local_time ?? 'Sin hora';
  const repeated =
    intake.utc_offset_seconds !== null &&
    intakes.some(
      (other) => other !== intake && other.local_time === intake.local_time,
    );
  return repeated
    ? hour + ' (' + offsetLabel(intake.utc_offset_seconds!) + ')'
    : hour;
}

function archivedLabels(records: DailyMedication[]) {
  const labels = new Map<string, string>();
  const groups = new Map<string, { key: string; utc: string }[]>();
  for (const item of records) {
    if (!item.archived) continue;
    for (const intake of item.intakes) {
      if (intake.recorded_at === null) continue;
      const date = recordingFormat.format(new Date(intake.recorded_at));
      const key = item.period_id + '/' + intake.occurrence_key;
      const groupKey = JSON.stringify([
        item.name,
        item.treatment_name,
        intakeLabel(item.intakes, intake),
        date,
      ]);
      const group = groups.get(groupKey) ?? [];
      const [second, fraction = ''] = intake.recorded_at
        .slice(0, -1)
        .split('.');
      group.push({ key, utc: second + fraction.padEnd(6, '0') });
      groups.set(groupKey, group);
      labels.set(key, date);
    }
  }
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    group
      .sort((a, b) => a.utc.localeCompare(b.utc) || a.key.localeCompare(b.key))
      .forEach(({ key }, index) =>
        labels.set(key, labels.get(key) + ', registro ' + (index + 1)),
      );
  }
  return labels;
}

export function CalendarDayEntries({
  record,
  disabled,
  onEdit,
  onSchedule,
  onIntake,
}: {
  record: CalendarDay;
  disabled: boolean;
  onEdit: (item: DailyMedication) => void;
  onSchedule: (item: DailyMedication) => void;
  onIntake: (item: DailyMedication, intake: DailyIntake) => void;
}) {
  const labels = archivedLabels(record.medications);
  if (!record.appointments.length && !record.medications.length)
    return <p>No tienes entradas para este día.</p>;
  return (
    <>
      <h3>Consultas</h3>
      {record.appointments.length > 0 ? (
        <ul className="calendar-entries" role="list">
          {record.appointments.map((item) => (
            <li key={item.id}>
              <strong>{item.title}</strong>
              <p>
                {item.local_time ?? 'Sin hora'} · {item.time_zone}
              </p>
              {item.is_past && (
                <span className="calendar-tag">Anotación pasada</span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p>No hay consultas anotadas.</p>
      )}
      <h3>Medicamentos</h3>
      {record.medications.length > 0 ? (
        <ul className="calendar-entries" role="list">
          {record.medications.map((item) => {
            const context = item.treatment_name
              ? item.name + ', ' + item.treatment_name
              : item.name;
            return (
              <li key={item.period_id}>
                <strong>{item.name}</strong>
                {item.treatment_name && <p>{item.treatment_name}</p>}
                {item.time_zone && (
                  <p className="calendar-zone">{item.time_zone}</p>
                )}
                {item.archived && <p>Ficha eliminada</p>}
                {item.intakes.length === 0 ? (
                  <p>No hay tomas programadas para este día.</p>
                ) : (
                  <ul className="calendar-intakes" role="list">
                    {item.intakes.map((intake) => {
                      const action =
                        intake.status === 'taken'
                          ? 'Quitar marca'
                          : 'Marcar como tomado';
                      const label = intakeLabel(item.intakes, intake);
                      const marker = labels.get(
                        item.period_id + '/' + intake.occurrence_key,
                      );
                      return (
                        <li key={intake.occurrence_key}>
                          <div className="calendar-entry-heading">
                            <strong>{label}</strong>
                            <span
                              className="calendar-tag"
                              data-state={intake.status}
                            >
                              {stateLabels[intake.status]}
                            </span>
                          </div>
                          {marker && <p>Registrado el {marker}</p>}
                          {intake.status !== 'scheduled' && (
                            <div className="calendar-actions">
                              <button
                                type="button"
                                disabled={disabled}
                                aria-label={
                                  action +
                                  ': ' +
                                  context +
                                  ', ' +
                                  label +
                                  (marker ? ', registrado el ' + marker : '')
                                }
                                onClick={() => onIntake(item, intake)}
                              >
                                {action}
                              </button>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
                {!item.archived && (
                  <div className="calendar-actions">
                    <button
                      type="button"
                      disabled={disabled}
                      aria-label={'Editar periodo de ' + context}
                      onClick={() => onEdit(item)}
                    >
                      Editar periodo
                    </button>
                    {(!item.end_date || item.today <= item.end_date) && (
                      <button
                        type="button"
                        disabled={disabled}
                        aria-label={'Cambiar horario de ' + context}
                        onClick={() => onSchedule(item)}
                      >
                        Cambiar horario
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p>No hay medicamentos para este día.</p>
      )}
    </>
  );
}
