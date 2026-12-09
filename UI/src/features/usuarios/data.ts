import { api } from '@/api'
import { ApiError } from '@/api/client'
import { listarPaginas } from '@/api/paginas'
import type { Page, Sucursal } from '@/features/empresa/model'
import { createUsuariosService } from './service'

export const usuariosService = createUsuariosService(async <T>(path: string, options?: RequestInit & { readConflictDetail?: boolean }) => {
  try {
    return await api<T>(path, options)
  } catch (error) {
    if (error instanceof ApiError && path.endsWith('/password-temporal')) {
      if (error.status === 400) {
        throw new Error('Keycloak no aceptó la contraseña temporal. Revisa los requisitos de contraseña configurados.', { cause: error })
      }
      if (error.status === 503 || error.status === 0) {
        throw new Error('No se pudo confirmar el restablecimiento. La contraseña podría haberse cambiado; verifica el acceso del usuario antes de reintentar.', { cause: error })
      }
    }
    if (error instanceof ApiError && error.status === 503 && options?.method && options.method !== 'GET') {
      throw new Error('No se pudo confirmar la sincronización con Keycloak. Cierra este cuadro y actualiza la lista antes de reintentar. Si continúa, revisa la conexión administrativa de Keycloak.', { cause: error })
    }
    throw error
  }
})

export function cargarSucursalesUsuarios(signal: AbortSignal) {
  return listarPaginas(pagina => api<Page<Sucursal>>(
    `sucursales?page=${pagina}&size=100&sort=activa,desc&sort=nombre,asc`, { signal }), signal)
}
