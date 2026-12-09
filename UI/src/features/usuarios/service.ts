import type { Page } from '../empresa/model.ts'
import type { Usuario, UsuarioAlta, UsuarioPerfil, RolesUsuarios } from './model.ts'

type Request = <T>(path: string, options?: RequestInit & { readConflictDetail?: boolean }) => Promise<T>

export function createUsuariosService(request: Request) {
  const escribir = <T>(path: string, method: string, datos: unknown) =>
    request<T>(path, { method, body: JSON.stringify(datos), readConflictDetail: true })
  return {
    listar: (pagina: number, signal: AbortSignal, busqueda = '') => request<Page<Usuario>>(
      `usuarios?page=${pagina}&size=12&sort=activo,desc&sort=id,desc${busqueda.trim() ? `&busqueda=${encodeURIComponent(busqueda.trim())}` : ''}`, { signal }),
    roles: (ids: number[], signal: AbortSignal) => request<RolesUsuarios>(`usuarios/roles?ids=${ids.join(',')}`, { signal }),
    crear: (datos: UsuarioAlta) => escribir<Usuario>('usuarios', 'POST', datos),
    actualizar: (id: number, datos: UsuarioPerfil) => escribir<Usuario>(`usuarios/${id}`, 'PUT', datos),
    estado: (id: number, activo: boolean) => escribir<Usuario>(`usuarios/${id}/estado`, 'PATCH', { activo }),
    restablecerPassword: (id: number, datos: { password: string }) => escribir<void>(`usuarios/${id}/password-temporal`, 'POST', datos),
  }
}
