export const tiposMovimiento = {
  SALDO_INICIAL: 'Saldo inicial', COMPRA: 'Compra', VENTA: 'Venta',
  ANULACION_COMPRA: 'Anulación de compra', ANULACION_VENTA: 'Anulación de venta', AJUSTE: 'Ajuste',
} as const
export type TipoMovimiento = keyof typeof tiposMovimiento
export type FiltrosKardex = { desde: string; hasta: string; busqueda: string; tipo: string }
export type MovimientoKardex = {
  id: number; fecha: string; producto: string; sku: string; talla: string | null; color: string | null;
  tipo: TipoMovimiento; entrada: number; salida: number; saldo: number; documentoId: number | null;
  documentoRef: string | null; personal: string | null;
}
export type Kardex = {
  content: MovimientoKardex[]; page: { number: number; totalPages: number; totalElements: number };
  resumen: { entradas: number; salidas: number }; sucursal: string; registradoDesde: string | null;
}
export function parametrosKardex(filtros: FiltrosKardex, pagina: number) {
  const params = new URLSearchParams({ page: String(pagina), size: '20' })
  for (const [key, value] of Object.entries(filtros)) if (value.trim()) params.set(key, value.trim())
  return params.toString()
}
export function csvKardex(movimientos: MovimientoKardex[]) {
  const celda = (valor: string | number | null) => {
    let texto = String(valor ?? '')
    if (/^[\s]*[=+@-]/.test(texto)) texto = `'${texto}`
    return `"${texto.replaceAll('"', '""')}"`
  }
  const filas = movimientos.map(m => [m.fecha,m.producto,m.sku,m.talla,m.color,tiposMovimiento[m.tipo],m.documentoRef,
    m.entrada,m.salida,m.saldo,m.personal])
  return '\uFEFF' + [['Fecha','Producto','SKU','Talla','Color','Movimiento','Documento','Entrada','Salida','Saldo','Personal'],...filas]
    .map(fila => fila.map(celda).join(';')).join('\r\n')
}
