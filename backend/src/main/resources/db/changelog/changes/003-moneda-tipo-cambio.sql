ALTER TABLE moneda ADD COLUMN tipo_cambio NUMERIC(12,4);

UPDATE moneda SET tipo_cambio = 1.0000 WHERE UPPER(codigo) = 'NIO';
-- Valor inicial de USD: tasa oficial del BCN para 2026. Las actualizaciones posteriores son manuales.
UPDATE moneda SET tipo_cambio = 36.6243 WHERE UPPER(codigo) = 'USD';

-- Otras monedas existentes quedan sin configurar hasta asignarles su equivalencia real.
ALTER TABLE moneda ADD CONSTRAINT moneda_tipo_cambio_positivo
    CHECK (tipo_cambio IS NULL OR tipo_cambio > 0);
ALTER TABLE moneda ADD CONSTRAINT moneda_nio_tipo_cambio_uno
    CHECK (UPPER(codigo) <> 'NIO' OR (tipo_cambio IS NOT NULL AND tipo_cambio = 1.0000));
