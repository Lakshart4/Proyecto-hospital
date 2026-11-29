import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Patient } from '../types';
import { PATIENT_STATUS_DETAIL_LABELS, PATIENT_STATUS_LABELS } from '../utils';
import { DEATH_RECORD_DISCLAIMER, DeathRecord } from './DeathRecord';

function makePatient(overrides: Partial<Patient> = {}): Patient {
  return {
    id: 1,
    internalId: 'PAC-001',
    firstName: 'Paciente',
    lastName: 'de Prueba',
    birthDate: '1980-05-10T00:00:00.000Z',
    sex: 'F',
    phone: null,
    admissionDate: '2026-11-01T00:00:00.000Z',
    reason: 'Motivo de hospitalización registrado',
    status: 'fallecido',
    deceasedAt: '2026-11-20T15:30:00.000Z',
    departmentId: 1,
    department: { id: 1, name: 'Medicina Interna' },
    doctorId: 2,
    doctor: { id: 2, name: 'Dra. Responsable', internalId: 'EMP-001' },
    nurseId: 3,
    nurse: { id: 3, name: 'Enf. Responsable', internalId: 'EMP-002' },
    medicalObservation: '',
    medicalObservationAt: null,
    medicalObservationById: null,
    medicalObservationBy: null,
    nursingObservation: '',
    nursingObservationAt: null,
    nursingObservationById: null,
    nursingObservationBy: null,
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-20T15:30:00.000Z',
    ...overrides,
  };
}

describe('Etiquetas de baja', () => {
  it('muestra "Baja" en listados y distingue la baja administrativa de la defunción en la ficha', () => {
    expect(PATIENT_STATUS_LABELS.fallecido).toBe('Baja');
    expect(PATIENT_STATUS_DETAIL_LABELS.fallecido).toBe('Baja por defunción');
    expect(PATIENT_STATUS_DETAIL_LABELS['dado de alta']).toBe('Baja administrativa');
  });
});

describe('DeathRecord', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.classList.remove('print-death-record');
  });

  it('no se muestra para pacientes activos ni dados de alta', () => {
    const { container, rerender } = render(<DeathRecord patient={makePatient({ status: 'activo', deceasedAt: null })} />);
    expect(container).toBeEmptyDOMElement();

    rerender(<DeathRecord patient={makePatient({ status: 'dado de alta', deceasedAt: null })} />);
    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByRole('heading', { name: 'Acta de defunción' })).not.toBeInTheDocument();
  });

  it('muestra los datos reales y marca como "No registrado" lo que no existe', () => {
    render(<DeathRecord patient={makePatient()} />);

    expect(screen.getByRole('heading', { name: 'Acta de defunción' })).toBeInTheDocument();
    expect(screen.getAllByText(DEATH_RECORD_DISCLAIMER).length).toBeGreaterThan(0);
    expect(screen.getByText('Paciente de Prueba')).toBeInTheDocument();
    expect(screen.getByText('PAC-001')).toBeInTheDocument();
    expect(screen.getByText('Motivo de hospitalización registrado')).toBeInTheDocument();
    expect(screen.getAllByText('No registrado').length).toBeGreaterThanOrEqual(3);
  });

  it('imprime solo el acta y limpia el modo de impresión al terminar', () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    render(<DeathRecord patient={makePatient()} />);

    fireEvent.click(screen.getByRole('button', { name: /Imprimir acta/ }));
    expect(print).toHaveBeenCalledTimes(1);
    expect(document.body).toHaveClass('print-death-record');

    fireEvent(window, new Event('afterprint'));
    expect(document.body).not.toHaveClass('print-death-record');
  });
});
