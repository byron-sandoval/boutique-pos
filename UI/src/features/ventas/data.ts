import { api } from '@/api'
import { listarPaginas } from '@/api/paginas'
import { obtenerCajaActual } from '@/features/caja/data'
import type { Page } from '@/features/empresa/model'
import { informarStockActualizado } from '@/features/inventario/data'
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
export type ArticuloVenta = Pick<Producto, 'id' | 'categoriaId' | 'codigo' | 'nombre' | 'marca' | 'precio' | 'imagenUrl' | 'activo'> & { variantes: VarianteDisponible[] }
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

export function cargarCatalogoVenta(pagina: number, busqueda: string, categoriaId: string, signal: AbortSignal, productoIds: number[] = []) {
  const params = new URLSearchParams({ page: String(pagina) })
  if (busqueda.trim()) params.set('busqueda', busqueda.trim())
  if (categoriaId) params.set('categoriaId', categoriaId)
  if (productoIds.length) params.set('productoIds', productoIds.join(','))
  return api<Page<ArticuloVenta>>(`ventas/catalogo?${params}`, { signal })
}

export async function cargarPuntoVenta(signal: AbortSignal, productosCarrito: number[] = []) {
  const [caja, config] = await Promise.all([
    obtenerCajaActual(signal),
    api<{ sucursalId: number; monedaId: number; porcentajeIva: number; emisor?: EmisorTicket; tipoCambioDolar?: number | null }>(
      'ventas/configuracion', { signal, readConflictDetail: true }),
  ])
  const sucursalId = caja?.sucursalId ?? config.sucursalId
  const [series, catalogo, categorias, clientes, seleccion] = await Promise.all([
    listarPaginas(pagina => api<Page<SerieVenta>>(
      `series-factura?sucursalId=${sucursalId}&activa=true&page=${pagina}&size=100&sort=id,asc`, { signal }), signal),
    cargarCatalogoVenta(0, '', '', signal),
    listarPaginas(pagina => api<Page<Referencia>>(
      `categorias?page=${pagina}&size=100&sort=nombre,asc&sort=id,asc`, { signal }), signal),
    listarPaginas(pagina => api<Page<ClienteVenta>>(
      `clientes?page=${pagina}&size=100&sort=nombre,asc&sort=id,asc`, { signal }), signal),
    productosCarrito.length ? listarPaginas(pagina => cargarCatalogoVenta(pagina, '', '', signal, productosCarrito), signal) : Promise.resolve([]),
  ])
  const articulos = [...new Map([...catalogo.content, ...seleccion].map(articulo => [articulo.id, articulo])).values()]
  return { caja, sucursalId, config, series, articulos, catalogo: catalogo as Page<ArticuloVenta> | null, categorias, clientes: clientes.filter(cliente => cliente.activo) }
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
