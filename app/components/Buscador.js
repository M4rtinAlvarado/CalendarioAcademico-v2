"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import { claseCategoria } from "@/app/utils/categorias"
import { describirPlazo, rangoTexto } from "@/app/utils/plazos"
import { mesCorto, partesFecha } from "@/app/utils/fechas"

const MAXIMO = 8

// Quita tildes, diéresis y la virgulilla de la ñ para comparar sin acentos.
function quitarTildes(texto) {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "")
}

function normalizar(texto) {
  return quitarTildes(texto.toLowerCase())
}

// Marca en el título las palabras buscadas, sin distinguir tildes ni mayúsculas.
function Resaltado({ texto, palabras }) {
  const plano = normalizar(texto)
  if (plano.length !== texto.length || palabras.length === 0) return texto
  const marcas = Array.from({ length: texto.length }, () => false)
  for (const palabra of palabras) {
    let desde = plano.indexOf(palabra)
    while (desde !== -1) {
      for (let i = desde; i < desde + palabra.length; i++) marcas[i] = true
      desde = plano.indexOf(palabra, desde + palabra.length)
    }
  }
  const partes = []
  let inicio = 0
  for (let i = 1; i <= texto.length; i++) {
    if (i === texto.length || marcas[i] !== marcas[inicio]) {
      const trozo = texto.slice(inicio, i)
      partes.push(marcas[inicio] ? <mark key={inicio}>{trozo}</mark> : trozo)
      inicio = i
    }
  }
  return partes
}

// Buscador de eventos. Cada resultado muestra fecha, categoría y rango para distinguir
// eventos con el mismo nombre. Al elegir uno llama a onSelect(evento).
export default function Buscador({ data, referencia, onSelect }) {
  const [texto, setTexto] = useState("")
  const [abierto, setAbierto] = useState(false)
  const contenedor = useRef(null)
  const entrada = useRef(null)

  const palabras = useMemo(() => normalizar(texto).split(" ").filter(Boolean), [texto])

  // Ordena primero por palabras coincidentes en el título, luego en la descripción y por último por fecha.
  const resultados = useMemo(() => {
    if (palabras.length === 0) return []
    return data
      .map((evento) => {
        const titulo = normalizar(evento.title)
        const descripcion = normalizar(evento.description)
        let enTitulo = 0
        let enDescripcion = 0
        for (const palabra of palabras) {
          if (titulo.includes(palabra)) enTitulo += 1
          if (descripcion.includes(palabra)) enDescripcion += 1
        }
        return { evento, enTitulo, enDescripcion }
      })
      .filter((r) => r.enTitulo > 0 || r.enDescripcion > 0)
      .sort((a, b) => b.enTitulo - a.enTitulo || b.enDescripcion - a.enDescripcion || (a.evento.start || "~").localeCompare(b.evento.start || "~"))
  }, [data, palabras])

  // "/" lleva el cursor al buscador desde cualquier parte de la página
  useEffect(() => {
    function alTeclear(e) {
      const destino = e.target
      const escribiendo = destino instanceof HTMLElement && (destino.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(destino.tagName))
      if (e.key === "/" && !escribiendo && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault()
        entrada.current?.focus()
      }
    }
    window.addEventListener("keydown", alTeclear)
    return () => window.removeEventListener("keydown", alTeclear)
  }, [])

  function limpiar() {
    setTexto("")
    setAbierto(false)
    entrada.current?.focus()
  }

  function elegir(evento) {
    setAbierto(false)
    onSelect(evento)
  }

  function alPresionar(e) {
    const botones = [...(contenedor.current?.querySelectorAll(".resultado") || [])]
    if (e.key === "Escape") {
      if (texto) limpiar()
      else entrada.current?.blur()
    } else if (e.key === "ArrowDown" && botones.length) {
      e.preventDefault()
      const i = botones.indexOf(document.activeElement)
      botones[Math.min(i + 1, botones.length - 1)].focus()
    } else if (e.key === "ArrowUp" && botones.length) {
      e.preventDefault()
      const i = botones.indexOf(document.activeElement)
      if (i <= 0) entrada.current?.focus()
      else botones[i - 1].focus()
    }
  }

  function alPerderFoco(e) {
    if (!contenedor.current?.contains(e.relatedTarget)) setAbierto(false)
  }

  const visibles = resultados.slice(0, MAXIMO)
  const hayTexto = palabras.length > 0

  return (
    <div className="buscador" ref={contenedor} onKeyDown={alPresionar} onBlur={alPerderFoco} role="search">
      <div className="campo-busqueda">
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M12 12l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        <label htmlFor="buscar" className="solo-lector">Buscar en el calendario</label>
        <input
          id="buscar" ref={entrada} type="search" value={texto} autoComplete="off" placeholder="Busca un trámite, beca o fecha"
          aria-controls="resultados-busqueda" aria-expanded={abierto && hayTexto}
          onChange={(e) => { setTexto(e.target.value); setAbierto(true) }}
          onFocus={() => setAbierto(true)}
        />
        {texto ? (
          <button type="button" className="btn btn-icono" style={{ minHeight: 36, width: 36, borderRadius: 18, border: 0, background: "var(--bg)" }} onClick={limpiar} aria-label="Borrar búsqueda">
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          </button>
        ) : <kbd aria-hidden="true">/</kbd>}
      </div>
      {abierto && hayTexto && (
        <div className="resultados" id="resultados-busqueda">
          <p className="resultados-estado" role="status">
            {resultados.length === 0
              ? `No encontré nada para «${texto.trim()}». Prueba con una sola palabra, como «beca» o «matrícula».`
              : `${resultados.length} ${resultados.length === 1 ? "resultado" : "resultados"}${resultados.length > MAXIMO ? `, mostrando los ${MAXIMO} primeros` : ""}`}
          </p>
          {visibles.map(({ evento }) => {
            const plazo = describirPlazo(evento, referencia)
            return (
              <button type="button" key={evento.id} className="resultado" onClick={() => elegir(evento)}>
                <div className="fila-fecha">
                  <b>{evento.start ? String(partesFecha(evento.start).dia).padStart(2, "0") : "--"}</b>
                  <span>{evento.start ? mesCorto(evento.start) : ""}</span>
                </div>
                <div className="fila-cuerpo">
                  <div className="fila-titulo"><Resaltado texto={evento.title} palabras={palabras} /></div>
                  <div className="fila-meta">
                    <span className={`etq ${claseCategoria(evento.className)}`}>{evento.className}</span>
                    <span>{rangoTexto(evento)}</span>
                    <span className={`plazo plazo-${plazo.nivel}`}>{plazo.texto}</span>
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
