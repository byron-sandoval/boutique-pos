import { useCallback, useState } from 'react'
import { ArrowLeft, Banknote, ChartNoAxesColumn, CircleCheck, CreditCard, Eye, History, Lock, NotebookPen, Scale, Unlock, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { RecordDialog } from '@/features/empresa/RecordDialog'
import { useRemote, useSave } from '@/features/empresa/hooks'
import { PaginacionCatalogo } from '@/features/productos/PaginacionCatalogo'
import { useFlashMessage } from '@/lib/use-flash-message'
import { abrirCaja, cerrarCaja, listarCierres, obtenerCajaActual } from './data'
import type { SesionCaja } from './data'
import '@/features/empresa/empresa.css'
import './caja.css'

const moneda = new Intl.NumberFormat('es-NI', { style: 'currency', currency: 'NIO', currencyDisplay: 'narrowSymbol' })
const fecha = new Intl.DateTimeFormat('es-NI', { dateStyle: 'medium', timeStyle: 'short' })
type Dialogo = { tipo: 'abrir' } | { tipo: 'cerrar' | 'detalle'; caja: SesionCaja }

function importe(valor: number | null) {
  return valor === null ? '—' : moneda.format(valor)
}

function tieneDolares(caja: SesionCaja) {
  return (caja.dolares?.recibido ?? 0) > 0 || (caja.dolares?.contado ?? 0) > 0
}

function dolares(valor: number | null | undefined) {
  return valor == null ? '—' : `US$ ${valor.toFixed(2)}`
}

function efectivoEsperado(caja: SesionCaja) {
  if (caja.efectivoEsperado != null) return caja.efectivoEsperado
  return (Math.round(caja.efectivoInicial * 100) + Math.round(caja.totalEfectivo * 100)) / 100
}

function leerEfectivo(form: FormData, campo = 'efectivo') {
  const monto = String(form.get(campo) ?? '').trim().replace(',', '.')
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(monto)) {
    throw new Error('Escribe un monto válido con hasta dos decimales.')
  }
  return Number(monto)
}

export function CajaPage() {
  const [pagina, setPagina] = useState(0)
  const [dialogo, setDialogo] = useState<Dialogo | null>(null)
  const [mensaje, mostrarMensaje] = useFlashMessage()
  const actual = useRemote(obtenerCajaActual)
  const cajaActual = actual.result.status === 'ready' ? actual.result.data : null
  const cargarCierres = useCallback((signal: AbortSignal) => listarCierres(pagina, signal), [pagina])
  const cierres = useRemote(cargarCierres)

  function alGuardar(caja: SesionCaja) {
    if (caja.estado === 'CERRADA') {
      mostrarMensaje('Caja cerrada correctamente.')
      setPagina(0)
      cierres.reload()
      setDialogo({ tipo: 'detalle', caja })
    } else {
      mostrarMensaje('Caja abierta correctamente.')
      setDialogo(null)
    }
    actual.reload()
  }

  if (dialogo?.tipo === 'abrir' || dialogo?.tipo === 'cerrar') {
    return <FormularioTurno caja={dialogo.tipo === 'cerrar' ? dialogo.caja : null}
      onClose={() => setDialogo(null)} onSaved={alGuardar} />
  }

  return <div className="business-page">
    <div className="page-heading business-page-heading"><h1>Caja</h1></div>
    {mensaje && <p className="business-success" role="status">{mensaje}</p>}
    <Card className="business-table-card">
      <div className="business-table-toolbar">
        <div className="business-section-heading">
          <span className="business-symbol"><Banknote size={20} aria-hidden="true" /></span>
          <div>
            <h2>Mi caja</h2>
            {actual.result.status === 'ready' && <p>{cajaActual
              ? `Abierta desde el ${fecha.format(new Date(cajaActual.abiertoEn))}`
              : 'Abre tu caja para empezar a registrar ventas.'}</p>}
          </div>
        </div>
        {actual.result.status === 'ready' && (cajaActual
          ? <Button onClick={() => setDialogo({ tipo: 'cerrar', caja: cajaActual })}>
            <Lock size={16} aria-hidden="true" />Cerrar caja
          </Button>
          : <Button onClick={() => setDialogo({ tipo: 'abrir' })}><Unlock size={16} aria-hidden="true" />Abrir caja</Button>)}
      </div>
      {actual.result.status === 'loading' && <p role="status">Consultando tu caja…</p>}
      {actual.result.status === 'error' && <ErrorCarga mensaje={actual.result.message} reintentar={actual.reload} />}
      {cajaActual && <ResumenCaja caja={cajaActual} />}
    </Card>
    <Card className="business-table-card">
      <div className="business-table-toolbar">
        <div className="business-section-heading">
          <span className="business-symbol"><History size={20} aria-hidden="true" /></span>
          <h2>Historial de cierres</h2>
        </div>
      </div>
      {cierres.result.status === 'loading' && <p role="status">Cargando cierres…</p>}
      {cierres.result.status === 'error' && <ErrorCarga mensaje={cierres.result.message} reintentar={cierres.reload} />}
      {cierres.result.status === 'ready' && <>
        {cierres.result.data.content.length === 0 ? <p>Todavía no hay cierres registrados.</p>
          : <div className="business-table-scroll" role="region" aria-label="Historial de cierres" tabIndex={0}>
            <table className="business-table">
              <thead><tr>
                <th scope="col">Turno</th><th scope="col">Cierre</th><th scope="col">Total vendido</th>
                <th scope="col">Efectivo contado</th><th scope="col">Diferencia</th><th scope="col">Acciones</th>
              </tr></thead>
              <tbody>{cierres.result.data.content.map(caja => <tr key={caja.id}>
                <th scope="row">#{caja.id}</th>
                <td>{caja.cerradoEn ? fecha.format(new Date(caja.cerradoEn)) : '—'}</td>
                <td>{importe(caja.totalVentas)}</td><td>{importe(caja.efectivoCierre)}
                  {tieneDolares(caja) && <small className="block">{dolares(caja.dolares?.contado)}</small>}
                </td>
                <td>{importe(caja.diferencia)}
                  {tieneDolares(caja) && <small className="block">{dolares(caja.dolares?.diferencia)}</small>}
                </td>
                <td><div className="business-table-actions">
                  <Button variant="outline" size="icon-sm" data-table-action="view" title="Ver cierre"
                    aria-label={`Ver cierre del turno ${caja.id}`} onClick={() => setDialogo({ tipo: 'detalle', caja })}>
                    <Eye size={15} aria-hidden="true" />
                  </Button>
                </div></td>
              </tr>)}</tbody>
            </table>
          </div>}
        <PaginacionCatalogo total={cierres.result.data.page.totalElements} pagina={pagina}
          totalPaginas={cierres.result.data.page.totalPages} registros="cierres" onChange={setPagina} />
      </>}
    </Card>
    {dialogo?.tipo === 'detalle' && <DetalleCierre caja={dialogo.caja} onClose={() => setDialogo(null)} />}
  </div>
}

function ErrorCarga({ mensaje, reintentar }: { mensaje: string; reintentar: () => void }) {
  return <div>
    <p className="notice error" role="alert">{mensaje}</p>
    <Button variant="outline" onClick={reintentar}>Reintentar</Button>
  </div>
}

const metodosPago = [
  { campo: 'totalEfectivo', nombre: 'Ventas en efectivo', icono: Banknote },
  { campo: 'totalTarjeta', nombre: 'Ventas con tarjeta', icono: CreditCard },
] as const

function ResumenCaja({ caja }: { caja: SesionCaja }) {
  const conceptos = [
    ['Efectivo inicial', importe(caja.efectivoInicial)],
    ...metodosPago.map(({ campo, nombre }) => [nombre, importe(caja[campo])]),
    ['Total vendido', importe(caja.totalVentas)],
    ['Cantidad de ventas', caja.cantidadVentas],
    [tieneDolares(caja) ? 'Córdobas esperados' : 'Efectivo esperado', importe(efectivoEsperado(caja))],
    ...(tieneDolares(caja) ? [['Dólares recibidos', dolares(caja.dolares?.recibido)]] : []),
  ]
  return <dl className="caja-resumen">
    {conceptos.map(([nombre, valor]) => <div key={nombre}>
      <dt>{nombre}</dt>
      <dd>{valor}</dd>
    </div>)}
  </dl>
}

function DetalleCierre({ caja, onClose }: { caja: SesionCaja; onClose: () => void }) {
  const diferencia = caja.diferencia
  const estado = diferencia === null ? undefined : diferencia === 0 ? 'Cuadra' : diferencia < 0 ? 'Faltante' : 'Sobrante'
  const diferenciaUsd = caja.dolares?.diferencia
  const estadoUsd = diferenciaUsd == null ? undefined : diferenciaUsd === 0 ? 'Cuadra' : diferenciaUsd < 0 ? 'Faltante' : 'Sobrante'

  return <RecordDialog title="Detalle del cierre" description={`Turno #${caja.id} · Caja cerrada`}
    className="caja-detalle" busy={false} onClose={onClose}
    headingIcon={<span className="caja-turno-icon"><Wallet size={18} aria-hidden="true" /></span>}>
    <div className="caja-detalle-cuerpo">
      <section>
        <h3 className="caja-detalle-subtitulo"><ChartNoAxesColumn size={17} aria-hidden="true" />Ventas por método de pago</h3>
        <div className="caja-detalle-pagos">
          {metodosPago.map(({ campo, nombre, icono: Icono }) => <div key={campo} data-pago={campo}>
            <span className="caja-pago-icono" aria-hidden="true"><Icono size={20} /></span>
            <dl><dt>{nombre}</dt><dd>{importe(caja[campo])}</dd></dl>
          </div>)}
        </div>
      </section>
      <div className="caja-detalle-paneles">
        <section>
          <h3 className="caja-detalle-subtitulo"><Wallet size={17} aria-hidden="true" />Información del turno</h3>
          <dl className="caja-detalle-desglose">
            <div><dt>Fondo inicial</dt><dd>{importe(caja.efectivoInicial)}</dd></div>
            <div><dt>Cantidad de ventas</dt><dd>{caja.cantidadVentas}</dd></div>
            <div><dt>Total vendido</dt><dd>{importe(caja.totalVentas)}</dd></div>
          </dl>
        </section>
        <section>
          <h3 className="caja-detalle-subtitulo"><Scale size={17} aria-hidden="true" />Arqueo de caja</h3>
          <dl className="caja-detalle-desglose">
            <div><dt>{tieneDolares(caja) ? 'Córdobas esperados' : 'Efectivo esperado'}</dt><dd>{importe(caja.efectivoEsperado)}</dd></div>
            <div><dt>{tieneDolares(caja) ? 'Córdobas contados' : 'Efectivo contado'}</dt><dd>{importe(caja.efectivoCierre)}</dd></div>
            <div className="caja-detalle-diferencia" data-estado={estado}>
              <dt>Diferencia</dt>
              <dd>{estado && <small>{estado}</small>} {importe(diferencia)}</dd>
            </div>
            {tieneDolares(caja) && <>
              <div><dt>Dólares esperados</dt><dd>{dolares(caja.dolares?.recibido)}</dd></div>
              <div><dt>Dólares contados</dt><dd>{dolares(caja.dolares?.contado)}</dd></div>
              <div className="caja-detalle-diferencia" data-estado={estadoUsd}>
                <dt>Diferencia en dólares</dt><dd>{estadoUsd && <small>{estadoUsd}</small>} {dolares(diferenciaUsd)}</dd>
              </div>
            </>}
          </dl>
        </section>
      </div>
      {caja.notas && <div className="caja-detalle-notas">
        <h3 className="caja-detalle-subtitulo"><NotebookPen size={17} aria-hidden="true" />Notas del cierre</h3>
        <p className="wrap-anywhere whitespace-pre-line">{caja.notas}</p>
      </div>}
      <div className="business-form-actions">
        <Button onClick={onClose}>Cerrar</Button>
      </div>
    </div>
  </RecordDialog>
}

function FormularioTurno({ caja, onClose, onSaved }: {
  caja: SesionCaja | null
  onClose: () => void
  onSaved: (caja: SesionCaja) => void
}) {
  const { busy, error, save } = useSave()

  return <div className={`business-page caja-turno${caja ? ' caja-turno-cierre' : ''}`}>
    <Card className="caja-turno-card">
      <header className="caja-turno-heading">
        <span className="caja-turno-icon">{caja ? <Lock size={23} aria-hidden="true" /> : <Wallet size={23} aria-hidden="true" />}</span>
        <h1>{caja ? 'Cierre de caja' : 'Apertura de caja'}</h1>
      </header>
      <form className="caja-turno-form" onSubmit={event => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        void save(async () => {
          const efectivo = leerEfectivo(form)
          if (!caja) return abrirCaja(efectivo)
          const notas = String(form.get('notas') ?? '').trim() || null
          const contadoUsd = tieneDolares(caja) ? leerEfectivo(form, 'efectivo-usd') : undefined
          return cerrarCaja(caja.id, efectivo, notas, contadoUsd)
        }, onSaved)
      }}>
        <p className="caja-turno-intro">{caja
          ? 'Cuenta el efectivo de la caja antes de confirmar el cierre.'
          : 'Ingresa el efectivo que tienes en caja para comenzar el turno.'}</p>
        {caja && <dl className="caja-turno-esperado">
          <dt>Efectivo esperado al abrir el formulario</dt>
          <dd>{importe(efectivoEsperado(caja))}</dd>
        </dl>}
        <div className="caja-turno-campo">
          <label htmlFor="caja-efectivo">{caja ? 'Efectivo contado en córdobas' : 'Fondo inicial de caja'}</label>
          <div className="caja-turno-monto">
            <span aria-hidden="true">C$</span>
            <input id="caja-efectivo" name="efectivo" inputMode="decimal" placeholder="0.00" maxLength={15}
              aria-describedby={caja ? undefined : 'caja-fondo-ayuda'} disabled={busy} required autoFocus />
          </div>
          {!caja && <p id="caja-fondo-ayuda">Cuenta los billetes y monedas. Si no hay efectivo, ingresa 0.</p>}
        </div>
        {caja && tieneDolares(caja) && <div className="caja-turno-campo">
          <label htmlFor="caja-efectivo-usd">Dólares esperados: {dolares(caja.dolares?.recibido)}</label>
          <div className="caja-turno-monto">
            <span aria-hidden="true">US$</span>
            <input id="caja-efectivo-usd" name="efectivo-usd" inputMode="decimal" placeholder="0.00" maxLength={15} disabled={busy} required />
          </div>
        </div>}
        {caja && <div className="caja-turno-campo">
          <label htmlFor="caja-notas">Notas (opcional)</label>
          <textarea id="caja-notas" name="notas" rows={3} maxLength={5000} disabled={busy} />
        </div>}
        {error && <p className="notice error" role="alert">{error}</p>}
        <div className="caja-turno-acciones">
          <Button type="submit" disabled={busy}>
            <CircleCheck size={17} aria-hidden="true" />
            {busy ? 'Guardando…' : caja ? 'Cerrar caja' : 'Iniciar turno'}
          </Button>
          <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>
            <ArrowLeft size={16} aria-hidden="true" />Volver a Caja
          </Button>
        </div>
      </form>
    </Card>
  </div>
}
