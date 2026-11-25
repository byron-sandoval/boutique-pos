import { useEffect, useState } from 'react'

const formatoHora = new Intl.DateTimeFormat('es-NI', {
  timeZone: 'America/Managua', hour: '2-digit', minute: '2-digit', hour12: true,
})
const formatoFecha = new Intl.DateTimeFormat('es-NI', {
  timeZone: 'America/Managua', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
})
const horaDelDia = new Intl.DateTimeFormat('es-NI', {
  timeZone: 'America/Managua', hour: 'numeric', hourCycle: 'h23',
})

function useCurrentTime() {
  const [ahora, setAhora] = useState(() => new Date())

  useEffect(() => {
    function actualizar() {
      setAhora(new Date())
      temporizador = window.setTimeout(actualizar, 60000 - Date.now() % 60000)
    }
    let temporizador = window.setTimeout(actualizar, 60000 - Date.now() % 60000)
    function sincronizar() {
      window.clearTimeout(temporizador)
      actualizar()
    }
    window.addEventListener('focus', sincronizar)
    return () => {
      window.clearTimeout(temporizador)
      window.removeEventListener('focus', sincronizar)
    }
  }, [])

  return ahora
}

export function TimeGreeting({ name }: { name: string }) {
  const ahora = useCurrentTime()
  const hora = Number(horaDelDia.format(ahora))
  const saludo = hora >= 6 && hora < 12 ? 'Buenos días' : hora >= 12 && hora < 18 ? 'Buenas tardes' : 'Buenas noches'
  const nombre = name.trim().split(/\s+/)[0]

  return <h1>{saludo}{nombre ? `, ${nombre}` : ''} <span role="img" aria-label="Saludo">👋</span></h1>
}

export function CurrentTime() {
  const ahora = useCurrentTime()
  return <time className="topbar-clock" dateTime={ahora.toISOString()} title="Hora de Nicaragua">
    <strong>{formatoHora.format(ahora)}</strong>
    <span>{formatoFecha.format(ahora)}</span>
  </time>
}
