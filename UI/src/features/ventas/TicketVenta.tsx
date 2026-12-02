import { createPortal } from 'react-dom'
import type { EmisorTicket, VentaRegistrada } from './data'
import './ticket-venta.css'

export type DatosTicket = {
  venta: VentaRegistrada
  emisor?: EmisorTicket
  cliente: string
  productos: Map<number, { nombre: string; variante: string }>
}

const dinero = new Intl.NumberFormat('es-NI', { style: 'currency', currency: 'NIO', currencyDisplay: 'narrowSymbol' })
const fecha = new Intl.DateTimeFormat('es-NI', { dateStyle: 'short', timeStyle: 'short' })

export function TicketVenta({ venta, emisor, cliente, productos }: DatosTicket) {
  return createPortal(<article className="venta-ticket" aria-hidden="true">
    <header>
      {emisor?.logoUrl && <img src={emisor.logoUrl} alt="" onError={event => { event.currentTarget.hidden = true }} />}
      <h1>{emisor?.nombre || 'Ticket de venta'}</h1>
      {emisor?.ruc && <p>RUC: {emisor.ruc}</p>}
      {emisor?.direccion && <p>{emisor.direccion}</p>}
      {emisor?.telefono && <p>Tel.: {emisor.telefono}</p>}
    </header>
    <div className="ticket-venta-datos">
      <p className="ticket-venta-factura"><strong>Factura</strong><span>{venta.numeroFactura}</span></p>
      <p>{fecha.format(new Date(venta.fecha))}</p>
      <p>Cliente: {cliente}</p>
      <p>Personal: {venta.registradoPor?.trim() || '—'}</p>
    </div>
    <table className="ticket-venta-productos">
      <thead><tr><th scope="col">Producto</th><th scope="col">Importe</th></tr></thead>
      <tbody>{venta.detalles.map(linea => {
        const producto = productos.get(linea.varianteId)
        return <tr key={linea.id}>
          <td>
            <strong>{producto?.nombre ?? `Producto #${linea.varianteId}`}{producto?.variante ? ` · ${producto.variante}` : ''}</strong>
            <small>{linea.cantidad} × {dinero.format(linea.precioUnitario)}</small>
          </td>
          <td>{dinero.format(Math.round(linea.precioUnitario * 100) * linea.cantidad / 100)}</td>
        </tr>
      })}</tbody>
    </table>
    <dl className="ticket-venta-totales">
      <div><dt>Subtotal</dt><dd>{dinero.format(venta.subtotal)}</dd></div>
      {venta.descuento > 0 && <div><dt>Descuento</dt><dd>−{dinero.format(venta.descuento)}</dd></div>}
      <div><dt>IVA</dt><dd>{dinero.format(venta.iva)}</dd></div>
      <div className="ticket-venta-total"><dt>Total</dt><dd>{dinero.format(venta.total)}</dd></div>
      {venta.metodoPago === 'TARJETA' ? <>
        <div><dt>Pago con tarjeta</dt><dd>{dinero.format(venta.total)}</dd></div>
        {venta.referenciaPago && <div><dt>Referencia</dt><dd>{venta.referenciaPago}</dd></div>}
      </> : <>
        {venta.pagoDolares && <>
          <div><dt>Recibido en dólares</dt><dd>US$ {venta.pagoDolares.importeRecibido.toFixed(2)}</dd></div>
          <div><dt>Tipo de cambio</dt><dd>C$ {venta.pagoDolares.tipoCambio.toFixed(4)}</dd></div>
        </>}
        {!venta.pagoDolares && <div><dt>Efectivo recibido</dt><dd>{dinero.format(venta.importeRecibido ?? 0)}</dd></div>}
        <div><dt>Cambio</dt><dd>{dinero.format(venta.cambio)}</dd></div>
      </>}
    </dl>
    <footer className="ticket-venta-pie">
      <p><strong>¡Gracias por su compra!</strong></p>
      {emisor?.eslogan?.trim() && <p>{emisor.eslogan.trim()}</p>}
    </footer>
  </article>, document.body)
}
