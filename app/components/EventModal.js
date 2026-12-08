import {
  Input,
  Button,
  CloseButton,
  Dialog,
  Portal,
} from '@chakra-ui/react'
import {useState, useEffect} from "react"
import { toaster } from "@/app/components/ui/toaster";
import { FaUserCircle } from "react-icons/fa";

function calcFecha(timestamp) {
  const fechaActual = new Date();
  const fechaCometario = new Date(timestamp);
  const diferencia = fechaActual - fechaCometario;

  const segundos = Math.floor(diferencia / 1000);
  const minutos = Math.floor(segundos / 60);
  const horas = Math.floor(minutos / 60);
  const dias = Math.floor(horas / 24);

  if (dias > 7) {
    // Si han pasado más de 7 días, mostrar la fecha normalmente
    const options = { year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' };
    return fechaCometario.toLocaleString(undefined, options);

  } else if (horas >= 24) {
    return `hace ${dias} ${dias === 1 ? 'día' : 'días'}`;

  } else if (minutos >= 60) {
    return `hace ${horas} ${horas === 1 ? 'hora' : 'horas'}`;

  } else {
    return `hace ${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}`;
  }
}
export default function EventModal(props) {

  const { isOpen, onClose, eventTitle, eventStartDate, eventDescription, eventClassName, eventEndDate , eventSedes, eventID} = props;
  const [eventComentarios, setEventComentarios] = useState([]);
  const [usuario, setUsuario] = useState("");
  const [comentario, setComentario] = useState("");
  const [enRespuestaA, setEnRespuestaA] = useState("");
  const[respondiendo,setRespondiendo] = useState("")
  const[respondiendoUsuario, setRespondiendoUsuario] = useState("")

  function handleResponder(x, y){
    setRespondiendo(true)
    setRespondiendoUsuario(x)
    setEnRespuestaA(y)
  }

  function handleDejarDeResponder(){
    setRespondiendo(false)
    setRespondiendoUsuario("")
    setEnRespuestaA("")
  }

  // Carga los comentarios del evento y deja cada respuesta justo debajo de su comentario.
  async function cargarComentarios() {
    try {
      const response = await fetch(`/api/Comentarios?idApp=Calendario&idItem=${eventID}`);
      const data = await response.json();
      if (!Array.isArray(data)) {
        setEventComentarios([]);
        return;
      }
      let aux = []
      for(const i of data){
        if(i.enRespuestaA == null){
          aux.push(i)
          for (const j of data){
            if (j.enRespuestaA === i._id){
              aux.push(j)
            }
          }
        }
      }
      setEventComentarios(aux);
    } catch {
      setEventComentarios([]);
    }
  }
  useEffect(() => {
      cargarComentarios()
    }, [eventID]);


    // Devuelve true si el comentario se guardó.
    const sendRequest = async () => {
      if (usuario.trim().length === 0 || comentario.trim().length === 0) {
        toaster.create({
          title: "Error",
          description: "Debes rellenar Usuario y Comentario",
          type: 'error',
          duration: 5000,
          closable: true,
        })
        return false;
      }
      try {
        const response = await fetch("/api/CrearComentario", {
          method: "POST",
          body: JSON.stringify({
            usuario: usuario.trim(),
            idApp: "Calendario",
            idItem: eventID,
            comentario: comentario.trim(),
            timestamp: Date.now(),
            enRespuestaA: enRespuestaA === "" ? null : enRespuestaA,
          }),
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        toaster.create({
          title: "Comentario Creado",
          type: 'success',
          duration: 3000,
          closable: true,
        })
        return true;
      } catch {
        toaster.create({
          title: "Error",
          description: "No se pudo enviar el comentario, intenta de nuevo",
          type: 'error',
          duration: 5000,
          closable: true,
        })
        return false;
      }
    }

    const handleSubmit = async (e) => {
      e.preventDefault();
      // Espera a que el comentario se guarde antes de recargar la lista,
      // para que aparezca sin tener que cerrar y volver a abrir el evento.
      const enviado = await sendRequest();
      if (!enviado) return;
      await cargarComentarios();

      // Reset form
      setUsuario("");
      setComentario("");
      handleDejarDeResponder();
    };

  // "04/01/2023 - 12/03/2023", una sola fecha si empieza y termina el mismo día,
  // o "por confirmar" si el evento no tiene fecha definida.
  const textoFecha = !eventStartDate
    ? "por confirmar"
    : (eventEndDate && eventEndDate !== eventStartDate ? `${eventStartDate} - ${eventEndDate}` : eventStartDate);

  return(
      <>
      {/* Chakra v3: Modal -> Dialog. size "xl" = ancho máximo 4xl, igual que size "4xl" en v2.
          El header se renderiza como <header> para que siga aplicando el estilo "header" de globals.css. */}
      <Dialog.Root open={isOpen} onOpenChange={(e) => { if (!e.open) onClose() }} size={"xl"} motionPreset="scale">
      <Portal>
      <Dialog.Backdrop bg={"blackAlpha.600"}/>
      <Dialog.Positioner>
      <Dialog.Content fontSize={"md"} lineHeight={"1.5"}>
        <Dialog.Header asChild px={6} py={4}>
          <header>
            <Dialog.Title textStyle={"xl"}>{eventTitle}</Dialog.Title>
          </header>
        </Dialog.Header>
        <Dialog.CloseTrigger asChild top={2} insetEnd={3}>
          <CloseButton color={"white"} size={"md"} _hover={{bg: "blackAlpha.100"}} _icon={{boxSize: 4}}/>
        </Dialog.CloseTrigger>
        <Dialog.Body pb={2}>
        <div className="div-default">
            <div className="fecha">
                <b><h3>Fecha: {textoFecha}</h3></b>
            </div>
        </div>
        <b><h3>Categoría:</h3></b>
          <div className="div-default">
            <div className={eventClassName}>{eventClassName}</div>
            {eventSedes.map((category,index) => (
              <div className={category}key={index}> {category} </div>
            ))}
          </div>
        <b><h3>Descripción:</h3></b>
        <div className="div-default">
            <p>{eventDescription}</p>
        </div>
        <b><h3>Comentarios:</h3></b>
        <div className="div-comentarios">
    
        {eventComentarios.map((x,index) => (
              <div className={x.enRespuestaA === null ? "comentario" : "comentario-respuesta"} key={index}>
                <div className='comentario-header'>
                <div className='userName'>
                  <FaUserCircle className='user-icon' /> 
                  {x.usuario} <p> {calcFecha(x.timestamp)} </p>
                  </div>
                  {x.enRespuestaA=== null ? <Button variant='outline' borderColor={'black'} backgroundColor={'#003554'} color={"white"} fontSize={'md'} fontWeight={'semibold'} lineHeight={'1.2'} borderRadius={'md'}
                    _hover={{backgroundColor: "#166897"}}
                    onClick={() => handleResponder(x.usuario, x._id)}>Responder</Button> : null}
                </div>
                <div className='text-comentario'>{x.comentario}</div>
              </div>
            ))}
        </div>
        <div className='div-comentar'>
            {respondiendo ?
              (<div className='responder-header'>
                <div className='div-responder'> 
                Respondiendo a <b>{respondiendoUsuario}</b> 
                </div>
                <Button variant='outline' borderColor={'black'} backgroundColor={'red.400'} fontSize={'md'} fontWeight={'semibold'} lineHeight={'1.2'} borderRadius={'md'} 
                onClick={() => handleDejarDeResponder()}>Dejar de responder</Button>
                </div>) : null
            } 
            <form onSubmit={handleSubmit} className="form">
                <Input placeholder='Ingrese Usuario' value={usuario} onChange={(e) => setUsuario(e.target.value)} 
                  width= '20%' borderColor={'black'} marginRight={'2%'} paddingX={4} fontSize={'md'} borderRadius={'md'} />
                <Input placeholder='Nuevo Comentario' value={comentario} width= '70%'onChange={(e)=> setComentario(e.target.value)} 
                  borderColor={'black'} marginRight={'2%'} paddingX={4} fontSize={'md'} borderRadius={'md'} />
                <Button type = 'submit' variant='outline' borderColor={'black'} backgroundColor={'gray.300'} fontSize={'md'} fontWeight={'semibold'} lineHeight={'1.2'} borderRadius={'md'}>Enviar</Button>
            </form>
        </div>
        </Dialog.Body>
      </Dialog.Content>
      </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  </>
  )
}