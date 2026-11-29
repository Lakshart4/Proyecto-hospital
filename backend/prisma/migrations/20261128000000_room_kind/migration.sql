-- Tipo de espacio (habitación o quirófano). Migración aditiva: todas las filas existentes
-- conservan el valor "habitacion" y no se modifica ningún otro campo.
ALTER TABLE "Room" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'habitacion';
