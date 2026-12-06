import { useCallback, useId, useState } from 'react'
import { ArrowLeft, Download, Package, Percent, TrendingUp, Wallet } from 'lucide-react'
import { api } from '@/api'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useRemote } from '@/features/empresa/hooks'
import { fechaActual, formatMoney } from '@/features/inicio/data'
import { PaginacionCatalogo } from '@/features/productos/PaginacionCatalogo'
import { PanelLink } from '@/routes/PanelLink'
import { descargarReporteExcel } from './excel-reportes'
import { rangoAnio, rangoMes } from './ventas-model'
import { agrupacionGanancias, escalaGanancias, excelGanancias, parametrosGanancias } from './ganancias-model'
import type { FiltrosGanancias, ProductoGanancia, ReporteGanancias } from './ganancias-model'
import '@/features/empresa/empresa.css'
import './reporte-ventas.css'
import './ganancias.css'

const fecha = new Intl.DateTimeFormat('es-NI', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Managua' })
const decimal = new Intl.NumberFormat('es-NI', { maximumFractionDigits: 2 })
const dinero = (valor: number | null) => valor === null ? '—' : formatMoney(valor)
const porcentaje = (valor: number | null) => valor === null ? '—' : `${decimal.format(valor)}%`
function iniciales(): FiltrosGanancias { return { ...rangoMes(fechaActual().slice(0,7)), agrupacion: 'DIA' } }

function GraficaGanancias({ productos }: { productos?: ProductoGanancia[] | null }) {
  const tituloId = useId(), descripcionId = useId()
  if (!Array.isArray(productos)) return <p className="reporte-ventas-ayuda" role="status">No se pudo cargar la gráfica. Vuelve a consultar el reporte.</p>
  if (!productos.length) return <p className="reporte-ventas-ayuda">No hay productos con ganancia bruta positiva y costo histórico en este período.</p>
  const { maximo, amplitud } = escalaGanancias(productos)
  const ancho = Math.max(900,productos.length * 105 + 90)
  const paso = (ancho - 90) / productos.length
  const y = (valor: number) => 32 + (maximo - valor) / amplitud * 176
  const texto = (p: ProductoGanancia) => `${p.producto}: ${dinero(p.gananciaBruta)}`
  return <div className="ganancias-grafica-scroll" role="region" aria-label="Los diez productos con mayor ganancia bruta" tabIndex={0}>
    <svg viewBox={`0 0 ${ancho} 310`} style={{ minWidth: ancho }} role="img" aria-labelledby={`${tituloId} ${descripcionId}`}>
      <title id={tituloId}>Los diez productos con mayor ganancia bruta en córdobas</title>
      <desc id={descripcionId}>{productos.map(texto).join('. ')}</desc>
      {[0,maximo / 2,maximo].map(v => <g key={v}><line x1="72" x2={ancho - 12} y1={y(v)} y2={y(v)} className="ganancias-guia" /><text x="64" y={y(v) + 4} textAnchor="end">{decimal.format(v)}</text></g>)}
      {productos.map((p,i) => {
        const centro = 76 + (i + .5) * paso
        const anchoBarra = Math.min(46,paso * .55)
        const corte = p.producto.lastIndexOf(' ',15)
        const primera = p.producto.length <= 15 ? p.producto : p.producto.slice(0,corte > 0 ? corte : 15)
        const resto = p.producto.slice(primera.length).trim()
        const segunda = resto.length > 15 ? resto.slice(0,14) + '…' : resto
        return <g key={p.id}>
          <title>{texto(p)}</title>
          <rect x={centro - anchoBarra / 2} y={y(p.gananciaBruta)} width={anchoBarra} height={y(0) - y(p.gananciaBruta)} rx="4" className="ganancias-barra" />
          <text x={centro} y={y(p.gananciaBruta) - 9} textAnchor="middle">{dinero(p.gananciaBruta)}</text>
          <text x={centro} y="237" textAnchor="middle" className="ganancias-producto-nombre"><tspan x={centro}>{primera}</tspan>{segunda && <tspan x={centro} dy="16">{segunda}</tspan>}</text>
          <text x={centro} y="280" textAnchor="middle">#{i + 1}</text>
        </g>
      })}
    </svg>
  </div>
}

export function ReporteGananciasPage() {
  const [modo, setModo] = useState<'mes' | 'anio' | 'rango'>('mes')
  const [mes, setMes] = useState(() => fechaActual().slice(0,7))
  const [anio, setAnio] = useState(() => fechaActual().slice(0,4))
  const [rango, setRango] = useState(iniciales)
  const [aplicados, setAplicados] = useState(iniciales)
  const [pagina, setPagina] = useState(0)
  const [error, setError] = useState('')
  const [exportando, setExportando] = useState(false)
  const [errorExportacion, setErrorExportacion] = useState('')
  const cargar = useCallback((signal: AbortSignal) => api<ReporteGanancias>(`reportes/ganancias?${parametrosGanancias(aplicados,pagina)}`, { signal }), [aplicados,pagina])
  const { result, reload } = useRemote(cargar)
  const datos = result.status === 'ready' ? result.data : null

  function consultar() {
    try {
      const fechas = modo === 'mes' ? rangoMes(mes) : modo === 'anio' ? rangoAnio(anio) : rango
      if (!fechas.desde || !fechas.hasta || fechas.desde > fechas.hasta) throw new Error('Revisa la fecha inicial y final.')
      setError(''); setPagina(0); setAplicados({ ...fechas, agrupacion: agrupacionGanancias(modo,fechas.desde,fechas.hasta) })
    } catch (e) { setError(e instanceof Error ? e.message : 'Revisa las fechas.') }
  }
  function limpiar() {
    const actuales = iniciales()
    setModo('mes'); setMes(actuales.desde.slice(0,7)); setAnio(actuales.desde.slice(0,4)); setRango(actuales); setAplicados(actuales); setPagina(0); setError('')
  }
  async function exportar() {
    if (!datos?.content.length || exportando) return
    setExportando(true); setErrorExportacion('')
    try { await descargarReporteExcel(excelGanancias(datos.content),`ganancias-${datos.desde}-${datos.hasta}-pagina-${pagina + 1}.xlsx`) }
    catch { setErrorExportacion('No se pudo crear el archivo de Excel. Intenta nuevamente.') }
    finally { setExportando(false) }
  }

  return <div className="business-page reporte-ventas-page ganancias-page">
    <div className="page-heading business-page-heading"><div><h1>Ganancias brutas</h1><p>Ventas sin IVA, después de descuentos, menos el costo de lo vendido{datos ? ` · ${datos.sucursal}` : ''}.</p></div>
      <PanelLink href="/reportes" className="text-link"><ArrowLeft size={16} aria-hidden="true" />Reportes</PanelLink></div>
    <Card className="business-table-card reporte-ventas-filtros-card"><form className="reporte-ventas-filtros" onSubmit={e => { e.preventDefault(); consultar() }}>
      <label>Período<select value={modo} onChange={e => { setModo(e.target.value as typeof modo); setRango(aplicados) }}><option value="mes">Por mes</option><option value="anio">Por año</option><option value="rango">Rango de fechas</option></select></label>
      {modo === 'mes' && <label>Mes<input type="month" required min="0001-01" max="9998-12" value={mes} onChange={e => setMes(e.target.value)} /></label>}
      {modo === 'anio' && <label>Año<input type="number" required min="1" max="9998" step="1" value={anio} onChange={e => setAnio(e.target.value)} /></label>}
      {modo === 'rango' && <><label>Desde<input type="date" required min="0001-01-01" max={rango.hasta || '9998-12-31'} value={rango.desde} onChange={e => setRango({ ...rango, desde: e.target.value })} /></label>
        <label>Hasta<input type="date" required min={rango.desde || '0001-01-01'} max="9998-12-31" value={rango.hasta} onChange={e => setRango({ ...rango, hasta: e.target.value })} /></label></>}
      <div className="reporte-ventas-acciones"><Button type="submit">Consultar</Button><Button type="button" variant="outline" onClick={limpiar}>Limpiar</Button></div>
    </form>{error && <p role="alert" className="notice error">{error}</p>}</Card>
    {result.status === 'loading' && <p role="status" className="reporte-ventas-estado">Cargando ganancias…</p>}
    {result.status === 'error' && <Card className="business-table-card"><p role="alert" className="notice error">{result.message}</p><Button variant="outline" onClick={reload}>Reintentar</Button></Card>}
    {datos && <>
      <div className="reporte-ventas-resumen">
        {[{ titulo: 'Ventas sin IVA', valor: dinero(datos.resumen.ventasNetas), descripcion: 'Después de descuentos', icon: Wallet },
          { titulo: 'Costo de lo vendido', valor: dinero(datos.resumen.costoVentas), descripcion: 'Costo guardado al vender', icon: Package },
          { titulo: 'Ganancia bruta', valor: dinero(datos.resumen.gananciaBruta), descripcion: datos.resumen.pendientes ? 'Solo ventas con costo guardado' : 'Ventas sin IVA menos costo', icon: TrendingUp },
          { titulo: 'Margen bruto', valor: porcentaje(datos.resumen.margen), descripcion: 'Ganancia ÷ venta sin IVA', icon: Percent }].map(({ titulo,valor,descripcion,icon: Icon }) => <Card className="reporte-ventas-indicador" key={titulo}>
            <div><span>{titulo}</span><Icon size={20} aria-hidden="true" /></div><strong>{valor}</strong><p>{descripcion}</p></Card>)}
      </div>
      <Card className="business-table-card ganancias-grafica"><h2>10 productos con mayor ganancia bruta</h2>
        <p className="reporte-ventas-ayuda">Solo ventas completadas con costo histórico, según el período seleccionado.</p>
        <GraficaGanancias productos={datos.productos} />
      </Card>
      <Card className="business-table-card"><div className="business-table-toolbar"><h2>Detalle de ganancias por venta</h2><Button className="reporte-ventas-exportar" disabled={!datos.content.length || exportando} aria-busy={exportando} onClick={() => void exportar()}><Download size={16} aria-hidden="true" />{exportando ? 'Exportando…' : 'Exportar a Excel'}</Button></div>
        {errorExportacion && <p role="alert" className="notice error">{errorExportacion}</p>}
        {datos.content.length ? <div className="business-table-scroll" role="region" aria-label="Detalle de ganancias brutas" tabIndex={0}><table className="business-table ganancias-tabla"><thead><tr>
          <th scope="col">Factura</th><th scope="col">Fecha</th><th scope="col">Personal</th><th scope="col" className="reporte-ventas-importe">Venta sin IVA</th><th scope="col" className="reporte-ventas-importe">Costo vendido</th><th scope="col" className="reporte-ventas-importe">Ganancia bruta</th><th scope="col" className="reporte-ventas-importe">Margen</th><th scope="col">Costo histórico</th>
        </tr></thead><tbody>{datos.content.map(v => <tr key={v.id}><th scope="row">{v.numeroFactura}</th><td>{fecha.format(new Date(v.fecha))}</td><td>{v.personal || '—'}</td>
          <td className="reporte-ventas-importe">{dinero(v.ventasNetas)}</td><td className="reporte-ventas-importe">{dinero(v.costoVentas)}</td><td className="reporte-ventas-importe" data-perdida={(v.gananciaBruta ?? 0) < 0}>{dinero(v.gananciaBruta)}</td><td className="reporte-ventas-importe">{porcentaje(v.margen)}</td><td><span className={v.pendiente ? 'ganancias-pendiente' : 'status-badge'}>{v.pendiente ? 'Sin costo histórico' : 'Registrado'}</span></td></tr>)}</tbody></table></div>
          : <div className="business-empty"><TrendingUp size={28} aria-hidden="true" /><h2>Sin ventas completadas</h2><p>No hay ventas para el período seleccionado.</p></div>}
        <p className="reporte-ventas-ayuda">{datos.page.totalElements} ventas · {datos.content.length} en esta página</p>
        <PaginacionCatalogo total={datos.page.totalElements} pagina={pagina} totalPaginas={datos.page.totalPages} registros="ventas" onChange={setPagina} />
      </Card>
    </>}
  </div>
}
