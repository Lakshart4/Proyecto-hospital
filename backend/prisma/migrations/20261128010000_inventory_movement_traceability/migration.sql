-- Fase 3: trazabilidad de inventario. Migración aditiva; no inventa datos para movimientos históricos.
-- SQLite no permite `ALTER TABLE ... ADD CONSTRAINT`; se recrea `InventoryMovement` conservando todas las filas y
-- rellenando los nuevos campos con NULL. Las claves externas son `ON DELETE SET NULL` para no perder historial.

PRAGMA defer_foreign_keys=ON;

CREATE TABLE "new_InventoryMovement" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "productId" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "quantityBefore" INTEGER NOT NULL,
    "quantityAfter" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "deliveryId" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "movementType" TEXT,
    "departmentId" INTEGER,
    "patientId" INTEGER,
    "treatmentId" INTEGER,
    "observations" TEXT,
    "actorName" TEXT,
    "actorRole" TEXT,
    CONSTRAINT "InventoryMovement_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "InventoryMovement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "InventoryMovement_deliveryId_fkey" FOREIGN KEY ("deliveryId") REFERENCES "SupplierDelivery" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "InventoryMovement_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "InventoryMovement_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "InventoryMovement_treatmentId_fkey" FOREIGN KEY ("treatmentId") REFERENCES "Treatment" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

INSERT INTO "new_InventoryMovement" (
    "id", "productId", "type", "quantityBefore", "quantityAfter", "reason", "userId", "deliveryId", "createdAt",
    "movementType", "departmentId", "patientId", "treatmentId", "observations", "actorName", "actorRole"
)
SELECT
    "id", "productId", "type", "quantityBefore", "quantityAfter", "reason", "userId", "deliveryId", "createdAt",
    NULL, NULL, NULL, NULL, NULL, NULL, NULL
FROM "InventoryMovement";

DROP TABLE "InventoryMovement";
ALTER TABLE "new_InventoryMovement" RENAME TO "InventoryMovement";

CREATE UNIQUE INDEX "InventoryMovement_deliveryId_key" ON "InventoryMovement"("deliveryId");
CREATE INDEX "InventoryMovement_productId_createdAt_idx" ON "InventoryMovement"("productId", "createdAt");
CREATE INDEX "InventoryMovement_type_idx" ON "InventoryMovement"("type");
CREATE INDEX "InventoryMovement_userId_idx" ON "InventoryMovement"("userId");
CREATE INDEX "InventoryMovement_movementType_idx" ON "InventoryMovement"("movementType");
CREATE INDEX "InventoryMovement_departmentId_idx" ON "InventoryMovement"("departmentId");
CREATE INDEX "InventoryMovement_patientId_idx" ON "InventoryMovement"("patientId");
CREATE INDEX "InventoryMovement_treatmentId_idx" ON "InventoryMovement"("treatmentId");
CREATE INDEX "InventoryMovement_actorRole_idx" ON "InventoryMovement"("actorRole");
