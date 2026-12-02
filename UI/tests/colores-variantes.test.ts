import { test } from 'node:test'
import assert from 'node:assert/strict'
import { abreviaturaColorVariante, coloresVariante } from '../src/features/productos/colores-variantes.ts'

test('los colores del catálogo tienen abreviaturas distintas para evitar SKU repetidos', () => {
  const abreviaturas = coloresVariante.map(([nombre]) => abreviaturaColorVariante(nombre))
  assert.equal(new Set(abreviaturas).size, coloresVariante.length)
  for (const abreviatura of abreviaturas) assert.match(abreviatura!, /^[A-Z]{3}$/)
  assert.equal(abreviaturaColorVariante('Azul'), 'AZU')
  assert.equal(abreviaturaColorVariante('Azul marino'), 'AZM')
  assert.equal(abreviaturaColorVariante('Gris oscuro'), 'GOS')
})

test('reconoce espacios, mayúsculas y acentos sin perder colores desconocidos ni tallas sin color', () => {
  assert.equal(abreviaturaColorVariante(' CAFÉ '), 'CAF')
  assert.equal(abreviaturaColorVariante('cafe'), 'CAF')
  assert.equal(abreviaturaColorVariante(' Color personalizado '), 'Color personalizado')
  assert.equal(abreviaturaColorVariante(null), null)
})
