"use client"
import { CloseButton, Drawer, Portal } from "@chakra-ui/react"
import { useEffect, useState, useSyncExternalStore } from "react"
import { toaster } from "@/app/components/ui/toaster"
import { claseCategoria } from "@/app/utils/categorias"
import { diasEntre, fechaConDia, nombreSede } from "@/app/utils/fechas"
import { avanceDe, crearIcs, describirPlazo, esPeriodo, finDe } from "@/app/utils/plazos"

function calcFecha(timestamp) {
  const diferencia = Date.now() - new Date(timestamp)
  const minutos = Math.max(0, Math.floor(diferencia / 60000))
  const horas = Math.floor(minutos / 60)
  const dias = Math.floor(horas / 24)
  if (dias > 7) return new Date(timestamp).toLocaleDateString("es-CL", { day: "numeric", month: "short", year: "numeric" })
  if (dias >= 1) return `hace ${dias} ${dias === 1 ? "día" : "días"}`
  if (horas >= 1) return `hace ${horas} ${horas === 1 ? "hora" : "horas"}`
  return minutos < 1 ? "justo ahora" : `hace ${minutos} ${minutos === 1 ? "minuto" : "minutos"}`
}

// Hoja inferior en el celular, panel lateral en pantallas anchas
function usarPantallaAncha() {
  return useSyncExternalStore(
    (aviso) => {
      const consulta = window.matchMedia("(min-width: 900px)")
      consulta.addEventListener("change", aviso)
      return () => consulta.removeEventListener("change", aviso)
    },
    () => window.matchMedia("(min-width: 900px)").matches,
    () => false,
  )
}

// Convierte "www.uach.cl/alumnos" y "https://..." en enlaces
function conEnlaces(texto) {
  return String(texto || "").split(/((?:https?:\/\/|www\.)[^\s]+?)(?=[.,;)]*(?:\s|$))/g).map((trozo, i) => {
    if (!/^(https?:\/\/|www\.)/.test(trozo)) return trozo
    const href = trozo.startsWith("www.") ? `https://${trozo}` : trozo
    return <a key={i} href={href} target="_blank" rel="noreferrer">{trozo}</a>
  })
}

function descargarIcs(evento) {
  const blob = new Blob([crearIcs(evento)], { type: "text/calendar;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `${evento.title.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase()}.ics`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export default function DetalleEvento({ evento, referencia, abierto, onClose }) {
  const ancha = usarPantallaAncha()
  const [comentarios, setComentarios] = useState([])
  const [cargando, setCargando] = useState(false)
  const [usuario, setUsuario] = useState("")
  const [comentario, setComentario] = useState("")
  const [enRespuestaA, setEnRespuestaA] = useState("")
  const [respondiendoUsuario, setRespondiendoUsuario] = useState("")
  const id = evento?.id

  function responder(usuarioDestino, idComentario) {
    setRespondiendoUsuario(usuarioDestino)
    setEnRespuestaA(idComentario)
  }

  function dejarDeResponder() {
    setRespondiendoUsuario("")
    setEnRespuestaA("")
  }

  // Carga los comentarios del evento y deja cada respuesta justo debajo de su comentario.
  async function cargarComentarios() {
    try {
      const respuesta = await fetch(`/api/Comentarios?idApp=Calendario&idItem=${id}`)
      const data = await respuesta.json()
      if (!Array.isArray(data)) return setComentarios([])
      const ordenados = []
      for (const i of data) {
        if (i.enRespuestaA == null) {
          ordenados.push(i)
          for (const j of data) if (j.enRespuestaA === i._id) ordenados.push(j)
        }
      }
      setComentarios(ordenados)
    } catch {
      setComentarios([])
    }
  }

  useEffect(() => {
    if (!abierto || id === undefined) return
    setCargando(true)
    cargarComentarios().finally(() => setCargando(false))
    dejarDeResponder()
  }, [id, abierto])

  // Devuelve true si el comentario se guardó.
  async function enviar() {
    if (usuario.trim().length === 0 || comentario.trim().length === 0) {
      toaster.create({ title: "Falta información", description: "Escribe tu nombre y el comentario", type: "error", duration: 5000, closable: true })
      return false
    }
    try {
      const respuesta = await fetch("/api/CrearComentario", {
        method: "POST",
        body: JSON.stringify({
          usuario: usuario.trim(), idApp: "Calendario", idItem: id, comentario: comentario.trim(),
          timestamp: Date.now(), enRespuestaA: enRespuestaA === "" ? null : enRespuestaA,
        }),
      })
      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`)
      toaster.create({ title: "Comentario publicado", type: "success", duration: 3000, closable: true })
      return true
    } catch {
      toaster.create({ title: "No se pudo publicar", description: "Revisa tu conexión e intenta de nuevo", type: "error", duration: 5000, closable: true })
      return false
    }
  }

  async function alEnviar(e) {
    e.preventDefault()
    // Espera a que se guarde antes de recargar la lista para que el comentario aparezca de inmediato
    if (!(await enviar())) return
    await cargarComentarios()
    setUsuario("")
    setComentario("")
    dejarDeResponder()
  }

  if (!evento) return null
  const plazo = describirPlazo(evento, referencia)
  const avance = avanceDe(evento, referencia)
  const periodo = esPeriodo(evento)
  const sedes = evento.sede || []
  const restan = evento.start && finDe(evento) >= referencia ? diasEntre(referencia, finDe(evento)) : null
  let titularPlazo = plazo.texto
  if (plazo.estado === "abierto") {
    titularPlazo = !periodo ? "Es hoy" : restan === 0 ? "Cierra hoy" : `Cierra en ${restan} ${restan === 1 ? "día" : "días"}`
  } else if (plazo.estado === "proximo") {
    const d = diasEntre(referencia, evento.start)
    titularPlazo = d === 1 ? "Empieza mañana" : `Empieza en ${d} ${d === 1 ? "día" : "días"}`
  }

  return (
    <Drawer.Root open={abierto} onOpenChange={(e) => { if (!e.open) onClose() }} placement={ancha ? "end" : "bottom"} size="md">
      <Portal>
        <Drawer.Backdrop />
        <Drawer.Positioner>
          <Drawer.Content className="hoja" borderTopRadius={ancha ? "0" : "20px"} maxH={ancha ? "100dvh" : "92dvh"}>
            <Drawer.Header pt={5} pb={2} px={5} display="flex" flexDirection="column" alignItems="flex-start" gap={2}>
              <span className={`etq ${claseCategoria(evento.className)}`}>{evento.className}</span>
              <Drawer.Title asChild><h2 style={{ paddingRight: 40 }}>{evento.title}</h2></Drawer.Title>
            </Drawer.Header>
            <Drawer.CloseTrigger asChild top={3} insetEnd={3}>
              <CloseButton size="md" aria-label="Cerrar" />
            </Drawer.CloseTrigger>
            <Drawer.Body p={0}>
              <div className="hoja-cuerpo">
                {evento.start ? (
                  <div className="hoja-fechas">
                    {periodo ? (
                      <>
                        <div><small>Abre</small><b>{fechaConDia(evento.start)}</b></div>
                        <div><small>Cierra</small><b>{fechaConDia(evento.end)}</b></div>
                      </>
                    ) : (
                      <div className="unica" style={{ background: "var(--brand-suave)", color: "var(--brand-oscuro)" }}><small>Fecha</small><b>{fechaConDia(evento.start)}</b></div>
                    )}
                  </div>
                ) : <p><b>Fecha por confirmar</b></p>}

                {evento.start && (
                  <div className="avance">
                    <div className="avance-fila">
                      <b>{titularPlazo}</b>
                      {avance && <span className="num" style={{ fontSize: 14, color: "var(--muted)" }}>día {avance.dia} de {avance.total}</span>}
                    </div>
                    {avance && <div className="avance-barra" role="progressbar" aria-label="Avance del periodo" aria-valuemin={0} aria-valuemax={100} aria-valuenow={avance.porcentaje}><i style={{ width: `${avance.porcentaje}%` }} /></div>}
                  </div>
                )}

                {evento.start && (
                  <div className="acciones">
                    <button type="button" className="btn" onClick={() => descargarIcs(evento)}>Agregar a mi calendario</button>
                  </div>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <h3>De qué se trata</h3>
                  <p>{conEnlaces(evento.description)}</p>
                  <div className="sedes">{sedes.map((s) => <span key={s}>{nombreSede(s)}</span>)}</div>
                </div>

                <div className="comentarios">
                  <h3>Comentarios</h3>
                  {cargando && comentarios.length === 0 && <p className="sin-comentarios" role="status">Cargando comentarios…</p>}
                  {!cargando && comentarios.length === 0 && <p className="sin-comentarios">Todavía no hay comentarios. Puedes dejar el primero.</p>}
                  {comentarios.map((c, i) => (
                    <div className={`comentario${c.enRespuestaA === null ? "" : " respuesta"}`} key={c._id || i}>
                      <div className="avatar" aria-hidden="true">{String(c.usuario || "?").charAt(0).toUpperCase()}</div>
                      <div className="comentario-cuerpo">
                        <div className="comentario-meta"><b>{c.usuario}</b> {calcFecha(c.timestamp)}</div>
                        <div>{c.comentario}</div>
                        {c.enRespuestaA === null && <button type="button" className="enlace-boton" onClick={() => responder(c.usuario, c._id)}>Responder</button>}
                      </div>
                    </div>
                  ))}
                  <form className="formulario" onSubmit={alEnviar}>
                    {respondiendoUsuario && (
                      <div className="responder-a">
                        <span>Respondiendo a <b>{respondiendoUsuario}</b></span>
                        <button type="button" className="enlace-boton" onClick={dejarDeResponder}>Cancelar</button>
                      </div>
                    )}
                    <label htmlFor="comentario-usuario">Tu nombre</label>
                    <input id="comentario-usuario" value={usuario} onChange={(e) => setUsuario(e.target.value)} placeholder="Cómo quieres que te vean" autoComplete="nickname" />
                    <label htmlFor="comentario-texto">Comentario</label>
                    <textarea id="comentario-texto" rows={2} value={comentario} onChange={(e) => setComentario(e.target.value)} placeholder="Pregunta o comparte un dato útil" />
                    <button type="submit" className="btn btn-primario">Publicar</button>
                  </form>
                </div>
              </div>
            </Drawer.Body>
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  )
}
