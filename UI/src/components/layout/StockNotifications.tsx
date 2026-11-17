import { useEffect, useId } from 'react'
import { Bell, Package } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useRemote } from '@/features/empresa/hooks'
import { eventoStockActualizado, listarExistencias } from '@/features/inventario/data'
import { PanelLink } from '@/routes/PanelLink'
import { rutasInventario } from '@/routes/navigation'
import './stock-notifications.css'

function cargarAlertas(signal: AbortSignal) {
  return listarExistencias(0, signal, true, 5)
}

export function StockNotifications() {
  const id = useId()
  const { result, reload } = useRemote(cargarAlertas)
  const total = result.status === 'ready' ? result.data.page.totalElements : 0

  useEffect(() => {
    window.addEventListener(eventoStockActualizado, reload)
    return () => window.removeEventListener(eventoStockActualizado, reload)
  }, [reload])

  return <div className="stock-notifications">
    <Button variant="ghost" size="icon" popoverTarget={id} title="Notificaciones de stock"
      aria-label={total > 0 ? `Notificaciones de stock: ${total} alertas` : 'Notificaciones de stock'}>
      <Bell size={19} aria-hidden="true" />
      {total > 0 && <span className="stock-notifications-count" aria-hidden="true">{total > 99 ? '99+' : total}</span>}
    </Button>
    <div id={id} popover="auto" className="stock-notifications-panel" aria-labelledby={`${id}-title`}
      onToggle={event => { if (event.currentTarget.matches(':popover-open')) reload() }}>
      <h2 id={`${id}-title`}>Alertas de stock</h2>
      {result.status === 'loading' && <p className="stock-notifications-empty" role="status">Consultando alertas…</p>}
      {result.status === 'error' && <div className="stock-notifications-empty">
        <p role="alert">No se pudieron cargar las alertas.</p>
        <Button variant="outline" size="sm" onClick={reload}>Reintentar</Button>
      </div>}
      {result.status === 'ready' && (total === 0 ? <div className="stock-notifications-empty">
        <Bell size={24} aria-hidden="true" />
        <p>Sin alertas de stock.</p>
      </div> : <ul className="stock-notifications-list">
        {result.data.content.map(alerta => <li key={alerta.id}>
          <Package size={18} aria-hidden="true" />
          <div>
            <strong>{alerta.producto}</strong>
            {(alerta.talla || alerta.color) && <small>{[alerta.talla, alerta.color].filter(Boolean).join(' · ')}</small>}
            <small className="stock-notifications-level">
              {alerta.stock === 0 ? 'Agotado' : `Stock: ${alerta.stock}`} · Mínimo: {alerta.stockMinimo}
            </small>
          </div>
        </li>)}
      </ul>)}
      <PanelLink href={rutasInventario.alertas} onClick={() => document.getElementById(id)?.hidePopover()}>Ver todas las alertas</PanelLink>
    </div>
  </div>
}
