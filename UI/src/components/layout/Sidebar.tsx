import { PanelLink } from '@/routes/PanelLink'
import { useId, useState } from 'react'
import { Banknote, Boxes, ChartNoAxesCombined, ChevronDown, House, Package, Settings, ShoppingBag, ShoppingCart, Truck, UserRound, UsersRound, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { visibleNavigation } from '@/routes/navigation'
import type { NavItem } from '@/routes/navigation'
import { ThemeToggle } from './ThemeToggle'

const icons = { inicio: House, ventas: ShoppingBag, caja: Banknote, productos: Package, compras: ShoppingCart, inventario: Boxes, clientes: UserRound, proveedores: Truck, usuarios: UsersRound, reportes: ChartNoAxesCombined, configuracion: Settings }

type SidebarProps = {
  nombreEmpresa: string
  logoUrl?: string | null
  roles: string[]
  path: string
  onNavigate?: () => void
  onClose?: () => void
}

function NavigationItem({ item, path, onNavigate }: { item: NavItem; path: string; onNavigate?: () => void }) {
  const active = item.links.some(link => link.path === path)
  const [expanded, setExpanded] = useState(active)
  const id = useId()
  const Icon = icons[item.icon]

  if (item.links.length === 1) {
    const link = item.links[0]
    return <PanelLink className={`nav-link ${active ? 'is-active' : ''}`} href={link.path} aria-label={link.label} aria-current={active ? 'page' : undefined} onClick={onNavigate}>
      <Icon size={18} aria-hidden="true" /><span>{link.label}</span>
    </PanelLink>
  }

  return <div className="nav-group">
    <button className={`nav-link ${active ? 'group-active' : ''}`} aria-label={item.label} aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(!expanded)}>
      <Icon size={18} aria-hidden="true" /><span>{item.label}</span><ChevronDown size={14} className={`nav-chevron ${expanded ? 'is-rotated' : ''}`} aria-hidden="true" />
    </button>
    <div id={id} hidden={!expanded} className="nav-children">{item.links.map(link => <PanelLink key={link.path} href={link.path} className={link.path === path ? 'is-active' : ''} aria-current={link.path === path ? 'page' : undefined} onClick={onNavigate}>{link.label}</PanelLink>)}</div>
  </div>
}

export function Sidebar({ nombreEmpresa, logoUrl, roles, path, onNavigate, onClose }: SidebarProps) {
  const navId = useId()
  const [failedLogo, setFailedLogo] = useState<string | null>(null)
  return <div className="sidebar-inner">
    <div className="brand">
      <PanelLink className="brand-identity" href="/inicio" onClick={onNavigate} aria-label={`${nombreEmpresa}, ir al inicio`} title={nombreEmpresa}>
        <span className="brand-logo">{logoUrl && failedLogo !== logoUrl
          ? <img src={logoUrl} alt="" onError={() => setFailedLogo(logoUrl)} />
          : <ShoppingBag size={23} aria-hidden="true" />}</span>
        <span className="brand-name">{nombreEmpresa}</span>
      </PanelLink>
      {onClose && <Button variant="ghost" size="icon" className="brand-toggle" onClick={onClose} aria-label="Cerrar menú"><X size={18} aria-hidden="true" /></Button>}
    </div>
    <p className="nav-section-label">PRINCIPAL</p>
    <nav id={navId} aria-label="Navegación principal">{visibleNavigation(roles).map(item => <NavigationItem key={item.icon} item={item} path={path} onNavigate={onNavigate} />)}</nav>
    <div className="sidebar-bottom">
      <ThemeToggle />
    </div>
  </div>
}
