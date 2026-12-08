"use client"
import FullCalendar from "@fullcalendar/react"
import multiMonthPlugin from "@fullcalendar/react/multimonth"
import dayGridPlugin from '@fullcalendar/react/daygrid'
import esLocale from '@fullcalendar/react/locales/es'
// El tema "classic" de FullCalendar v7 reproduce el aspecto de v6 (su CSS se importa en layout.js)
import classicThemePlugin from '@fullcalendar/react/themes/classic'
import { allCampus, typeEvents, events } from '@/app/api/eventos'
import {useDisclosure} from '@chakra-ui/react'
import { useMemo, useState } from "react"
import Boton from "@/app/components/Boton";
import EventModal from "@/app/components/EventModal";
import SearchBar from "@/app/components/SearchBar";
import { calcularRango, fechaInicial, formatearFecha } from "@/app/utils/fechas";



function buildToolbar() {
  return {
    left: 'prev,next',
    center: 'title',
    right: 'dayGridMonth multiMonthYear'
  }
}

const rangoValido = calcularRango(events)

// Agrega el valor si no está en la lista, o lo quita si ya está.
function alternar(lista, valor) {
  return lista.includes(valor) ? lista.filter((v) => v !== valor) : [...lista, valor]
}



export default function Home() {
  const { open: isOpen, onOpen, onClose } = useDisclosure()
  const [eventTitle, setEventTitle,] = useState("")
  const [eventStartDate, setEventStartDate] = useState("")
  const [eventDescription, setEventDescription] = useState("")
  const [eventClassName, setEventClassName] = useState("")
  const [eventEndDate, setEventEndDate] = useState("")
  const [eventID, setEventID] = useState()
  const [eventSedes, setEventSedes] = useState([])
  // Un botón de color = valor incluido; un botón blanco = valor excluido.
  const [tiposSeleccionados, setTiposSeleccionados] = useState(typeEvents)
  const [sedesSeleccionadas, setSedesSeleccionadas] = useState(allCampus)

  function limpiarTodos(){
    setTiposSeleccionados([])
    setSedesSeleccionadas([])
  }

  function mostrarTodos(){
    setTiposSeleccionados(typeEvents)
    setSedesSeleccionadas(allCampus)
  }

  // Un evento se muestra si su categoría está incluida y ocurre en alguna sede incluida.
  // Si no hay ninguna sede incluida, no se filtra por sede.
  const eventsArray = useMemo(() => events.filter((evento) =>
    tiposSeleccionados.includes(evento.className) &&
    (sedesSeleccionadas.length === 0 || evento.sede.some((sede) => sedesSeleccionadas.includes(sede)))
  ), [tiposSeleccionados, sedesSeleccionadas])

  return (
    <>
    <div className="main">
    <header>
          <div className="title">
            <a href="">CALENDARIO UACH</a>
          </div>

          <SearchBar placeholder={"Buscar"} data = {events}/>
        </header>
    <div className="main-home">
      <div className="contenedor-filtros">
        <div className="div-filtros">
          <h1 className="title-filtros">Filtros</h1>
          <div className="mostrar-button"><u onClick={() => {mostrarTodos()}}>Mostrar Todos</u></div>
        </div>
        {typeEvents.map((category) => (
          <Boton clase ={category} state = {!tiposSeleccionados.includes(category)} click = {() => setTiposSeleccionados(alternar(tiposSeleccionados, category))} key = {category}/>
          ))}
        {allCampus.map((category) => (
          <Boton clase ={category} state = {!sedesSeleccionadas.includes(category)} click = {() => setSedesSeleccionadas(alternar(sedesSeleccionadas, category))} key = {category}/>
          ))}
        <div className="limpiar-button"><u onClick={() => {limpiarTodos()}}>Limpiar filtros</u></div>
      </div>
      <div className="contenedor-calendario">

        <FullCalendar
          selectable={true}
          eventClick={function (info) {
            setEventTitle(info.event.title)
            setEventStartDate(formatearFecha(info.event.startStr))
            setEventEndDate(formatearFecha(info.event.endStr || info.event.startStr))
            // FullCalendar v7: classNames (arreglo) pasó a className (texto)
            setEventClassName(info.event.className.split(' ')[0])
            setEventDescription(info.event.extendedProps.description)
            setEventSedes(info.event.extendedProps.sede)
            setEventID(info.event.id)
            onOpen()
          }}
          headerToolbar={buildToolbar()}
          validRange={rangoValido}
          initialDate={fechaInicial(rangoValido)}
          aspectRatio={1}
          height={660}
          expandRows={true}
          plugins={[classicThemePlugin, multiMonthPlugin, dayGridPlugin]}
          initialView="multiMonthYear"
          // v6 sumaba el padding de cada mes (2 × 1.2em) a los 350px por defecto al calcular las columnas
          singleMonthMinWidth={388}
          firstDay={1}
          locale={esLocale}

          events={eventsArray}
        />
        {
        isOpen ? (
        <EventModal
          isOpen = {isOpen}
          onClose = {onClose}
          eventTitle = {eventTitle}
          eventStartDate = {eventStartDate}
          eventDescription = {eventDescription}
          eventClassName = {eventClassName}
          eventEndDate = {eventEndDate}
          eventSedes = {eventSedes}
          eventComentarios = {[]}
          eventID = {eventID}
        />) : null
        }
      </div>

    </div>
    </div>
    </>)
}
