import { Printer } from 'lucide-react';
import { useEffect } from 'react';
import { Button } from '../../../shared/components/Button';
import { formatDate, formatDateTime } from '../../../shared/lib/formatters';
import type { Patient, PatientSex } from '../types';
import { patientFullName } from '../utils';

export const DEATH_RECORD_DISCLAIMER =
  'Documento informativo generado por el sistema. No constituye un acta oficial de defunción.';

const NOT_RECORDED = 'No registrado';

/** Dato real disponible o "No registrado" si no existe; nunca inventa valores. */
function recorded(value: string | null | undefined): string {
  return value && value.trim() !== '' ? value.trim() : NOT_RECORDED;
}

const SEX_LABELS: Readonly<Record<PatientSex, string>> = {
  F: 'Femenino',
  M: 'Masculino',
  X: 'Otro / no especificado',
};

function DataRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-sm text-ink">{value}</dd>
    </div>
  );
}

/**
 * Acta de defunción informativa del expediente. Solo se muestra para pacientes con estado interno
 * "fallecido". Usa exclusivamente los datos reales disponibles y marca como "No registrado" lo ausente;
 * no genera firmas, sellos ni números oficiales.
 */
export function DeathRecord({ patient }: { patient: Patient }) {
  useEffect(() => {
    const clearPrintMode = () => document.body.classList.remove('print-death-record');
    window.addEventListener('afterprint', clearPrintMode);
    return () => {
      window.removeEventListener('afterprint', clearPrintMode);
      clearPrintMode();
    };
  }, []);

  if (patient.status !== 'fallecido') return null;

  const print = () => {
    document.body.classList.add('print-death-record');
    window.print();
  };

  return (
    <section id="death-record" aria-labelledby="death-record-title" className="rounded-lg border border-border bg-page p-4 sm:p-8">
      <header className="border-b border-border pb-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">HospitalManager · Expediente clínico</p>
        <h2 id="death-record-title" className="mt-1 text-xl font-semibold text-heading">Acta de defunción</h2>
      </header>

      <p className="mt-4 rounded-md bg-status-warning-bg p-3 text-sm font-medium text-status-warning-fg">
        {DEATH_RECORD_DISCLAIMER}
      </p>

      <dl className="mt-6 grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
        <DataRow label="Nombre completo" value={recorded(patientFullName(patient))} />
        <DataRow label="Identificador interno del expediente" value={recorded(patient.internalId)} />
        <DataRow label="Fecha de nacimiento" value={patient.birthDate ? recorded(formatDate(patient.birthDate)) : NOT_RECORDED} />
        <DataRow label="Sexo" value={recorded(SEX_LABELS[patient.sex])} />
        <DataRow label="Departamento" value={recorded(patient.department.name)} />
        <DataRow label="Fecha de ingreso" value={patient.admissionDate ? recorded(formatDate(patient.admissionDate)) : NOT_RECORDED} />
        <DataRow label="Médico responsable" value={recorded(patient.doctor.name)} />
        <DataRow label="Enfermero responsable" value={recorded(patient.nurse.name)} />
        <DataRow
          label="Fecha y hora de defunción"
          value={patient.deceasedAt ? recorded(formatDateTime(patient.deceasedAt)) : NOT_RECORDED}
        />
        <DataRow label="Causa de defunción" value={NOT_RECORDED} />
        <DataRow label="Lugar de defunción" value={NOT_RECORDED} />
        <DataRow label="Firmas y sello" value={NOT_RECORDED} />
        <div className="md:col-span-2">
          <DataRow label="Motivo general de hospitalización" value={recorded(patient.reason)} />
        </div>
      </dl>

      <div className="mt-6 flex justify-end no-print">
        <Button onClick={print}>
          <Printer className="h-4 w-4" aria-hidden="true" />
          Imprimir acta
        </Button>
      </div>
    </section>
  );
}
