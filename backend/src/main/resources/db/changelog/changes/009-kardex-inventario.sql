LOCK TABLE inventario IN SHARE ROW EXCLUSIVE MODE;

CREATE TABLE movimiento_inventario (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    inventario_id BIGINT NOT NULL REFERENCES inventario(id),
    fecha TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    tipo VARCHAR(30) NOT NULL,
    entrada INTEGER NOT NULL DEFAULT 0 CHECK (entrada >= 0),
    salida INTEGER NOT NULL DEFAULT 0 CHECK (salida >= 0),
    saldo INTEGER NOT NULL CHECK (saldo >= 0),
    usuario_id BIGINT REFERENCES usuario(id),
    documento_id BIGINT,
    documento_ref VARCHAR(100),
    transaccion_id BIGINT NOT NULL DEFAULT txid_current(),
    CONSTRAINT movimiento_inventario_tipo CHECK (tipo IN ('SALDO_INICIAL','COMPRA','VENTA','ANULACION_COMPRA','ANULACION_VENTA','AJUSTE')),
    CONSTRAINT movimiento_inventario_sentido CHECK ((entrada > 0 AND salida = 0) OR (salida > 0 AND entrada = 0) OR (tipo = 'SALDO_INICIAL' AND entrada = 0 AND salida = 0))
);
CREATE INDEX idx_movimiento_inventario_fecha ON movimiento_inventario(inventario_id, fecha, id);
CREATE INDEX idx_movimiento_fecha ON movimiento_inventario(fecha DESC, id DESC);
CREATE INDEX idx_movimiento_inventario_transaccion ON movimiento_inventario(transaccion_id) WHERE documento_id IS NULL;

-- No se inventa un historial anterior: se conserva el saldo al activar el kardex.
INSERT INTO movimiento_inventario(inventario_id, tipo, entrada, saldo, documento_ref)
SELECT id, 'SALDO_INICIAL', stock, stock, 'Saldo al activar el kárdex' FROM inventario;

CREATE FUNCTION registrar_movimiento_inventario() RETURNS TRIGGER LANGUAGE plpgsql AS $kardex$
DECLARE
    diferencia INTEGER;
    clase TEXT;
BEGIN
    IF TG_OP = 'UPDATE' AND NEW.stock = OLD.stock THEN RETURN NEW; END IF;
    diferencia := NEW.stock - CASE WHEN TG_OP = 'INSERT' THEN 0 ELSE OLD.stock END;
    clase := NULLIF(current_setting('boutique.kardex_tipo', true), '');
    IF clase IS NULL THEN
        clase := CASE WHEN TG_OP = 'INSERT' THEN 'SALDO_INICIAL' ELSE 'AJUSTE' END;
    END IF;
    INSERT INTO movimiento_inventario(inventario_id,tipo,entrada,salida,saldo,usuario_id)
    VALUES (NEW.id,clase,GREATEST(diferencia,0),GREATEST(-diferencia,0),NEW.stock,
        NULLIF(current_setting('boutique.kardex_usuario',true),'')::BIGINT);
    RETURN NEW;
END;
$kardex$;

CREATE TRIGGER trg_kardex_inventario AFTER INSERT OR UPDATE OF stock ON inventario
FOR EACH ROW EXECUTE FUNCTION registrar_movimiento_inventario();
