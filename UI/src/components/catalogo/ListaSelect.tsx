import { Select } from '@base-ui/react/select'
import { Check, ChevronDown } from 'lucide-react'
import './categoria-select.css'

export function ListaSelect({ opciones, value, onChange, disabled = false, label, compacto = false, name, required = false }: {
  opciones: { value: string; label: string }[]
  value: string
  onChange: (valor: string) => void
  disabled?: boolean
  label: string
  compacto?: boolean
  name?: string
  required?: boolean
}) {
  return <Select.Root value={value} onValueChange={valor => onChange(valor ?? '')} items={opciones} disabled={disabled} name={name} required={required}>
    <Select.Trigger aria-label={label} className={`categoria-select-trigger${compacto ? ' categoria-select-compacto' : ''}`}>
      <Select.Value />
      <Select.Icon><ChevronDown size={16} aria-hidden="true" /></Select.Icon>
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner className="categoria-select-positioner" alignItemWithTrigger={false} sideOffset={5} align="start" collisionPadding={12}>
        <Select.Popup className="categoria-select-popup">
          <Select.List className="categoria-select-lista">
            {opciones.map(item => <Select.Item key={item.value} value={item.value} className="categoria-select-opcion">
              <Select.ItemIndicator className="categoria-select-marca"><Check size={15} aria-hidden="true" /></Select.ItemIndicator>
              <Select.ItemText>{item.label}</Select.ItemText>
            </Select.Item>)}
          </Select.List>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
}
