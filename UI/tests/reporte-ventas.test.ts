import { test } from 'node:test'
import assert from 'node:assert/strict'
import { excelVentas, parametrosVentas, rangoAnio, rangoMes } from '../src/features/reportes/ventas-model.ts'
import { findPanelPage } from '../src/routes/navigation.ts'

test('consulta meses completos, incluidos febrero bisiesto y diciembre', () => {
  assert.deepEqual(rangoMes('2026-11'), { desde: '2026-11-01', hasta: '2026-11-30' })
  assert.equal(rangoMes('2028-02').hasta, '2028-02-29')
  assert.equal(rangoMes('2100-02').hasta, '2100-02-28')
  assert.equal(rangoMes('2000-02').hasta, '2000-02-29')
  assert.equal(rangoMes('2026-12').hasta, '2026-12-31')
  assert.deepEqual(rangoAnio('2026'), { desde: '2026-01-01', hasta: '2026-12-31' })
  for (const valor of ['', '2026-13', '0000-01', '9999-12']) assert.throws(() => rangoMes(valor))
  for (const valor of ['', '0', '9999', '2026.5']) assert.throws(() => rangoAnio(valor))
})

test('mantiene fechas, filtros y paginación al consultar el backend', () => {
  const params = new URLSearchParams(parametrosVentas({ ...rangoMes('2026-11'), estado: 'ANULADA', metodo: 'TARJETA', personal: ' David & Ana ', agrupacion: 'MES' }, 2))
  assert.equal(params.get('desde'), '2026-11-01')
  assert.equal(params.get('hasta'), '2026-11-30')
  assert.equal(params.get('page'), '2')
  assert.equal(params.get('size'), '20')
  assert.equal(params.get('personal'), 'David & Ana')
  assert.equal(params.get('estado'), 'ANULADA')
  assert.equal(params.get('metodo'), 'TARJETA')
  assert.equal(params.get('agrupacion'), 'MES')
})

test('Excel conserva importes numéricos, estado y fecha nicaragüense y trata el texto como texto', () => {
  const reporte = excelVentas([{ id: 1, numeroFactura: 'F-001', fecha: '2026-12-01T05:59:00Z', cliente: '=SUM(A1)', personal: 'Ana "A"', metodoPago: 'EFECTIVO', estado: 'ANULADA', total: 36.85 }])
  const fila = reporte.datos[1] as import('write-excel-file/browser').CellObject[]
  assert.equal((fila[1].value as Date).toISOString(), '2026-11-30T23:59:00.000Z')
  assert.equal(fila[1].type, Date)
  assert.equal(fila[2].value, '=SUM(A1)')
  assert.equal(fila[2].type, String)
  assert.equal(fila[3].value, 'Ana "A"')
  assert.equal(fila[5].value, 'Anulada')
  assert.equal(fila[6].value, 36.85)
  assert.equal(fila[6].type, Number)
  assert.equal(fila[6].format, '#,##0.00')
  assert.equal(reporte.opciones.columns.length, 7)
})

test('solo ADMIN puede navegar al reporte de ventas', () => {
  assert.equal(findPanelPage('/reportes/ventas', ['ADMIN'])?.path, '/reportes')
  assert.equal(findPanelPage('/reportes/ventas', ['CAJERO']), undefined)
  assert.equal(findPanelPage('/reportes/no-existe', ['ADMIN']), undefined)
})
