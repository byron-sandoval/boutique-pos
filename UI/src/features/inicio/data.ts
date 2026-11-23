import { api } from '@/api'

export type DateRange = { start: string; end: string }
export type EstadoVenta = 'COMPLETADA' | 'ANULADA'
export type ProductoInicio = { id: number; nombre: string; imagenUrl: string | null; unidades: number; importe: number }
export type CategoriaInicio = { id: number; nombre: string; importe: number }
export type SerieInicio = { dia: number[]; semana: number[]; mes: number[] }
type VentaReciente = {
  id: number
  numeroFactura: string
  cliente: string | null
  registradoPor: string | null
  fecha: string
  metodoPago: 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA'
  estado: EstadoVenta
  total: number
}

type ResumenInicio = {
  hoy: string
  ventasDia: number
  ventasMes: number
  facturasDia: number
  clientesActivos: number
  series: SerieInicio
  recientes: VentaReciente[]
  productos: ProductoInicio[]
  categorias: CategoriaInicio[]
}

const moneda = new Intl.NumberFormat('es-NI', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const fechaNicaragua = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Managua', year: 'numeric', month: '2-digit', day: '2-digit',
})
export function formatMoney(value: number) { return `C$ ${moneda.format(value)}` }
export function fechaActual() { return fechaNicaragua.format(new Date()) }
export function desplazarFecha(fecha: string, dias: number) {
  const date = new Date(`${fecha}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + dias)
  return date
}

export function cargarResumenInicio(range: DateRange, estado: EstadoVenta | '', signal: AbortSignal) {
  const params = new URLSearchParams({ desde: range.start, hasta: range.end })
  if (estado) params.set('estado', estado)
  return api<ResumenInicio>(`ventas/resumen-inicio?${params}`, { signal })
}
