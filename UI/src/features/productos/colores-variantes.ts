export const coloresVariante = [
  ['Blanco', '#ffffff'], ['Negro', '#151518'], ['Gris', '#787983'], ['Beige', '#d1b69a'],
  ['Rojo', '#c83e48'], ['Rosa', '#d681a3'], ['Amarillo', '#e8b534'], ['Verde', '#428553'],
  ['Azul', '#3874bd'], ['Morado', '#8253a9'], ['Café', '#865c47'],
  ['Dorado', '#d4af37'], ['Plateado', '#c0c0c0'], ['Crema', '#fff0cf'], ['Marfil', '#fffff0'],
  ['Nude', '#d8ad98'], ['Camel', '#bd8a53'], ['Chocolate', '#623b2a'], ['Gris oscuro', '#44464f'],
  ['Naranja', '#f07824'], ['Coral', '#f0746e'], ['Salmón', '#ed9b8c'], ['Fucsia', '#d52a87'],
  ['Vino', '#802d46'], ['Lila', '#b68bce'], ['Lavanda', '#b9a0dd'], ['Celeste', '#8cc8ee'],
  ['Azul marino', '#233451'], ['Turquesa', '#26b5b0'], ['Verde oliva', '#798341'], ['Verde menta', '#8fd0b0'],
] as const

export function tonoVariante(color: string | null) {
  if (!color) return undefined
  return coloresVariante.find(([nombre]) => nombre.localeCompare(color.trim(), 'es-NI', { sensitivity: 'base' }) === 0)?.[1]
}
