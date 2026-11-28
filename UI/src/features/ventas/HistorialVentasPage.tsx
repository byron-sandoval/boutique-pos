import { useCallback, useState } from 'react'
import { Ban, Eye, ReceiptText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { RecordDialog } from '@/features/empresa/RecordDialog'
import { useRemote, useSave } from '@/features/empresa/hooks'
import { PaginacionCatalogo } from '@/features/productos/PaginacionCatalogo'
import { anularVenta, listarHistorialVentas, obtenerDetalleVenta } from './historial-data'
import type { EstadoVenta, MetodoPago, VentaResumen } from './historial-data'
import '@/features/empresa/empresa.css'
import './historial-ventas.css'

const fecha = new Intl.DateTimeFormat('es-NI', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Managua' })
const metodos: Record<MetodoPago, string> = { EFECTIVO: 'Efectivo', TARJETA: 'Tarjeta', TRANSFERENCIA: 'Transferencia' }

function formatearImporte(valor: number, moneda?: string | null) {
  const opciones: Intl.NumberFormatOptions = moneda && /^[A-Z]{3}$/i.test(moneda)
    ? { style: 'currency', currency: moneda }
    : { minimumFractionDigits: 2, maximumFractionDigits: 2 }
  return valor.toLocaleString('es-NI', opciones)
}

function nombreCliente(venta: VentaResumen) {
  return venta.clienteId === null ? 'Consumidor final' : venta.clienteNombre?.trim() || `Cliente #${venta.clienteId}`
}

export function HistorialVentasPage({ puedeAnular }: { puedeAnular: boolean }) {
  const [pagina, setPagina] = useState(0)
  const [estado, setEstado] = useState<EstadoVenta>('COMPLETADA')
  const [ventaSeleccionada, setVentaSeleccionada] = useState<VentaResumen | null>(null)
  const [ventaParaAnular, setVentaParaAnular] = useState<VentaResumen | null>(null)
  const [aviso, setAviso] = useState('')
  const cargar = useCallback((signal: AbortSignal) => listarHistorialVentas(pagina, estado, signal), [pagina, estado])
  const { result, reload } = useRemote(cargar)

  return <div className="business-page">
    <div className="page-heading business-page-heading"><h1>Historial de ventas</h1></div>
    {aviso && <p className="notice" role="status">{aviso}</p>}
    <Card className="business-table-card">
      <div className="business-table-toolbar">
        <div className="business-section-heading">
          <span className="business-symbol"><ReceiptText size={20} aria-hidden="true" /></span>
          <h2>Facturas registradas</h2>
        </div>
        <select className="historial-ventas-filtro" aria-label="Filtrar por estado de venta" value={estado}
          onChange={event => { setEstado(event.currentTarget.value as EstadoVenta); setPagina(0) }}>
          <option value="COMPLETADA">Todas las ventas</option>
          <option value="ANULADA">Anuladas</option>
        </select>
      </div>
      {result.status === 'loading' && <p role="status">Cargando ventas…</p>}
      {result.status === 'error' && <ErrorCarga mensaje={result.message} onRetry={reload} />}
      {result.status === 'ready' && <>
        {result.data.content.length ? <div className="business-table-scroll" role="region" aria-label="Facturas registradas" tabIndex={0}>
          <table className="business-table historial-ventas-tabla">
            <thead><tr>
              <th scope="col">Factura</th><th scope="col">Cliente</th><th scope="col">Fecha</th>
              <th scope="col">Método de pago</th><th scope="col">Total</th><th scope="col">Estado</th><th scope="col">Acciones</th>
            </tr></thead>
            <tbody>{result.data.content.map(venta => <tr key={venta.id}>
              <th scope="row">{venta.numeroFactura}</th>
              <td>{nombreCliente(venta)}</td>
              <td className="whitespace-nowrap">{fecha.format(new Date(venta.fecha))}</td>
              <td>{metodos[venta.metodoPago]}</td>
              <td className="tabular-nums whitespace-nowrap">{formatearImporte(venta.total, venta.codigoMoneda)}</td>
              <td><EstadoFactura estado={venta.estado} /></td>
              <td><div className="business-table-actions">
                <Button variant="outline" size="icon-sm" data-table-action="view" title="Ver detalle"
                  aria-label={`Ver factura ${venta.numeroFactura}`} onClick={() => setVentaSeleccionada(venta)}>
                  <Eye size={15} aria-hidden="true" />
                </Button>
                {puedeAnular && venta.estado === 'COMPLETADA' && <Button variant="outline" size="icon-sm"
                  data-table-action="deactivate" title="Anular venta" aria-label={`Anular factura ${venta.numeroFactura}`}
                  onClick={() => { setAviso(''); setVentaParaAnular(venta) }}>
                  <Ban size={15} aria-hidden="true" />
                </Button>}
              </div></td>
            </tr>)}</tbody>
          </table>
        </div> : <p>No hay ventas registradas para este filtro.</p>}
        <PaginacionCatalogo total={result.data.page.totalElements} pagina={pagina}
          totalPaginas={result.data.page.totalPages} registros="ventas" onChange={setPagina} />
      </>}
    </Card>
    {ventaSeleccionada && <DetalleVenta seleccion={ventaSeleccionada} onClose={() => setVentaSeleccionada(null)} />}
    {puedeAnular && ventaParaAnular && <AnularVentaDialog venta={ventaParaAnular}
      onClose={() => setVentaParaAnular(null)} onSaved={() => {
        setAviso(`Factura ${ventaParaAnular.numeroFactura} anulada. Se devolvió el stock y se ajustaron los totales de caja.`)
        setVentaParaAnular(null)
        setPagina(0)
        reload()
      }} />}
  </div>
}

function AnularVentaDialog({ venta, onClose, onSaved }: {
  venta: VentaResumen
  onClose: () => void
  onSaved: () => void
}) {
  const [motivo, setMotivo] = useState('')
  const { busy, error, save } = useSave()

  return <RecordDialog title="Anular venta" description={`Factura ${venta.numeroFactura}`}
    className="historial-venta-anulacion" busy={busy} onClose={onClose}>
    <form className="business-form" onSubmit={event => {
      event.preventDefault()
      if (!motivo.trim()) return
      void save(() => anularVenta(venta.id, motivo), onSaved)
    }}>
      <p>Anular venta de <strong>{formatearImporte(venta.total, venta.codigoMoneda)}</strong>. Se devolverá el stock y se ajustará la caja.</p>
      {venta.metodoPago === 'TARJETA' && <p className="business-help">
        La anulación no devuelve el pago a la tarjeta. Gestiona el reverso con la terminal o el banco.
      </p>}
      {venta.pagoDolares && <p className="business-help">
        Devuelve US$ {venta.pagoDolares.importeRecibido.toFixed(2)} y recupera {formatearImporte(venta.cambio, 'NIO')} de cambio.
      </p>}
      <p className="business-help">La caja de esta venta debe seguir abierta. No se pueden anular ventas con devoluciones registradas.</p>
      <fieldset disabled={busy}>
        <label>Motivo de anulación
          <textarea name="motivo" required maxLength={255} rows={3} autoFocus value={motivo}
            onChange={event => setMotivo(event.currentTarget.value)} />
        </label>
      </fieldset>
      {error && <p className="notice error" role="alert">{error}</p>}
      <div className="business-form-actions">
        <Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancelar</Button>
        <Button type="submit" variant="destructive" disabled={busy || !motivo.trim()}>
          {busy ? 'Anulando…' : 'Confirmar anulación'}
        </Button>
      </div>
    </form>
  </RecordDialog>
}

function DetalleVenta({ seleccion, onClose }: { seleccion: VentaResumen; onClose: () => void }) {
  const cargar = useCallback((signal: AbortSignal) => obtenerDetalleVenta(seleccion.id, signal), [seleccion.id])
  const { result, reload } = useRemote(cargar)
  const venta = result.status === 'ready' ? result.data : null
  const importe = (valor: number) => formatearImporte(valor, venta?.codigoMoneda)

  return <RecordDialog title="Detalle de venta" description={`Factura ${seleccion.numeroFactura}`}
    busy={false} onClose={onClose} className="historial-venta-detalle"
    headingIcon={<span className="business-symbol"><ReceiptText size={22} aria-hidden="true" /></span>}>
    <div className="business-state-body">
      {result.status === 'loading' && <p role="status">Cargando factura…</p>}
      {result.status === 'error' && <ErrorCarga mensaje={result.message} onRetry={reload} />}
      {venta && <>
        <dl className="historial-venta-datos">
          <div><dt>Fecha</dt><dd>{fecha.format(new Date(venta.fecha))}</dd></div>
          <div><dt>Cliente</dt><dd>{nombreCliente(venta)}</dd></div>
          <div><dt>Registrada por</dt><dd>{venta.registradoPor?.trim() || '—'}</dd></div>
          <div><dt>Método de pago</dt><dd>{metodos[venta.metodoPago]}</dd></div>
        </dl>
        {venta.estado === 'ANULADA' && venta.motivoAnulacion && <p className="historial-venta-motivo">
          <strong>Motivo de anulación:</strong> {venta.motivoAnulacion}
        </p>}
        <h3 className="historial-venta-productos">Productos ({venta.detalles.length})</h3>
        <div className="business-table-scroll" role="region" aria-label="Productos de la venta" tabIndex={0}>
          <table className="business-table historial-ventas-tabla">
            <thead><tr>
              <th scope="col">Producto y variante</th><th scope="col">Cantidad</th><th scope="col">Precio unitario</th>
              <th scope="col">Descuento</th><th scope="col">Importe</th>
            </tr></thead>
            <tbody>{venta.detalles.map(linea => {
              const variante = [linea.sku, linea.talla, linea.color].filter(Boolean).join(' · ')
              return <tr key={linea.id}>
                <th scope="row">
                  {linea.producto || `Variante #${linea.varianteId}`}
                  {variante && <small>{variante}</small>}
                </th>
                <td>{linea.cantidad}</td><td>{importe(linea.precioUnitario)}</td>
                <td>{importe(linea.descuento)}</td><td>{importe(linea.monto)}</td>
              </tr>
            })}</tbody>
          </table>
        </div>
        <dl className="historial-venta-totales">
          <div><dt>Subtotal</dt><dd>{importe(venta.subtotal)}</dd></div>
          {venta.descuento > 0 && <div><dt>Descuento</dt><dd>{importe(venta.descuento)}</dd></div>}
          <div><dt>IVA</dt><dd>{importe(venta.iva)}</dd></div>
          <div className="historial-venta-total"><dt>Total</dt><dd>{importe(venta.total)}</dd></div>
          {venta.referenciaPago && <div><dt>Referencia del voucher</dt><dd>{venta.referenciaPago}</dd></div>}
          {venta.importeRecibido !== null && <>
            {venta.pagoDolares && <>
              <div><dt>Recibido en dólares</dt><dd>US$ {venta.pagoDolares.importeRecibido.toFixed(2)}</dd></div>
              <div><dt>Tipo de cambio aplicado</dt><dd>C$ {venta.pagoDolares.tipoCambio.toFixed(4)}</dd></div>
            </>}
            {!venta.pagoDolares && <div><dt>Efectivo recibido</dt><dd>{importe(venta.importeRecibido)}</dd></div>}
            <div><dt>Cambio</dt><dd>{importe(venta.cambio)}</dd></div>
          </>}
        </dl>
      </>}
      <div className="business-form-actions"><Button variant="outline" onClick={onClose}>Cerrar</Button></div>
    </div>
  </RecordDialog>
}

function EstadoFactura({ estado }: { estado: EstadoVenta }) {
  return <span className={`status-badge ${estado === 'ANULADA' ? 'cancelled' : ''}`}>
    {estado === 'ANULADA' ? 'Anulada' : 'Completada'}
  </span>
}

function ErrorCarga({ mensaje, onRetry }: { mensaje: string; onRetry: () => void }) {
  return <div>
    <p className="notice error" role="alert">{mensaje}</p>
    <Button variant="outline" onClick={onRetry}>Reintentar</Button>
  </div>
}
