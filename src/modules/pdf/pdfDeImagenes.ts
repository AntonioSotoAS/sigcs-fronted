/**
 * Arma un PDF a partir de páginas en JPEG, sin dependencias externas.
 * Cada página es una imagen a toda la hoja (tamaño en puntos PDF).
 */
export interface PaginaImagen {
  jpeg: Uint8Array
  /** Tamaño de la imagen en píxeles. */
  px: number
  py: number
  /** Tamaño de la hoja en puntos (1/72 pulgada). */
  ancho: number
  alto: number
}

const enc = new TextEncoder()

export function pdfDeImagenes(paginas: PaginaImagen[]): Blob {
  const partes: Uint8Array[] = []
  const offsets: number[] = []
  let pos = 0
  const add = (d: Uint8Array | string) => {
    const b = typeof d === "string" ? enc.encode(d) : d
    partes.push(b)
    pos += b.length
  }
  const obj = (n: number, cuerpo: (string | Uint8Array)[]) => {
    offsets[n] = pos
    add(`${n} 0 obj\n`)
    cuerpo.forEach(add)
    add("\nendobj\n")
  }

  add("%PDF-1.4\n")
  add(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]))

  const kids = paginas.map((_, i) => `${3 + 3 * i} 0 R`).join(" ")
  obj(1, ["<< /Type /Catalog /Pages 2 0 R >>"])
  obj(2, [`<< /Type /Pages /Kids [${kids}] /Count ${paginas.length} >>`])
  paginas.forEach((p, i) => {
    const pg = 3 + 3 * i
    const w = p.ancho.toFixed(2)
    const h = p.alto.toFixed(2)
    obj(pg, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 ${pg + 2} 0 R >> >> /Contents ${pg + 1} 0 R >>`])
    const s = `q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`
    obj(pg + 1, [`<< /Length ${s.length} >>\nstream\n${s}\nendstream`])
    obj(pg + 2, [
      `<< /Type /XObject /Subtype /Image /Width ${p.px} /Height ${p.py} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`,
      p.jpeg,
      "\nendstream",
    ])
  })

  const total = 3 + 3 * paginas.length
  const xref = pos
  let x = `xref\n0 ${total}\n0000000000 65535 f \n`
  for (let k = 1; k < total; k++) x += `${String(offsets[k]).padStart(10, "0")} 00000 n \n`
  add(x)
  add(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`)
  return new Blob(partes as BlobPart[], { type: "application/pdf" })
}

/** Convierte un canvas en una página JPEG del tamaño indicado (en puntos). */
export async function canvasAPagina(canvas: HTMLCanvasElement, ancho: number, alto: number, calidad = 0.85): Promise<PaginaImagen> {
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", calidad))
  if (!blob) throw new Error("No se pudo generar la página")
  return { jpeg: new Uint8Array(await blob.arrayBuffer()), px: canvas.width, py: canvas.height, ancho, alto }
}

/** Descarga un Blob con el nombre indicado. */
export function descargarBlob(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = nombre
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
