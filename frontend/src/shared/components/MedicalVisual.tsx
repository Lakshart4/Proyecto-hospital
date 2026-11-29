import { useId } from 'react';

export type MedicalVisualKind =
  | 'dashboard'
  | 'cardiology'
  | 'emergency'
  | 'rooms-bed'
  | 'rooms-theater'
  | 'inventory'
  | 'equipment';

export interface MedicalVisualProps {
  kind: MedicalVisualKind;
  /** Nombre accesible. Si se omite, la ilustración es decorativa. */
  label?: string;
  className?: string;
}

/**
 * Ilustración médica local SVG. No representa datos reales ni cifras; siempre es decorativa
 * o con nombre accesible explícito. No depende de recursos externos ni de APIs pagadas.
 */
export function MedicalVisual({ kind, label, className = '' }: MedicalVisualProps) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const a11y = label ? { role: 'img' as const, 'aria-label': label } : { 'aria-hidden': true as const };

  return (
    <svg
      viewBox="0 0 240 160"
      className={`medical-visual medical-visual-${kind} ${className}`}
      focusable="false"
      {...a11y}
    >
      <defs>
        <linearGradient id={`${id}-holo`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.85" />
          <stop offset="45%" stopColor="#a5b4fc" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#5eead4" stopOpacity="0.85" />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* rejilla holográfica */}
      <path
        className="medical-grid"
        d="M18 28h204M18 60h204M18 92h204M18 124h204M36 12v136M84 12v136M132 12v136M180 12v136"
        fill="none"
        stroke="url(#${id}-holo)"
        strokeOpacity="0.22"
        strokeWidth="1"
      />
      <circle cx="120" cy="80" r="72" fill={`url(#${id}-glow)`} />

      {kind === 'cardiology' && <CardiologyArt gradient={`url(#${id}-holo)`} />}
      {kind === 'emergency' && <EmergencyArt gradient={`url(#${id}-holo)`} />}
      {kind === 'rooms-bed' && <BedArt gradient={`url(#${id}-holo)`} />}
      {kind === 'rooms-theater' && <TheaterArt gradient={`url(#${id}-holo)`} />}
      {kind === 'inventory' && <InventoryArt gradient={`url(#${id}-holo)`} />}
      {kind === 'equipment' && <EquipmentArt gradient={`url(#${id}-holo)`} />}
      {kind === 'dashboard' && <DashboardArt gradient={`url(#${id}-holo)`} />}
    </svg>
  );
}

function CardiologyArt({ gradient }: { gradient: string }) {
  return (
    <g>
      <path
        className="heart-beat"
        d="M120 126 C92 108 58 92 58 62 C58 44 71 31 87 31 C101 31 112 40 120 52 C128 40 139 31 153 31 C169 31 182 44 182 62 C182 92 148 108 120 126 Z"
        fill={gradient}
        fillOpacity="0.22"
        stroke={gradient}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* contorno anatómico sutil */}
      <path
        d="M120 116 C104 103 82 91 82 69 C82 57 90 49 99 49 C108 49 116 55 120 62 C124 55 132 49 141 49 C150 49 158 57 158 69 C158 91 136 103 120 116 Z"
        fill="none"
        stroke={gradient}
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />
      {/* ECG */}
      <polyline
        className="ecg-pulse"
        points="14,98 46,98 56,88 66,110 78,52 92,122 106,98 226,98"
        fill="none"
        stroke={gradient}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle className="ecg-dot" cx="226" cy="98" r="3.2" fill={gradient} />
    </g>
  );
}

function EmergencyArt({ gradient }: { gradient: string }) {
  return (
    <g>
      <polyline
        className="emergency-pulse"
        points="14,86 42,86 52,72 62,101 74,42 88,116 102,86 226,86"
        fill="none"
        stroke={gradient}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M120 24v30M105 39h30"
        stroke={gradient}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle className="priority-dot priority-dot-1" cx="198" cy="44" r="6" fill={gradient} />
      <circle className="priority-dot priority-dot-2" cx="214" cy="58" r="4.5" fill={gradient} />
      <circle className="priority-dot priority-dot-3" cx="190" cy="60" r="4.5" fill={gradient} />
      <rect x="54" y="124" width="132" height="16" rx="5" fill="none" stroke={gradient} strokeOpacity="0.5" strokeWidth="1.5" />
      <path d="M66 132h108" stroke={gradient} strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

function BedArt({ gradient }: { gradient: string }) {
  return (
    <g>
      <path
        d="M36 108h168M48 108V58h20v50M76 86h96a20 20 0 0 1 20 20v2H76ZM76 86V64h48v22M204 108V84h12v24M36 108v16M204 108v16"
        fill="none"
        stroke={gradient}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="80" y="70" width="42" height="18" rx="5" fill={gradient} fillOpacity="0.25" stroke={gradient} strokeWidth="1.5" />
      <circle cx="60" cy="78" r="8" fill={gradient} fillOpacity="0.3" stroke={gradient} strokeWidth="1.5" />
      <path d="M196 84h8" stroke={gradient} strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

function TheaterArt({ gradient }: { gradient: string }) {
  return (
    <g>
      <path
        d="M48 110h144M60 110V58h120v52M84 58V44h72v14M96 44V32h48v12"
        fill="none"
        stroke={gradient}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M72 86h96M120 58v52"
        stroke={gradient}
        strokeOpacity="0.4"
        strokeWidth="1.5"
      />
      <path
        d="M108 76a12 12 0 1 0 24 0a12 12 0 1 0-24 0"
        fill={gradient}
        fillOpacity="0.18"
        stroke={gradient}
        strokeWidth="1.5"
      />
      <path
        d="M148 72l22-18M170 54h10v10"
        fill="none"
        stroke={gradient}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

function InventoryArt({ gradient }: { gradient: string }) {
  return (
    <g>
      {/* insumos + medicamentos + movimiento */}
      <path
        d="M48 70h144v58H48ZM48 70l18-22h108l18 22M72 70V52h28v18M48 100h144"
        fill="none"
        stroke={gradient}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <rect x="86" y="104" width="24" height="18" rx="3" fill={gradient} fillOpacity="0.25" stroke={gradient} strokeWidth="1.5" />
      <rect x="120" y="104" width="24" height="18" rx="3" fill={gradient} fillOpacity="0.18" stroke={gradient} strokeWidth="1.5" />
      <path
        className="inventory-move"
        d="M184 46h28m-8-8l8 8-8 8"
        fill="none"
        stroke={gradient}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="inventory-move-reverse"
        d="M184 64H156m8-8l-8 8 8 8"
        fill="none"
        stroke={gradient}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="92" cy="42" r="6" fill={gradient} fillOpacity="0.3" stroke={gradient} strokeWidth="1.5" />
      <path d="M92 36v12M86 42h12" stroke={gradient} strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );
}

function EquipmentArt({ gradient }: { gradient: string }) {
  return (
    <g>
      {/* aparato médico */}
      <rect x="72" y="38" width="96" height="92" rx="12" fill={gradient} fillOpacity="0.1" stroke={gradient} strokeWidth="3" />
      <path d="M96 62h48M96 80h48M96 98h30" stroke={gradient} strokeWidth="3" strokeLinecap="round" />
      <circle className="equipment-status" cx="150" cy="98" r="5" fill={gradient} />
      <path d="M120 130v18M96 148h48" stroke={gradient} strokeWidth="3" strokeLinecap="round" />
      {/* mantenimiento */}
      <path
        d="M172 70a14 14 0 0 0 18 18l-8 8-12-12 8-8-6-6ZM182 84l10 10"
        fill="none"
        stroke={gradient}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

function DashboardArt({ gradient }: { gradient: string }) {
  return (
    <g>
      <rect x="44" y="48" width="152" height="84" rx="12" fill={gradient} fillOpacity="0.1" stroke={gradient} strokeWidth="3" />
      <path d="M64 104h32M112 104h32M160 104h12M64 84h32M112 84h32" stroke={gradient} strokeWidth="4" strokeLinecap="round" />
      <polyline className="dashboard-pulse" points="56 70 72 70 80 60 88 82 96 70 116 70" fill="none" stroke={gradient} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}
