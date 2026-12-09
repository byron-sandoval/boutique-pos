import { useCallback, useState } from 'react'
import { ArrowDownToLine, ArrowLeft, ArrowUpFromLine, BookOpen, Download, Search } from 'lucide-react'
import { api } from '@/api'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useRemote } from '@/features/empresa/hooks'
import { PaginacionCatalogo } from '@/features/productos/PaginacionCatalogo'
import { PanelLink } from '@/routes/PanelLink'
import { excelKardex, parametrosKardex, tiposMovimiento } from './kardex-model'
import { descargarReporteExcel } from './excel-reportes'
import type { FiltrosKardex, Kardex } from './kardex-model'
import '@/features/empresa/empresa.css'
import './reportes.css'
import './kardex.css'

const sinFiltros: FiltrosKardex = { desde: '', hasta: '', busqueda: '', tipo: '' }
const fecha = new Intl.DateTimeFormat('es-NI', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Managua' })
const unidades = new Intl.NumberFormat('es-NI')

export function KardexPage() {
  const [filtros, setFiltros] = useState(sinFiltros)
  const [aplicados, setAplicados] = useState(sinFiltros)
  const [pagina, setPagina] = useState(0)
  const [exportando, setExportando] = useState(false)
  const [errorExportacion, setErrorExportacion] = useState('')
  const cargar = useCallback((signal: AbortSignal) => api<Kardex>(`inventarios/kardex?${parametrosKardex(aplicados, pagina)}`, { signal }), [aplicados, pagina])
  const { result, reload } = useRemote(cargar)
  const datos = result.status === 'ready' ? result.data : null

  async function exportar() {
    if (!datos?.content.length || exportando) return
    setExportando(true); setErrorExportacion('')
    try {
      await descargarReporteExcel(excelKardex(datos.content),`kardex-pagina-${pagina + 1}.xlsx`)
    } catch {
      setErrorExportacion('No se pudo crear el archivo de Excel. Intenta nuevamente.')
    } finally { setExportando(false) }
  }

  return <div className="business-page kardex-page">
    <div className="page-heading business-page-heading">
      <div><h1>Kárdex</h1><p>Historial de movimientos y saldo por variante{datos ? ` · ${datos.sucursal}` : ''}.</p></div>
      <PanelLink href="/reportes" className="text-link"><ArrowLeft size={16} aria-hidden="true" />Reportes</PanelLink>
    </div>
    <Card className="business-table-card kardex-filtros-card">
      <form className="kardex-filtros" onSubmit={event => { event.preventDefault(); setPagina(0); setAplicados({ ...filtros }) }}>
        <label className="kardex-busqueda">Producto o variante
          <span><Search size={16} aria-hidden="true" /><input type="search" maxLength={100} placeholder="Nombre, SKU, talla o color" value={filtros.busqueda} onChange={e => setFiltros({ ...filtros, busqueda: e.target.value })} /></span>
        </label>
        <label>Desde<input type="date" value={filtros.desde} max={filtros.hasta || '9998-12-31'} onChange={e => setFiltros({ ...filtros, desde: e.target.value })} /></label>
        <label>Hasta<input type="date" value={filtros.hasta} min={filtros.desde || undefined} max="9998-12-31" onChange={e => setFiltros({ ...filtros, hasta: e.target.value })} /></label>
        <label>Movimiento<select value={filtros.tipo} onChange={e => setFiltros({ ...filtros, tipo: e.target.value })}>
          <option value="">Todos los movimientos</option>
          {Object.entries(tiposMovimiento).filter(([value]) => value !== 'ANULACION_COMPRA' && value !== 'AJUSTE')
            .map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <div className="kardex-filtro-acciones"><Button type="submit">Consultar</Button><Button type="button" variant="outline" onClick={() => { setFiltros(sinFiltros); setAplicados({ ...sinFiltros }); setPagina(0) }}>Limpiar</Button></div>
      </form>
    </Card>
    {result.status === 'loading' && <p className="kardex-estado" role="status">Cargando movimientos…</p>}
    {result.status === 'error' && <Card className="business-table-card"><p className="notice error" role="alert">{result.message}</p><Button variant="outline" onClick={reload}>Reintentar</Button></Card>}
    {datos && <>
      <div className="kardex-resumen">
        {[{ label: 'Movimientos', valor: datos.page.totalElements, icon: BookOpen },
          { label: 'Unidades de entrada', valor: datos.resumen.entradas, icon: ArrowDownToLine },
          { label: 'Unidades de salida', valor: datos.resumen.salidas, icon: ArrowUpFromLine }].map(({ label, valor, icon: Icon }) => <Card key={label} className="kardex-indicador"><Icon size={21} aria-hidden="true" /><div><span>{label}</span><strong>{unidades.format(valor)}</strong></div></Card>)}
      </div>
      <Card className="business-table-card">
        <div className="business-table-toolbar"><div className="business-section-heading"><span className="business-symbol"><BookOpen size={20} aria-hidden="true" /></span><h2>Movimientos de inventario</h2></div>
          <Button className="kardex-exportar" disabled={!datos.content.length || exportando} aria-busy={exportando} onClick={() => void exportar()}><Download size={16} aria-hidden="true" />{exportando ? 'Exportando…' : 'Exportar a Excel'}</Button>
        </div>
        {errorExportacion && <p role="alert" className="notice error">{errorExportacion}</p>}
        {datos.content.length ? <div className="business-table-scroll" role="region" aria-label="Movimientos del kárdex" tabIndex={0}>
          <table className="business-table kardex-tabla"><thead><tr>
            <th scope="col">Fecha</th><th scope="col">Producto / Variante</th><th scope="col">Movimiento</th><th scope="col">Documento</th><th scope="col" className="kardex-numero">Entrada</th><th scope="col" className="kardex-numero">Salida</th><th scope="col" className="kardex-numero">Saldo</th><th scope="col">Personal</th>
          </tr></thead><tbody>{datos.content.map(m => <tr key={m.id}>
            <td className="kardex-fecha">{fecha.format(new Date(m.fecha))}</td>
            <th scope="row"><strong>{m.producto}</strong><span className="kardex-variante">{[m.talla,m.color].filter(Boolean).join(' · ') || 'Sin talla ni color'}</span><span className="kardex-sku">{m.sku}</span></th>
            <td><span className={`kardex-tipo ${m.salida > 0 ? 'kardex-salida' : 'kardex-entrada'}`}>{tiposMovimiento[m.tipo]}</span></td>
            <td>{m.documentoRef || '—'}</td><td className="kardex-numero">{m.entrada ? `+${unidades.format(m.entrada)}` : '—'}</td>
            <td className="kardex-numero">{m.salida ? `−${unidades.format(m.salida)}` : '—'}</td><td className="kardex-numero"><strong>{unidades.format(m.saldo)}</strong></td><td>{m.personal || '—'}</td>
          </tr>)}</tbody></table>
        </div> : <div className="business-empty"><BookOpen size={28} aria-hidden="true" /><h2>Sin movimientos</h2><p>No hay movimientos que coincidan con los filtros seleccionados.</p></div>}
        <PaginacionCatalogo total={datos.page.totalElements} pagina={pagina} totalPaginas={datos.page.totalPages} registros="movimientos" onChange={setPagina} />
      </Card>
    </>}
  </div>
}
