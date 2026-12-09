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

// Hoy en hora local, como "AAAA-MM-DD" (toISOString usaría UTC y puede adelantar o atrasar el día).
export function hoyLocal() {
  const d = new Date()
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  const dd = String(d.getDate()).padStart(2, "0")
  return `${d.getFullYear()}-${mm}-${dd}`
}

// Los datos oficiales que tiene la app son de 2023. Si hoy cae fuera de ese rango,
// "Próximos" se calcula como si hoy fuera esta fecha, y la página lo avisa.
export const FECHA_DEMO = "2023-03-06"

// Fecha desde la que se calculan los plazos: hoy si hay datos para hoy; si no, la fecha de demostración.
export function fechaReferencia(rango) {
  const hoy = hoyLocal()
  return hoy >= rango.start && hoy < rango.end ? hoy : FECHA_DEMO
}

// Abre el calendario en la fecha de referencia (siempre cae dentro del rango).
export function fechaInicial(rango) {
  return fechaReferencia(rango)
}

// Número de día sin horas, para restar fechas sin problemas de cambio de horario.
export function numeroDia(fecha) {
  const [yy, mm, dd] = fecha.slice(0, 10).split("-").map(Number)
  return Date.UTC(yy, mm - 1, dd) / 86400000
}

export function sumarDias(fecha, dias) {
  const d = new Date((numeroDia(fecha) + dias) * 86400000)
  return d.toISOString().slice(0, 10)
}

export function diasEntre(desde, hasta) {
  return numeroDia(hasta) - numeroDia(desde)
}

const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"]

export function partesFecha(fecha) {
  const [yy, mm, dd] = fecha.slice(0, 10).split("-").map(Number)
  const diaSemana = new Date(Date.UTC(yy, mm - 1, dd)).getUTCDay()
  return { anio: yy, mes: mm, dia: dd, diaSemana }
}

export function nombreDia(fecha) {
  return DIAS[partesFecha(fecha).diaSemana]
}

// "6 mar"
export function fechaCorta(fecha) {
  const { dia, mes } = partesFecha(fecha)
  return `${dia} ${MESES_CORTOS[mes - 1]}`
}

// "lun 6 mar"
export function fechaConDia(fecha) {
  return `${nombreDia(fecha).slice(0, 3)} ${fechaCorta(fecha)}`
}

// "lunes 6 de marzo"
export function fechaLarga(fecha) {
  const { dia, mes } = partesFecha(fecha)
  return `${nombreDia(fecha)} ${dia} de ${MESES[mes - 1]}`
}

export function mesCorto(fecha) {
  return MESES_CORTOS[partesFecha(fecha).mes - 1]
}

// Nombre legible de cada sede (en los datos vienen pegados: "PuertoMontt").
export const NOMBRE_SEDE = {
  Valdivia: "Valdivia",
  PuertoMontt: "Puerto Montt",
  Patagonia: "Campus Patagonia",
}

export function nombreSede(sede) {
  return NOMBRE_SEDE[sede] || sede
}

export function sedesTexto(sedes) {
  if (!sedes || sedes.length === 0) return ""
  return sedes.length >= 3 ? "Las tres sedes" : sedes.map(nombreSede).join(" y ")
}
