import { useCallback, useState } from 'react'
import { ArrowLeft, Ban, Download, ReceiptText, ShoppingBag, Wallet } from 'lucide-react'
import { api } from '@/api'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useRemote } from '@/features/empresa/hooks'
import { fechaActual, formatMoney } from '@/features/inicio/data'
import { PaginacionCatalogo } from '@/features/productos/PaginacionCatalogo'
import { PanelLink } from '@/routes/PanelLink'
import { excelVentas, estadosReporte, metodosReporte, parametrosVentas, rangoAnio, rangoMes } from './ventas-model'
import { descargarReporteExcel } from './excel-reportes'
import type { FiltrosVentas, ReporteVentas } from './ventas-model'
import '@/features/empresa/empresa.css'
import './reportes.css'
import './reporte-ventas.css'

const fecha = new Intl.DateTimeFormat('es-NI', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Managua' })
const dia = new Intl.DateTimeFormat('es-NI', { dateStyle: 'medium', timeZone: 'UTC' })
const mesEtiqueta = new Intl.DateTimeFormat('es-NI', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const numero = new Intl.NumberFormat('es-NI')

function filtrosIniciales(): FiltrosVentas {
  return { ...rangoMes(fechaActual().slice(0,7)), metodo: '', estado: '', personal: '', agrupacion: 'DIA' }
}

export function ReporteVentasPage() {
  const [modo, setModo] = useState<'mes' | 'anio' | 'rango'>('mes')
  const [mes, setMes] = useState(() => fechaActual().slice(0,7))
  const [anio, setAnio] = useState(() => fechaActual().slice(0,4))
  const [filtros, setFiltros] = useState(filtrosIniciales)
  const [aplicados, setAplicados] = useState(filtrosIniciales)
  const [pagina, setPagina] = useState(0)
  const [error, setError] = useState('')
  const [exportando, setExportando] = useState(false)
  const [errorExportacion, setErrorExportacion] = useState('')
  const cargar = useCallback((signal: AbortSignal) => api<ReporteVentas>(`reportes/ventas?${parametrosVentas(aplicados,pagina)}`, { signal }), [aplicados,pagina])
  const { result, reload } = useRemote(cargar)
  const datos = result.status === 'ready' ? result.data : null

  function consultar() {
    try {
      const rango = modo === 'mes' ? rangoMes(mes) : modo === 'anio' ? rangoAnio(anio) : { desde: filtros.desde, hasta: filtros.hasta }
      if (!rango.desde || !rango.hasta || rango.desde > rango.hasta) throw new Error('La fecha inicial debe ser anterior o igual a la final.')
      setError(''); setPagina(0); setAplicados({ ...filtros, ...rango, estado: '', personal: '', agrupacion: modo === 'anio' ? 'MES' : 'DIA' })
    } catch (e) { setError(e instanceof Error ? e.message : 'Revisa las fechas.') }
  }
  function limpiar() {
    const actuales = filtrosIniciales()
    setModo('mes'); setMes(actuales.desde.slice(0,7)); setAnio(actuales.desde.slice(0,4))
    setFiltros(actuales); setAplicados(actuales); setPagina(0); setError('')
  }
  async function exportar() {
    if (!datos?.content.length || exportando) return
    setExportando(true); setErrorExportacion('')
    try {
      await descargarReporteExcel(excelVentas(datos.content),`ventas-${datos.desde}-${datos.hasta}-pagina-${pagina + 1}.xlsx`)
    } catch {
      setErrorExportacion('No se pudo crear el archivo de Excel. Intenta nuevamente.')
    } finally { setExportando(false) }
  }

  return <div className="business-page reporte-ventas-page">
    <div className="page-heading business-page-heading"><div><h1>Reporte de ventas</h1><p>Consulta por mes, año o rango de fechas{datos ? ` · ${datos.sucursal}` : ''}.</p></div>
      <PanelLink href="/reportes" className="text-link"><ArrowLeft size={16} aria-hidden="true" />Reportes</PanelLink>
    </div>
    <Card className="business-table-card reporte-ventas-filtros-card">
      <form className="reporte-ventas-filtros" onSubmit={e => { e.preventDefault(); consultar() }}>
        <label>Período<select value={modo} onChange={e => { const valor = e.target.value as typeof modo; setModo(valor); setFiltros({ ...filtros, desde: aplicados.desde, hasta: aplicados.hasta }) }}>
          <option value="mes">Por mes</option><option value="anio">Por año</option><option value="rango">Rango de fechas</option>
        </select></label>
        {modo === 'mes' && <label>Mes<input type="month" required min="0001-01" max="9998-12" value={mes} onChange={e => setMes(e.target.value)} /></label>}
        {modo === 'anio' && <label>Año<input type="number" required min="1" max="9998" step="1" value={anio} onChange={e => setAnio(e.target.value)} /></label>}
        {modo === 'rango' && <><label>Desde<input type="date" required min="0001-01-01" max={filtros.hasta || '9998-12-31'} value={filtros.desde} onChange={e => setFiltros({ ...filtros, desde: e.target.value })} /></label>
          <label>Hasta<input type="date" required min={filtros.desde || '0001-01-01'} max="9998-12-31" value={filtros.hasta} onChange={e => setFiltros({ ...filtros, hasta: e.target.value })} /></label></>}
        <label>Método<select value={filtros.metodo} onChange={e => setFiltros({ ...filtros, metodo: e.target.value })}><option value="">Todos los métodos</option>
          {Object.entries(metodosReporte).filter(([valor]) => valor !== 'TRANSFERENCIA').map(([valor,label]) => <option key={valor} value={valor}>{label}</option>)}</select></label>
        <div className="reporte-ventas-acciones"><Button type="submit">Consultar</Button><Button type="button" variant="outline" onClick={limpiar}>Limpiar</Button></div>
      </form>
      {error && <p role="alert" className="notice error">{error}</p>}
    </Card>
    {result.status === 'loading' && <p role="status" className="reporte-ventas-estado">Cargando reporte…</p>}
    {result.status === 'error' && <Card className="business-table-card"><p role="alert" className="notice error">{result.message}</p><Button variant="outline" onClick={reload}>Reintentar</Button></Card>}
    {datos && <>
      <p className="reporte-ventas-periodo">{dia.format(new Date(`${datos.desde}T00:00:00Z`))} – {dia.format(new Date(`${datos.hasta}T00:00:00Z`))} · Importes en córdobas</p>
      <div className="reporte-ventas-resumen">
        {[{ titulo: 'Total vendido', valor: formatMoney(datos.resumen.totalVendido), descripcion: 'Solo ventas completadas', icon: Wallet },
          { titulo: 'Ventas completadas', valor: numero.format(datos.resumen.completadas), descripcion: 'Según los filtros aplicados', icon: ReceiptText },
          { titulo: 'Promedio por venta', valor: formatMoney(datos.resumen.promedioVenta), descripcion: 'Solo ventas completadas', icon: ShoppingBag },
          { titulo: 'Ventas anuladas', valor: numero.format(datos.resumen.anuladas), descripcion: formatMoney(datos.resumen.totalAnulado), icon: Ban }].map(({ titulo,valor,descripcion,icon: Icon }) => <Card key={titulo} className="reporte-ventas-indicador">
            <div><span>{titulo}</span><Icon size={20} aria-hidden="true" /></div><strong>{valor}</strong><p>{descripcion}</p>
          </Card>)}
      </div>
      <div className="reporte-ventas-desgloses">
        <Card className="business-table-card"><h2>Ventas por método de pago</h2><dl className="reporte-ventas-metodos">
          <div><dt>Efectivo</dt><dd>{formatMoney(datos.resumen.efectivo)}</dd></div><div><dt>Tarjeta</dt><dd>{formatMoney(datos.resumen.tarjeta)}</dd></div>
          {datos.resumen.transferencia > 0 && <div><dt>Transferencia</dt><dd>{formatMoney(datos.resumen.transferencia)}</dd></div>}
        </dl><p className="reporte-ventas-ayuda">Importes de ventas completadas; el efectivo incluye los pagos en dólares convertidos con la tasa de cada venta.</p></Card>
        <Card className="business-table-card"><h2>Productos más vendidos</h2>{datos.productos.length ? <ol className="reporte-ventas-productos">{datos.productos.map(p => <li key={p.id}><span>{p.nombre}</span><strong>{numero.format(p.unidades)} unidades</strong></li>)}</ol>
          : <p className="reporte-ventas-ayuda">No hay productos vendidos para estos filtros.</p>}</Card>
      </div>
      <Card className="business-table-card reporte-ventas-periodos"><h2>Ventas por {aplicados.agrupacion === 'MES' ? 'mes' : 'día'}</h2>
        {datos.periodos.length ? <div className="business-table-scroll" role="region" aria-label="Ventas agrupadas por período" tabIndex={0}><table className="business-table"><thead><tr><th scope="col">Período</th><th scope="col" className="reporte-ventas-numero">Ventas completadas</th><th scope="col" className="reporte-ventas-importe">Total vendido</th></tr></thead>
          <tbody>{datos.periodos.map(p => <tr key={p.fecha}><th scope="row">{(aplicados.agrupacion === 'MES' ? mesEtiqueta : dia).format(new Date(`${p.fecha}T00:00:00Z`))}</th><td className="reporte-ventas-numero">{numero.format(p.ventas)}</td><td className="reporte-ventas-importe">{formatMoney(p.total)}</td></tr>)}</tbody></table></div>
          : <p className="reporte-ventas-ayuda">No hay ventas completadas en este período.</p>}
      </Card>
      <Card className="business-table-card"><div className="business-table-toolbar"><h2>Detalle de ventas</h2>
        <Button className="reporte-ventas-exportar" disabled={!datos.content.length || exportando} aria-busy={exportando} onClick={() => void exportar()}><Download size={16} aria-hidden="true" />{exportando ? 'Exportando…' : 'Exportar a Excel'}</Button></div>
        {errorExportacion && <p role="alert" className="notice error">{errorExportacion}</p>}
        <p className="reporte-ventas-ayuda">Las anuladas se consultan por la fecha original de la venta y no se suman al total vendido.</p>
        {datos.content.length ? <div className="business-table-scroll" role="region" aria-label="Detalle del reporte de ventas" tabIndex={0}><table className="business-table reporte-ventas-tabla"><thead><tr>
          <th scope="col">Factura</th><th scope="col">Fecha</th><th scope="col">Cliente</th><th scope="col">Personal</th><th scope="col">Método</th><th scope="col">Estado</th><th scope="col" className="reporte-ventas-importe">Total (C$)</th>
        </tr></thead><tbody>{datos.content.map(v => <tr key={v.id}><th scope="row">{v.numeroFactura}</th><td>{fecha.format(new Date(v.fecha))}</td><td>{v.cliente || 'Consumidor final'}</td><td>{v.personal || '—'}</td><td>{metodosReporte[v.metodoPago]}</td>
          <td><span className={`status-badge ${v.estado === 'ANULADA' ? 'cancelled' : ''}`}>{estadosReporte[v.estado]}</span></td><td className="reporte-ventas-importe">{formatMoney(v.total)}</td></tr>)}</tbody></table></div>
          : <div className="business-empty"><ReceiptText size={28} aria-hidden="true" /><h2>Sin ventas</h2><p>No hay ventas que coincidan con los filtros seleccionados.</p></div>}
        <p className="reporte-ventas-ayuda">{numero.format(datos.page.totalElements)} ventas encontradas · {datos.content.length} en esta página</p>
        <PaginacionCatalogo total={datos.page.totalElements} pagina={pagina} totalPaginas={datos.page.totalPages} registros="ventas" onChange={setPagina} />
      </Card>
    </>}
  </div>
}
