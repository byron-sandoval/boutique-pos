import { test } from 'node:test'
import assert from 'node:assert/strict'
import { csvKardex, parametrosKardex } from '../src/features/reportes/kardex-model.ts'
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

test('exportación conserva saldos, comillas y neutraliza fórmulas de hojas de cálculo', () => {
  const csv = csvKardex([{ id: 1,fecha: '2026-12-04T06:00:00Z',producto: '=SUM(A1)',sku: 'P-"1',talla: null,color: 'Azul',tipo: 'VENTA',entrada: 0,salida: 2,saldo: 8,documentoId: 1,documentoRef: 'F-1',personal: 'admin' }])
  assert.ok(csv.startsWith('\uFEFF'))
  assert.ok(csv.includes('"\'=SUM(A1)"'))
  assert.ok(csv.includes('"P-""1"'))
  assert.ok(csv.includes('"0";"2";"8"'))
})
