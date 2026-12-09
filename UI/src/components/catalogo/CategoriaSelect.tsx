import { ListaSelect } from './ListaSelect'

export function CategoriaSelect({ categorias, value, onChange, disabled = false, label = 'Filtrar por categoría', compacto = false }: {
  categorias: { id: number; nombre: string }[]
  value: string
  onChange: (valor: string) => void
  disabled?: boolean
  label?: string
  compacto?: boolean
}) {
  const opciones = [{ value: '', label: 'Todas las categorías' }, ...categorias.map(item => ({ value: String(item.id), label: item.nombre }))]
  return <ListaSelect opciones={opciones} value={value} onChange={onChange} disabled={disabled} label={label} compacto={compacto} />
}
