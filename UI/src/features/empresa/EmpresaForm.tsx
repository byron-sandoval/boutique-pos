import { useEffect, useRef, useState } from 'react'
import { CloudUpload, FolderOpen, Save, Trash2 } from 'lucide-react'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/button'
import { empresaRequest } from './model'
import type { Empresa } from './model'
import { empresaService } from './data'
import { useSave } from './hooks'
import { RecordDialog } from './RecordDialog'

const logoFormats = ['image/png', 'image/jpeg', 'image/webp']
const maxLogoBytes = 2 * 1024 * 1024

export function EmpresaForm({ empresa, focusLogo = false, onClose, onSaved }: {
  empresa: Empresa | null
  focusLogo?: boolean
  onClose: () => void
  onSaved: (empresa: Empresa) => void
}) {
  const { busy, error, save } = useSave()
  const [logoPreview, setLogoPreview] = useState<string>()
  const [logoFile, setLogoFile] = useState<File>()
  const [logoError, setLogoError] = useState('')
  const logoInput = useRef<HTMLInputElement>(null)
  const logoButton = useRef<HTMLButtonElement>(null)
  const vistaPrevia = logoPreview ?? empresa?.logoUrl

  useEffect(() => {
    if (focusLogo) logoButton.current?.focus()
  }, [focusLogo])

  useEffect(() => {
    if (logoPreview) return () => URL.revokeObjectURL(logoPreview)
  }, [logoPreview])

  function quitarSeleccionLogo() {
    setLogoFile(undefined)
    setLogoPreview(undefined)
    setLogoError('')
    if (logoInput.current) logoInput.current.value = ''
  }

  function seleccionarLogo(archivos: FileList | null) {
    if (!archivos?.length) return
    const file = archivos[0]
    if (archivos.length !== 1 || !logoFormats.includes(file.type) || file.size === 0 || file.size > maxLogoBytes) {
      setLogoFile(undefined)
      setLogoPreview(undefined)
      setLogoError('Elige una sola imagen PNG, JPG o WebP de hasta 2 MB.')
      return
    }
    setLogoError('')
    setLogoFile(file)
    setLogoPreview(URL.createObjectURL(file))
  }

  return <RecordDialog title={empresa ? 'Editar empresa' : 'Registrar empresa'} description="Configura los datos del negocio. Los campos con * son obligatorios." className="empresa-form-dialog config-form-dialog" busy={busy} onClose={onClose}>
    <form className="business-form" onSubmit={event => {
      event.preventDefault()
      const form = new FormData(event.currentTarget)
      const logo = logoFile
      if (logoError) return
      void save(async () => {
        try {
          return await empresaService.guardarEmpresa(empresaRequest(form), empresa?.id, { logo })
        } catch (error) {
          if (logo && error instanceof ApiError && error.status === 503) {
            throw new Error('No se pudo subir el logo a Supabase. Revisa la configuración de Storage e inténtalo nuevamente.', { cause: error })
          }
          if (logo && error instanceof ApiError && error.status === 413) {
            throw new Error('El logo debe pesar como máximo 2 MB.', { cause: error })
          }
          throw error
        }
      }, onSaved, 'Ya existe una empresa con ese RUC. Verifica el número e intenta nuevamente.')
    }}>
      <fieldset disabled={busy}>
        <legend>Datos generales</legend>
        <div className="business-fields">
          <label>Nombre de la empresa *<input name="nombre" required maxLength={100} defaultValue={empresa?.nombre ?? ''} autoComplete="organization" autoFocus={!focusLogo} /></label>
          <label>RUC<input name="ruc" maxLength={20} defaultValue={empresa?.ruc ?? ''} /></label>
          <label className="business-field-wide">Dirección *<textarea name="direccion" required maxLength={255} rows={2} defaultValue={empresa?.direccion ?? ''} autoComplete="street-address" /></label>
          <label>Teléfono<input name="telefono" type="tel" maxLength={20} defaultValue={empresa?.telefono ?? ''} autoComplete="tel" /></label>
          <label>Correo electrónico<input name="correo" type="email" maxLength={100} defaultValue={empresa?.correo ?? ''} autoComplete="email" /></label>
        </div>
      </fieldset>
      <fieldset disabled={busy}>
        <legend>Información fiscal</legend>
        <div className="business-fields">
          <label>Régimen fiscal<input name="regimenFiscal" maxLength={100} defaultValue={empresa?.regimenFiscal ?? ''} /></label>
          <label>IVA (%) *<input name="porcentajeIva" type="number" required min="0" max="100" step="0.01" defaultValue={empresa?.porcentajeIva ?? 15} /><span className="business-help">Porcentaje que se aplica en las nuevas ventas.</span></label>
        </div>
      </fieldset>
      <fieldset disabled={busy}>
        <legend>Identidad del negocio</legend>
        <div className="business-fields">
          <label className="business-field-wide">Eslogan<input name="eslogan" maxLength={150} defaultValue={empresa?.eslogan ?? ''} /></label>
          <div className="business-field-wide empresa-logo-campo">
            <span>Logo de la empresa</span>
            <div className="empresa-logo-upload">
              <div className="empresa-logo-zone" onDragOver={event => {
                if (!event.dataTransfer.types.includes('Files')) return
                event.preventDefault()
                event.dataTransfer.dropEffect = busy ? 'none' : 'copy'
              }} onDrop={event => {
                event.preventDefault()
                if (!busy) seleccionarLogo(event.dataTransfer.files)
              }}>
                <CloudUpload className="empresa-logo-icon" size={23} aria-hidden="true" />
                <div className="empresa-logo-copy">
                  <strong>Arrastra y suelta una imagen</strong>
                  <span className="business-help">PNG, JPG o WebP · Máximo 2 MB</span>
                  <input ref={logoInput} name="logo" type="file" accept={logoFormats.join(',')} hidden aria-label="Logo de la empresa"
                    onChange={event => {
                      seleccionarLogo(event.currentTarget.files)
                      event.currentTarget.value = ''
                    }} />
                  <Button ref={logoButton} type="button" size="sm" onClick={() => logoInput.current?.click()}>
                    <FolderOpen size={14} aria-hidden="true" />{vistaPrevia ? 'Cambiar archivo' : 'Seleccionar archivo'}
                  </Button>
                </div>
              </div>
              {vistaPrevia && (!logoPreview || !logoError) && <div className="empresa-logo-preview">
                <span>{logoFile ? 'Vista previa' : 'Logo actual'}</span>
                <div className="empresa-logo-thumbnail">
                  <img src={vistaPrevia} alt={logoFile ? 'Vista previa del logo' : 'Logo actual'}
                    onError={logoFile ? () => setLogoError('No se pudo abrir la imagen seleccionada.') : undefined} />
                  {logoFile && <Button type="button" variant="destructive" size="icon-xs"
                    title="Quitar logo seleccionado" aria-label="Quitar logo seleccionado" onClick={quitarSeleccionLogo}>
                    <Trash2 size={13} aria-hidden="true" />
                  </Button>}
                </div>
              </div>}
            </div>
            {logoError && <div className="notice error" role="alert">
              <p>{logoError}</p>
              <Button type="button" variant="outline" size="sm" onClick={quitarSeleccionLogo}>Quitar selección</Button>
            </div>}
          </div>
        </div>
      </fieldset>
      {error && <p className="notice error" role="alert">{error}</p>}
      <div className="business-form-actions"><Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancelar</Button><Button type="submit" disabled={busy || !!logoError}><Save size={15} />{busy ? 'Guardando…' : 'Guardar empresa'}</Button></div>
    </form>
  </RecordDialog>
}
