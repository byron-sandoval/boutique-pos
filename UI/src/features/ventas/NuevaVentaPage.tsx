import { useCallback, useId, useState } from 'react'
import { Banknote, Check, CheckCircle, Coins, CreditCard, Image, Minus, Package, Plus, Printer, Search, ShoppingBag, ShoppingCart, Tag, Trash2, UserRound, UserRoundSearch } from 'lucide-react'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { CategoriaSelect } from '@/components/catalogo/CategoriaSelect'
import { RecordDialog } from '@/features/empresa/RecordDialog'
import { useRemote, useSave } from '@/features/empresa/hooks'
import { tonoVariante } from '@/features/productos/colores-variantes'
import { PanelLink } from '@/routes/PanelLink'
import { cargarPuntoVenta, registrarClienteVenta, registrarVenta } from './data'
import type { ArticuloVenta, ClienteVenta, PuntoVenta, VarianteDisponible } from './data'
import { TicketVenta } from './TicketVenta'
import type { DatosTicket } from './TicketVenta'
import { calcularCobro, convertirDolares, leerImporte } from './importes'
import { useCatalogoVenta } from './useCatalogoVenta'
import type { ReinicioCatalogo } from './useCatalogoVenta'
import './ventas.css'

const moneda = new Intl.NumberFormat('es-NI', { style: 'currency', currency: 'NIO', currencyDisplay: 'narrowSymbol' })
const montoDecimal = new Intl.NumberFormat('es-NI', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const precio = (centavos: number) => moneda.format(centavos / 100)
const normalizar = (texto: string | null) => (texto ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
type Seleccion = { varianteId: number; cantidad: number }
type Linea = Seleccion & { articulo: ArticuloVenta; variante: VarianteDisponible; bruto: number }

const cargarPuntoInicial = (signal: AbortSignal) => cargarPuntoVenta(signal)

export function NuevaVentaPage() {
  const { result, reload } = useRemote(cargarPuntoInicial)

  return <div className="venta-page">
    {result.status === 'loading' && <p role="status">Cargando punto de venta…</p>}
    {result.status === 'error' && <Card className="venta-aviso">
      <p className="notice error" role="alert">{result.message}</p>
      <Button variant="outline" onClick={reload}>Reintentar</Button>
    </Card>}
    {result.status === 'ready' && <Mostrador puntoInicial={result.data} />}
  </div>
}

function Mostrador({ puntoInicial }: { puntoInicial: PuntoVenta }) {
  const [punto, setPunto] = useState(puntoInicial)
  const [busqueda, setBusqueda] = useState('')
  const [categoria, setCategoria] = useState('')
  const [carrito, setCarrito] = useState<Seleccion[]>([])
  const [clienteId, setClienteId] = useState<number | null>(null)
  const [serieId, setSerieId] = useState(punto.series[0]?.id ?? 0)
  const [descuento, setDescuento] = useState('')
  const [efectivo, setEfectivo] = useState('')
  const [monedaRecibida, setMonedaRecibida] = useState<'NIO' | 'USD'>('NIO')
  const [metodoCobro, setMetodoCobro] = useState<'EFECTIVO' | 'TARJETA'>('EFECTIVO')
  const [referenciaPago, setReferenciaPago] = useState('')
  const [pagoAprobado, setPagoAprobado] = useState(false)
  const [articuloElegido, setArticuloElegido] = useState<ArticuloVenta | null>(null)
  const [buscandoCliente, setBuscandoCliente] = useState(false)
  const [cobrando, setCobrando] = useState(false)
  const [ticket, setTicket] = useState<DatosTicket | null>(null)
  const venta = ticket?.venta
  const [cobroIncierto, setCobroIncierto] = useState(false)
  const [aviso, setAviso] = useState('')
  const cobrar = useSave()
  const actualizar = useSave()

  const [reinicioCatalogo, setReinicioCatalogo] = useState<ReinicioCatalogo>({ inicial: puntoInicial.catalogo })
  const recibirArticulos = useCallback((nuevos: ArticuloVenta[]) => {
    setPunto(actual => {
      const cache = new Map(actual.articulos.map(articulo => [articulo.id, articulo]))
      for (const articulo of nuevos) {
        const previo = cache.get(articulo.id)
        cache.set(articulo.id, { ...articulo, variantes: [...new Map([...(previo?.variantes ?? []), ...articulo.variantes]
          .map(variante => [variante.id, variante])).values()] })
      }
      return { ...actual, articulos: [...cache.values()] }
    })
  }, [])
  const { observarLimite, ...catalogo } = useCatalogoVenta(busqueda.trim(), categoria, reinicioCatalogo, recibirArticulos)
  const consulta = normalizar(busqueda.trim())
  const articulos = catalogo.articulos.flatMap(articulo => {
    if (categoria && String(articulo.categoriaId) !== categoria) return []
    if ([articulo.nombre, articulo.codigo].some(valor => normalizar(valor).includes(consulta))) return [articulo]
    const variantes = articulo.variantes.filter(variante =>
      [variante.sku, variante.codigoBarras].some(valor => normalizar(valor).includes(consulta)))
    return variantes.length ? [{ ...articulo, variantes }] : []
  })
  const variantes = new Map(punto.articulos.flatMap(articulo =>
    articulo.variantes.map(variante => [variante.id, { articulo, variante }] as const)))
  const lineas: Linea[] = carrito.flatMap(seleccion => {
    const datos = variantes.get(seleccion.varianteId)
    return datos ? [{ ...seleccion, ...datos, bruto: Math.round(datos.articulo.precio * 100) * seleccion.cantidad }] : []
  })
  const totales = calcularCobro(lineas.map(linea => linea.bruto), descuento.trim() ? leerImporte(descuento) : 0, punto.config.porcentajeIva)
  const recibido = leerImporte(efectivo)
  const recibidoNio = monedaRecibida === 'USD' ? convertirDolares(recibido, punto.config.tipoCambioDolar) : recibido
  const vuelto = totales && recibidoNio !== null && recibidoNio >= totales.total ? recibidoNio - totales.total : null
  const cobroValido = metodoCobro === 'EFECTIVO' ? vuelto !== null : referenciaPago.trim().length > 0 && pagoAprobado
  const cliente = punto.clientes.find(persona => persona.id === clienteId)
  const serie = punto.series.find(factura => factura.id === serieId)

  function ajustarCantidad(variante: VarianteDisponible, cambio: number) {
    setCarrito(anterior => {
      const linea = anterior.find(item => item.varianteId === variante.id)
      const cantidad = (linea?.cantidad ?? 0) + cambio
      if (cantidad > variante.stock || (!linea && (cantidad <= 0 || anterior.length >= 500))) return anterior
      if (!linea) return [...anterior, { varianteId: variante.id, cantidad }]
      if (cantidad <= 0) return anterior.filter(item => item !== linea)
      return anterior.map(item => item === linea ? { ...item, cantidad } : item)
    })
  }

  function limpiar() {
    setCarrito([])
    setDescuento('')
    setEfectivo('')
    setMonedaRecibida('NIO')
    setClienteId(null)
  }

  function actualizarCatalogo() {
    setAviso('')
    void actualizar.save(() => cargarPuntoVenta(new AbortController().signal, [...new Set(lineas.map(linea => linea.articulo.id))]), datos => {
      cobrar.clearError()
      const stock = new Map(datos.articulos.flatMap(articulo => articulo.variantes.map(variante => [variante.id, variante.stock] as const)))
      const revisado = datos.sucursalId !== punto.sucursalId ? [] : carrito.flatMap(linea => {
        const cantidad = Math.min(linea.cantidad, stock.get(linea.varianteId) ?? 0)
        return cantidad > 0 ? [{ ...linea, cantidad }] : []
      })
      if (JSON.stringify(revisado) !== JSON.stringify(carrito)) setAviso('Ajustamos el carrito a las existencias disponibles.')
      setCarrito(revisado)
      setPunto(datos)
      setReinicioCatalogo({ inicial: datos.catalogo })
      if (!datos.series.some(factura => factura.id === serieId)) setSerieId(datos.series[0]?.id ?? 0)
      if (!datos.clientes.some(persona => persona.id === clienteId)) setClienteId(null)
    })
  }

  function abrirCobro(metodo: 'EFECTIVO' | 'TARJETA') {
    cobrar.clearError()
    setMetodoCobro(metodo)
    setEfectivo('')
    setMonedaRecibida('NIO')
    setReferenciaPago('')
    setPagoAprobado(false)
    setCobrando(true)
  }

  function confirmarCobro() {
    const caja = punto.caja
    if (!caja || !serie || !totales || !cobroValido || !lineas.length || cobroIncierto) return
    if (metodoCobro === 'EFECTIVO' && monedaRecibida === 'USD' && (!punto.config.tipoCambioDolar || recibido === null || recibidoNio === null)) return
    void cobrar.save(async () => {
      try {
        return await registrarVenta({
          sesionCajaId: caja.id, clienteId: cliente?.id ?? null, monedaId: punto.config.monedaId,
          serieFacturaId: serie.id, metodoPago: metodoCobro,
          importeRecibido: metodoCobro === 'EFECTIVO' && recibidoNio !== null ? recibidoNio / 100 : null,
          ...(metodoCobro === 'EFECTIVO' && monedaRecibida === 'USD' && recibido !== null && punto.config.tipoCambioDolar ? {
            pagoDolares: { importeRecibido: recibido / 100, tipoCambioEsperado: punto.config.tipoCambioDolar },
          } : {}),
          ...(metodoCobro === 'TARJETA' ? { referenciaPago: referenciaPago.trim() } : {}),
          totalEsperado: totales.total / 100,
          detalles: lineas.map(({ varianteId, cantidad }, indice) => ({ varianteId, cantidad, descuento: totales.descuentos[indice] / 100 })),
        })
      } catch (error) {
        if (!(error instanceof ApiError) || error.status === 0 || error.status >= 500) setCobroIncierto(true)
        throw error
      }
    }, resultado => {
      const vendidos = new Map(carrito.map(linea => [linea.varianteId, linea.cantidad]))
      setPunto(anterior => ({ ...anterior, catalogo: null, articulos: anterior.articulos.flatMap(articulo => {
        const disponibles = articulo.variantes.map(variante => ({
          ...variante, stock: variante.stock - (vendidos.get(variante.id) ?? 0),
        })).filter(variante => variante.stock > 0)
        return disponibles.length ? [{ ...articulo, variantes: disponibles }] : []
      }) }))
      setReinicioCatalogo({ inicial: null })
      limpiar()
      setCobrando(false)
      setTicket({
        venta: resultado,
        emisor: punto.config.emisor,
        cliente: cliente?.nombre ?? 'Consumidor final',
        productos: new Map(lineas.map(({ varianteId, articulo, variante }) => [
          varianteId, { nombre: articulo.nombre, variante: [variante.talla, variante.color].filter(Boolean).join(' · ') },
        ])),
      })
    })
  }

  return <div className="venta-layout">
    <section aria-label="Catálogo de venta" className="venta-catalogo">
      <div className="venta-filtros">
        <div className="venta-busqueda">
          <Search size={18} aria-hidden="true" />
          <input aria-label="Buscar producto" placeholder="Buscar por nombre, SKU o código de barras…"
            maxLength={100} value={busqueda} onChange={event => setBusqueda(event.target.value)} />
        </div>
        <CategoriaSelect categorias={punto.categorias} value={categoria} onChange={setCategoria} label="Categoría" />
      </div>
      {aviso && <p role="status" className="notice">{aviso}</p>}
      {actualizar.error && <p role="alert" className="notice error">{actualizar.error}</p>}
      {!catalogo.cargando && !catalogo.error && !articulos.length && <p className="venta-vacio">No hay productos disponibles que coincidan con la búsqueda.</p>}
      <div className="venta-productos">
        {articulos.map(articulo => <TarjetaProducto key={articulo.id} articulo={articulo}
          disabled={actualizar.busy || articulo.variantes.every(variante =>
            (carrito.find(linea => linea.varianteId === variante.id)?.cantidad ?? 0) >= variante.stock)} onSelect={() => {
          if (articulo.variantes.length === 1) ajustarCantidad(articulo.variantes[0], 1)
          else setArticuloElegido(articulo)
        }} />)}
      </div>
      {catalogo.cargando && <p role="status">Cargando productos…</p>}
      {catalogo.error && <p className="notice error" role="alert">{catalogo.error}</p>}
      <div ref={observarLimite}>
        {catalogo.hayMas && <Button type="button" variant="outline" disabled={catalogo.cargando || actualizar.busy}
          onClick={catalogo.cargarMas}>{catalogo.error ? 'Reintentar productos' : 'Cargar más productos'}</Button>}
      </div>
    </section>
    <aside className="venta-derecha" aria-label="Cliente y carrito">
      <Card className="venta-panel venta-carrito-panel">
        <h2 className="venta-panel-titulo"><ShoppingCart size={18} aria-hidden="true" />Carrito de venta</h2>
        <div className="venta-carrito">
          <div className="venta-cliente">
            <span className="venta-cliente-icono"><UserRound size={20} aria-hidden="true" /></span>
            <div className="venta-cliente-datos"><small>Cliente</small><strong>{cliente?.nombre ?? 'Consumidor final'}</strong></div>
            <Button variant="outline" className="venta-cambiar-cliente" disabled={actualizar.busy}
              onClick={() => setBuscandoCliente(true)}>
              <UserRoundSearch size={16} aria-hidden="true" />Cambiar cliente
            </Button>
          </div>
          {punto.series.length > 1 && <label className="venta-campo">Serie de factura
            <select value={serieId} disabled={actualizar.busy} onChange={event => setSerieId(Number(event.target.value))}>
              {punto.series.map(factura => <option key={factura.id} value={factura.id}>{factura.prefijo}</option>)}
            </select>
          </label>}
          {!serie && <p role="alert" className="notice error">Activa una serie de factura para esta sucursal.</p>}
          <div className="venta-productos-toolbar">
            <h3>Productos <span className="venta-productos-contador">{lineas.length}</span></h3>
            <Button variant="ghost" size="sm" className="venta-limpiar" aria-label="Limpiar carrito" title="Limpiar carrito"
              disabled={!lineas.length || actualizar.busy} onClick={limpiar}>
              <Trash2 size={16} aria-hidden="true" />Limpiar
            </Button>
          </div>
          <div className="venta-lista-carrito" role="region" aria-label="Productos del carrito"
            tabIndex={lineas.length ? 0 : undefined}>
            <table className="venta-tabla-carrito">
              <colgroup><col /><col className="venta-col-cantidad" /><col className="venta-col-subtotal" /><col className="venta-col-acciones" /></colgroup>
              <thead><tr>
                <th scope="col">Producto</th><th scope="col">Cantidad</th><th scope="col">Subtotal</th>
                <th scope="col"><span className="sr-only">Acciones</span></th>
              </tr></thead>
              <tbody>{!lineas.length ? <tr><td colSpan={4} className="venta-carrito-vacio">
                <p className="venta-vacio">Agrega productos del catálogo para comenzar.</p>
              </td></tr> : lineas.map(linea => <tr key={linea.varianteId}>
                <td><div className="venta-linea-producto">
                  <Foto articulo={linea.articulo} />
                  <div className="venta-linea-nombre">
                    <strong>{linea.articulo.nombre}</strong>
                    {detalleVariante(linea.variante) && <small>{detalleVariante(linea.variante)}</small>}
                    <small>{moneda.format(linea.articulo.precio)}</small>
                  </div>
                </div></td>
                <td><div className="venta-cantidad">
                  <Button variant="ghost" size="icon-sm" aria-label={`Quitar una unidad de ${linea.variante.sku}`}
                    disabled={actualizar.busy} onClick={() => ajustarCantidad(linea.variante, -1)}><Minus size={14} /></Button>
                  <span>{linea.cantidad}</span>
                  <Button variant="ghost" size="icon-sm" aria-label={`Agregar una unidad de ${linea.variante.sku}`}
                    disabled={actualizar.busy || linea.cantidad >= linea.variante.stock}
                    onClick={() => ajustarCantidad(linea.variante, 1)}><Plus size={14} /></Button>
                </div></td>
                <td className="venta-linea-importe"><strong>{precio(linea.bruto)}</strong></td>
                <td><Button variant="ghost" size="icon-sm" className="venta-quitar" aria-label={`Quitar ${linea.variante.sku} del carrito`}
                  disabled={actualizar.busy} onClick={() => ajustarCantidad(linea.variante, -linea.cantidad)}><Trash2 size={15} /></Button></td>
              </tr>)}</tbody>
            </table>
          </div>
          <div className="venta-totales venta-resumen-importes">
            <div><span>Subtotal</span><strong>{precio(lineas.reduce((suma, linea) => suma + linea.bruto, 0))}</strong></div>
            <label><span>Descuento (C$)</span><input inputMode="decimal" maxLength={13} value={descuento}
              onChange={event => setDescuento(event.target.value)} placeholder="0.00" disabled={!lineas.length} /></label>
            <div><span>IVA ({punto.config.porcentajeIva}%)</span><strong>{totales ? precio(totales.iva) : '—'}</strong></div>
          </div>
          {!totales && <p className="notice error" role="alert">Revisa el descuento y el importe de la venta.</p>}
          <div className="venta-total"><span>Total a pagar</span><strong>{totales ? precio(totales.total) : '—'}</strong></div>
          <p className="venta-metodos-etiqueta">Método de pago</p>
          <div className="venta-acciones venta-metodos-cobro">
            <Button className="venta-cobrar"
              disabled={!punto.caja || !lineas.length || !totales || !serie || actualizar.busy || cobroIncierto}
              onClick={() => abrirCobro('EFECTIVO')}>
              <Banknote size={18} aria-hidden="true" />Cobrar en efectivo
            </Button>
            <Button variant="outline" className="venta-cobrar-tarjeta"
              disabled={!punto.caja || !lineas.length || !totales || !serie || actualizar.busy || cobroIncierto}
              onClick={() => abrirCobro('TARJETA')}>
              <CreditCard size={18} aria-hidden="true" />Cobrar con tarjeta
            </Button>
          </div>
          {!punto.caja && <p className="venta-caja-requerida">
            Caja cerrada. <PanelLink className="text-link" href="/caja">Abrir caja para cobrar</PanelLink>
          </p>}
          {cobroIncierto && <p className="notice error" role="alert">No se pudo confirmar el cobro. Verifica si se registró antes de volver a cobrar.</p>}
          {cobrar.error && !cobroIncierto && <Button variant="ghost" disabled={actualizar.busy} onClick={actualizarCatalogo}>
            {actualizar.busy ? 'Revisando…' : 'Revisar precios y stock'}
          </Button>}
        </div>
      </Card>
    </aside>
    {articuloElegido && <SelectorVariante articulo={articuloElegido} carrito={carrito}
      onClose={() => setArticuloElegido(null)}
      onSelect={variante => { ajustarCantidad(variante, 1); setArticuloElegido(null) }} />}
    {buscandoCliente && <SelectorCliente clientes={punto.clientes} clienteActualId={clienteId} onClose={() => setBuscandoCliente(false)}
      onSelect={id => { setClienteId(id); setBuscandoCliente(false) }}
      onCreated={nuevo => {
        setPunto(anterior => ({ ...anterior, clientes: [nuevo, ...anterior.clientes] }))
        setClienteId(nuevo.id)
        setBuscandoCliente(false)
      }} />}
    {cobrando && totales && <RecordDialog title={metodoCobro === 'TARJETA' ? 'Cobrar con tarjeta' : 'Cobrar en efectivo'}
      description={metodoCobro === 'TARJETA' ? 'Registra el pago aprobado en la terminal.' : 'Ingresa cuánto te entregó el cliente.'}
      className="venta-cobro" busy={cobrar.busy} onClose={() => setCobrando(false)}>
      <form className="venta-dialogo" onSubmit={event => { event.preventDefault(); confirmarCobro() }}>
        <div className="venta-total"><span>Total a pagar</span><strong>{precio(totales.total)}</strong></div>
        {metodoCobro === 'EFECTIVO' ? <>
        <label className="venta-cobro-campo">Moneda recibida
          <select value={monedaRecibida} disabled={cobrar.busy} onChange={event => {
            setMonedaRecibida(event.currentTarget.value === 'USD' ? 'USD' : 'NIO')
            setEfectivo('')
            cobrar.clearError()
          }}>
            <option value="NIO">Córdobas (C$)</option>
            {punto.config.tipoCambioDolar != null && <option value="USD">Dólares (US$)</option>}
          </select>
        </label>
        {monedaRecibida === 'USD' && punto.config.tipoCambioDolar != null && <p className="business-help">
          1 USD = C$ {punto.config.tipoCambioDolar.toLocaleString('es-NI', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
        </p>}
        <label className="venta-cobro-campo">Efectivo recibido ({monedaRecibida === 'USD' ? 'US$' : 'C$'})
          <span className="venta-cobro-monto">
            <span className="venta-cobro-icono"><Banknote size={20} aria-hidden="true" /></span>
            <input name="efectivo" inputMode="decimal" value={efectivo} maxLength={13} autoFocus required disabled={cobrar.busy}
              onChange={event => setEfectivo(event.target.value)} placeholder="0.00" />
          </span>
        </label>
        <div className="venta-cobro-campo">
          {monedaRecibida === 'USD' && <p className="business-help">
            Equivalente en córdobas: {recibidoNio === null ? '—' : precio(recibidoNio)}
          </p>}
          <span>Cambio (C$)</span>
          <output className="venta-cobro-monto venta-cobro-vuelto" aria-label="Cambio en córdobas">
            <span className="venta-cobro-icono"><Coins size={20} aria-hidden="true" /></span>
            <strong>{vuelto === null ? '—' : montoDecimal.format(vuelto / 100)}</strong>
          </output>
        </div>
        {efectivo && vuelto === null && <p>Ingresa un monto válido que cubra el total.</p>}
        </> : <>
          <label className="venta-cobro-campo">Referencia del voucher
            <input value={referenciaPago} maxLength={80} required autoFocus disabled={cobrar.busy}
              autoComplete="off" placeholder="Número de operación o autorización"
              onChange={event => setReferenciaPago(event.currentTarget.value)} />
          </label>
          <label className="venta-pago-aprobado">
            <input type="checkbox" checked={pagoAprobado} required disabled={cobrar.busy}
              onChange={event => setPagoAprobado(event.currentTarget.checked)} />
            El pago fue aprobado en la terminal.
          </label>
        </>}
        {cobrar.error && <p role="alert" className="notice error">{cobrar.error}</p>}
        <div className="venta-acciones venta-selector-acciones">
          <Button type="button" variant="outline" disabled={cobrar.busy} onClick={() => setCobrando(false)}>Volver</Button>
          <Button type="submit" disabled={!cobroValido || cobrar.busy || cobroIncierto}>{cobrar.busy ? 'Registrando…' : metodoCobro === 'TARJETA' ? 'Registrar pago con tarjeta' : 'Confirmar cobro'}</Button>
        </div>
      </form>
    </RecordDialog>}
    {ticket && <TicketVenta {...ticket} />}
    {venta && <RecordDialog title="Venta registrada" description={`Factura ${venta.numeroFactura}`}
      className="venta-registrada" headingIcon={<CheckCircle size={22} aria-hidden="true" />} busy={false} onClose={() => setTicket(null)}>
      <div className="venta-dialogo">
        <div className="venta-totales">
          {venta.pagoDolares && <div><span>Recibido en dólares</span><strong>US$ {montoDecimal.format(venta.pagoDolares.importeRecibido)}</strong></div>}
          <div><span>Total cobrado</span><strong>{moneda.format(venta.total)}</strong></div>
          {venta.metodoPago === 'TARJETA'
            ? <><div><span>Método de pago</span><strong>Tarjeta</strong></div>
              <div><span>Referencia</span><strong>{venta.referenciaPago}</strong></div></>
            : <div><span>Cambio</span><strong>{moneda.format(venta.cambio)}</strong></div>}
        </div>
        <div className="venta-acciones venta-selector-acciones">
          <Button variant="outline" onClick={() => setTicket(null)}>Nueva venta</Button>
          <Button onClick={() => window.print()}><Printer size={16} aria-hidden="true" />Imprimir ticket</Button>
        </div>
      </div>
    </RecordDialog>}
  </div>
}

function SelectorVariante({ articulo, carrito, onClose, onSelect }: {
  articulo: ArticuloVenta
  carrito: Seleccion[]
  onClose: () => void
  onSelect: (variante: VarianteDisponible) => void
}) {
  const [elegida, setElegida] = useState<number | null>(null)
  const opciones = articulo.variantes.map(variante => ({
    variante,
    restante: variante.stock - (carrito.find(linea => linea.varianteId === variante.id)?.cantidad ?? 0),
  }))
  const seleccion = opciones.find(({ variante, restante }) => variante.id === elegida && restante > 0)

  return <RecordDialog title={articulo.nombre} description="Elige una variante disponible."
    className="venta-selector-variantes" busy={false} onClose={onClose}>
    <form className="venta-dialogo" onSubmit={event => {
      event.preventDefault()
      if (seleccion) onSelect(seleccion.variante)
    }}>
      <fieldset className="venta-opciones-variante">
        <legend className="sr-only">Variantes del producto</legend>
        {opciones.map(({ variante, restante }) => <label className="venta-opcion-variante" key={variante.id}>
          <span className="venta-opcion-talla">{variante.talla || 'Sin talla'}</span>
          <span className="venta-opcion-datos">
            <strong>{variante.color || 'Sin color'}</strong>
            <small><Package size={14} aria-hidden="true" />
              {restante} {restante === 1 ? 'unidad disponible' : 'unidades disponibles'}
            </small>
          </span>
          <input type="radio" name="variante" checked={elegida === variante.id} disabled={restante <= 0}
            onChange={() => setElegida(variante.id)} />
        </label>)}
      </fieldset>
      <div className="venta-acciones venta-selector-acciones">
        <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
        <Button type="submit" disabled={!seleccion}>Seleccionar</Button>
      </div>
    </form>
  </RecordDialog>
}

function detalleVariante(variante: VarianteDisponible) {
  return [variante.talla ? `Talla ${variante.talla}` : null, variante.color].filter(Boolean).join(' · ')
}

function Foto({ articulo }: { articulo: ArticuloVenta }) {
  return <div className="venta-foto">
    {articulo.imagenUrl ? <img src={articulo.imagenUrl} alt="" loading="lazy" /> : <Image size={24} aria-hidden="true" />}
  </div>
}

function TarjetaProducto({ articulo, disabled, onSelect }: { articulo: ArticuloVenta; disabled: boolean; onSelect: () => void }) {
  const tallas = [...new Set(articulo.variantes.map(variante => variante.talla).filter(Boolean))]
  const colores = [...new Set(articulo.variantes.map(variante => variante.color).filter(Boolean))]
  const stock = articulo.variantes.reduce((cantidad, variante) => cantidad + variante.stock, 0)
  return <button type="button" className="venta-producto" disabled={disabled} onClick={onSelect}>
    <div className="venta-producto-imagen"><Foto articulo={articulo} /><span>Stock: {stock}</span></div>
    <div className="venta-producto-datos">
      <strong>{articulo.nombre}</strong>
      {articulo.marca?.trim() && <small className="venta-producto-marca"><Tag size={12} aria-hidden="true" />{articulo.marca.trim()}</small>}
      <b>{moneda.format(articulo.precio)}</b>
      {(tallas.length > 0 || colores.length > 0) && <div className="venta-variantes">
        <div className="venta-variantes-fila">
          {tallas.map(talla => <span className="venta-variante-etiqueta" key={talla}>{talla}</span>)}
        </div>
        <div className="venta-variantes-fila">
          {colores.map(color => {
            const tono = tonoVariante(color)
            return tono
              ? <span className="venta-variante-color" key={color} style={{ backgroundColor: tono }}
                role="img" aria-label={`Color ${color}`} title={color ?? undefined} />
              : <span className="venta-variante-etiqueta" key={color}>{color}</span>
          })}
        </div>
      </div>}
    </div>
  </button>
}

function SelectorCliente({ clientes, clienteActualId, onClose, onSelect, onCreated }: {
  clientes: ClienteVenta[]
  clienteActualId: number | null
  onClose: () => void
  onSelect: (id: number | null) => void
  onCreated: (cliente: ClienteVenta) => void
}) {
  const [busqueda, setBusqueda] = useState('')
  const [creando, setCreando] = useState(false)
  const [seleccionado, setSeleccionado] = useState(clienteActualId)
  const id = useId()
  const consulta = normalizar(busqueda.trim())
  const consultaCedula = consulta.replace(/[\s\p{Pd}]/gu, '')
  const coinciden = clientes.filter(cliente =>
    normalizar(cliente.nombre).includes(consulta)
    || (consultaCedula.length > 0 && normalizar(cliente.cedula).replace(/[\s\p{Pd}]/gu, '').includes(consultaCedula)))
  const seleccionVisible = seleccionado === null || coinciden.some(cliente => cliente.id === seleccionado)

  if (creando) return <NuevoClienteVenta onClose={() => setCreando(false)} onSaved={onCreated} />

  return <RecordDialog title="Elegir cliente" description="Selecciona un cliente para la venta."
    className="venta-selector-cliente" headingIcon={<span className="venta-cliente-icono"><UserRound size={19} aria-hidden="true" /></span>}
    busy={false} onClose={onClose}>
    <form className="venta-dialogo" onSubmit={event => {
      event.preventDefault()
      if (seleccionVisible) onSelect(seleccionado)
    }}>
      <div className="venta-cliente-filtros">
        <label className="venta-busqueda" htmlFor={id}>
          <Search size={17} aria-hidden="true" />
          <input id={id} type="search" aria-label="Buscar por nombre o cédula"
            placeholder="Buscar por nombre o cédula…" autoComplete="off" autoFocus
            value={busqueda} onChange={event => setBusqueda(event.target.value)}
            onKeyDown={event => { if (event.key === 'Enter') event.preventDefault() }} />
        </label>
        <Button type="button" onClick={() => setCreando(true)}><Plus size={16} aria-hidden="true" />Nuevo cliente</Button>
      </div>
      <fieldset className="venta-clientes-lista">
        <legend className="sr-only">Clientes disponibles</legend>
        <label className="venta-opcion-cliente">
          <span className="venta-cliente-icono"><ShoppingBag size={18} aria-hidden="true" /></span>
          <span><strong>Consumidor final</strong><small>Venta sin datos del cliente</small></span>
          <input type="radio" name="cliente" checked={seleccionado === null} onChange={() => setSeleccionado(null)} />
        </label>
        {coinciden.map(cliente => {
          const datos = [
            cliente.cedula && `Cédula: ${cliente.cedula}`,
            cliente.pasaporte && `Pasaporte: ${cliente.pasaporte}`,
            cliente.telefono && `Tel.: ${cliente.telefono}`,
          ].filter(Boolean).join(' · ')
          return <label className="venta-opcion-cliente" key={cliente.id}>
            <span className="venta-cliente-icono"><UserRound size={18} aria-hidden="true" /></span>
            <span><strong>{cliente.nombre}</strong>{datos && <small>{datos}</small>}</span>
            <input type="radio" name="cliente" checked={seleccionado === cliente.id} onChange={() => setSeleccionado(cliente.id)} />
          </label>
        })}
        {!coinciden.length && <p className="venta-vacio">No se encontraron clientes registrados.</p>}
      </fieldset>
      <div className="venta-acciones venta-selector-acciones">
        <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
        <Button type="submit" disabled={!seleccionVisible}><Check size={16} aria-hidden="true" />Seleccionar</Button>
      </div>
    </form>
  </RecordDialog>
}

function NuevoClienteVenta({ onClose, onSaved }: {
  onClose: () => void
  onSaved: (cliente: ClienteVenta) => void
}) {
  const { busy, error, save } = useSave()
  const [tipoDocumento, setTipoDocumento] = useState<'cedula' | 'pasaporte'>('cedula')
  const [documentos, setDocumentos] = useState({ cedula: '', pasaporte: '' })

  return <RecordDialog title="Nuevo cliente" description="Solo el nombre es obligatorio."
    className="venta-nuevo-cliente" busy={busy} onClose={onClose}>
    <form className="business-form" onSubmit={evento => {
      evento.preventDefault()
      const formulario = new FormData(evento.currentTarget)
      const leer = (campo: string) => String(formulario.get(campo) ?? '').trim()

      void save(async () => {
        const nombre = leer('nombre')
        if (!nombre) throw new Error('Escribe el nombre del cliente.')
        const documento = leer('documento') || null
        return registrarClienteVenta({
          nombre,
          cedula: tipoDocumento === 'cedula' ? documento : null,
          pasaporte: tipoDocumento === 'pasaporte' ? documento : null,
          telefono: leer('telefono') || null,
        })
      }, onSaved)
    }}>
      <fieldset className="business-fields" disabled={busy}>
        <label className="business-field-wide">Nombre<input name="nombre" maxLength={100} required autoFocus /></label>
        <div className="business-field-wide venta-documento-cliente">
          <label>Tipo de documento
            <select value={tipoDocumento} onChange={evento =>
              setTipoDocumento(evento.target.value === 'pasaporte' ? 'pasaporte' : 'cedula')}>
              <option value="cedula">Cédula</option>
              <option value="pasaporte">Pasaporte</option>
            </select>
          </label>
          <label>Número de documento
            <input name="documento" maxLength={tipoDocumento === 'cedula' ? 20 : 30} value={documentos[tipoDocumento]}
              onChange={evento => {
                const valor = evento.target.value
                setDocumentos(anterior => ({ ...anterior, [tipoDocumento]: valor }))
              }} />
          </label>
        </div>
        <label className="business-field-wide">Teléfono<input name="telefono" type="tel" maxLength={20} /></label>
      </fieldset>
      {error && <p className="notice error" role="alert">{error}</p>}
      <div className="business-form-actions">
        <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancelar</Button>
        <Button type="submit" disabled={busy}>{busy ? 'Guardando…' : 'Guardar y seleccionar'}</Button>
      </div>
    </form>
  </RecordDialog>
}
