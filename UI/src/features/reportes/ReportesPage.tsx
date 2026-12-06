import { ArrowUpRight, BookOpen, ShoppingBag, ShoppingCart, TrendingUp } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { buttonVariants } from '@/components/ui/button'
import { PanelLink } from '@/routes/PanelLink'
import './reportes.css'

const reportes = [
  { id: 'kardex', titulo: 'Kárdex', descripcion: 'Control de inventario.', icon: BookOpen },
  { id: 'ventas', titulo: 'Ventas', descripcion: 'Análisis de ventas.', icon: ShoppingBag },
  { id: 'compras', titulo: 'Compras', descripcion: 'Historial de compras.', icon: ShoppingCart },
  { id: 'ganancias', titulo: 'Ganancias brutas', descripcion: 'Ventas menos el costo de los productos.', icon: TrendingUp },
]

export function ReportesPage() {
  return <div className="reportes-page">
    <div className="page-heading">
      <div><h1>Reportes</h1><p>Ventas, compras, inventario y ganancias en un solo lugar.</p></div>
    </div>
    <div className="reportes-grid">
      {reportes.map(({ id, titulo, descripcion, icon: Icon }) => <Card key={id} className="reporte-card" data-reporte={id} aria-labelledby={`reporte-${id}`}>
        <div className="reporte-card-heading">
          <span className="reporte-icon"><Icon size={26} aria-hidden="true" /></span>
          {['kardex','ventas'].includes(id) ? <ArrowUpRight className="reporte-flecha" size={18} aria-hidden="true" /> : <span className="reporte-pendiente">Próximamente</span>}
        </div>
        <h2 id={`reporte-${id}`}>{titulo}</h2>
        <p>{descripcion}</p>
        {['kardex','ventas'].includes(id) && <PanelLink href={`/reportes/${id}`} className={`${buttonVariants({ variant: 'outline' })} reporte-boton`} aria-label={`Ver reporte de ${id === 'kardex' ? 'kárdex' : 'ventas'}`}>
          Ver reporte<ArrowUpRight size={16} aria-hidden="true" />
        </PanelLink>}
      </Card>)}
    </div>
  </div>
}
