import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calcularCobro, convertirDolares, leerImporte } from '../src/features/ventas/importes.ts'

test('el descuento de la venta se reparte sin perder centavos y el IVA se redondea sobre el neto', () => {
  assert.deepEqual(calcularCobro([102, 102, 102], 3, 50), {
    subtotal: 306, iva: 152, total: 455, descuentos: [1, 1, 1],
  })
  assert.deepEqual(calcularCobro([0, 1, 1], 1, 15)?.descuentos, [0, 0, 1])
  assert.equal(calcularCobro([100], 101, 15), null)
})

test('acepta efectivo en centavos con coma decimal y rechaza montos fuera del contrato', () => {
  assert.equal(leerImporte('200,05'), 20005)
  for (const monto of ['', '3.001', '-10', '1e4', '10000000000']) assert.equal(leerImporte(monto), null)
})


test('convierte dólares a la tasa configurada y redondea en centavos', () => {
  assert.equal(convertirDolares(3000, 37), 111000)
  assert.equal(convertirDolares(2000, 36.6243), 73249)
  assert.equal(convertirDolares(5000, 36.6243), 183122)
  assert.equal(convertirDolares(1000, 37), 37000)
  assert.equal(convertirDolares(null, 37), null)
  assert.equal(convertirDolares(1000, undefined), null)
  assert.equal(convertirDolares(1000, 0), null)
  assert.equal(convertirDolares(999_999_999_999, 37), null)
})
