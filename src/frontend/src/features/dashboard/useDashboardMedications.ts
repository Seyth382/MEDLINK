import {
  readMedicationSummary,
  type MedicationSummary,
} from '@/features/medications/api';
import {
  useDashboardSummary,
  type DashboardSummary,
} from './useDashboardSummary';

export type MedicationSummaryState = DashboardSummary<MedicationSummary>;

export function useDashboardMedications(revalidateSession: () => void) {
  return useDashboardSummary(readMedicationSummary, revalidateSession);
}
