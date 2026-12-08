"use client";

// Creamos un componente que nos permita usar los providers de Chakra UI
// Hace de "envoltorio" de todo el contenido de nuestra aplicación
// Por las características de uso, debe ser manejado como "use client"

import { ChakraProvider, defaultSystem } from "@chakra-ui/react";
import { Toaster } from "@/app/components/ui/toaster";

export function Providers({ children }) {
  return (
    <ChakraProvider value={defaultSystem}>
      {children}
      <Toaster />
    </ChakraProvider>
  );
}
