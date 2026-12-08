// Convierte una fecha "AAAA-MM-DD" (o "AAAA-MM-DDTHH:mm...") en "DD/MM/AAAA".
// Devuelve "" si no hay fecha, porque algunos eventos oficiales no la tienen definida.
export function formatearFecha(fecha) {
  if (!fecha) return ""
  const [yy, mm, dd] = fecha.slice(0, 10).split("-")
  return `${dd}/${mm}/${yy}`
}

// Rango navegable del calendario: desde el 1 de enero del primer año con eventos
// hasta el 1 de enero del año siguiente al último, calculado desde los datos.
export function calcularRango(eventos) {
  const fechas = eventos
    .flatMap((evento) => [evento.start, evento.end])
    .filter(Boolean)
    .sort()
  const primerAnio = Number(fechas[0].slice(0, 4))
  const ultimoAnio = Number(fechas[fechas.length - 1].slice(0, 4))
  return { start: `${primerAnio}-01-01`, end: `${ultimoAnio + 1}-01-01` }
}

// Abre el calendario en la fecha de hoy si cae dentro del rango; si no, al inicio del rango.
export function fechaInicial(rango) {
  const hoy = new Date().toISOString().slice(0, 10)
  return hoy >= rango.start && hoy < rango.end ? hoy : rango.start
}
