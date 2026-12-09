import { test } from 'node:test'
import assert from 'node:assert/strict'
import { excelKardex, parametrosKardex } from '../src/features/reportes/kardex-model.ts'
import { findPanelPage } from '../src/routes/navigation.ts'

test('kárdex respeta permisos y codifica búsquedas sin agregar una sucursal manipulable', () => {
  assert.equal(findPanelPage('/reportes/kardex', ['CAJERO']), undefined)
  assert.ok(findPanelPage('/reportes/kardex', ['ADMIN']))
  const params = new URLSearchParams(parametrosKardex({ desde: '2026-12-01', hasta: '2026-12-04', tipo: 'VENTA', busqueda: ' A&B + rojo ' }, 2))
  assert.equal(params.get('busqueda'), 'A&B + rojo')
  assert.equal(params.get('page'), '2')
  assert.equal(params.get('size'), '20')
  assert.equal(params.has('sucursalId'), false)
})

test('Excel conserva códigos, fechas, textos y cantidades sin convertirlos en fórmulas', () => {
  const reporte = excelKardex([{ id: 1,fecha: '2026-12-04T05:59:00Z',producto: '=SUM(A1)',sku: '001-P-"1',talla: null,color: 'Azul',tipo: 'VENTA',entrada: 0,salida: 2,saldo: 8,documentoId: 1,documentoRef: 'F-1',personal: 'admin' }])
  const fila = reporte.datos[1] as import('write-excel-file/browser').CellObject[]
  assert.equal((fila[0].value as Date).toISOString(), '2026-12-03T23:59:00.000Z')
  assert.equal(fila[0].type, Date)
  assert.equal(fila[1].value, '=SUM(A1)')
  assert.equal(fila[1].type, String)
  assert.equal(fila[2].value, '001-P-"1')
  assert.equal(fila[2].type, String)
  assert.equal(fila[3].value, '')
  assert.deepEqual(fila.slice(7,10).map(c => c.value), [0,2,8])
  for (const celda of fila.slice(7,10)) assert.equal(celda.type, Number)
  assert.equal(reporte.opciones.stickyRowsCount, 1)
  assert.equal(reporte.opciones.columns.length, 11)
})
