"use client"
import FullCalendar from "@fullcalendar/react"
import multiMonthPlugin from "@fullcalendar/react/multimonth"
import dayGridPlugin from '@fullcalendar/react/daygrid'
import esLocale from '@fullcalendar/react/locales/es'
// El tema "classic" de FullCalendar v7 se viste con las reglas de globals.css (clase vista-calendario)
import classicThemePlugin from '@fullcalendar/react/themes/classic'
import { useEffect, useMemo, useRef, useState } from "react"
import { ANIO_CALENDARIO, FUENTE_CALENDARIO, allCampus, typeEvents, events } from '@/app/api/eventos'
import Buscador from "@/app/components/Buscador"
import DetalleEvento from "@/app/components/DetalleEvento"
import Proximos from "@/app/components/Proximos"
import { claseCategoria } from "@/app/utils/categorias"
import { calcularRango, fechaLarga, fechaReferencia, hoyLocal, nombreSede } from "@/app/utils/fechas"
import { esPeriodo, paraCalendario } from "@/app/utils/plazos"

const rangoValido = calcularRango(events)
const CLAVE_SEDE = "calendario-sede"
const VISTAS = [
  { id: "proximos", nombre: "Próximos" },
  { id: "mes", nombre: "Mes", fc: "dayGridMonth" },
  { id: "anio", nombre: "Año", fc: "multiMonthYear" },
]

// Agrega el valor si no está en la lista, o lo quita si ya está.
function alternar(lista, valor) {
  return lista.includes(valor) ? lista.filter((v) => v !== valor) : [...lista, valor]
}

export default function Home() {
  const [vista, setVista] = useState("proximos")
  // La fecha de hoy solo se conoce en el navegador: hasta entonces no se calculan plazos,
  // así el HTML del servidor no queda con una fecha vieja.
  const [referencia, setReferencia] = useState(null)
  const [hoyFueraDeRango, setHoyFueraDeRango] = useState(false)
  // Sin ninguna categoría marcada se muestran todas: así nunca se llega a un calendario vacío por accidente.
  const [categorias, setCategorias] = useState([])
  const [sede, setSede] = useState("")
  const [abierto, setAbierto] = useState(null)
  const calendario = useRef(null)

  useEffect(() => {
    const hoy = hoyLocal()
    setReferencia(fechaReferencia(rangoValido))
    setHoyFueraDeRango(hoy < rangoValido.start || hoy >= rangoValido.end)
    try {
      const guardada = localStorage.getItem(CLAVE_SEDE)
      if (guardada && allCampus.includes(guardada)) setSede(guardada)
    } catch {}
  }, [])

  function elegirSede(valor) {
    setSede(valor)
    try {
      if (valor) localStorage.setItem(CLAVE_SEDE, valor)
      else localStorage.removeItem(CLAVE_SEDE)
    } catch {}
  }

  // Eventos de la sede elegida (o de todas); sobre ellos se cuentan y aplican las categorías.
  const porSede = useMemo(() => events.filter((e) => !sede || e.sede.includes(sede)), [sede])
  const filtrados = useMemo(
    () => porSede.filter((e) => categorias.length === 0 || categorias.includes(e.className)),
    [porSede, categorias],
  )
  const cuentas = useMemo(() => {
    const c = {}
    for (const e of porSede) c[e.className] = (c[e.className] || 0) + 1
    return c
  }, [porSede])
  const eventosCalendario = useMemo(
    () => filtrados.map((e) => ({ ...paraCalendario(e), className: claseCategoria(e.className) })),
    [filtrados],
  )

  function cambiarVista(id) {
    setVista(id)
    const fc = VISTAS.find((v) => v.id === id)?.fc
    if (fc) calendario.current?.getApi().changeView(fc)
  }

  function abrirDesdeCalendario(info) {
    const evento = events.find((e) => e.id === info.event.id)
    if (evento) setAbierto(evento)
  }

  function contenidoEvento(info) {
    const evento = events.find((e) => e.id === info.event.id)
    const periodo = evento && esPeriodo(evento)
    // Los periodos largos se marcan donde abren y donde cierran
    const prefijo = periodo && info.isStart ? "Abre: " : periodo && info.isEnd && !info.isStart ? "Cierra: " : ""
    return <div className="ev-contenido"><span>{prefijo}{info.event.title}</span></div>
  }

  const hayFiltros = categorias.length > 0 || sede !== ""
  const enCalendario = vista !== "proximos"

  return (
    <>
      <header className="cabecera">
        <div className="marca">
          <a href="/"><strong>Calendario Académico</strong></a>
          <span>Universidad Austral de Chile</span>
        </div>
        <Buscador data={events} referencia={referencia || rangoValido.start} onSelect={setAbierto} />
        <div className="sede">
          <label htmlFor="sede">Sede</label>
          <select id="sede" className="selector" value={sede} onChange={(e) => elegirSede(e.target.value)}>
            <option value="">Todas las sedes</option>
            {allCampus.map((s) => <option key={s} value={s}>{nombreSede(s)}</option>)}
          </select>
        </div>
      </header>

      <main className="pagina">
        {hoyFueraDeRango && referencia && (
          <div className="banner-demo" role="note">
            <span>La página tiene el calendario {ANIO_CALENDARIO} y hoy queda fuera de sus fechas: los plazos se calculan como si fuera el {fechaLarga(referencia)}.</span>
            <label>
              <span className="solo-lector">Cambiar la fecha de referencia</span>
              <input type="date" value={referencia} min={rangoValido.start} max={ultimoDia(rangoValido.end)} onChange={(e) => e.target.value && setReferencia(e.target.value)} />
            </label>
          </div>
        )}

        <div className="controles">
          <div className="pestanas" role="tablist" aria-label="Vista del calendario">
            {VISTAS.map((v) => (
              <button key={v.id} type="button" role="tab" id={`pestana-${v.id}`} aria-selected={vista === v.id} aria-controls="panel-vista" onClick={() => cambiarVista(v.id)}>{v.nombre}</button>
            ))}
          </div>
        </div>

        <div className="chips" role="group" aria-label="Filtrar por categoría">
          <button type="button" className="chip" aria-pressed={categorias.length === 0} onClick={() => setCategorias([])}>
            Todas <span className="cuenta num">{porSede.length}</span>
          </button>
          {typeEvents.map((c) => (
            <button key={c} type="button" className={`chip ${claseCategoria(c)}`} aria-pressed={categorias.includes(c)} onClick={() => setCategorias(alternar(categorias, c))}>
              <span className="punto" />{c} <span className="cuenta num">{cuentas[c] || 0}</span>
            </button>
          ))}
        </div>

        <div id="panel-vista" role="tabpanel" aria-labelledby={`pestana-${vista}`}>
          {!enCalendario && !referencia && <p className="cargando" role="status">Cargando plazos…</p>}
          {!enCalendario && referencia && (
            <Proximos eventos={filtrados} referencia={referencia} hayFiltros={hayFiltros} quitarFiltros={() => { setCategorias([]); elegirSede("") }} alAbrir={setAbierto} />
          )}
          {enCalendario && (
            <div className="vista-calendario">
              <FullCalendar
                ref={calendario}
                eventClick={abrirDesdeCalendario}
                eventContent={contenidoEvento}
                headerToolbar={{ left: "prev,next today", center: "title", right: "" }}
                validRange={rangoValido}
                initialDate={referencia || rangoValido.start}
                height="auto"
                dayMaxEvents={3}
                plugins={[classicThemePlugin, multiMonthPlugin, dayGridPlugin]}
                initialView={VISTAS.find((v) => v.id === vista).fc}
                // v6 sumaba el padding de cada mes (2 × 1.2em) a los 350px por defecto al calcular las columnas
                singleMonthMinWidth={388}
                firstDay={1}
                locale={esLocale}
                events={eventosCalendario}
              />
            </div>
          )}
        </div>

        <DetalleEvento evento={abierto} referencia={referencia || rangoValido.start} abierto={abierto !== null} onClose={() => setAbierto(null)} />
      </main>

      <footer className="pie">
        <p>Fechas del Calendario Académico de Pregrado {ANIO_CALENDARIO} de la Universidad Austral de Chile ({FUENTE_CALENDARIO}).</p>
        <p>Este sitio no es oficial de la UACh: ante cualquier diferencia, vale el decreto.</p>
      </footer>
    </>
  )
}

// El rango de datos termina el 1 de enero del año siguiente (exclusivo): la referencia puede llegar hasta el día anterior.
function ultimoDia(fin) {
  const d = new Date(`${fin}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}
