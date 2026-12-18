import type { Usuario } from "./types"

/** Dirección del sistema que se entrega a los usuarios. */
/** Dirección del sistema: la de VITE_APP_URL o la página desde donde se abrió. */
export const URL_SISTEMA = (import.meta.env.VITE_APP_URL?.trim() || (typeof window !== "undefined" ? window.location.origin : "http://172.17.78.59:5173")).replace(/\/*$/, "/")
/** En una IP interna el sistema solo abre dentro de la red del PJ. */
const SOLO_RED_PJ = /^https?:\/\/(localhost|127\.|10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/.test(URL_SISTEMA)

const esc = (t: string | null | undefined) =>
  String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)

function pagina(u: Usuario, logo: string) {
  const nombre = [u.nombres, u.apellidoPaterno, u.apellidoMaterno].filter(Boolean).join(" ")
  const detalle = [u.cargo, u.area?.nombre].filter(Boolean).join(" · ")
  return `
  <section class="hoja">
    <header class="banda">
      <img src="${logo}" alt="Poder Judicial del Perú" />
      <div>
        <p class="sup">Corte Superior de Justicia del Santa</p>
        <h1>SIGCS · Sistema de Gestión de Calidad</h1>
      </div>
    </header>

    <div class="cuerpo">
      <p class="etiqueta">Cartilla de acceso</p>
      <h2>Hola, ${esc(nombre)}</h2>
      ${detalle ? `<p class="detalle">${esc(detalle)}</p>` : ""}
      <p class="intro">Ya tienes una cuenta en el Sistema de Gestión de Calidad. Estos son tus datos para ingresar:</p>

      <div class="datos">
        <div class="dato">
          <span class="n">1</span>
          <div>
            <p class="k">Abre esta dirección en tu navegador (Chrome, Edge o Firefox)</p>
            <p class="v url">${esc(URL_SISTEMA)}</p>
          </div>
        </div>
        <div class="dato">
          <span class="n">2</span>
          <div>
            <p class="k">Tu usuario</p>
            <p class="v">${esc(u.username)}</p>
          </div>
        </div>
        <div class="dato">
          <span class="n">3</span>
          <div>
            <p class="k">Tu contraseña inicial</p>
            <p class="v">Tu número de DNI${u.dni ? ` <span class="pista">(${esc(u.dni.slice(0, 2))}••••••)</span>` : ""}</p>
            <p class="nota">Al ingresar por primera vez, el sistema te pedirá cambiarla por una nueva.</p>
          </div>
        </div>
      </div>

      <div class="aviso">
        ${SOLO_RED_PJ
          ? `<strong>Importante:</strong> el sistema solo funciona dentro de la red del Poder Judicial.
        Ingresa desde una computadora de tu oficina o conectada a la red institucional; desde tu casa o con datos móviles no abrirá.`
          : `<strong>Importante:</strong> ingresa escribiendo la dirección tal cual en tu navegador (Chrome o Edge).
        No compartas tu usuario ni tu contraseña.`}
      </div>

      <div class="consejos">
        <p><b>¿Olvidaste tu contraseña?</b> Pide al área de Informática que la restablezca; volverá a ser tu DNI.</p>
        <p><b>No compartas</b> tu usuario ni tu contraseña: todo lo que registres y firmes queda a tu nombre.</p>
      </div>
    </div>

    <footer>Sistema de Gestión de la Calidad · Segunda Sala Civil — Documento personal e intransferible</footer>
  </section>`
}

/** Abre las cartillas en una ventana lista para imprimir o «Guardar como PDF». */
export function abrirCartillas(usuarios: Usuario[]) {
  if (!usuarios.length) return false
  const w = window.open("", "_blank")
  if (!w) return false
  const logo = `${window.location.origin}/formatos/logo-pj.png`
  const titulo = usuarios.length === 1 ? `Cartilla de acceso - ${usuarios[0].username}` : `Cartillas de acceso (${usuarios.length})`
  w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(titulo)}</title>
<style>
  @page { size: A5 landscape; margin: 0 }
  * { box-sizing: border-box; margin: 0; padding: 0 }
  body { font-family: "Segoe UI", Inter, Arial, sans-serif; color: #1f2430; background: #e9ebf0 }
  .hoja { width: 210mm; height: 148mm; margin: 8mm auto; background: #fff; display: flex; flex-direction: column;
          box-shadow: 0 4px 18px rgba(0,0,0,.12); page-break-after: always; overflow: hidden; border-radius: 4mm }
  .banda { display: flex; align-items: center; gap: 6mm; padding: 5mm 9mm; color: #fff;
           background: linear-gradient(120deg, #7a0d0d 0%, #a71100 55%, #c0392b 100%) }
  .banda img { height: 12mm; background: #fff; border-radius: 2mm; padding: 1.2mm 2mm }
  .sup { font-size: 8.5pt; letter-spacing: .14em; text-transform: uppercase; opacity: .85 }
  h1 { font-size: 15pt; font-weight: 700; margin-top: .6mm }
  .cuerpo { flex: 1; padding: 6mm 9mm 3mm }
  .etiqueta { display: inline-block; font-size: 7.5pt; font-weight: 700; letter-spacing: .12em; text-transform: uppercase;
              color: #a71100; background: #fdf1ef; border: .3mm solid #f2c9c2; border-radius: 10mm; padding: .8mm 3mm }
  h2 { font-size: 17pt; margin-top: 2.5mm }
  .detalle { font-size: 9pt; color: #5b6272; margin-top: .6mm }
  .intro { font-size: 9.5pt; color: #3a4150; margin-top: 2.5mm }
  .datos { display: grid; gap: 2.2mm; margin-top: 3mm }
  .dato { display: flex; gap: 3.5mm; align-items: flex-start; border: .3mm solid #e3e6ec; border-left: 1.4mm solid #a71100;
          border-radius: 2.5mm; padding: 2.2mm 3.5mm; background: #fafbfc }
  .n { flex: none; width: 6.5mm; height: 6.5mm; border-radius: 50%; background: #a71100; color: #fff; font-weight: 700;
       font-size: 9pt; display: grid; place-items: center; margin-top: .5mm }
  .k { font-size: 8pt; color: #5b6272 }
  .v { font-size: 13pt; font-weight: 700; color: #111 }
  .v.url { font-family: Consolas, "Courier New", monospace; color: #a71100 }
  .pista { font-size: 9pt; font-weight: 400; color: #8a90a0 }
  .nota { font-size: 7.8pt; color: #5b6272; margin-top: .4mm }
  .aviso { margin-top: 3mm; font-size: 8.6pt; background: #fff7e6; border: .3mm solid #f1d28a; color: #6b4a00;
           border-radius: 2.5mm; padding: 2.2mm 3.5mm }
  .consejos { margin-top: 2mm; font-size: 7.8pt; color: #5b6272; display: grid; gap: .6mm }
  footer { font-size: 7pt; color: #8a90a0; text-align: center; padding: 2mm 9mm 3mm; border-top: .3mm solid #eef0f3 }
  .barra { position: sticky; top: 0; display: flex; justify-content: center; gap: 10px; padding: 10px; background: #1f2430; color: #fff; font-size: 13px }
  .barra button { background: #a71100; color: #fff; border: 0; border-radius: 8px; padding: 8px 16px; font-weight: 600; cursor: pointer }
  @media print { body { background: #fff } .barra { display: none } .hoja { margin: 0; box-shadow: none; border-radius: 0 } }
</style></head><body>
<div class="barra">Elige «Guardar como PDF» como impresora para obtener el archivo. <button onclick="window.print()">Guardar / imprimir</button></div>
${usuarios.map((u) => pagina(u, logo)).join("")}
<script>window.addEventListener("load", function () { setTimeout(function () { window.print() }, 400) })</script>
</body></html>`)
  w.document.close()
  return true
}
