import React from "react"
import {Button} from '@chakra-ui/react'


export default function Boton(props) {


    const { clase , state , click} = props;
    let nombre = clase;
    if(state){
        nombre = "NonSelected";
    }
    
    // variant="subtle" equivale al botón gris por defecto de Chakra v2.
    // El color de fondo lo pone la clase de globals.css, que gana a la receta de Chakra v3
    // porque Chakra v3 declara sus estilos dentro de capas CSS (@layer).
    return(
        <Button variant="subtle" margin={2} fontSize="md" lineHeight="1.2" fontWeight="semibold"
            className={nombre} onClick={click}>
            {clase}
        </Button>
    )
  }
