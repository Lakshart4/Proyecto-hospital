import type { RoomKind } from './types';

/** Etiquetas visibles del tipo de espacio; se usan en tarjetas, filtros y formularios. */
export const ROOM_KIND_LABELS: Readonly<Record<RoomKind, string>> = {
  habitacion: 'Habitación',
  quirofano: 'Quirófano',
};

export const ROOM_KIND_PLURALS: Readonly<Record<RoomKind, string>> = {
  habitacion: 'Habitaciones',
  quirofano: 'Quirófanos',
};
