import { BedDouble, CheckCircle2, Scissors, XCircle } from 'lucide-react';
import { ProgressBar } from '../../../shared/components/ProgressBar';
import { StatCard } from '../../../shared/components/StatCard';
import { ROOM_KIND_PLURALS } from '../labels';
import type { RoomCounters, RoomKind } from '../types';

function KindSummary({ kind, counters }: { kind: RoomKind; counters: RoomCounters['byKind'][RoomKind] }) {
  const Icon = kind === 'quirofano' ? Scissors : BedDouble;
  return (
    <div className="rounded-md bg-active p-3">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
        <h3 className="text-sm font-semibold text-heading">{ROOM_KIND_PLURALS[kind]}</h3>
      </div>
      <p className="mt-1 text-sm text-ink">
        {counters.total} en total · {counters.available} disponibles · {counters.occupied} ocupados
      </p>
    </div>
  );
}

export function RoomCountersPanel({ counters }: { counters: RoomCounters }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3" aria-live="polite">
        <StatCard label="Espacios totales" value={counters.total.total} icon={BedDouble} />
        <StatCard label="Espacios disponibles" value={counters.total.available} icon={CheckCircle2} />
        <StatCard label="Espacios ocupados" value={counters.total.occupied} icon={XCircle} />
      </div>
      <section className="medical-card rounded-lg border border-border bg-page p-4 sm:p-5" aria-labelledby="kind-counters-title">
        <h2 id="kind-counters-title" className="mb-4 text-base font-semibold text-heading">Desglose por tipo de espacio</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <KindSummary kind="habitacion" counters={counters.byKind.habitacion} />
          <KindSummary kind="quirofano" counters={counters.byKind.quirofano} />
        </div>
        <p className="mt-3 text-xs text-muted">Las métricas de camas usan solo las habitaciones; los quirófanos se contabilizan aparte.</p>
      </section>
      {counters.byDepartment.length > 0 && (
        <section className="medical-card rounded-lg border border-border bg-page p-4 sm:p-5" aria-labelledby="department-counters-title">
          <h2 id="department-counters-title" className="mb-4 text-base font-semibold text-heading">Ocupación por departamento (todos los espacios)</h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {counters.byDepartment.map((department) => (
              <div key={department.departmentId} className="rounded-md bg-active p-3">
                <ProgressBar
                  label={`${department.departmentName}: ${department.occupied} ocupados, ${department.available} disponibles de ${department.total}`}
                  value={department.total === 0 ? 0 : (department.occupied / department.total) * 100}
                />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
