const maximo = 999_999_999_999

export function leerImporte(valor: string) {
  const normalizado = valor.trim().replace(',', '.')
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(normalizado)) return null
  const [entero, decimal = ''] = normalizado.split('.')
  return Number(entero) * 100 + Number(decimal.padEnd(2, '0'))
}

export function convertirDolares(centavosUsd: number | null, tipoCambio: number | null | undefined) {
  if (centavosUsd === null || !Number.isSafeInteger(centavosUsd) || centavosUsd < 0
    || tipoCambio == null || !Number.isFinite(tipoCambio) || tipoCambio <= 0) return null
  const tasa = BigInt(Math.round(tipoCambio * 10000))
  const centavos = Number((BigInt(centavosUsd) * tasa + 5000n) / 10000n)
  return centavos <= maximo ? centavos : null
}

export function calcularCobro(brutos: number[], descuento: number | null, porcentajeIva: number) {
  const subtotal = brutos.reduce((total, bruto) => total + bruto, 0)
  if (subtotal > maximo || !Number.isSafeInteger(subtotal) || descuento === null || descuento > subtotal) return null
  const neto = subtotal - descuento
  const tasa = BigInt(Math.round(porcentajeIva * 100))
  const iva = Number((BigInt(neto) * tasa + 5000n) / 10000n)
  const total = neto + iva
  if (total > maximo) return null

  // Distribuye el descuento según el importe acumulado y conserva todos los centavos.
  let brutoAcumulado = 0n
  let descuentoAsignado = 0n
  const descuentos = brutos.map(bruto => {
    if (subtotal === 0) return 0
    brutoAcumulado += BigInt(bruto)
    const acumulado = brutoAcumulado * BigInt(descuento) / BigInt(subtotal)
    const linea = acumulado - descuentoAsignado
    descuentoAsignado = acumulado
    return Number(linea)
  })
  return { subtotal, iva, total, descuentos }
}
