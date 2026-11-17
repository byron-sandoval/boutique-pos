import { ArrowRight, ShoppingBag } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { PanelLink } from '@/routes/PanelLink'
import { formatMoney } from './data'
import type { ProductoInicio } from './data'
import './top-products.css'

export function TopProducts({ productos }: { productos?: ProductoInicio[] }) {
  return <Card className="bestsellers-card">
    <div className="card-heading"><div><h2>Productos más vendidos</h2><p>Top 3 del mes</p></div><ShoppingBag className="tiny-icon" size={17} aria-hidden="true" /></div>
    {productos?.length === 0 && <p className="dashboard-empty">Todavía no hay productos vendidos este mes.</p>}
    {!!productos?.length && <ol className="top-products-grid" aria-label="Productos más vendidos del mes">
      {productos.map((product, index) => <li key={product.id}>
        <article className="top-product-card">
          <div className="top-product-media">
            {product.imagenUrl && <img src={product.imagenUrl} alt="" loading="lazy" />}
            <span className={`top-product-rank rank-${index + 1}`} aria-label={`Puesto ${index + 1}`}>{index + 1}</span>
          </div>
          <div className="top-product-details"><h3>{product.nombre}</h3><p>{product.unidades} unidades</p></div>
          <p className="top-product-amount"><span className="sr-only">Monto vendido sin IVA: </span>{formatMoney(product.importe)}</p>
        </article>
      </li>)}
    </ol>}
    <PanelLink href="/productos" className="card-footer-link">Explorar productos <ArrowRight size={15} /></PanelLink>
  </Card>
}
