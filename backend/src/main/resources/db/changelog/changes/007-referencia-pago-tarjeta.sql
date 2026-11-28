ALTER TABLE venta ADD COLUMN referencia_pago VARCHAR(80);
ALTER TABLE venta ADD CONSTRAINT venta_referencia_tarjeta_valida CHECK (
    referencia_pago IS NULL OR (metodo_pago = 'TARJETA' AND LENGTH(TRIM(referencia_pago)) > 0));
