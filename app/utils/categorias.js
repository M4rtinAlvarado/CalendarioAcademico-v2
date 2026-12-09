// Los colores de cada categoría viven en globals.css (clases cat-*). Aquí solo se calcula el nombre de la clase.
// Una categoría nunca se distingue solo por color: siempre va con su nombre escrito.

export function claseCategoria(nombre) {
  const base = String(nombre || "otros")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
  return `cat-${base}`
}
