import { useState, type FormEvent } from 'react';
import { Button } from '../../../shared/components/Button';
import { ErrorBanner } from '../../../shared/components/ErrorBanner';
import { FormField, INPUT_CLASSES } from '../../../shared/components/FormField';
import { Modal } from '../../../shared/components/Modal';
import { mapApiError, validateForm, type FieldErrors } from '../../../shared/lib/validation';
import { MOVEMENT_SUBTYPES, MOVEMENT_TYPES, movementFormSchema, type MovementFormValues } from '../schemas';
import type { MovementPayload, MovementSubtype, MovementType, Product } from '../types';

const MOVEMENT_FIELDS = [
  'type',
  'quantity',
  'reason',
  'movementType',
  'departmentId',
  'patientId',
  'treatmentId',
  'observations',
] as const;
type MovementField = (typeof MOVEMENT_FIELDS)[number];

export interface MovementDialogProps {
  product: Product;
  onClose: () => void;
  onSubmit: (payload: MovementPayload) => Promise<void>;
  onSaved: () => void;
}

const optionalId = (value: string | undefined): number | undefined => {
  const trimmed = (value ?? '').trim();
  return trimmed === '' ? undefined : Number(trimmed);
};

export function MovementDialog({ product, onClose, onSubmit, onSaved }: MovementDialogProps) {
  const [values, setValues] = useState<MovementFormValues>({
    type: 'entrada',
    quantity: '1',
    reason: '',
    movementType: '',
    departmentId: '',
    patientId: '',
    treatmentId: '',
    observations: '',
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<MovementField>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (field: MovementField, value: string) => {
    setValues((previous) => ({ ...previous, [field]: value }));
    setFieldErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    // Producto obligatorio: se opera siempre sobre `product`. La cantidad positiva, subtipo y motivo se validan.
    const checked = validateForm(movementFormSchema, values);
    if (!checked.ok) {
      setFieldErrors(checked.fieldErrors);
      setFormError(null);
      return;
    }
    const quantity = Number(checked.data.quantity.trim());
    if (checked.data.type === 'salida' && quantity > product.quantity) {
      setFieldErrors({ quantity: `La salida no puede superar la existencia de ${product.quantity}.` });
      return;
    }
    if (checked.data.type === 'entrada' && product.quantity + quantity > 999999) {
      setFieldErrors({ quantity: 'La cantidad resultante no puede superar 999,999.' });
      return;
    }
    setSubmitting(true);
    setFieldErrors({});
    setFormError(null);
    try {
      // El responsable se toma de la sesión en el backend; nunca se envía ni se suplanta un empleado.
      await onSubmit({
        type: checked.data.type,
        quantity,
        reason: checked.data.reason.trim(),
        movementType: checked.data.movementType ? (checked.data.movementType as MovementSubtype) : undefined,
        departmentId: optionalId(checked.data.departmentId),
        patientId: optionalId(checked.data.patientId),
        treatmentId: optionalId(checked.data.treatmentId),
        observations: checked.data.observations && checked.data.observations.trim() !== '' ? checked.data.observations.trim() : undefined,
      });
      onSaved();
    } catch (error) {
      const mapped = mapApiError(error, MOVEMENT_FIELDS);
      setFieldErrors(mapped.fieldErrors);
      setFormError(mapped.formError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open title={`Registrar movimiento · ${product.name}`} onClose={() => !submitting && onClose()}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <p className="rounded-md bg-active px-3 py-2 text-sm">Producto: <strong>{product.name}</strong> · Existencia actual: <strong>{product.quantity.toLocaleString('es-MX')}</strong></p>
        {formError && <ErrorBanner message={formError} onDismiss={() => setFormError(null)} />}

        <FormField id="movement-type" label="Tipo de movimiento" error={fieldErrors.type} required>
          <select value={values.type} disabled={submitting} onChange={(event) => set('type', event.target.value as MovementType)} className={INPUT_CLASSES}>
            {MOVEMENT_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
          </select>
        </FormField>

        <FormField id="movement-subtype" label="Subtipo" error={fieldErrors.movementType} hint="Uso en tratamiento, consumo médico, enfermería, limpieza, caducado, daño/pérdida, transferencia, ajuste u otro." required={values.type === 'salida'}>
          <select value={values.movementType ?? ''} disabled={submitting} onChange={(event) => set('movementType', event.target.value)} className={INPUT_CLASSES}>
            <option value="">{values.type === 'salida' ? 'Selecciona un subtipo' : 'Sin subtipo'}</option>
            {MOVEMENT_SUBTYPES.map((subtype) => <option key={subtype} value={subtype}>{subtype}</option>)}
          </select>
        </FormField>

        <FormField
          id="movement-quantity"
          label={values.type === 'ajuste' ? 'Nueva cantidad' : 'Cantidad'}
          error={fieldErrors.quantity}
          hint={values.type === 'ajuste' ? 'En un ajuste, indica la existencia final.' : 'Indica cuántas unidades entran o salen.'}
          required
        >
          <input type="number" min={values.type === 'ajuste' ? 0 : 1} max={999999} step={1} value={values.quantity} disabled={submitting} onChange={(event) => set('quantity', event.target.value)} className={INPUT_CLASSES} />
        </FormField>

        <FormField id="movement-reason" label="Motivo" error={fieldErrors.reason} required>
          <textarea rows={3} maxLength={200} value={values.reason} disabled={submitting} onChange={(event) => set('reason', event.target.value)} className={INPUT_CLASSES} />
        </FormField>

        <FormField id="movement-department" label="Departamento (opcional)" error={fieldErrors.departmentId}>
          <input inputMode="numeric" value={values.departmentId ?? ''} disabled={submitting} onChange={(event) => set('departmentId', event.target.value.replace(/\D/g, ''))} className={INPUT_CLASSES} placeholder="ID de departamento" />
        </FormField>

        <FormField id="movement-patient" label="Paciente (opcional)" error={fieldErrors.patientId}>
          <input inputMode="numeric" value={values.patientId ?? ''} disabled={submitting} onChange={(event) => set('patientId', event.target.value.replace(/\D/g, ''))} className={INPUT_CLASSES} placeholder="ID de paciente" />
        </FormField>

        <FormField id="movement-treatment" label="Tratamiento (opcional)" error={fieldErrors.treatmentId}>
          <input inputMode="numeric" value={values.treatmentId ?? ''} disabled={submitting} onChange={(event) => set('treatmentId', event.target.value.replace(/\D/g, ''))} className={INPUT_CLASSES} placeholder="ID de tratamiento" />
        </FormField>

        <FormField id="movement-observations" label="Observaciones (opcional)" error={fieldErrors.observations}>
          <textarea rows={2} maxLength={500} value={values.observations ?? ''} disabled={submitting} onChange={(event) => set('observations', event.target.value)} className={INPUT_CLASSES} />
        </FormField>

        <div className="flex justify-end gap-2">
          <Button variant="secondary" disabled={submitting} onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={submitting}>Registrar movimiento</Button>
        </div>
      </form>
    </Modal>
  );
}
