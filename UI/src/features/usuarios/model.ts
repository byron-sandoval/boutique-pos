export type Usuario = {
  id: number
  keycloakId: string
  sucursalId: number
  cedula: string
  nombre: string
  apellido: string | null
  telefono: string | null
  email: string | null
  username: string | null
  activo: boolean
}

export type UsuarioPerfil = Pick<Usuario, 'sucursalId' | 'cedula' | 'nombre' | 'apellido' | 'telefono'> & { email: string }
export type UsuarioAlta = UsuarioPerfil & { username: string; rol: 'ADMIN' | 'CAJERO'; activo: true; password: string }
export type RolesUsuarios = Record<string, ('ADMIN' | 'CAJERO')[]>

function texto(form: FormData, campo: string, max: number, obligatorio = false) {
  const valor = String(form.get(campo) ?? '').trim()
  if (obligatorio && !valor) throw new Error('Completa los campos obligatorios.')
  if (valor.length > max) throw new Error(`El campo ${campo} supera la longitud permitida.`)
  return valor
}

export function usuarioPerfil(form: FormData): UsuarioPerfil {
  const sucursalId = Number(form.get('sucursalId'))
  if (!Number.isSafeInteger(sucursalId) || sucursalId <= 0) throw new Error('Selecciona una sucursal activa.')
  const email = texto(form, 'email', 254)
  if (!email) throw new Error('Escribe el correo electrónico del usuario.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Escribe un correo válido.')
  return {
    sucursalId, cedula: texto(form, 'cedula', 20, true), nombre: texto(form, 'nombre', 50, true),
    apellido: texto(form, 'apellido', 50) || null, telefono: texto(form, 'telefono', 20) || null,
    email,
  }
}

export function usuarioAlta(form: FormData): UsuarioAlta {
  const perfil = usuarioPerfil(form)
  const rol = String(form.get('rol') ?? '')
  if (rol !== 'ADMIN' && rol !== 'CAJERO') throw new Error('Selecciona un rol válido.')
  const password = String(form.get('password') ?? '')
  if (!password.trim() || password.length < 8 || password.length > 128) {
    throw new Error('La contraseña temporal debe tener entre 8 y 128 caracteres.')
  }
  return { ...perfil, username: texto(form, 'username', 50, true), rol, activo: true, password }
}

export function usuarioPasswordTemporal(form: FormData): { password: string } {
  const password = String(form.get('password') ?? '')
  if (!password.trim() || password.length < 8 || password.length > 128) {
    throw new Error('La contraseña temporal debe tener entre 8 y 128 caracteres.')
  }
  if (password !== String(form.get('confirmacion') ?? '')) {
    throw new Error('Las contraseñas no coinciden.')
  }
  return { password }
}
