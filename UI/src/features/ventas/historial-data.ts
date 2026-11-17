import { api } from '@/api'
import type { Page } from '@/features/empresa/model'
import type { VentaRegistrada } from './data'

export type EstadoVenta = 'COMPLETADA' | 'ANULADA'
export type MetodoPago = 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA'
export type VentaResumen = Omit<VentaRegistrada, 'detalles' | 'importeRecibido'> & {
  clienteId: number | null
  clienteNombre: string | null
  codigoMoneda: string | null
  registradoPor: string | null
  metodoPago: MetodoPago
  estado: EstadoVenta
  importeRecibido: number | null
  motivoAnulacion: string | null
}
type DetalleVenta = VentaRegistrada['detalles'][number] & {
  producto: string | null
  sku: string | null
  talla: string | null
  color: string | null
  descuento: number
  monto: number
}
type VentaDetalle = VentaResumen & { detalles: DetalleVenta[] }

export function listarHistorialVentas(pagina: number, estado: EstadoVenta | '', signal: AbortSignal) {
  const params = new URLSearchParams({ page: String(pagina), size: '12' })
  params.append('sort', 'fecha,desc')
  params.append('sort', 'id,desc')
  if (estado) params.set('estado', estado)
  return api<Page<VentaResumen>>(`ventas?${params}`, { signal })
}

export function obtenerDetalleVenta(id: number, signal: AbortSignal) {
  return api<VentaDetalle>(`ventas/${id}`, { signal })
}
