-- Ejecutar en una conexion aislada. Todo se revierte, incluso el esquema de prueba.
\set ON_ERROR_STOP on
BEGIN;
CREATE SCHEMA kardex_verificacion;
SET LOCAL search_path TO kardex_verificacion;
\ir ../../main/resources/db/changelog/changes/001-create-pos-schema.sql
INSERT INTO empresa(nombre,direccion) VALUES ('Prueba','Prueba');
INSERT INTO sucursal(empresa_id,nombre,direccion) VALUES (1,'Principal','Prueba'),(1,'Otra','Prueba');
INSERT INTO usuario(keycloak_id,sucursal_id,cedula,nombre,username) VALUES ('prueba',1,'prueba','Operador','operador');
INSERT INTO categoria(nombre) VALUES ('Prueba');
INSERT INTO unidad_medida(nombre) VALUES ('Unidad');
INSERT INTO producto(categoria_id,unidad_medida_id,codigo,nombre,precio,costo) VALUES (1,1,'P-1','Camisa',100,50);
INSERT INTO variante_producto(producto_id,talla,color,sku) VALUES (1,'M','Azul','P-1-M-AZU'),(1,'L','Azul','P-1-L-AZU');
INSERT INTO inventario(variante_id,sucursal_id,stock) VALUES (1,1,5);
\ir ../../main/resources/db/changelog/changes/009-kardex-inventario.sql
DO $$ BEGIN
  ASSERT (SELECT count(*) FROM movimiento_inventario)=1;
  ASSERT (SELECT saldo FROM movimiento_inventario)=5;
END $$;
SELECT set_config('boutique.kardex_tipo','COMPRA',true),set_config('boutique.kardex_usuario','1',true);
UPDATE inventario SET stock=stock+10 WHERE id=1;
UPDATE movimiento_inventario SET documento_id=10,documento_ref='COMPRA-10' WHERE transaccion_id=txid_current() AND tipo='COMPRA' AND documento_id IS NULL;
SELECT set_config('boutique.kardex_tipo','VENTA',true);
UPDATE inventario SET stock=stock-2 WHERE id=1;
UPDATE movimiento_inventario SET documento_id=20,documento_ref='F-20' WHERE transaccion_id=txid_current() AND tipo='VENTA' AND documento_id IS NULL;
SAVEPOINT venta_cancelada;
UPDATE inventario SET stock=stock-3 WHERE id=1;
ROLLBACK TO SAVEPOINT venta_cancelada;
DO $$ BEGIN
  ASSERT (SELECT stock FROM inventario WHERE id=1)=13;
  ASSERT (SELECT count(*) FROM movimiento_inventario)=3;
  ASSERT (SELECT salida FROM movimiento_inventario WHERE tipo='VENTA')=2;
END $$;
SELECT set_config('boutique.kardex_tipo','ANULACION_VENTA',true);
UPDATE inventario SET stock=stock+2 WHERE id=1;
SELECT set_config('boutique.kardex_tipo','ANULACION_COMPRA',true);
UPDATE inventario SET stock=stock-10 WHERE id=1;
UPDATE inventario SET stock_minimo=2 WHERE id=1;
UPDATE inventario SET stock=stock WHERE id=1;
DO $$ BEGIN
  ASSERT (SELECT array_agg(saldo ORDER BY id) FROM movimiento_inventario)=ARRAY[5,15,13,15,5];
  ASSERT (SELECT sum(entrada)-sum(salida) FROM movimiento_inventario)=5;
  ASSERT (SELECT count(*) FROM movimiento_inventario WHERE usuario_id=1)=4;
  ASSERT (SELECT documento_ref FROM movimiento_inventario WHERE tipo='VENTA')='F-20';
END $$;
SELECT set_config('boutique.kardex_tipo','',true),set_config('boutique.kardex_usuario','',true);
INSERT INTO inventario(variante_id,sucursal_id,stock) VALUES (2,2,0);
DO $$ BEGIN
  ASSERT (SELECT saldo FROM movimiento_inventario WHERE inventario_id=2)=0;
  ASSERT (SELECT tipo FROM movimiento_inventario WHERE inventario_id=2)='SALDO_INICIAL';
END $$;
-- El retiro sin existencias no cambia stock ni genera movimientos.
UPDATE inventario SET stock=stock-100 WHERE id=1 AND stock>=100;
DO $$ BEGIN ASSERT (SELECT count(*) FROM movimiento_inventario)=6; END $$;
SELECT 'Kardex: saldo inicial, movimientos, documentos, anulaciones y rollback correctos' AS resultado;
ROLLBACK;
