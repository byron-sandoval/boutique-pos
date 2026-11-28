import { ArrowRight, Flame, Image } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { PanelLink } from '@/routes/PanelLink'
import { formatMoney } from './data'
import type { ProductoInicio } from './data'
import './top-products.css'

export function TopProducts({ productos }: { productos?: ProductoInicio[] }) {
  return <Card className="bestsellers-card">
    <div className="card-heading">
      <div className="top-products-heading"><Flame size={21} aria-hidden="true" /><div><h2>Productos más vendidos</h2><p>Top 3 del mes</p></div></div>
      <PanelLink href="/productos" className="text-link top-products-link">Ver todos <ArrowRight size={13} aria-hidden="true" /></PanelLink>
    </div>
    {productos?.length === 0 && <p className="dashboard-empty">Todavía no hay productos vendidos este mes.</p>}
    {!!productos?.length && <ol className="top-products-list" aria-label="Productos más vendidos del mes">
      {productos.map((product, index) => <li key={product.id}>
        <article className="top-product-card">
          <span className={`top-product-rank rank-${index + 1}`} aria-label={`Puesto ${index + 1}`}>{index + 1}</span>
          <div className="top-product-media">
            {product.imagenUrl ? <img src={product.imagenUrl} alt="" loading="lazy" /> : <Image size={22} aria-hidden="true" />}
          </div>
          <div className="top-product-details"><h3>{product.nombre}</h3><p>{product.unidades} {product.unidades === 1 ? 'unidad' : 'unidades'}</p></div>
          <p className="top-product-amount"><span className="sr-only">Monto vendido sin IVA: </span>{formatMoney(product.importe)}</p>
        </article>
      </li>)}
    </ol>}
  </Card>
}
