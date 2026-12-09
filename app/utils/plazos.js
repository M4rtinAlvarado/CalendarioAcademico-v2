import { diasEntre, fechaCorta, nombreDia, sumarDias } from "@/app/utils/fechas"

// Lógica de "Próximos": en qué estado está un evento respecto de una fecha de referencia
// y qué texto corto lo describe ("Cierra mañana", "En 14 días").

export function inicioDe(evento) {
  return evento.start || ""
}

// Último día del periodo, incluido. Los eventos de un solo día no traen "end".
export function finDe(evento) {
  return evento.end || evento.start || ""
}

export function esPeriodo(evento) {
  return Boolean(evento.start && evento.end && evento.end !== evento.start)
}

// FullCalendar trata "end" como exclusivo: un periodo del 18 al 20 se dibujaría solo hasta el 19.
// Se le entrega un día más para que la grilla muestre el último día completo.
export function paraCalendario(evento) {
  if (!evento.end || evento.end === evento.start) return evento
  return { ...evento, end: sumarDias(evento.end, 1) }
}

// estado: "abierto" (en curso), "proximo", "pasado" o "sinFecha".
export function estadoDe(evento, ref) {
  if (!evento.start) return "sinFecha"
  const fin = finDe(evento)
  if (fin < ref) return "pasado"
  if (evento.start <= ref) return "abierto"
  return "proximo"
}

function inicial(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

// Texto y nivel de urgencia: "fuerte" (hoy o mañana), "suave" (esta semana), "neutro" o "apagado".
export function describirPlazo(evento, ref) {
  const estado = estadoDe(evento, ref)
  const fin = finDe(evento)
  if (estado === "sinFecha") return { texto: "Por confirmar", nivel: "apagado", estado }
  if (estado === "pasado") {
    return { texto: esPeriodo(evento) ? `Cerró el ${fechaCorta(fin)}` : `Fue el ${fechaCorta(fin)}`, nivel: "apagado", estado }
  }
  if (estado === "abierto") {
    const d = diasEntre(ref, fin)
    if (!esPeriodo(evento) || d === 0) return { texto: esPeriodo(evento) ? "Cierra hoy" : "Hoy", nivel: "fuerte", estado }
    if (d === 1) return { texto: "Cierra mañana", nivel: "fuerte", estado }
    if (d <= 6) return { texto: `Cierra el ${nombreDia(fin)}`, nivel: "suave", estado }
    return { texto: `Cierra en ${d} días`, nivel: "neutro", estado }
  }
  const d = diasEntre(ref, evento.start)
  if (d === 1) return { texto: "Mañana", nivel: "suave", estado }
  if (d <= 6) return { texto: inicial(nombreDia(evento.start)), nivel: "suave", estado }
  return { texto: `En ${d} días`, nivel: "neutro", estado }
}

// Avance de un periodo abierto: { dia, total, porcentaje } o null si no aplica.
export function avanceDe(evento, ref) {
  if (!esPeriodo(evento)) return null
  const total = diasEntre(evento.start, evento.end) + 1
  const dia = diasEntre(evento.start, ref) + 1
  if (dia < 1 || dia > total) return null
  return { dia, total, porcentaje: Math.round((dia / total) * 100) }
}

// "4 ene al 12 mar", o "9 mar" si es de un solo día.
export function rangoTexto(evento) {
  if (!evento.start) return "Fecha por confirmar"
  return esPeriodo(evento) ? `${fechaCorta(evento.start)} al ${fechaCorta(evento.end)}` : fechaCorta(evento.start)
}

// Agrupa los eventos para la portada. Cada grupo trae los eventos ya ordenados.
export function agruparProximos(eventos, ref) {
  const abiertos = []
  const pronto = []
  const luego = []
  for (const e of eventos) {
    const estado = estadoDe(e, ref)
    if (estado === "abierto") abiertos.push(e)
    else if (estado === "proximo") (diasEntre(ref, e.start) <= 21 ? pronto : luego).push(e)
  }
  abiertos.sort((a, b) => finDe(a).localeCompare(finDe(b)) || a.title.localeCompare(b.title))
  pronto.sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title))
  luego.sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title))
  return { abiertos, pronto, luego }
}

// Archivo .ics de un evento de día completo (DTEND es exclusivo).
export function crearIcs(evento) {
  const compacta = (f) => f.replaceAll("-", "")
  const fin = sumarDias(finDe(evento), 1)
  const limpiar = (t) => String(t || "").replace(/[\\;,]/g, (c) => "\\" + c).replace(/\r?\n/g, "\\n")
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Calendario Academico UACh//ES",
    "BEGIN:VEVENT",
    `UID:evento-${evento.id}@calendario-academico`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${compacta(evento.start)}`,
    `DTEND;VALUE=DATE:${compacta(fin)}`,
    `SUMMARY:${limpiar(evento.title)}`,
    `DESCRIPTION:${limpiar(evento.description)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n")
}
