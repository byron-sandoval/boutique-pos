-- Apertura exclusivamente en NIO; el saldo USD se calcula desde las ventas completadas.
ALTER TABLE venta ADD COLUMN IF NOT EXISTS efectivo_usd_recibido NUMERIC(12,2);
ALTER TABLE venta ADD COLUMN IF NOT EXISTS tipo_cambio_efectivo_usd NUMERIC(12,4);
ALTER TABLE venta ADD CONSTRAINT venta_pago_dolares_coherente CHECK (
    (efectivo_usd_recibido IS NULL AND tipo_cambio_efectivo_usd IS NULL) OR
    (efectivo_usd_recibido IS NOT NULL AND tipo_cambio_efectivo_usd IS NOT NULL
     AND efectivo_usd_recibido > 0 AND tipo_cambio_efectivo_usd > 0
     AND metodo_pago = 'EFECTIVO' AND tipo_cambio_aplicado = 1
     AND importe_recibido IS NOT NULL
     AND importe_recibido = ROUND(efectivo_usd_recibido * tipo_cambio_efectivo_usd, 2)));

ALTER TABLE sesion_caja ADD COLUMN IF NOT EXISTS efectivo_cierre_usd NUMERIC(14,2);
ALTER TABLE sesion_caja ADD CONSTRAINT sesion_caja_conteo_dolares_valido CHECK (
    efectivo_cierre_usd IS NULL OR (estado = 'CERRADA' AND efectivo_cierre_usd >= 0));

CREATE INDEX idx_venta_caja_pago_dolares ON venta (sesion_caja_id)
    WHERE efectivo_usd_recibido IS NOT NULL AND estado = 'COMPLETADA';
