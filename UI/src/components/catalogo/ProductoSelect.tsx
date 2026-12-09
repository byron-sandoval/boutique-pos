import { Combobox } from '@base-ui/react/combobox'
import { useId, useMemo, useRef } from 'react'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import type { ProductoReferencia } from '@/features/productos/data'
import './producto-select.css'

type OpcionProducto = { id: number | null; nombre: string }

export function ProductoSelect({ productos, value, disabled, onChange, label = 'Producto', hideLabel = false, todosLabel, className = '', required = false }: {
  productos: ProductoReferencia[]
  value: string
  disabled: boolean
  onChange: (id: string) => void
  label?: string
  hideLabel?: boolean
  todosLabel?: string
  className?: string
  required?: boolean
}) {
  const inputId = useId()
  const contenedor = useRef<HTMLDivElement>(null)
  const { contains } = Combobox.useFilter()
  const opciones: OpcionProducto[] = useMemo(() => todosLabel ? [{ id: null, nombre: todosLabel },...productos] : productos,[productos,todosLabel])
  const seleccionado = opciones.find(p => String(p.id ?? '') === value) ?? null
  return <Combobox.Root<OpcionProducto> items={opciones} value={seleccionado} disabled={disabled} required={required} autoHighlight
    itemToStringLabel={p => p.id === null ? '' : p.nombre} itemToStringValue={p => String(p.id ?? '')} isItemEqualToValue={(a,b) => a.id === b.id}
    filter={(p,consulta) => contains(p.nombre,consulta)}
    onValueChange={(p,detalle) => {
      if (todosLabel && p === null && detalle.reason === 'input-clear') return
      const id = p ? String(p.id ?? '') : ''
      if (id !== value) onChange(id)
    }}>
    <div ref={contenedor} className={`producto-select ${className}`}>
      <label htmlFor={inputId} className={hideLabel ? 'sr-only' : undefined}>{label}</label>
      <Combobox.InputGroup className="producto-select-input">
        <Search size={16} aria-hidden="true" />
        <Combobox.Input id={inputId} placeholder="Buscar o seleccionar producto…" maxLength={100} autoComplete="off" required={required} />
        {value && <Combobox.Clear className="producto-select-control" aria-label="Quitar producto seleccionado"><X size={14} aria-hidden="true" /></Combobox.Clear>}
        <Combobox.Trigger className="producto-select-control" aria-label="Mostrar productos"><ChevronDown size={16} aria-hidden="true" /></Combobox.Trigger>
      </Combobox.InputGroup>
    </div>
    <Combobox.Portal container={contenedor}>
      <Combobox.Positioner className="producto-select-positioner" sideOffset={5} align="start" collisionPadding={12}>
        <Combobox.Popup className="producto-select-popup">
          <Combobox.Empty className="producto-select-empty">No se encontraron productos.</Combobox.Empty>
          <Combobox.List className="producto-select-lista">{(p: OpcionProducto) => <Combobox.Item key={p.id ?? 'todos'} value={p} className="producto-select-opcion">
            <Combobox.ItemIndicator className="producto-select-marca"><Check size={15} aria-hidden="true" /></Combobox.ItemIndicator>
            <span>{p.nombre}</span>
          </Combobox.Item>}</Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
}
