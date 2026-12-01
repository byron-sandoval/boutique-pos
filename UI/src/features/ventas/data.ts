import { api } from '@/api'
import { listarPaginas } from '@/api/paginas'
import { obtenerCajaActual } from '@/features/caja/data'
import type { Page } from '@/features/empresa/model'
import type { Existencia } from '@/features/inventario/data'
import { informarStockActualizado } from '@/features/inventario/data'
import { listarProductos, listarVariantes } from '@/features/productos/data'
import type { Producto, Referencia, VarianteProducto } from '@/features/productos/data'

export type ClienteVenta = {
  id: number
  nombre: string
  cedula: string | null
  pasaporte: string | null
  telefono: string | null
  activo: boolean
}
type SerieVenta = { id: number; prefijo: string }
export type VarianteDisponible = VarianteProducto & { stock: number }
export type ArticuloVenta = Producto & { variantes: VarianteDisponible[] }
export type EmisorTicket = {
  nombre: string
  eslogan?: string | null
  ruc: string | null
  logoUrl: string | null
  direccion: string | null
  telefono: string | null
}

export type VentaRegistrada = {
  id: number
  registradoPor: string | null
  numeroFactura: string
  fecha: string
  subtotal: number
  descuento: number
  iva: number
  total: number
  importeRecibido: number | null
  metodoPago: 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA'
  referenciaPago: string | null
  pagoDolares?: { importeRecibido: number; tipoCambio: number; equivalenteCordobas: number } | null
  cambio: number
  detalles: { id: number; varianteId: number; cantidad: number; precioUnitario: number }[]
}

export async function cargarPuntoVenta(signal: AbortSignal) {
  const [caja, config] = await Promise.all([
    obtenerCajaActual(signal),
    api<{ sucursalId: number; monedaId: number; porcentajeIva: number; emisor?: EmisorTicket; tipoCambioDolar?: number | null }>(
      'ventas/configuracion', { signal, readConflictDetail: true }),
  ])
  const sucursalId = caja?.sucursalId ?? config.sucursalId
  const [series, productos, variantes, inventario, categorias, clientes] = await Promise.all([
    listarPaginas(pagina => api<Page<SerieVenta>>(
      `series-factura?sucursalId=${sucursalId}&activa=true&page=${pagina}&size=100&sort=id,asc`, { signal }), signal),
    listarProductos({ categoriaId: '', busqueda: '' }, signal),
    listarVariantes('', signal),
    listarPaginas(pagina => api<Page<Existencia>>(
      `inventarios?sucursalId=${sucursalId}&page=${pagina}&size=100&sort=id,asc`, { signal }), signal),
    listarPaginas(pagina => api<Page<Referencia>>(
      `categorias?page=${pagina}&size=100&sort=nombre,asc&sort=id,asc`, { signal }), signal),
    listarPaginas(pagina => api<Page<ClienteVenta>>(
      `clientes?page=${pagina}&size=100&sort=nombre,asc&sort=id,asc`, { signal }), signal),
  ])
  const existencias = new Map(inventario.map(fila => [fila.varianteId, fila.stock]))
  const variantesPorProducto = new Map<number, VarianteDisponible[]>()
  for (const variante of variantes) {
    const stock = existencias.get(variante.id) ?? 0
    if (!variante.activo || stock <= 0) continue
    const disponibles = variantesPorProducto.get(variante.productoId) ?? []
    disponibles.push({ ...variante, stock })
    variantesPorProducto.set(variante.productoId, disponibles)
  }
  const articulos: ArticuloVenta[] = productos.flatMap(producto => {
    const disponibles = variantesPorProducto.get(producto.id)
    return producto.activo && disponibles ? [{ ...producto, variantes: disponibles }] : []
  })
  return { caja, sucursalId, config, series, articulos, categorias, clientes: clientes.filter(cliente => cliente.activo) }
}

export type PuntoVenta = Awaited<ReturnType<typeof cargarPuntoVenta>>

export function registrarClienteVenta(datos: Pick<ClienteVenta, 'nombre' | 'cedula' | 'pasaporte' | 'telefono'>) {
  return api<ClienteVenta>('clientes', {
    method: 'POST',
    body: JSON.stringify({ ...datos, activo: true }),
    readConflictDetail: true,
  })
}

type Cobro = {
  pagoDolares?: { importeRecibido: number; tipoCambioEsperado: number }
  metodoPago: 'EFECTIVO' | 'TARJETA'
  referenciaPago?: string
  sesionCajaId: number
  clienteId: number | null
  monedaId: number
  serieFacturaId: number
  importeRecibido: number | null
  totalEsperado: number
  detalles: { varianteId: number; cantidad: number; descuento: number }[]
}

export async function registrarVenta(cobro: Cobro) {
  const venta = await api<VentaRegistrada>('ventas', {
    method: 'POST',
    body: JSON.stringify({ ...cobro, tipoCambioAplicado: 1 }),
    readConflictDetail: true,
  })
  informarStockActualizado()
  return venta
}
