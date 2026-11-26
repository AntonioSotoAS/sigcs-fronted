/**
 * Congela la hoja A4 tal como se ve en pantalla en un HTML autónomo
 * (estilos e imágenes incluidos). El puente local lo convierte a PDF con
 * Edge headless para la primera firma.
 */

async function aDataUrl(src: string): Promise<string> {
  const r = await fetch(src, { cache: "force-cache" })
  if (!r.ok) throw new Error(`No se pudo leer ${src}`)
  const blob = await r.blob()
  return new Promise((resolve, reject) => {
    const fr = new FileReader()
    fr.onload = () => resolve(String(fr.result))
    fr.onerror = () => reject(fr.error)
    fr.readAsDataURL(blob)
  })
}

function estilosDeLaPagina(): string {
  let css = ""
  for (const hoja of Array.from(document.styleSheets)) {
    try {
      for (const regla of Array.from(hoja.cssRules)) css += `${regla.cssText}\n`
    } catch {
      /* hojas de otro origen: se omiten */
    }
  }
  return css
}

/** Busca la hoja A4 dentro de un contenedor. */
export function encontrarHoja(contenedor: HTMLElement | null): HTMLElement | null {
  return contenedor?.querySelector<HTMLElement>(".hoja-a4") ?? null
}

export async function generarHojaHtml(hoja: HTMLElement): Promise<string> {
  const orientacion = hoja.dataset.orientacion === "horizontal" ? "landscape" : "portrait"
  const clon = hoja.cloneNode(true) as HTMLElement

  await Promise.all(
    Array.from(clon.querySelectorAll("img")).map(async (img) => {
      const src = img.getAttribute("src")
      if (!src || src.startsWith("data:")) return
      try {
        img.setAttribute("src", await aDataUrl(new URL(src, window.location.href).href))
      } catch {
        /* si no se puede incrustar, queda la URL */
      }
    }),
  )

  const css = estilosDeLaPagina()
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Documento SIGCS</title>
<style>${css}</style>
<style>
  @page { size: A4 ${orientacion}; margin: 0; }
  html, body { margin: 0; padding: 0; background: #fff; }
  .hoja-a4 { margin: 0 !important; box-shadow: none !important; page: auto !important; }
</style>
</head>
<body>${clon.outerHTML}</body>
</html>`
}
