import { api } from '@/api'
import type { Page } from '@/features/empresa/model'

export type Existencia = {
  id: number
  varianteId: number
  sucursalId: number
  producto: string
  sku: string
  talla: string | null
  color: string | null
  sucursal: string
  stock: number
  stockMinimo: number
  stockMaximo: number | null
}

export function listarExistencias(pagina: number, signal: AbortSignal, soloAlertas = false, tamano = 20) {
  const ruta = soloAlertas ? 'inventarios/alertas' : 'inventarios'
  const orden = soloAlertas ? '' : '&sort=id,desc'
  return api<Page<Existencia>>(`${ruta}?page=${pagina}&size=${tamano}${orden}`, { signal })
}

export const eventoStockActualizado = 'boutique:stock-actualizado'

export function informarStockActualizado() {
  window.dispatchEvent(new Event(eventoStockActualizado))
}

export async function guardarLimites(id: number, limites: Pick<Existencia, 'stockMinimo' | 'stockMaximo'>) {
  const existencia = await api<Existencia>(`inventarios/${id}/limites`, {
    method: 'PUT',
    body: JSON.stringify(limites),
  })
  informarStockActualizado()
  return existencia
}
