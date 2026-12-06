export const metodosReporte = { EFECTIVO: 'Efectivo', TARJETA: 'Tarjeta', TRANSFERENCIA: 'Transferencia' } as const
export const estadosReporte = { COMPLETADA: 'Completada', ANULADA: 'Anulada' } as const
export type FiltrosVentas = {
  desde: string; hasta: string; metodo: string; estado: string; personal: string; agrupacion: 'DIA' | 'MES'
}
export type VentaReporte = {
  id: number; numeroFactura: string; fecha: string; cliente: string | null; personal: string | null;
  metodoPago: keyof typeof metodosReporte; estado: keyof typeof estadosReporte; total: number
}
export type ReporteVentas = {
  sucursal: string; desde: string; hasta: string;
  resumen: { completadas: number; totalVendido: number; promedioVenta: number; anuladas: number;
    totalAnulado: number; efectivo: number; tarjeta: number; transferencia: number };
  periodos: { fecha: string; ventas: number; total: number }[];
  productos: { id: number; nombre: string; unidades: number }[];
  content: VentaReporte[]; page: { number: number; totalPages: number; totalElements: number }
}

export function rangoMes(mes: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) throw new Error('Selecciona un mes válido.')
  const [anio, numero] = mes.split('-').map(Number)
  if (anio < 1 || anio > 9998) throw new Error('Selecciona un año entre 1 y 9998.')
  const bisiesto = anio % 4 === 0 && (anio % 100 !== 0 || anio % 400 === 0)
  const dias = [31,bisiesto ? 29 : 28,31,30,31,30,31,31,30,31,30,31][numero - 1]
  return { desde: `${mes}-01`, hasta: `${mes}-${dias}` }
}
export function rangoAnio(anio: string) {
  if (!/^\d{1,4}$/.test(anio) || Number(anio) < 1 || Number(anio) > 9998) throw new Error('Selecciona un año entre 1 y 9998.')
  const valor = anio.padStart(4,'0')
  return { desde: `${valor}-01-01`, hasta: `${valor}-12-31` }
}
export function parametrosVentas(filtros: FiltrosVentas, pagina: number) {
  const params = new URLSearchParams({ page: String(pagina), size: '20' })
  for (const [key, value] of Object.entries(filtros)) if (value.trim()) params.set(key, value.trim())
  return params.toString()
}
export function csvVentas(ventas: VentaReporte[]) {
  const fecha = new Intl.DateTimeFormat('es-NI', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Managua' })
  const celda = (valor: string | number | null) => {
    let texto = String(valor ?? '')
    if (/^\s*[=+@-]/.test(texto)) texto = `'${texto}`
    return `"${texto.replaceAll('"', '""')}"`
  }
  const filas = ventas.map(v => [v.numeroFactura,fecha.format(new Date(v.fecha)),v.cliente || 'Consumidor final',v.personal,
    metodosReporte[v.metodoPago],estadosReporte[v.estado],v.total.toFixed(2)])
  return '\uFEFF' + [['Factura','Fecha (Nicaragua)','Cliente','Personal','Método','Estado','Total (C$)'],...filas]
    .map(fila => fila.map(celda).join(';')).join('\r\n')
}
