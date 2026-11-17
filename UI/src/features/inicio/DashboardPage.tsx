import { PanelLink } from '@/routes/PanelLink'
import { useCallback, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowRight, ArrowUpRight, UsersRound, ReceiptText, ShoppingCart, Wallet } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useRemote } from '@/features/empresa/hooks'
import { SalesChart } from './SalesChart'
import { TopProducts } from './TopProducts'
import { DateRangeSelector } from './DateRangeSelector'
import { cargarResumenInicio, desplazarFecha, fechaActual, formatMoney } from './data'
import type { CategoriaInicio, EstadoVenta } from './data'
import './dashboard.css'

type Props = { name: string }

function SummaryCard({ title, description, icon: Icon, children, className = '', valores, footer }: {
  title: string
  description: string
  icon: LucideIcon
  children: ReactNode
  className?: string
  valores?: number[]
  footer?: ReactNode
}) {
  const maximo = Math.max(1, ...(valores ?? []))
  const puntos = valores?.map((valor, i) =>
    `${1 + 74 * i / Math.max(1, valores.length - 1)},${23 - 18 * valor / maximo}`).join(' ')
  return <Card className={`metric-card ${className}`}>
    <div className="metric-heading">
      <span className="metric-icon"><Icon size={22} aria-hidden="true" /></span>
      <div className="metric-copy">
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </div>
    <strong className="metric-value">{children}</strong>
    {footer ?? (puntos && <svg className="metric-trend" viewBox="0 0 77 26" aria-hidden="true">
      <polyline points={puntos} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>)}
  </Card>
}

const filtros = [['', 'Todas las ventas'], ['COMPLETADA', 'Completadas'], ['ANULADA', 'Anuladas']] as const
const metodos = { EFECTIVO: 'Efectivo', TARJETA: 'Tarjeta', TRANSFERENCIA: 'Transferencia' }
const fechaVenta = new Intl.DateTimeFormat('es-NI', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Managua' })

export function DashboardPage({ name }: Props) {
  const [filter, setFilter] = useState<EstadoVenta | ''>('')
  const [range, setRange] = useState(() => {
    const end = fechaActual()
    return { start: desplazarFecha(end, -6).toISOString().slice(0, 10), end }
  })
  const cargar = useCallback((signal: AbortSignal) => cargarResumenInicio(range, filter, signal), [range, filter])
  const { result, reload } = useRemote(cargar)
  const datos = result.status === 'ready' ? result.data : undefined
  const sales = datos?.recientes
  const firstName = name.split(' ')[0] || 'de nuevo'

  return <>
    <div className="page-heading"><div><h1 className="dashboard-greeting">Bienvenido, {firstName} <span role="img" aria-label="Saludo">👋</span></h1><p>Un vistazo a lo que mueve tu boutique.</p></div>
      <DateRangeSelector range={range} onChange={setRange} />
    </div>
    {result.status === 'loading' && <p role="status" className="dashboard-estado">Cargando resumen…</p>}
    {result.status === 'error' && <div className="dashboard-estado">
      <p role="alert" className="notice error">{result.message}</p>
      <Button variant="outline" onClick={reload}>Reintentar</Button>
    </div>}

    <div className="metrics-grid" aria-label="Indicadores de ventas">
      <SummaryCard title="Ventas del mes" description="Total vendido este mes" icon={Wallet} valores={datos?.series.mes}>
        {datos ? formatMoney(datos.ventasMes) : '—'}
      </SummaryCard>
      <SummaryCard title="Ventas del día" description="Total vendido hoy" icon={ShoppingCart} valores={datos?.series.dia}>
        {datos ? formatMoney(datos.ventasDia) : '—'}
      </SummaryCard>
      <SummaryCard title="Facturas del día" description="Facturas emitidas hoy" icon={ReceiptText} className="metric-invoices">
        {datos?.facturasDia ?? '—'}<small>facturas</small>
      </SummaryCard>
      <SummaryCard title="Clientes activos" description="Clientes registrados y activos" icon={UsersRound} className="metric-clients"
        footer={<PanelLink className="metric-stock-link" href="/clientes">Ver clientes <ArrowRight size={14} /></PanelLink>}>
        {datos?.clientesActivos ?? '—'}<small>clientes</small>
      </SummaryCard>
    </div>

    <div className="dashboard-main-grid">
      <Card className="revenue-card"><SalesChart series={datos?.series} hoy={datos?.hoy ?? range.end} /></Card>
      <TopProducts productos={datos?.productos} />
    </div>

    <div className="dashboard-bottom-grid">
      <Card className="recent-sales-card"><div className="card-heading"><div><h2>Ventas recientes</h2><p>Últimas operaciones del rango seleccionado.</p></div><PanelLink href="/ventas" className="text-link">Ver todas <ArrowUpRight size={15} /></PanelLink></div>
        <div className="sales-tabs" aria-label="Filtrar ventas por estado">
          {filtros.map(([value, label]) => <Button key={value} variant="ghost" className={filter === value ? 'tab-active' : ''}
            aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</Button>)}
        </div>
        {sales?.length === 0 && <p className="dashboard-empty">No hay ventas para este rango y estado.</p>}
        {!!sales?.length && <div className="table-scroll">
          <table className="sales-table">
            <thead><tr><th>Factura / Cliente</th><th>Fecha</th><th>Método</th><th>Estado</th><th className="text-right">Total</th></tr></thead>
            <tbody>{sales.map(sale => {
              const cliente = sale.cliente ?? 'Consumidor final'
              const iniciales = cliente.split(/\s+/).slice(0, 2).map(parte => parte[0]).join('').toUpperCase()
              const anulada = sale.estado === 'ANULADA'
              return <tr key={sale.id}>
                <td><div className="customer-cell"><span className="customer-avatar" aria-hidden="true">{iniciales}</span>
                  <div><strong>{sale.numeroFactura}</strong><span>{cliente}</span></div>
                </div></td>
                <td className="nowrap">{fechaVenta.format(new Date(sale.fecha))}</td><td>{metodos[sale.metodoPago]}</td>
                <td><span className={`status-badge ${anulada ? 'cancelled' : ''}`}>{anulada ? 'Anulada' : 'Completada'}</span></td>
                <td className="sale-total">{formatMoney(sale.total)}</td>
              </tr>
            })}</tbody>
          </table>
        </div>}
        <div className="table-footnote"><span>{sales ? `${sales.length} mostradas` : '—'}</span><span>Moneda base: NIO</span></div>
      </Card>
      <div className="right-column"><VentasPorCategoria categorias={datos?.categorias} /></div>
    </div>
  </>
}

const colores = ['#b5758c', '#347c87', '#b99b73', '#8a72b0', '#6b9a7a']
const porcentaje = new Intl.NumberFormat('es-NI', { style: 'percent', maximumFractionDigits: 1 })

function VentasPorCategoria({ categorias }: { categorias?: CategoriaInicio[] }) {
  const total = categorias?.reduce((suma, categoria) => suma + categoria.importe, 0) ?? 0
  const segmentos: (CategoriaInicio & { proporcion: number; color: string; tramo: string })[] = []
  let avance = 0
  for (const categoria of categorias ?? []) {
    if (categoria.importe <= 0) continue
    const proporcion = categoria.importe / total
    const color = colores[segmentos.length % colores.length]
    const inicio = avance
    avance += proporcion * 100
    segmentos.push({ ...categoria, proporcion, color, tramo: `${color} ${inicio}% ${avance}%` })
  }

  return <Card className="category-card">
    <div className="card-heading"><div><h2>Ventas por categoría</h2><p>Mes actual · sin IVA</p></div></div>
    <div className="donut-layout">
      <div className="category-donut" aria-hidden="true" style={{
        background: segmentos.length ? `conic-gradient(${segmentos.map(segmento => segmento.tramo).join(', ')})` : 'var(--muted)',
      }}><div><span>Total</span><strong>{total > 0 ? 100 : 0}<span>%</span></strong></div></div>
      {categorias && !segmentos.length && <p>No hay ventas por categoría este mes.</p>}
      {!!segmentos.length && <div className="category-legend">
        {segmentos.map(segmento => <div key={segmento.id}>
          <span><i className="legend-dot" style={{ backgroundColor: segmento.color }} />{segmento.nombre}</span>
          <strong>{porcentaje.format(segmento.proporcion)}</strong>
        </div>)}
      </div>}
    </div>
  </Card>
}
