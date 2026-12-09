import type { CellObject, SheetData } from 'write-excel-file/browser'

type ValorReporte = string | number | Date | null
export type ReporteExcel = {
  datos: SheetData
  opciones: { sheet: string; columns: { width: number }[]; stickyRowsCount: number }
}

const fechaNicaragua = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Managua', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
})

// Excel no almacena zona horaria: fijamos los componentes locales de Nicaragua
// para que la fecha no cambie según la ubicación del equipo que abra el archivo.
export function fechaExcelNicaragua(instante: string) {
  const partes = Object.fromEntries(fechaNicaragua.formatToParts(new Date(instante)).map(p => [p.type,p.value]))
  return new Date(`${partes.year.padStart(4,'0')}-${partes.month}-${partes.day}T${partes.hour}:${partes.minute}:${partes.second}Z`)
}

export function crearReporteExcel(nombre: string, encabezados: string[], filas: ValorReporte[][], anchos: number[], monetarias: number[] = []): ReporteExcel {
  const cabecera: CellObject[] = encabezados.map(value => ({
    value, type: String, fontWeight: 'bold', backgroundColor: '#9C4E75', textColor: '#FFFFFF',
    fontFamily: 'Calibri', fontSize: 11, wrap: true,
  }))
  const contenido = filas.map((fila, indice) => fila.map((valor, columna): CellObject => {
    const estilo = { fontFamily: 'Calibri', fontSize: 11, backgroundColor: indice % 2 ? '#F7F3F6' : '#FFFFFF' }
    if (valor instanceof Date) return { ...estilo, value: valor, type: Date, format: 'dd/mm/yyyy hh:mm' }
    if (typeof valor === 'number') return { ...estilo, value: valor, type: Number, format: monetarias.includes(columna) ? '#,##0.00' : '#,##0' }
    // El tipo explícito conserva códigos con ceros y textos que empiezan con =,
    // +, - o @ sin convertirlos en fórmulas de Excel.
    return { ...estilo, value: valor ?? '', type: String, wrap: true }
  }))
  return { datos: [cabecera,...contenido], opciones: { sheet: nombre, columns: anchos.map(width => ({ width })), stickyRowsCount: 1 } }
}

export async function descargarReporteExcel(reporte: ReporteExcel, nombreArchivo: string) {
  const { default: escribirExcel } = await import('write-excel-file/browser')
  await escribirExcel(reporte.datos,reporte.opciones).toFile(nombreArchivo)
}
