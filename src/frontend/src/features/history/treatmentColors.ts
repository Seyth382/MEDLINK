export const treatmentColors = [
  'neutral',
  'blue',
  'green',
  'yellow',
  'coral',
  'violet',
] as const;

export type TreatmentColor = (typeof treatmentColors)[number];

export const treatmentColorLabels: Record<TreatmentColor, string> = {
  neutral: 'Neutro',
  blue: 'Azul',
  green: 'Verde',
  yellow: 'Amarillo',
  coral: 'Coral',
  violet: 'Violeta',
};
