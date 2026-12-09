"use client"
import { useState } from "react"
import { claseCategoria } from "@/app/utils/categorias"
import { diasEntre, fechaConDia, fechaCorta, fechaLarga, mesCorto, partesFecha, sedesTexto, sumarDias } from "@/app/utils/fechas"
import { agruparProximos, describirPlazo, finDe, esPeriodo } from "@/app/utils/plazos"

const LIMITE = 6
const DIAS_REGLA = 14
const LETRAS = ["D", "L", "M", "M", "J", "V", "S"]

// Una fila por plazo: fecha grande a la izquierda (cuándo cierra, o cuándo empieza), nombre,
// categoría y la marca de plazo a la derecha.
function Fila({ evento, referencia, cierra, alAbrir }) {
  const plazo = describirPlazo(evento, referencia)
  const fecha = cierra ? finDe(evento) : evento.start
  return (
    <button type="button" className="fila" onClick={() => alAbrir(evento)}>
      <div className="fila-fecha">
        <b>{fecha ? String(partesFecha(fecha).dia).padStart(2, "0") : "--"}</b>
        <span>{fecha ? mesCorto(fecha) : "s/f"}</span>
      </div>
      <div className="fila-cuerpo">
        <div className="fila-titulo">{evento.title}</div>
        <div className="fila-meta">
          <span className={`etq ${claseCategoria(evento.className)}`}>{evento.className}</span>
          <span>{!evento.start ? "fecha por confirmar" : !esPeriodo(evento) ? "un día" : cierra ? `desde ${fechaCorta(evento.start)}` : `hasta ${fechaCorta(evento.end)}`}</span>
          {evento.sede.length < 3 && <span>{sedesTexto(evento.sede)}</span>}
        </div>
      </div>
      <span className={`plazo plazo-${plazo.nivel}`}>{plazo.texto}</span>
    </button>
  )
}

function Seccion({ titulo, nota, eventos, referencia, cierra, alAbrir, limite = LIMITE }) {
  const [todos, setTodos] = useState(false)
  if (eventos.length === 0) return null
  const visibles = todos ? eventos : eventos.slice(0, limite)
  return (
    <section>
      <div className="seccion-cabecera">
        <h2>{titulo}</h2>
        <span>{nota}</span>
      </div>
      {visibles.map((e) => <Fila key={e.id} evento={e} referencia={referencia} cierra={cierra} alAbrir={alAbrir} />)}
      {eventos.length > limite && (
        <button type="button" className="btn mas" onClick={() => setTodos(!todos)} aria-expanded={todos}>
          {todos ? "Ver menos" : `Ver los ${eventos.length - limite} restantes`}
        </button>
      )}
    </section>
  )
}

// Franja de 14 días: de un vistazo qué cierra o empieza en las próximas dos semanas.
function Regla({ eventos, referencia, alAbrir }) {
  const ultimo = sumarDias(referencia, DIAS_REGLA - 1)
  const dias = Array.from({ length: DIAS_REGLA }, (_, i) => {
    const f = sumarDias(referencia, i)
    const { dia, diaSemana } = partesFecha(f)
    return { dia, letra: LETRAS[diaSemana], finde: diaSemana === 0 || diaSemana === 6, hoy: i === 0 }
  })
  // Los 5 más cercanos a cerrar o a empezar dentro de la ventana
  const filas = eventos
    .filter((e) => e.start && finDe(e) >= referencia && e.start <= ultimo)
    .map((e) => {
      const desde = Math.max(0, diasEntre(referencia, e.start))
      const hasta = Math.min(DIAS_REGLA - 1, diasEntre(referencia, finDe(e)))
      return { e, desde, hasta, clave: e.start <= referencia ? finDe(e) : e.start }
    })
    .sort((a, b) => a.clave.localeCompare(b.clave))
    .slice(0, 5)
  if (filas.length === 0) return null
  return (
    <div className="regla" aria-label="Plazos de los próximos 14 días">
      <div className="regla-dias" aria-hidden="true">
        {dias.map((d, i) => (
          <div key={i} className={`regla-dia${d.finde ? " finde" : ""}${d.hoy ? " hoy" : ""}`}><span>{d.letra}</span><b>{d.dia}</b></div>
        ))}
      </div>
      <div className="regla-filas">
        {filas.map(({ e, desde, hasta }) => {
          const ancho = hasta - desde + 1
          const dentro = ancho >= 4
          const espacioDer = DIAS_REGLA - 1 - hasta
          const nota = !dentro && (espacioDer >= 4 || desde < 4)
          const notaDer = espacioDer >= desde
          return (
            <div key={e.id} className={`regla-fila ${claseCategoria(e.className)}`}>
              {!dentro && !notaDer && desde >= 4 && (
                <button type="button" className="regla-nota der" style={{ gridColumn: `1 / ${desde + 1}` }} onClick={() => alAbrir(e)}>{e.title}</button>
              )}
              <button type="button" className="regla-barra" style={{ gridColumn: `${desde + 1} / span ${ancho}`, ...(dentro ? {} : { padding: 0, justifyContent: "center" }) }} onClick={() => alAbrir(e)} title={e.title}>
                {dentro ? e.title : <span className="solo-lector">{e.title}</span>}
              </button>
              {!dentro && nota && notaDer && (
                <button type="button" className="regla-nota" style={{ gridColumn: `${hasta + 2} / -1` }} onClick={() => alAbrir(e)}>{e.title}</button>
              )}
            </div>
          )
        })}
      </div>
      <div className="regla-pie"><span>Hoy</span><span>{fechaConDia(ultimo)}</span></div>
    </div>
  )
}

export default function Proximos({ eventos, referencia, hayFiltros, quitarFiltros, alAbrir }) {
  const { abiertos, pronto, luego } = agruparProximos(eventos, referencia)
  const cierranSemana = abiertos.filter((e) => esPeriodo(e) && diasEntre(referencia, e.end) <= 6).length
  const vacio = abiertos.length + pronto.length + luego.length === 0

  if (vacio) {
    return (
      <div className="vacio">
        <strong>No hay plazos próximos con estos filtros</strong>
        <p>{hayFiltros ? "Prueba quitando algún filtro o cambiando de sede." : "No hay eventos después de esta fecha en el calendario."}</p>
        {hayFiltros && <button type="button" className="btn btn-primario" onClick={quitarFiltros}>Quitar filtros</button>}
      </div>
    )
  }

  return (
    <div className="proximos">
      <div className="portada">
        <h1>{fechaLarga(referencia).replace(/^./, (c) => c.toUpperCase())}</h1>
        <p className="sub">
          {abiertos.length} {abiertos.length === 1 ? "plazo abierto" : "plazos abiertos"}
          {cierranSemana > 0 ? `; ${cierranSemana} ${cierranSemana === 1 ? "cierra" : "cierran"} esta semana` : ""}
        </p>
      </div>
      {/* En pantallas anchas son dos columnas; en el celular se aplanan y se ordenan: franja, cierran, empiezan, más adelante */}
      <div className="columna">
        <div className="orden-1"><Regla eventos={eventos} referencia={referencia} alAbrir={alAbrir} /></div>
        <div className="orden-3"><Seccion titulo="Empiezan pronto" nota="en las próximas tres semanas" eventos={pronto} referencia={referencia} alAbrir={alAbrir} /></div>
      </div>
      <div className="columna">
        <div className="orden-2"><Seccion titulo="Cierran pronto" nota={`${abiertos.length} abiertos`} eventos={abiertos} referencia={referencia} cierra alAbrir={alAbrir} /></div>
        <div className="orden-4"><Seccion titulo="Más adelante" nota={`${luego.length} eventos`} eventos={luego} referencia={referencia} alAbrir={alAbrir} limite={4} /></div>
      </div>
    </div>
  )
}
