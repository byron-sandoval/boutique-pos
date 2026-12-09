import { test } from 'node:test'
import assert from 'node:assert/strict'
import { agrupacionGanancias, escalaGanancias, excelGanancias, parametrosGanancias } from '../src/features/reportes/ganancias-model.ts'
import { findPanelPage } from '../src/routes/navigation.ts'

test('ganancias son administrativas y agrupan fechas sin exponer un selector de sucursal', () => {
  assert.ok(findPanelPage('/reportes/ganancias',['ADMIN']))
  assert.equal(findPanelPage('/reportes/ganancias',['CAJERO']),undefined)
  assert.equal(agrupacionGanancias('mes','2026-11-01','2026-11-30'),'DIA')
  assert.equal(agrupacionGanancias('anio','2026-01-01','2026-12-31'),'MES')
  assert.equal(agrupacionGanancias('rango','2026-01-01','2026-06-30'),'MES')
  const params = new URLSearchParams(parametrosGanancias({ desde: '2026-11-01', hasta: '2026-11-30', agrupacion: 'DIA' },1))
  assert.equal(params.get('page'),'1'); assert.equal(params.get('size'),'20'); assert.equal(params.has('sucursal'),false)
})
test('la gráfica admite pérdidas, cero y datos sin costo sin inventar valores', () => {
  const base = { fecha: '2026-12-01', ventas: 1, pendientes: 0 }
  assert.deepEqual(escalaGanancias([{ ...base, gananciaBruta: -25 },{ ...base, gananciaBruta: 100 },{ ...base, gananciaBruta: null }]), { minimo: -25, maximo: 100, amplitud: 125 })
  assert.equal(escalaGanancias([{ ...base, gananciaBruta: 0 }]).amplitud,1)
  assert.equal(escalaGanancias([]).amplitud,1)
})
test('Excel distingue costos desconocidos de cero y mantiene pérdidas numéricas', () => {
  const base = { id: 1, numeroFactura: '=F-1', fecha: '2026-12-01T05:59:00Z', personal: 'Ana', ventasNetas: 0 }
  const reporte = excelGanancias([{ ...base, costoVentas: 25, gananciaBruta: -25, margen: null, pendiente: false },
    { ...base, costoVentas: null, gananciaBruta: null, margen: null, pendiente: true }])
  const filas = reporte.datos as import('write-excel-file/browser').CellObject[][]
  assert.equal(filas[1][0].type,String)
  assert.equal(filas[1][5].type,Number); assert.equal(filas[1][5].value,-25)
  assert.equal(filas[1][6].value,'')
  assert.equal(filas[2][4].value,''); assert.equal(filas[2][5].value,'')
  assert.equal(filas[2][7].value,'Sin costo histórico')
})
