// FullCalendar v7 ya no inyecta su CSS: se importa antes de globals.css para que
// las reglas propias (colores, tipografía, bordes) sigan ganando
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/classic/theme.css";
import "@fullcalendar/react/themes/classic/palette.css";
import "./globals.css";

import { Providers } from "@/app/providers/provider"
import { Atkinson_Hyperlegible_Next, Atkinson_Hyperlegible_Mono } from "next/font/google"

// Atkinson Hyperlegible fue diseñada para que los caracteres no se confundan (I, l y 1),
// y su versión Mono alinea las cifras de las fechas
const texto = Atkinson_Hyperlegible_Next({
  subsets: ['latin'],
  weight: ['400', '500', '700', '800'],
  variable: '--fuente-texto',
  display: 'swap',
})

const numeros = Atkinson_Hyperlegible_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--fuente-numeros',
  display: 'swap',
})

export const metadata = {
  title: "Calendario Académico UACh 2026",
  description: "Plazos del calendario académico de pregrado 2026 de la Universidad Austral de Chile: matrícula, becas, FUAS, inscripción de asignaturas y evaluaciones.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={`${texto.variable} ${numeros.variable}`}>
      <body>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
