// FullCalendar v7 ya no inyecta su CSS: se importa antes de globals.css para que
// las clases de colores de los eventos (.Académico, .Social, etc.) sigan ganando, como en v6
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/classic/theme.css";
import "@fullcalendar/react/themes/classic/palette.css";
import "./globals.css";

import { Providers } from "@/app/providers/provider"
import { League_Spartan } from "next/font/google"

const lspartan = League_Spartan({
  subsets:['latin']
})


export const metadata = {
  title: "Calendario Académico",
  description: "Calendario académico para la UACh",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body className={lspartan.className}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
