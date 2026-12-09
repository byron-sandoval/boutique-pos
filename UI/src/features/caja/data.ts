import { api } from '@/api'
import { ApiError } from '@/api/client'
import type { Page } from '@/features/empresa/model'

export type SesionCaja = {
  id: number
  sucursalId: number
  estado: 'ABIERTA' | 'CERRADA'
  abiertoEn: string
  cerradoEn: string | null
  efectivoInicial: number
  efectivoCierre: number | null
  efectivoEsperado: number | null
  diferencia: number | null
  totalVentas: number
  totalEfectivo: number
  totalTarjeta: number
  totalTransferencia: number
  cantidadVentas: number
  notas: string | null
  dolares?: { recibido: number; contado: number | null; diferencia: number | null } | null
}

export async function obtenerCajaActual(signal: AbortSignal) {
  try {
    return await api<SesionCaja>('cajas/actual', { signal })
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

export function listarCierres(pagina: number, signal: AbortSignal) {
  return api<Page<SesionCaja>>(`cajas?estado=CERRADA&page=${pagina}&size=12&sort=cerradoEn,desc&sort=id,desc`, { signal })
}

export function abrirCaja(efectivoInicial: number) {
  return api<SesionCaja>('cajas', {
    method: 'POST',
    body: JSON.stringify({ efectivoInicial }),
    readConflictDetail: true,
  })
}

export function cerrarCaja(id: number, efectivoCierre: number, notas: string | null, efectivoCierreUsd?: number) {
  return api<SesionCaja>(`cajas/${id}/cierre`, {
    method: 'PATCH',
    body: JSON.stringify({ efectivoCierre, notas, efectivoCierreUsd }),
    readConflictDetail: true,
  })
}
