// Fase 3: trazabilidad de inventario. Verifica salidas, actor, integridad, atomicidad, filtros y RBAC.
import { randomBytes } from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { BCRYPT_TEST_COST, hashPassword } from '../../src/lib/password';
import { createTempDatabase, type TempDatabase } from '../helpers/temp-database';

let database: TempDatabase;
let client: PrismaClient;
let app: Express;
let cookie: string;
let nurseCookie: string;
let supplierId: number;
let departmentId: number;
let adminId: number;
let productId: number;

beforeAll(async () => {
  database = createTempDatabase('hm-inv-trace-');
  client = database.client;
  const department = await client.department.create({ data: { name: 'Inventario Fase 3' } });
  departmentId = department.id;
  const password = randomBytes(12).toString('base64url');
  const passwordHash = await hashPassword(password, BCRYPT_TEST_COST);
  const admin = await client.user.create({
    data: {
      internalId: 'ADM-TRACE', email: 'admin-trace@example.com', passwordHash, role: 'ADMIN', name: 'Ana Responsable',
      position: 'Dirección', specialty: 'General', departmentId, yearsExperience: 4, shift: 'matutino', phone: '5550000001',
    },
  });
  adminId = admin.id;
  const nurse = await client.user.create({
    data: {
      internalId: 'NUR-TRACE', email: 'nurse-trace@example.com', passwordHash, role: 'NURSE', name: 'Enfermería Prueba',
      position: 'Enfermería', specialty: 'General', departmentId, yearsExperience: 3, shift: 'matutino', phone: '5550000002',
    },
  });
  const supplier = await client.supplier.create({ data: { name: 'Proveedor ficticio', contact: 'contacto@example.com' } });
  supplierId = supplier.id;
  app = createApp({ corsOrigin: 'http://localhost:5173', sessionSecret: randomBytes(32).toString('base64url'), db: client, bcryptCost: BCRYPT_TEST_COST, logError: () => undefined });

  const login = async (email: string) => {
    const response = await request(app).post('/api/auth/login').send({ email, password });
    expect(response.status).toBe(200);
    return (response.headers['set-cookie'] as unknown as string[]).find((value) => value.startsWith('sid='))!.split(';')[0]!;
  };
  cookie = await login(admin.email);
  nurseCookie = await login(nurse.email);

  const product = await request(app).post('/api/inventory/products').set('Cookie', cookie).send({
    name: 'Material trazable', category: 'insumo médico', classification: 'material médico', quantity: 10, minStock: 1, supplierId,
  });
  expect(product.status).toBe(201);
  productId = product.body.data.id as number;
}, 60_000);

afterAll(async () => { await database.cleanup(); });

const salida = (overrides: Record<string, unknown> = {}) => ({
  type: 'salida',
  quantity: 1,
  reason: 'Consumo registrado',
  movementType: 'consumo médico',
  ...overrides,
});

describe('Fase 3: trazabilidad de inventario', () => {
  it('salida normal resta stock y registra actor, rol, subtipo, motivo y referencias', async () => {
    const patient = await client.patient.create({
      data: {
        internalId: 'PAC-TRACE', firstName: 'Paciente', lastName: 'Prueba', birthDate: new Date('1990-01-01'),
        sex: 'X', admissionDate: new Date('2026-11-01'), reason: 'Prueba', status: 'activo', departmentId,
        doctorId: adminId, nurseId: adminId,
      },
    });
    const treatment = await client.treatment.create({
      data: { patientId: patient.id, type: 'tratamiento', scheduledAt: new Date('2026-11-28'), description: 'Procedimiento', createdById: adminId },
    });

    const before = (await client.product.findUniqueOrThrow({ where: { id: productId } })).quantity;
    const res = await request(app)
      .post(`/api/inventory/products/${productId}/movements`)
      .set('Cookie', cookie)
      .send(salida({
        quantity: 2,
        movementType: 'uso en tratamiento',
        departmentId,
        patientId: patient.id,
        treatmentId: treatment.id,
        observations: 'Nota opcional',
        // Intento de suplantación: se ignora; el actor sale de la sesión.
        actorName: 'Otro empleado',
        actorRole: 'NURSE',
        userId: 9999,
      }));

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      type: 'salida',
      quantityBefore: before,
      quantityAfter: before - 2,
      movementType: 'uso en tratamiento',
      departmentId,
      patientId: patient.id,
      treatmentId: treatment.id,
      observations: 'Nota opcional',
      actorName: 'Ana Responsable',
      actorRole: 'ADMIN',
      userId: adminId,
    });
    expect((await client.product.findUniqueOrThrow({ where: { id: productId } })).quantity).toBe(before - 2);
  });

  it('rechaza cantidad cero, negativa o superior al stock sin cambiar existencia', async () => {
    const before = (await client.product.findUniqueOrThrow({ where: { id: productId } })).quantity;
    const countBefore = await client.inventoryMovement.count({ where: { productId, type: 'salida' } });
    const cases = [
      { quantity: 0, status: 400 },
      { quantity: -1, status: 400 },
      { quantity: before + 1, status: 409 },
      { quantity: 999999, status: 409 },
    ];
    for (const { quantity, status } of cases) {
      const res = await request(app).post(`/api/inventory/products/${productId}/movements`).set('Cookie', cookie).send(salida({ quantity }));
      expect(res.status, `cantidad ${quantity}`).toBe(status);
      expect((await client.product.findUniqueOrThrow({ where: { id: productId } })).quantity).toBe(before);
    }
    expect(await client.inventoryMovement.count({ where: { productId, type: 'salida' } })).toBe(countBefore);
  });

  it('rechaza salidas sin subtipo o sin motivo', async () => {
    const before = (await client.product.findUniqueOrThrow({ where: { id: productId } })).quantity;
    const noSubtype = await request(app).post(`/api/inventory/products/${productId}/movements`).set('Cookie', cookie).send(salida({ movementType: undefined }));
    expect(noSubtype.status).toBe(400);
    const emptySubtype = await request(app).post(`/api/inventory/products/${productId}/movements`).set('Cookie', cookie).send(salida({ movementType: '' }));
    expect(emptySubtype.status).toBe(400);
    const noReason = await request(app).post(`/api/inventory/products/${productId}/movements`).set('Cookie', cookie).send(salida({ reason: '   ' }));
    expect(noReason.status).toBe(400);
    expect((await client.product.findUniqueOrThrow({ where: { id: productId } })).quantity).toBe(before);
  });

  it('atomicidad: si falla el movimiento el stock no cambia', async () => {
    const before = (await client.product.findUniqueOrThrow({ where: { id: productId } })).quantity;
    const countBefore = await client.inventoryMovement.count({ where: { productId } });
    await client.$executeRawUnsafe('CREATE TRIGGER fail_movement BEFORE INSERT ON "InventoryMovement" BEGIN SELECT RAISE(ABORT, \'movement failed\'); END;');
    const res = await request(app).post(`/api/inventory/products/${productId}/movements`).set('Cookie', cookie).send(salida({ quantity: 1 }));
    await client.$executeRawUnsafe('DROP TRIGGER fail_movement;');

    expect(res.status).toBe(500);
    expect((await client.product.findUniqueOrThrow({ where: { id: productId } })).quantity).toBe(before);
    expect(await client.inventoryMovement.count({ where: { productId } })).toBe(countBefore);
  });

  it('atomicidad: si falla el stock no queda movimiento parcial', async () => {
    const before = (await client.product.findUniqueOrThrow({ where: { id: productId } })).quantity;
    const countBefore = await client.inventoryMovement.count({ where: { productId } });
    await client.$executeRawUnsafe(`CREATE TRIGGER fail_stock BEFORE UPDATE ON "Product" WHEN NEW."quantity" != OLD."quantity" BEGIN SELECT RAISE(ABORT, 'stock failed'); END;`);
    const res = await request(app).post(`/api/inventory/products/${productId}/movements`).set('Cookie', cookie).send(salida({ quantity: 1 }));
    await client.$executeRawUnsafe('DROP TRIGGER fail_stock;');

    expect(res.status).toBe(500);
    expect((await client.product.findUniqueOrThrow({ where: { id: productId } })).quantity).toBe(before);
    expect(await client.inventoryMovement.count({ where: { productId } })).toBe(countBefore);
  });

  it('filtros del historial: producto, empleado, rol, fecha, tipo, subtipo y departamento', async () => {
    const created = await request(app).post(`/api/inventory/products/${productId}/movements`).set('Cookie', cookie).send(salida({ movementType: 'limpieza', departmentId, quantity: 1, reason: 'Filtrable' }));
    expect(created.status).toBe(201);
    const id = created.body.data.id as number;

    const checks: Array<[string, Record<string, string>]> = [
      ['productId', { productId: String(productId) }],
      ['userId', { userId: String(adminId) }],
      ['actorName', { actorName: 'Ana Responsable' }],
      ['actorRole', { actorRole: 'ADMIN' }],
      ['type', { type: 'salida' }],
      ['movementType', { movementType: 'limpieza' }],
      ['departmentId', { departmentId: String(departmentId) }],
      ['from', { from: '2020-01-01', to: '2099-01-01' }],
    ];
    for (const [label, query] of checks) {
      const res = await request(app).get('/api/inventory/movements').set('Cookie', cookie).query(query);
      expect(res.status, label).toBe(200);
      expect(res.body.data.some((m: { id: number }) => m.id === id), label).toBe(true);
    }
  });

  it('RBAC: historial exclusivo de ADMIN; salida respeta permisos de cada rol', async () => {
    const history = await request(app).get('/api/inventory/movements').set('Cookie', nurseCookie);
    expect(history.status).toBe(403);

    // No se amplía ni se reduce el permiso existente de salida; no se expone historial.
    const move = await request(app).post(`/api/inventory/products/${productId}/movements`).set('Cookie', nurseCookie).send(salida({ quantity: 1, movementType: 'enfermería' }));
    expect([201, 403]).toContain(move.status);
    if (move.status === 201) expect(move.body.data.actorRole).toBe('NURSE');

    const nurseHistory = await request(app).get(`/api/inventory/products/${productId}/movements`).set('Cookie', nurseCookie);
    expect(nurseHistory.status).toBe(403);
  });

  it('no permite modificar ni borrar movimientos históricos por operaciones normales', async () => {
    const list = await request(app).get('/api/inventory/movements').set('Cookie', cookie);
    const id = list.body.data[0].id as number;
    expect((await request(app).put(`/api/inventory/movements/${id}`).set('Cookie', cookie).send({ reason: 'x' })).status).toBe(405);
    expect((await request(app).delete(`/api/inventory/movements/${id}`).set('Cookie', cookie)).status).toBe(405);
  });

  it('compatibilidad: movimientos históricos sin campos nuevos se conservan con null', async () => {
    const historical = await client.inventoryMovement.create({
      data: { productId, type: 'entrada', quantityBefore: 0, quantityAfter: 1, reason: 'Histórico', userId: adminId, createdAt: new Date('2020-01-01T00:00:00Z') },
    });
    const res = await request(app).get('/api/inventory/movements').set('Cookie', cookie).query({ productId: String(productId) });
    expect(res.status).toBe(200);
    const found = (res.body.data as Array<{ id: number; movementType: string | null; actorName: string | null }>).find((m) => m.id === historical.id)!;
    expect(found.movementType).toBeNull();
    expect(found.actorName).toBeNull();
  });
});
