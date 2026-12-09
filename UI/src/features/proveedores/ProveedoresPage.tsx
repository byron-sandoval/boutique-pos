import { useCallback, useEffect, useState } from 'react'
import { Pencil, Plus, Power, Save, Search, Truck } from 'lucide-react'
import { api } from '@/api'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { RecordDialog } from '@/features/empresa/RecordDialog'
import { useRemote, useSave } from '@/features/empresa/hooks'
import type { Page } from '@/features/empresa/model'
import { PaginacionCatalogo } from '@/features/productos/PaginacionCatalogo'
import { useFlashMessage } from '@/lib/use-flash-message'
import '@/features/empresa/empresa.css'

type Proveedor = {
  id: number
  nombre: string
  nombreContacto: string | null
  telefono: string | null
  email: string | null
  direccion: string | null
  activo: boolean
}

type Dialogo = { tipo: 'editor'; proveedor: Proveedor | null } | { tipo: 'estado'; proveedor: Proveedor }
type DialogProps = { onClose: () => void; onSaved: (mensaje: string) => void }

export function ProveedoresPage() {
  const [pagina, setPagina] = useState(0)
  const [busqueda, setBusqueda] = useState('')
  const [busquedaAplicada, setBusquedaAplicada] = useState('')
  const [dialogo, setDialogo] = useState<Dialogo | null>(null)
  const [success, setSuccess] = useFlashMessage()
  const cargar = useCallback((signal: AbortSignal) =>
    api<Page<Proveedor>>(`proveedores?page=${pagina}&size=12&sort=activo,desc&sort=id,desc&busqueda=${encodeURIComponent(busquedaAplicada)}`, { signal }), [pagina, busquedaAplicada])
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
    if (dialogo?.tipo === 'editor' && !dialogo.proveedor) {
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
      <div><h1>Proveedores</h1><p>Administra los proveedores que usas para registrar tus compras.</p></div>
    </div>
    {success && <p className="business-success" role="status">{success}</p>}
    <Card className="business-table-card">
      <div className="business-table-toolbar">
        <div className="business-section-heading">
          <span className="business-symbol"><Truck size={20} aria-hidden="true" /></span>
          <div><h2>Listado de proveedores</h2><p>Consulta sus datos de contacto y su estado.</p></div>
        </div>
        <div className="business-toolbar">
          <Button onClick={() => abrir({ tipo: 'editor', proveedor: null })}><Plus size={16} aria-hidden="true" />Nuevo proveedor</Button>
        </div>
      </div>
      <div className="business-busqueda">
        <Search size={17} aria-hidden="true" />
        <input type="search" aria-label="Buscar proveedor por nombre, contacto, teléfono o correo" placeholder="Buscar por nombre, contacto, teléfono o correo…" maxLength={100}
          value={busqueda} onChange={event => setBusqueda(event.currentTarget.value)} />
      </div>
      {result.status === 'loading' && <p role="status">Cargando proveedores…</p>}
      {result.status === 'error' && <div>
        <p className="notice error" role="alert">{result.message}</p>
        <Button variant="outline" onClick={reload}>Reintentar</Button>
      </div>}
      {result.status === 'ready' && <>
        {result.data.content.length === 0 ? <p>{busquedaAplicada ? 'No se encontraron proveedores con esta búsqueda.' : 'No hay proveedores en esta página.'}</p>
          : <div className="business-table-scroll" role="region" aria-label="Listado de proveedores" tabIndex={0}>
            <table className="business-table">
              <thead><tr>
                <th scope="col">Proveedor</th><th scope="col">Contacto</th><th scope="col">Teléfono</th>
                <th scope="col">Correo electrónico</th><th scope="col">Estado</th><th scope="col">Acciones</th>
              </tr></thead>
              <tbody>{result.data.content.map(proveedor => {
                const accion = proveedor.activo ? 'Desactivar' : 'Activar'
                return <tr key={proveedor.id}>
                  <th scope="row">{proveedor.nombre}</th>
                  <td>{proveedor.nombreContacto || '—'}</td>
                  <td>{proveedor.telefono || '—'}</td>
                  <td>{proveedor.email || '—'}</td>
                  <td><span className={`business-status ${proveedor.activo ? '' : 'is-inactive'}`}>{proveedor.activo ? 'Activo' : 'Inactivo'}</span></td>
                  <td><div className="business-table-actions">
                    <Button variant="outline" size="icon-sm" data-table-action="edit" title="Editar proveedor"
                      aria-label={`Editar proveedor ${proveedor.nombre}`} onClick={() => abrir({ tipo: 'editor', proveedor })}>
                      <Pencil size={14} aria-hidden="true" />
                    </Button>
                    <Button variant="outline" size="icon-sm" data-table-action={proveedor.activo ? 'deactivate' : 'activate'}
                      title={`${accion} proveedor`} aria-label={`${accion} proveedor ${proveedor.nombre}`}
                      onClick={() => abrir({ tipo: 'estado', proveedor })}>
                      <Power size={14} aria-hidden="true" />
                    </Button>
                  </div></td>
                </tr>
              })}</tbody>
            </table>
          </div>}
        <PaginacionCatalogo total={result.data.page.totalElements} pagina={pagina} totalPaginas={result.data.page.totalPages}
          registros="proveedores" onChange={setPagina} />
      </>}
    </Card>
    {dialogo?.tipo === 'editor' && <ProveedorForm proveedor={dialogo.proveedor} onClose={() => setDialogo(null)} onSaved={alGuardar} />}
    {dialogo?.tipo === 'estado' && <ProveedorEstadoDialog proveedor={dialogo.proveedor} onClose={() => setDialogo(null)} onSaved={alGuardar} />}
  </div>
}

function ProveedorForm({ proveedor, onClose, onSaved }: DialogProps & { proveedor: Proveedor | null }) {
  const { busy, error, save } = useSave()

  return <RecordDialog title={proveedor ? 'Editar proveedor' : 'Nuevo proveedor'}
    className="proveedor-form-dialog config-form-dialog"
    description="El nombre es obligatorio. Los datos de contacto son opcionales." busy={busy} onClose={onClose}>
    <form className="business-form" onSubmit={event => {
      event.preventDefault()
      const form = new FormData(event.currentTarget)
      const valor = (campo: string) => String(form.get(campo) ?? '').trim()
      const datos = {
        nombre: valor('nombre'),
        nombreContacto: valor('nombreContacto') || null,
        telefono: valor('telefono') || null,
        email: valor('email') || null,
        direccion: valor('direccion') || null,
        activo: proveedor?.activo ?? true,
      }
      void save(async () => {
        if (!datos.nombre) throw new Error('Escribe el nombre del proveedor.')
        return api(proveedor ? `proveedores/${proveedor.id}` : 'proveedores', {
          method: proveedor ? 'PUT' : 'POST', body: JSON.stringify(datos),
        })
      }, () => onSaved(proveedor ? 'Proveedor actualizado.' : 'Proveedor registrado.'))
    }}>
      <fieldset disabled={busy}>
        <div className="business-fields">
          <label className="business-field-wide">Nombre *<input name="nombre" defaultValue={proveedor?.nombre ?? ''} maxLength={100} required autoFocus /></label>
          <label>Nombre de contacto<input name="nombreContacto" defaultValue={proveedor?.nombreContacto ?? ''} maxLength={100} /></label>
          <label>Teléfono<input name="telefono" type="tel" defaultValue={proveedor?.telefono ?? ''} maxLength={20} /></label>
          <label className="business-field-wide">Correo electrónico<input name="email" type="email" defaultValue={proveedor?.email ?? ''} maxLength={100} /></label>
          <label className="business-field-wide">Dirección<input name="direccion" defaultValue={proveedor?.direccion ?? ''} maxLength={250} /></label>
        </div>
      </fieldset>
      {error && <p className="notice error" role="alert">{error}</p>}
      <div className="business-form-actions">
        <Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancelar</Button>
        <Button type="submit" disabled={busy}><Save size={15} aria-hidden="true" />{busy ? 'Guardando…' : 'Guardar proveedor'}</Button>
      </div>
    </form>
  </RecordDialog>
}

function ProveedorEstadoDialog({ proveedor, onClose, onSaved }: DialogProps & { proveedor: Proveedor }) {
  const { busy, error, save } = useSave()
  const titulo = proveedor.activo ? 'Desactivar proveedor' : 'Activar proveedor'

  return <RecordDialog title={titulo} description={proveedor.nombre} className="config-state-dialog" busy={busy} onClose={onClose}>
    <div className="business-state-body">
      <p>{proveedor.activo
        ? 'El proveedor dejará de aparecer en nuevas compras y seguirá visible en el historial.'
        : 'El proveedor volverá a estar disponible para nuevas compras.'}</p>
      {error && <p className="notice error" role="alert">{error}</p>}
      <div className="business-form-actions">
        <Button variant="outline" disabled={busy} onClick={onClose}>Cancelar</Button>
        <Button variant={proveedor.activo ? 'destructive' : 'default'} disabled={busy}
          onClick={() => void save(() => api(`proveedores/${proveedor.id}/estado`, {
            method: 'PATCH', body: JSON.stringify({ activo: !proveedor.activo }),
          }), () => onSaved(proveedor.activo ? 'Proveedor desactivado.' : 'Proveedor activado.'))}>
          {busy ? 'Guardando…' : titulo}
        </Button>
      </div>
    </div>
  </RecordDialog>
}
