import { test } from 'node:test'
import assert from 'node:assert/strict'
import { usuarioAlta, usuarioPasswordTemporal, usuarioPerfil } from '../src/features/usuarios/model.ts'
import { createUsuariosService } from '../src/features/usuarios/service.ts'

const datos = { sucursalId: '7', cedula: ' CED-7 ', nombre: ' Operador ', username: ' operador ', email: ' operador@example.com ', rol: 'CAJERO', password: 'Temporal-123' }
const formulario = (valores: Record<string, string>) => {
  const form = new FormData()
  Object.entries(valores).forEach(([key, value]) => form.set(key, value))
  return form
}

test('el alta normaliza datos, limita los roles y conserva la contraseña sin recortarla', () => {
  const alta = usuarioAlta(formulario({ ...datos, password: ' Temporal-123 ' }))
  assert.equal(alta.sucursalId, 7)
  assert.equal(alta.nombre, 'Operador')
  assert.equal(alta.cedula, 'CED-7')
  assert.equal(alta.username, 'operador')
  assert.equal(alta.rol, 'CAJERO')
  assert.equal(alta.activo, true)
  assert.equal(alta.password, ' Temporal-123 ')
  assert.equal(alta.email, 'operador@example.com')
  assert.throws(() => usuarioAlta(formulario({ ...datos, rol: 'SUPERADMIN' })), /rol/)
  assert.throws(() => usuarioAlta(formulario({ ...datos, password: 'corta' })), /contraseña/)
  assert.throws(() => usuarioAlta(formulario({ ...datos, password: ' '.repeat(8) })), /contraseña/)
})

test('editar el perfil no envía cambios de contraseña, rol, username o estado', () => {
  const perfil = usuarioPerfil(formulario({ ...datos, activo: 'false', keycloakId: 'no-enviar' }))
  assert.deepEqual(Object.keys(perfil).sort(), ['apellido', 'cedula', 'email', 'nombre', 'sucursalId', 'telefono'])
  assert.equal(perfil.nombre, 'Operador')
  assert.throws(() => usuarioPerfil(formulario({ ...datos, nombre: '  ' })), /obligatorios/)
  assert.throws(() => usuarioPerfil(formulario({ ...datos, sucursalId: '0' })), /sucursal/)
  assert.throws(() => usuarioPerfil(formulario({ ...datos, email: 'invalido' })), /correo/)
})

test('el correo es obligatorio tanto en el alta como en la edición', () => {
  for (const email of ['', '   ', 'correo-invalido']) {
    assert.throws(() => usuarioAlta(formulario({ ...datos, email })), /correo/)
    assert.throws(() => usuarioPerfil(formulario({ ...datos, email })), /correo/)
  }
  const sinCorreo = formulario(datos)
  sinCorreo.delete('email')
  assert.throws(() => usuarioAlta(sinCorreo), /correo/)
  assert.throws(() => usuarioPerfil(sinCorreo), /correo/)
})

test('usuarios usa sus endpoints y conserva la paginación y el estado explícito', async () => {
  const llamadas: { path: string; options?: RequestInit & { readConflictDetail?: boolean } }[] = []
  const servicio = createUsuariosService(async <T>(path: string, options?: RequestInit & { readConflictDetail?: boolean }) => {
    llamadas.push({ path, options })
    return {} as T
  })
  const signal = new AbortController().signal
  await servicio.listar(2, signal)
  await servicio.crear(usuarioAlta(formulario(datos)))
  await servicio.actualizar(42, usuarioPerfil(formulario(datos)))
  await servicio.estado(42, false)
  assert.equal(llamadas[0].path, 'usuarios?page=2&size=12&sort=activo,desc&sort=id,desc')
  assert.equal(llamadas[0].options?.signal, signal)
  assert.equal(llamadas[1].options?.method, 'POST')
  assert.equal(llamadas[2].path, 'usuarios/42')
  assert.equal(llamadas[2].options?.method, 'PUT')
  assert.equal(llamadas[3].path, 'usuarios/42/estado')
  assert.equal(llamadas[3].options?.method, 'PATCH')
  assert.deepEqual(JSON.parse(String(llamadas[3].options?.body)), { activo: false })
  assert.equal(llamadas[3].options?.readConflictDetail, true)
  await servicio.roles([42, 7], signal)
  assert.equal(llamadas[4].path, 'usuarios/roles?ids=42,7')
  assert.equal(llamadas[4].options?.signal, signal)
  assert.equal(llamadas[4].options?.method, undefined)
})

test('restablecer exige confirmación y conserva la contraseña sin enviar datos del perfil', () => {
  const password = ' Temporal de prueba '
  assert.deepEqual(usuarioPasswordTemporal(formulario({ ...datos, password, confirmacion: password })), { password })
  for (const passwordInvalido of ['', 'corta', ' '.repeat(8), 'x'.repeat(129)]) {
    assert.throws(() => usuarioPasswordTemporal(formulario({ password: passwordInvalido, confirmacion: passwordInvalido })), /contraseña temporal/)
  }
  assert.throws(() => usuarioPasswordTemporal(formulario({ password, confirmacion: password.trim() })), /no coinciden/)
  assert.throws(() => usuarioPasswordTemporal(formulario({ password })), /no coinciden/)
})

test('buscar usuarios envía texto codificado y conserva la página y la cancelación', async () => {
  const llamadas: { path: string; options?: RequestInit }[] = []
  const servicio = createUsuariosService(async <T>(path: string, options?: RequestInit) => {
    llamadas.push({ path, options })
    return {} as T
  })
  const signal = new AbortController().signal
  await servicio.listar(1, signal, '  Ana+ventas@example.com & caja  ')
  const url = new URL(llamadas[0].path, 'https://prueba.local/')
  assert.equal(url.searchParams.get('busqueda'), 'Ana+ventas@example.com & caja')
  assert.equal(url.searchParams.get('page'), '1')
  assert.equal(url.searchParams.get('size'), '12')
  assert.deepEqual(url.searchParams.getAll('sort'), ['activo,desc', 'id,desc'])
  assert.equal(llamadas[0].options?.signal, signal)
  await servicio.listar(0, signal, '   ')
  assert.equal(new URL(llamadas[1].path, 'https://prueba.local/').searchParams.has('busqueda'), false)
})

test('restablecer usa una petición protegida sin incluir la contraseña en la URL ni la confirmación en el cuerpo', async () => {
  const llamadas: { path: string; options?: RequestInit & { readConflictDetail?: boolean } }[] = []
  const servicio = createUsuariosService(async <T>(path: string, options?: RequestInit & { readConflictDetail?: boolean }) => {
    llamadas.push({ path, options })
    return undefined as T
  })
  const resultado = await servicio.restablecerPassword(42, usuarioPasswordTemporal(formulario({ password: 'Temporal-prueba', confirmacion: 'Temporal-prueba' })))
  assert.equal(resultado, undefined)
  assert.equal(llamadas.length, 1)
  assert.equal(llamadas[0].path, 'usuarios/42/password-temporal')
  assert.equal(llamadas[0].options?.method, 'POST')
  assert.equal(llamadas[0].options?.readConflictDetail, true)
  assert.deepEqual(JSON.parse(String(llamadas[0].options?.body)), { password: 'Temporal-prueba' })
})
