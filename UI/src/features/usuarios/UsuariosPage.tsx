import { useCallback, useEffect, useState } from 'react'
import { KeyRound, Pencil, Plus, Power, Save, Search, UsersRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { RecordDialog } from '@/features/empresa/RecordDialog'
import { useRemote, useSave } from '@/features/empresa/hooks'
import type { Sucursal } from '@/features/empresa/model'
import { PaginacionCatalogo } from '@/features/productos/PaginacionCatalogo'
import { useFlashMessage } from '@/lib/use-flash-message'
import { cargarSucursalesUsuarios, usuariosService } from './data'
import { usuarioAlta, usuarioPasswordTemporal, usuarioPerfil } from './model'
import type { Usuario, RolesUsuarios } from './model'
import '@/features/empresa/empresa.css'
import './usuarios.css'

type Dialogo = { tipo: 'editor'; usuario: Usuario | null } | { tipo: 'estado' | 'password'; usuario: Usuario }
type DialogProps = { onClose: () => void; onSaved: (mensaje: string) => void }

export function UsuariosPage({ usuarioActualKeycloakId }: { usuarioActualKeycloakId: string | null }) {
  const [pagina, setPagina] = useState(0)
  const [busqueda, setBusqueda] = useState('')
  const [busquedaAplicada, setBusquedaAplicada] = useState('')
  const [dialogo, setDialogo] = useState<Dialogo | null>(null)
  const [success, setSuccess] = useFlashMessage()
  const cargar = useCallback((signal: AbortSignal) => usuariosService.listar(pagina, signal, busquedaAplicada), [pagina, busquedaAplicada])
  const { result, reload } = useRemote(cargar)
  const { result: referencias } = useRemote(cargarSucursalesUsuarios)
  const sucursales = referencias.status === 'ready' ? referencias.data : null
  const ids = result.status === 'ready' ? result.data.content.map(usuario => usuario.id).join(',') : ''
  const cargarRoles = useCallback((signal: AbortSignal) => ids
    ? usuariosService.roles(ids.split(',').map(Number), signal) : Promise.resolve<RolesUsuarios>({}), [ids])
  const { result: roles } = useRemote(cargarRoles)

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
    if (dialogo?.tipo === 'editor' && !dialogo.usuario) {
      setPagina(0)
      setBusqueda('')
      setBusquedaAplicada('')
    }
    setDialogo(null)
    setSuccess(mensaje)
    reload()
  }

  return <div className="business-page">
    <div className="page-heading business-page-heading">
      <div><h1>Usuarios</h1><p>Administra las cuentas y la sucursal de cada integrante de tu equipo.</p></div>
    </div>
    {success && <p className="business-success" role="status">{success}</p>}
    <Card className="business-table-card">
      <div className="business-table-toolbar">
        <div className="business-section-heading">
          <span className="business-symbol"><UsersRound size={20} aria-hidden="true" /></span>
          <div><h2>Listado de usuarios</h2><p>Datos de acceso, contacto y estado de las cuentas.</p></div>
        </div>
        <div className="business-toolbar">
          <Button disabled={!sucursales?.some(sucursal => sucursal.activa)} onClick={() => abrir({ tipo: 'editor', usuario: null })}>
            <Plus size={16} aria-hidden="true" />Nuevo usuario
          </Button>
        </div>
      </div>
      <div className="business-busqueda">
        <Search size={17} aria-hidden="true" />
        <input type="search" aria-label="Buscar usuario por nombre, usuario o correo" placeholder="Buscar por nombre, usuario o correo…" maxLength={100}
          value={busqueda} onChange={event => setBusqueda(event.currentTarget.value)} />
      </div>
      {referencias.status === 'loading' && <p role="status">Cargando sucursales…</p>}
      {referencias.status === 'error' && <p className="notice error" role="alert">{referencias.message}</p>}
      {sucursales && !sucursales.some(sucursal => sucursal.activa) && <p className="notice">Necesitas una sucursal activa para registrar usuarios.</p>}
      {result.status === 'loading' && <p role="status">Cargando usuarios…</p>}
      {result.status === 'error' && <div><p className="notice error" role="alert">{result.message}</p><Button variant="outline" onClick={reload}>Reintentar</Button></div>}
      {ids && roles.status === 'error' && <p className="notice error" role="alert">No se pudieron consultar los roles. Recarga la página para reintentar.</p>}
      {result.status === 'ready' && <>
        {result.data.content.length === 0 ? <p>{busquedaAplicada ? 'No se encontraron usuarios con esta búsqueda.' : 'No hay usuarios en esta página.'}</p>
          : <div className="business-table-scroll" role="region" aria-label="Listado de usuarios" tabIndex={0}>
            <table className="business-table">
              <thead><tr><th scope="col">Usuario</th><th scope="col">Nombre</th><th scope="col">Cédula</th><th scope="col">Rol</th><th scope="col">Correo</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead>
              <tbody>{result.data.content.map(usuario => {
                const accion = usuario.activo ? 'Desactivar' : 'Activar'
                const esCuentaActual = usuario.keycloakId === usuarioActualKeycloakId
                return <tr key={usuario.id}>
                  <th scope="row">{usuario.username || 'Sin nombre de acceso'}</th>
                  <td>{[usuario.nombre, usuario.apellido].filter(Boolean).join(' ')}</td>
                  <td>{usuario.cedula}</td>
                  <td>{roles.status === 'ready' ? roles.data[usuario.id]?.map(rol => rol === 'ADMIN' ? 'Administrador' : 'Cajero').join(' · ') || (roles.data[usuario.id] ? 'Sin rol del sistema' : 'No disponible') : roles.status === 'loading' ? 'Cargando…' : 'No disponible'}</td>
                  <td>{usuario.email || '—'}</td>
                  <td><span className={`business-status ${usuario.activo ? '' : 'is-inactive'}`}>{usuario.activo ? 'Activo' : 'Inactivo'}</span></td>
                  <td><div className="business-table-actions">
                    <Button variant="outline" size="icon-sm" data-table-action="edit" title="Editar usuario" aria-label={`Editar usuario ${usuario.username || usuario.nombre}`} disabled={!sucursales} onClick={() => abrir({ tipo: 'editor', usuario })}><Pencil size={14} aria-hidden="true" /></Button>
                    <Button variant="outline" size="icon-sm" data-table-action="password" className={esCuentaActual ? 'usuario-estado-bloqueado' : undefined} disabled={esCuentaActual}
                      title={esCuentaActual ? 'No puedes restablecer tu propia contraseña desde esta opción' : 'Restablecer contraseña'}
                      aria-label={esCuentaActual ? 'No puedes restablecer tu propia contraseña desde esta opción' : `Restablecer contraseña de ${usuario.username || usuario.nombre}`}
                      onClick={() => abrir({ tipo: 'password', usuario })}><KeyRound size={14} aria-hidden="true" /></Button>
                    <Button variant="outline" size="icon-sm" className={esCuentaActual ? 'usuario-estado-bloqueado' : undefined} data-table-action={usuario.activo ? 'deactivate' : 'activate'} disabled={esCuentaActual} title={esCuentaActual ? 'No puedes desactivar tu propia cuenta' : `${accion} usuario`} aria-label={esCuentaActual ? 'No puedes desactivar tu propia cuenta' : `${accion} usuario ${usuario.username || usuario.nombre}`} onClick={() => abrir({ tipo: 'estado', usuario })}><Power size={14} aria-hidden="true" /></Button>
                  </div></td>
                </tr>
              })}</tbody>
            </table>
          </div>}
        <PaginacionCatalogo total={result.data.page.totalElements} pagina={pagina} totalPaginas={result.data.page.totalPages} registros="usuarios" onChange={setPagina} />
      </>}
    </Card>
    {dialogo?.tipo === 'editor' && sucursales && <UsuarioForm usuario={dialogo.usuario} sucursales={sucursales} onClose={() => setDialogo(null)} onSaved={alGuardar} />}
    {dialogo?.tipo === 'estado' && <UsuarioEstadoDialog usuario={dialogo.usuario} onClose={() => setDialogo(null)} onSaved={alGuardar} />}
    {dialogo?.tipo === 'password' && <UsuarioPasswordDialog usuario={dialogo.usuario} onClose={() => setDialogo(null)} onSaved={alGuardar} />}
  </div>
}

function actualizarAvisoPassword(input: HTMLInputElement) {
  input.setCustomValidity(input.value.length > 0 && input.value.length < input.minLength
    ? `La contraseña debe tener al menos ${input.minLength} caracteres.` : '')
}

function UsuarioForm({ usuario, sucursales, onClose, onSaved }: DialogProps & { usuario: Usuario | null; sucursales: Sucursal[] }) {
  const { busy, error, save } = useSave()
  const activas = sucursales.filter(sucursal => sucursal.activa)
  const sucursalInicial = usuario?.sucursalId ?? (activas.length === 1 ? activas[0].id : '')

  return <RecordDialog title={usuario ? 'Editar usuario' : 'Nuevo usuario'} description={usuario ? 'Actualiza los datos personales y su sucursal.' : 'Completa los datos de acceso y asigna un rol.'} className="usuario-form-dialog" busy={busy} onClose={onClose}>
    <form className="business-form" autoComplete="off" onSubmit={event => {
      event.preventDefault()
      const form = new FormData(event.currentTarget)
      void save(async () => {
        const perfil = usuarioPerfil(form)
        if (!activas.some(sucursal => sucursal.id === perfil.sucursalId)) throw new Error('Selecciona una sucursal activa.')
        return usuario ? usuariosService.actualizar(usuario.id, perfil) : usuariosService.crear(usuarioAlta(form))
      }, () => onSaved(usuario ? 'Usuario actualizado.' : 'Usuario creado. Deberá cambiar su contraseña temporal al iniciar sesión.'))
    }}>
      <fieldset disabled={busy}>
        <div className="business-fields">
          {usuario && <label className="business-field-wide">Usuario de acceso<input value={usuario.username ?? ''} readOnly /></label>}
          <label>Nombre *<input name="nombre" defaultValue={usuario?.nombre ?? ''} maxLength={50} required autoFocus /></label>
          <label>Apellido<input name="apellido" defaultValue={usuario?.apellido ?? ''} maxLength={50} /></label>
          <label>Cédula *<input name="cedula" defaultValue={usuario?.cedula ?? ''} maxLength={20} required /></label>
          <label>Teléfono<input name="telefono" type="tel" defaultValue={usuario?.telefono ?? ''} maxLength={20} /></label>
          <label className="business-field-wide">Correo electrónico *<input name="email" type="email" defaultValue={usuario?.email ?? ''} maxLength={254} required /></label>
          <label className="business-field-wide">Sucursal *<select name="sucursalId" defaultValue={sucursalInicial} required>
            <option value="" disabled>Selecciona una sucursal</option>
            {sucursales.filter(sucursal => sucursal.activa || sucursal.id === usuario?.sucursalId).map(sucursal => <option key={sucursal.id} value={sucursal.id} disabled={!sucursal.activa}>{sucursal.nombre}{sucursal.activa ? '' : ' (inactiva)'}</option>)}
          </select></label>
          {!usuario && <>
            <label>Usuario de acceso *<input name="username" maxLength={50} required autoComplete="off" autoCapitalize="none" spellCheck={false} /></label>
            <label>Rol *<select name="rol" defaultValue="CAJERO" required><option value="CAJERO">Cajero</option><option value="ADMIN">Administrador</option></select></label>
            <label className="business-field-wide">Contraseña temporal *<input name="password" type="password" minLength={8} maxLength={128} required autoComplete="new-password"
              onInput={event => actualizarAvisoPassword(event.currentTarget)} onInvalid={event => actualizarAvisoPassword(event.currentTarget)} /><span className="business-help">Mínimo 8 caracteres. La cambiará al iniciar sesión por primera vez.</span></label>
          </>}
        </div>
      </fieldset>
      {error && <p className="notice error" role="alert">{error}</p>}
      <div className="business-form-actions"><Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancelar</Button><Button type="submit" disabled={busy}><Save size={15} aria-hidden="true" />{busy ? 'Guardando…' : 'Guardar usuario'}</Button></div>
    </form>
  </RecordDialog>
}

function UsuarioPasswordDialog({ usuario, onClose, onSaved }: DialogProps & { usuario: Usuario }) {
  const { busy, error, save } = useSave()
  return <RecordDialog title="Restablecer contraseña" description={usuario.username || usuario.nombre}
    className="usuario-form-dialog usuario-password-dialog" busy={busy} onClose={onClose}>
    <form className="business-form" autoComplete="off" onSubmit={event => {
      event.preventDefault()
      const form = new FormData(event.currentTarget)
      void save(() => usuariosService.restablecerPassword(usuario.id, usuarioPasswordTemporal(form)),
        () => onSaved('Contraseña temporal asignada. El usuario deberá cambiarla al iniciar sesión.'))
    }}>
      <p className="usuario-password-ayuda">El usuario deberá cambiar la contraseña temporal al iniciar sesión.</p>
      <fieldset disabled={busy}>
        <legend className="sr-only">Nueva contraseña temporal</legend>
        <div className="business-fields">
          <label className="business-field-wide">Contraseña temporal *
            <input name="password" type="password" minLength={8} maxLength={128} required autoComplete="new-password" autoFocus
              onInput={event => actualizarAvisoPassword(event.currentTarget)} onInvalid={event => actualizarAvisoPassword(event.currentTarget)} />
            <span className="business-help">Entre 8 y 128 caracteres.</span>
          </label>
          <label className="business-field-wide">Confirmar contraseña *
            <input name="confirmacion" type="password" minLength={8} maxLength={128} required autoComplete="new-password"
              onInput={event => actualizarAvisoPassword(event.currentTarget)} onInvalid={event => actualizarAvisoPassword(event.currentTarget)} />
          </label>
        </div>
      </fieldset>
      {error && <p className="notice error" role="alert">{error}</p>}
      <div className="business-form-actions">
        <Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancelar</Button>
        <Button type="submit" disabled={busy}><KeyRound size={15} aria-hidden="true" />{busy ? 'Guardando…' : 'Restablecer contraseña'}</Button>
      </div>
    </form>
  </RecordDialog>
}

function UsuarioEstadoDialog({ usuario, onClose, onSaved }: DialogProps & { usuario: Usuario }) {
  const { busy, error, save } = useSave()
  const titulo = usuario.activo ? 'Desactivar usuario' : 'Activar usuario'
  return <RecordDialog title={titulo} description={usuario.username || usuario.nombre} className="usuario-estado-dialog" busy={busy} onClose={onClose}>
    <div className="business-state-body"><p>{usuario.activo ? 'El usuario perderá el acceso. Sus ventas y registros se conservarán.' : 'El usuario podrá volver a acceder si su sucursal está activa.'}</p>
      {error && <p className="notice error" role="alert">{error}</p>}
      <div className="business-form-actions"><Button variant="outline" disabled={busy} onClick={onClose}>Cancelar</Button><Button variant={usuario.activo ? 'destructive' : 'default'} disabled={busy} onClick={() => void save(() => usuariosService.estado(usuario.id, !usuario.activo), () => onSaved(usuario.activo ? 'Usuario desactivado.' : 'Usuario activado.'))}>{busy ? 'Guardando…' : titulo}</Button></div>
    </div>
  </RecordDialog>
}
