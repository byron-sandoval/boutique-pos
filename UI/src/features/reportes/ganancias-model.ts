import { crearReporteExcel, fechaExcelNicaragua } from './excel-reportes.ts'

export type FiltrosGanancias = { desde: string; hasta: string; agrupacion: 'DIA' | 'MES' }
export type GananciaVenta = {
  id: number; numeroFactura: string; fecha: string; personal: string | null; ventasNetas: number;
  costoVentas: number | null; gananciaBruta: number | null; margen: number | null; pendiente: boolean
}
export type PeriodoGanancias = { fecha: string; ventas: number; pendientes: number; gananciaBruta: number | null }
export type ProductoGanancia = { id: number; producto: string; gananciaBruta: number }
export type ReporteGanancias = {
  sucursal: string; desde: string; hasta: string;
  resumen: { ventas: number; pendientes: number; ventasNetas: number; ventasNetasConCosto: number;
    costoVentas: number | null; gananciaBruta: number | null; margen: number | null };
  periodos: PeriodoGanancias[]; productos: ProductoGanancia[]; content: GananciaVenta[];
  page: { number: number; totalPages: number; totalElements: number }
}
export function agrupacionGanancias(modo: 'mes' | 'anio' | 'rango', desde: string, hasta: string): 'DIA' | 'MES' {
  return modo === 'anio' || (modo === 'rango' && Date.parse(hasta) - Date.parse(desde) > 62 * 86400000) ? 'MES' : 'DIA'
}
export function parametrosGanancias(filtros: FiltrosGanancias, pagina: number) {
  return new URLSearchParams({ ...filtros, page: String(pagina), size: '20' }).toString()
}
export function escalaGanancias(periodos: { gananciaBruta: number | null }[]) {
  const valores = periodos.flatMap(p => p.gananciaBruta === null ? [] : [p.gananciaBruta])
  const minimo = Math.min(0,...valores), maximo = Math.max(0,...valores)
  return { minimo, maximo, amplitud: maximo - minimo || 1 }
}
export function excelGanancias(ventas: GananciaVenta[]) {
  return crearReporteExcel('Ganancias brutas',
    ['Factura','Fecha (Nicaragua)','Personal','Venta sin IVA (C$)','Costo vendido (C$)','Ganancia bruta (C$)','Margen (%)','Costo histórico'],
    ventas.map(v => [v.numeroFactura,fechaExcelNicaragua(v.fecha),v.personal,v.ventasNetas,v.costoVentas,v.gananciaBruta,v.margen,
      v.pendiente ? 'Sin costo histórico' : 'Registrado']),
    [20,23,24,23,23,24,18,25],[3,4,5,6])
}
