import { useCallback, useEffect, useRef, useState } from 'react'
import type { Page } from '@/features/empresa/model'
import { cargarCatalogoVenta } from './data'
import type { ArticuloVenta } from './data'

export type ReinicioCatalogo = { inicial: Page<ArticuloVenta> | null }

export function useCatalogoVenta(busqueda: string, categoria: string, reinicio: ReinicioCatalogo,
  recibir: (articulos: ArticuloVenta[]) => void) {
  const [estado, setEstado] = useState(() => ({ articulos: reinicio.inicial?.content ?? [],
    pagina: reinicio.inicial?.page.number ?? -1, totalPaginas: reinicio.inicial?.page.totalPages ?? 1,
    cargando: !reinicio.inicial, error: '' }))
  const contexto = useRef<{ controller: AbortController; pendiente: boolean } | null>(null)
  const anterior = useRef<ReinicioCatalogo | null>(null)
  const solicitar = useCallback(async (pagina: number, actual: NonNullable<typeof contexto.current>) => {
    if (actual.pendiente || actual.controller.signal.aborted) return
    actual.pendiente = true
    setEstado(valor => ({ ...valor, cargando: true, error: '' }))
    try {
      const datos = await cargarCatalogoVenta(pagina, busqueda, categoria, actual.controller.signal)
      if (actual.controller.signal.aborted) return
      recibir(datos.content)
      setEstado(valor => ({ articulos: pagina === 0 ? datos.content
        : [...new Map([...valor.articulos, ...datos.content].map(articulo => [articulo.id, articulo])).values()],
      pagina: datos.page.number, totalPaginas: datos.page.totalPages, cargando: false, error: '' }))
    } catch (error) {
      if (!actual.controller.signal.aborted) setEstado(valor => ({ ...valor, cargando: false,
        error: error instanceof Error ? error.message : 'No se pudieron cargar los productos.' }))
    } finally { actual.pendiente = false }
  }, [busqueda, categoria, recibir])

  useEffect(() => {
    const actual = { controller: new AbortController(), pendiente: false }
    contexto.current = actual
    const semilla = anterior.current !== reinicio && !busqueda && !categoria ? reinicio.inicial : null
    anterior.current = reinicio
    let espera: ReturnType<typeof setTimeout> | undefined
    if (semilla) {
      recibir(semilla.content)
      setEstado({ articulos: semilla.content, pagina: semilla.page.number, totalPaginas: semilla.page.totalPages, cargando: false, error: '' })
    } else {
      setEstado({ articulos: [], pagina: -1, totalPaginas: 1, cargando: true, error: '' })
      espera = setTimeout(() => { void solicitar(0, actual) }, busqueda ? 300 : 0)
    }
    return () => { clearTimeout(espera); actual.controller.abort() }
  }, [busqueda, categoria, reinicio, recibir, solicitar])

  const cargarMas = useCallback(() => {
    const actual = contexto.current
    if (actual && !estado.cargando && estado.pagina + 1 < estado.totalPaginas) void solicitar(estado.pagina + 1, actual)
  }, [estado.cargando, estado.pagina, estado.totalPaginas, solicitar])
  const [limite, observarLimite] = useState<HTMLDivElement | null>(null)
  const hayMas = estado.pagina + 1 < estado.totalPaginas
  useEffect(() => {
    if (!limite || !hayMas || estado.cargando || estado.error || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(entradas => {
      if (entradas.some(entrada => entrada.isIntersecting)) cargarMas()
    }, { rootMargin: '120px' })
    observer.observe(limite)
    return () => observer.disconnect()
  }, [limite, cargarMas, hayMas, estado.cargando, estado.error])
  return { ...estado, hayMas, cargarMas, observarLimite }
}
