-- Sin valor por defecto ni reconstrucción de costos antiguos.
-- El costo se conserva en NIO, independientemente de la moneda facturada.
ALTER TABLE detalle_venta ADD COLUMN costo_unitario_nio NUMERIC(12,2);
ALTER TABLE detalle_venta ADD CONSTRAINT detalle_venta_costo_nio_no_negativo
    CHECK (costo_unitario_nio IS NULL OR costo_unitario_nio >= 0);
