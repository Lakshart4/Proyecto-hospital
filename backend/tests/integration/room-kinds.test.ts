// Pruebas de la Fase 1: tipo de espacio (habitación o quirófano) en Habitaciones.
// Verifican el valor por defecto, el filtro, el desglose de contadores y que editar sin `kind`
// conserva el tipo existente.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { occupancyCounters, type RoomLike } from '../../src/domain/rooms';
import { createStaffHarness, type StaffHarness } from '../helpers/staff-harness';

let h: StaffHarness;
let admin: string;

beforeAll(async () => {
  h = await createStaffHarness();
  admin = await h.sid('admin');
});

afterAll(async () => {
  await h.cleanup();
});

async function createRoom(body: Record<string, unknown>) {
  return request(h.app).post('/api/rooms').set('Cookie', admin).send({
    departmentId: h.departments.urgencias,
    capacity: 1,
    ...body,
  });
}

describe('Habitaciones: tipo de espacio', () => {
  it('crea habitaciones como "habitacion" por defecto y permite crear quirófanos', async () => {
    const plain = await createRoom({ number: 8101 });
    expect(plain.status).toBe(201);
    expect(plain.body.data.kind).toBe('habitacion');

    const theater = await createRoom({ number: 8102, kind: 'quirofano' });
    expect(theater.status).toBe(201);
    expect(theater.body.data.kind).toBe('quirofano');

    const invalid = await createRoom({ number: 8103, kind: 'consultorio' });
    expect(invalid.status).toBe(400);
    expect(invalid.body.code).toBe('VALIDATION_ERROR');
  });

  it('filtra por tipo y desglosa los contadores sin mezclar camas con quirófanos', async () => {
    const onlyTheaters = await request(h.app).get('/api/rooms').set('Cookie', admin).query({ kind: 'quirofano' });
    expect(onlyTheaters.status).toBe(200);
    expect(onlyTheaters.body.data.length).toBeGreaterThanOrEqual(1);
    expect(onlyTheaters.body.data.every((room: { kind: string }) => room.kind === 'quirofano')).toBe(true);

    const counters = await request(h.app).get('/api/rooms/counters').set('Cookie', admin);
    expect(counters.status).toBe(200);
    const { total, byKind } = counters.body.data;
    expect(byKind.habitacion.total + byKind.quirofano.total).toBe(total.total);
    expect(byKind.quirofano.total).toBeGreaterThanOrEqual(1);
    expect(total.occupied + total.available).toBe(total.total);
  });

  it('editar sin tipo conserva el tipo actual y permite cambiarlo explícitamente', async () => {
    const created = await createRoom({ number: 8104, kind: 'quirofano', capacity: 2 });
    const id = created.body.data.id as number;

    const withoutKind = await request(h.app)
      .put(`/api/rooms/${id}`)
      .set('Cookie', admin)
      .send({ number: 8104, departmentId: h.departments.urgencias, capacity: 2 });
    expect(withoutKind.status).toBe(200);
    expect(withoutKind.body.data.kind).toBe('quirofano');

    const changed = await request(h.app)
      .put(`/api/rooms/${id}`)
      .set('Cookie', admin)
      .send({ number: 8104, departmentId: h.departments.urgencias, capacity: 2, kind: 'habitacion' });
    expect(changed.status).toBe(200);
    expect(changed.body.data.kind).toBe('habitacion');
  });

  it('las métricas de camas excluyen la ocupación de un quirófano', () => {
    const rooms: RoomLike[] = [
      { id: 1, departmentId: 1, capacity: 1, kind: 'habitacion' },
      { id: 2, departmentId: 1, capacity: 1, kind: 'quirofano' },
    ];
    const counters = occupancyCounters(rooms, [
      { roomId: 2, patientId: 1, departmentId: 1, startedAt: new Date(), endedAt: null, releaseReason: null },
    ]);
    expect(counters.total).toEqual({ occupied: 1, available: 1, total: 2 });
    expect(counters.byKind.habitacion).toEqual({ occupied: 0, available: 1, total: 1 });
    expect(counters.byKind.quirofano).toEqual({ occupied: 1, available: 0, total: 1 });
  });
});
