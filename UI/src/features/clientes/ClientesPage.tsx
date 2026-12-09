import { useCallback, useEffect, useState } from 'react'
import { Pencil, Plus, Power, Save, Search, UsersRound } from 'lucide-react'
import { api } from '@/api'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { RecordDialog } from '@/features/empresa/RecordDialog'
import { useRemote, useSave } from '@/features/empresa/hooks'
import type { Page } from '@/features/empresa/model'
import { PaginacionCatalogo } from '@/features/productos/PaginacionCatalogo'
import { useFlashMessage } from '@/lib/use-flash-message'
import '@/features/empresa/empresa.css'
import './clientes.css'

type Cliente = {
  id: number
  nombre: string
  cedula: string | null
  pasaporte: string | null
  telefono: string | null
  direccion: string | null
  activo: boolean
}

type Dialogo = { tipo: 'editor'; cliente: Cliente | null } | { tipo: 'estado'; cliente: Cliente }
type DialogProps = { onClose: () => void; onSaved: (mensaje: string) => void }

export function ClientesPage({ puedeCambiarEstado }: { puedeCambiarEstado: boolean }) {
  const [pagina, setPagina] = useState(0)
  const [busqueda, setBusqueda] = useState('')
  const [busquedaAplicada, setBusquedaAplicada] = useState('')
  const [dialogo, setDialogo] = useState<Dialogo | null>(null)
  const [success, setSuccess] = useFlashMessage()
  const cargar = useCallback((signal: AbortSignal) =>
    api<Page<Cliente>>(`clientes?page=${pagina}&size=12&sort=activo,desc&sort=id,desc&busqueda=${encodeURIComponent(busquedaAplicada)}`, { signal }), [pagina, busquedaAplicada])
  const { result, reload } = useRemote(cargar)

  useEffect(() => {
    if (busqueda.trim() === busquedaAplicada) return
    const espera = window.setTimeout(() => {
      setPagina(0)
      setBusquedaAplicada(busqueda.trim())
    }, 300)
    return () => window.clearTimeout(espera)
  }, [busqueda, busquedaAplicada])

  function abrir(dialogo: Dialogo) {
    setSuccess('')
    setDialogo(dialogo)
  }

  function alGuardar(mensaje: string) {
    if (dialogo?.tipo === 'editor' && !dialogo.cliente) {
      setPagina(0)
      setBusqueda('')
      setBusquedaAplicada('')
    }
    setSuccess(mensaje)
    setDialogo(null)
    reload()
  }

  return <div className="business-page">
    <div className="page-heading business-page-heading">
      <div><h1>Clientes</h1><p>Administra los datos de tus clientes y mantenlos disponibles para las ventas.</p></div>
    </div>
    {success && <p className="business-success" role="status">{success}</p>}
    <Card className="business-table-card">
      <div className="business-table-toolbar">
        <div className="business-section-heading">
          <span className="business-symbol"><UsersRound size={20} aria-hidden="true" /></span>
          <div><h2>Listado de clientes</h2><p>Consulta sus datos de identificación, contacto y estado.</p></div>
        </div>
        <Button onClick={() => abrir({ tipo: 'editor', cliente: null })}><Plus size={16} aria-hidden="true" />Nuevo cliente</Button>
      </div>
      <div className="clientes-busqueda">
        <Search size={17} aria-hidden="true" />
        <input type="search" aria-label="Buscar cliente por nombre, cédula o teléfono"
          placeholder="Buscar cliente por nombre, cédula o teléfono…" maxLength={100}
          value={busqueda} onChange={event => setBusqueda(event.target.value)} />
      </div>
      {result.status === 'loading' && <p role="status">Cargando clientes…</p>}
      {result.status === 'error' && <div>
        <p className="notice error" role="alert">{result.message}</p>
        <Button variant="outline" onClick={reload}>Reintentar</Button>
      </div>}
      {result.status === 'ready' && <>
        {result.data.content.length === 0 ? <p>{busquedaAplicada ? 'No se encontraron clientes con esta búsqueda.' : 'No hay clientes en esta página.'}</p>
          : <div className="business-table-scroll" role="region" aria-label="Listado de clientes" tabIndex={0}>
            <table className="business-table">
              <thead><tr>
                <th scope="col">Cliente</th><th scope="col">Documento</th><th scope="col">Teléfono</th>
                <th scope="col">Dirección</th><th scope="col">Estado</th><th scope="col">Acciones</th>
              </tr></thead>
              <tbody>{result.data.content.map(cliente => {
                const accion = cliente.activo ? 'Desactivar' : 'Activar'
                return <tr key={cliente.id}>
                  <th scope="row">{cliente.nombre}</th>
                  <td>{cliente.cedula && <div>{cliente.cedula}</div>}{cliente.pasaporte && <div>{cliente.pasaporte}</div>}{!cliente.cedula && !cliente.pasaporte && '—'}</td>
                  <td>{cliente.telefono || '—'}</td>
                  <td>{cliente.direccion || '—'}</td>
                  <td><span className={`business-status ${cliente.activo ? '' : 'is-inactive'}`}>{cliente.activo ? 'Activo' : 'Inactivo'}</span></td>
                  <td><div className="business-table-actions">
                    <Button variant="outline" size="icon-sm" data-table-action="edit" title="Editar cliente"
                      aria-label={`Editar cliente ${cliente.nombre}`} onClick={() => abrir({ tipo: 'editor', cliente })}>
                      <Pencil size={14} aria-hidden="true" />
                    </Button>
                    {puedeCambiarEstado && <Button variant="outline" size="icon-sm" data-table-action={cliente.activo ? 'deactivate' : 'activate'}
                      title={`${accion} cliente`} aria-label={`${accion} cliente ${cliente.nombre}`}
                      onClick={() => abrir({ tipo: 'estado', cliente })}>
                      <Power size={14} aria-hidden="true" />
                    </Button>}
                  </div></td>
                </tr>
              })}</tbody>
            </table>
          </div>}
        <PaginacionCatalogo total={result.data.page.totalElements} pagina={pagina} totalPaginas={result.data.page.totalPages}
          registros="clientes" onChange={setPagina} />
      </>}
    </Card>
    {dialogo?.tipo === 'editor' && <ClienteForm cliente={dialogo.cliente} onClose={() => setDialogo(null)} onSaved={alGuardar} />}
    {puedeCambiarEstado && dialogo?.tipo === 'estado' && <ClienteEstadoDialog cliente={dialogo.cliente} onClose={() => setDialogo(null)} onSaved={alGuardar} />}
  </div>
}

function ClienteForm({ cliente, onClose, onSaved }: DialogProps & { cliente: Cliente | null }) {
  const { busy, error, save } = useSave()

  return <RecordDialog title={cliente ? 'Editar cliente' : 'Nuevo cliente'}
    description="El nombre es obligatorio. El documento y los datos de contacto son opcionales." className="cliente-form-dialog" busy={busy} onClose={onClose}>
    <form className="business-form" onSubmit={event => {
      event.preventDefault()
      const form = new FormData(event.currentTarget)
      const valor = (campo: string) => String(form.get(campo) ?? '').trim()
      const datos = {
        nombre: valor('nombre'),
        cedula: valor('cedula') || null,
        pasaporte: valor('pasaporte') || null,
        telefono: valor('telefono') || null,
        direccion: valor('direccion') || null,
        activo: cliente?.activo ?? true,
      }
      void save(async () => {
        if (!datos.nombre) throw new Error('Escribe el nombre del cliente.')
        return api(cliente ? `clientes/${cliente.id}` : 'clientes', {
          method: cliente ? 'PUT' : 'POST', body: JSON.stringify(datos),
        })
      }, () => onSaved(cliente ? 'Cliente actualizado.' : 'Cliente registrado.'),
        'No se pudo guardar: ya existe un cliente con esa cédula o pasaporte.')
    }}>
      <fieldset disabled={busy}>
        <legend className="sr-only">Datos del cliente</legend>
        <div className="business-fields">
          <label className="business-field-wide">Nombre *<input name="nombre" defaultValue={cliente?.nombre ?? ''} maxLength={100} required autoFocus /></label>
          <label>Cédula<input name="cedula" defaultValue={cliente?.cedula ?? ''} maxLength={20} /></label>
          <label>Pasaporte<input name="pasaporte" defaultValue={cliente?.pasaporte ?? ''} maxLength={30} /></label>
          <label className="business-field-wide">Teléfono<input name="telefono" type="tel" defaultValue={cliente?.telefono ?? ''} maxLength={20} /></label>
          <label className="business-field-wide">Dirección<input name="direccion" defaultValue={cliente?.direccion ?? ''} maxLength={255} /></label>
        </div>
      </fieldset>
      {error && <p className="notice error" role="alert">{error}</p>}
      <div className="business-form-actions">
        <Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancelar</Button>
        <Button type="submit" disabled={busy}><Save size={15} aria-hidden="true" />{busy ? 'Guardando…' : 'Guardar cliente'}</Button>
      </div>
    </form>
  </RecordDialog>
}

function ClienteEstadoDialog({ cliente, onClose, onSaved }: DialogProps & { cliente: Cliente }) {
  const { busy, error, save } = useSave()
  const titulo = cliente.activo ? 'Desactivar cliente' : 'Activar cliente'

  return <RecordDialog title={titulo} description={cliente.nombre} className="cliente-estado-dialog" busy={busy} onClose={onClose}>
    <div className="business-state-body">
      <p>{cliente.activo
        ? 'El cliente dejará de estar disponible para nuevas ventas. Sus ventas anteriores se conservarán.'
        : 'El cliente volverá a estar disponible para nuevas ventas.'}</p>
      {error && <p className="notice error" role="alert">{error}</p>}
      <div className="business-form-actions">
        <Button variant="outline" disabled={busy} onClick={onClose}>Cancelar</Button>
        <Button variant={cliente.activo ? 'destructive' : 'default'} disabled={busy}
          onClick={() => void save(() => api(`clientes/${cliente.id}/estado`, {
            method: 'PATCH', body: JSON.stringify({ activo: !cliente.activo }),
          }), () => onSaved(cliente.activo ? 'Cliente desactivado.' : 'Cliente activado.'))}>
          {busy ? 'Guardando…' : titulo}
        </Button>
      </div>
    </div>
  </RecordDialog>
}
