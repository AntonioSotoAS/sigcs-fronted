/**
 * Generador de plantillas oficiales en formato Microsoft Word (.doc)
 * para el Sistema Integrado de Gestión de la Calidad (SIGCS - ISO 9001)
 */

export interface GenerarPlantillaWordParams {
  tipoPilar: 'TI' | 'LOGISTICA' | 'RRHH' | 'GENERAL';
  areaDestinoNombre: string;
  codigoProcedimiento?: string;
  nombreProcedimiento?: string;
  unidadGestionNombre: string;
  areaSolicitanteNombre: string;
  solicitanteNombre: string;
  solicitanteDni?: string;
  solicitanteCorreo?: string;
  solicitanteTelefono?: string;
  asunto?: string;
  descripcion?: string;
  prioridad?: string;
}

export function descargarPlantillaWord(params: GenerarPlantillaWordParams) {
  const {
    tipoPilar,
    areaDestinoNombre,
    codigoProcedimiento = tipoPilar === 'TI'
      ? 'PROC-TI-001'
      : tipoPilar === 'LOGISTICA'
      ? 'PROC-LOG-001'
      : tipoPilar === 'RRHH'
      ? 'PROC-RH-001'
      : 'PROC-SGC-001',
    nombreProcedimiento = tipoPilar === 'TI'
      ? 'Atención de Soporte Técnico e Incidencias TI'
      : tipoPilar === 'LOGISTICA'
      ? 'Atención y Requerimiento de Bienes y Materiales de Oficina'
      : tipoPilar === 'RRHH'
      ? 'Atención de Requerimientos de Talento Humano y Capacitación'
      : 'Atención de Solicitud de Apoyo Institucional',
    unidadGestionNombre,
    areaSolicitanteNombre,
    solicitanteNombre,
    solicitanteDni = '---',
    solicitanteCorreo = '---',
    solicitanteTelefono = '---',
    asunto = '',
    descripcion = '',
    prioridad = 'MEDIA',
  } = params;

  const fechaActual = new Date();
  const fechaStr = fechaActual.toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const anioActual = fechaActual.getFullYear();

  // Configuración específica de cada pilar institucional
  let codigoFormato = 'FMT-SGC-TI-001';
  let tituloFormato = 'FORMATO ÚNICO DE REQUERIMIENTO DE SOPORTE TÉCNICO Y EQUIPOS TI (FUT-TI)';
  let tablaItemsHtml = '';

  if (tipoPilar === 'TI') {
    codigoFormato = 'FMT-SGC-TI-001';
    tituloFormato = 'FORMATO ÚNICO DE REQUERIMIENTO DE SOPORTE TÉCNICO Y EQUIPAMIENTO INFORMÁTICO (FUT-TI)';
    tablaItemsHtml = `
      <tr>
        <th style="width: 8%; text-align: center;">Ítem</th>
        <th style="width: 25%;">Tipo de Atención</th>
        <th style="width: 45%;">Descripción del Soporte o Equipo</th>
        <th style="width: 10%; text-align: center;">Cant.</th>
        <th style="width: 12%;">Prioridad</th>
      </tr>
      <tr>
        <td style="text-align: center;">1</td>
        <td><b>Soporte Técnico / Incidencia</b></td>
        <td>${asunto || 'Revisión y diagnóstico de estación de trabajo en Sala Civil'}</td>
        <td style="text-align: center;">01</td>
        <td style="text-align: center;">${prioridad}</td>
      </tr>
      <tr>
        <td style="text-align: center;">2</td>
        <td>Accesos / Cambio de Clave</td>
        <td>Restablecimiento o creación de credenciales institucionales (SIJ / Correo / VPN)</td>
        <td style="text-align: center;">--</td>
        <td style="text-align: center;">Media</td>
      </tr>
      <tr>
        <td style="text-align: center;">3</td>
        <td>Equipamiento Informático</td>
        <td>Periféricos o accesorios de reemplazo (Mouse, Teclado, Cable de Red, etc.)</td>
        <td style="text-align: center;">--</td>
        <td style="text-align: center;">Media</td>
      </tr>
      <tr>
        <td style="text-align: center;">4</td>
        <td>Software Judicial</td>
        <td>Instalación de firma digital, lector de PDF o configuración de audio para audiencias</td>
        <td style="text-align: center;">--</td>
        <td style="text-align: center;">Media</td>
      </tr>
    `;
  } else if (tipoPilar === 'LOGISTICA') {
    codigoFormato = 'FMT-SGC-LOG-001';
    tituloFormato = 'FORMATO DE PEDIDO Y REQUERIMIENTO DE BIENES Y MATERIALES (PECOSA-LOG)';
    tablaItemsHtml = `
      <tr>
        <th style="width: 8%; text-align: center;">Ítem</th>
        <th style="width: 45%;">Descripción del Bien / Suministro</th>
        <th style="width: 15%; text-align: center;">Unidad Medida</th>
        <th style="width: 12%; text-align: center;">Cantidad</th>
        <th style="width: 20%;">Destino / Uso</th>
      </tr>
      <tr>
        <td style="text-align: center;">1</td>
        <td><b>${asunto || 'Tóner negro para impresora de Sala'}</b></td>
        <td style="text-align: center;">Unidad</td>
        <td style="text-align: center;">02</td>
        <td>Impresión de Resoluciones</td>
      </tr>
      <tr>
        <td style="text-align: center;">2</td>
        <td>Papel bond A4 75g (Cajas / Millares)</td>
        <td style="text-align: center;">Millar</td>
        <td style="text-align: center;">05</td>
        <td>Expedientes y Cédulas</td>
      </tr>
      <tr>
        <td style="text-align: center;">3</td>
        <td>Archivadores de palanca tamaño oficio</td>
        <td style="text-align: center;">Unidad</td>
        <td style="text-align: center;">10</td>
        <td>Archivo Documental de Sala</td>
      </tr>
      <tr>
        <td style="text-align: center;">4</td>
        <td>Material de oficina (Clips, grapas, bolígrafos)</td>
        <td style="text-align: center;">Paquete</td>
        <td style="text-align: center;">01</td>
        <td>Pool de Secretaría</td>
      </tr>
    `;
  } else if (tipoPilar === 'RRHH') {
    codigoFormato = 'FMT-SGC-RH-001';
    tituloFormato = 'FORMATO DE SOLICITUD DE CAPACITACIÓN Y TALENTO HUMANO (FMT-RRHH)';
    tablaItemsHtml = `
      <tr>
        <th style="width: 8%; text-align: center;">Ítem</th>
        <th style="width: 32%;">Modalidad / Tema</th>
        <th style="width: 40%;">Objetivo / Perfil Requerido</th>
        <th style="width: 10%; text-align: center;">Vacantes</th>
        <th style="width: 10%; text-align: center;">Duración</th>
      </tr>
      <tr>
        <td style="text-align: center;">1</td>
        <td><b>${asunto || 'Capacitación en SGC ISO 9001:2015'}</b></td>
        <td>Fortalecimiento de competencias para el personal de Sala Civil</td>
        <td style="text-align: center;">05</td>
        <td style="text-align: center;">20 hrs</td>
      </tr>
      <tr>
        <td style="text-align: center;">2</td>
        <td>Personal de Apoyo Operativo</td>
        <td>Asistente administrativo / judicial para despacho</td>
        <td style="text-align: center;">01</td>
        <td style="text-align: center;">3 meses</td>
      </tr>
      <tr>
        <td style="text-align: center;">3</td>
        <td>Taller de Gestión del Tiempo y Despacho</td>
        <td>Optimización de tiempos procesales y vista de la causa</td>
        <td style="text-align: center;">Todos</td>
        <td style="text-align: center;">10 hrs</td>
      </tr>
    `;
  } else {
    codigoFormato = 'FMT-SGC-GEN-001';
    tituloFormato = 'FORMATO GENERAL DE REQUERIMIENTO Y APOYO INSTITUCIONAL';
    tablaItemsHtml = `
      <tr>
        <th style="width: 10%; text-align: center;">Ítem</th>
        <th style="width: 70%;">Descripción del Requerimiento o Apoyo Solicitado</th>
        <th style="width: 20%; text-align: center;">Cantidad / Alcance</th>
      </tr>
      <tr>
        <td style="text-align: center;">1</td>
        <td>${asunto || 'Requerimiento operativo general'}</td>
        <td style="text-align: center;">1 servicio</td>
      </tr>
    `;
  }

  // HTML compatible con MS Word con estilos integrados
  const wordHtmlContent = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office'
          xmlns:w='urn:schemas-microsoft-com:office:word'
          xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset='utf-8'>
      <title>${tituloFormato}</title>
      <!--[if gte mso 9]>
      <xml>
        <w:WordDocument>
          <w:View>Print</w:View>
          <w:Zoom>100</w:Zoom>
          <w:DoNotOptimizeForBrowser/>
        </w:WordDocument>
      </xml>
      <![endif]-->
      <style>
        @page {
          size: 21.0cm 29.7cm;
          margin: 2.2cm 2.0cm 2.2cm 2.0cm;
          mso-header-margin: 1.2cm;
          mso-footer-margin: 1.2cm;
        }
        body {
          font-family: 'Calibri', 'Arial', sans-serif;
          font-size: 10.5pt;
          line-height: 1.25;
          color: #1a202c;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin: 10px 0;
        }
        th, td {
          border: 1px solid #4a5568;
          padding: 5px 8px;
          font-size: 9.5pt;
          vertical-align: top;
        }
        th {
          background-color: #edf2f7;
          font-weight: bold;
          color: #2d3748;
        }
        .header-table {
          border: 1.5px solid #2b6cb0;
          margin-bottom: 12px;
        }
        .header-table td {
          border: 1px solid #cbd5e0;
        }
        .section-header {
          background-color: #2b6cb0;
          color: white;
          font-weight: bold;
          font-size: 10pt;
          padding: 4px 8px;
          margin-top: 14px;
          margin-bottom: 4px;
          text-transform: uppercase;
        }
        .meta-label {
          font-weight: bold;
          color: #2d3748;
          background-color: #f7fafc;
          width: 25%;
        }
        .firma-box {
          border: 1px solid #a0aec0;
          height: 85px;
          text-align: center;
          vertical-align: bottom;
          padding-bottom: 8px;
          font-size: 9pt;
        }
      </style>
    </head>
    <body>

      <!-- Membrete Institucional y Código SGC ISO 9001 -->
      <table class="header-table">
        <tr>
          <td style="width: 22%; text-align: center; vertical-align: middle;">
            <b style="font-size: 11pt; color: #822727;">PODER JUDICIAL</b><br/>
            <span style="font-size: 8pt; color: #4a5568;">DEL PERÚ</span>
          </td>
          <td style="width: 56%; text-align: center; vertical-align: middle;">
            <b style="font-size: 11pt; color: #1a365d;">SISTEMA INTEGRADO DE GESTIÓN DE LA CALIDAD (SIGCS)</b><br/>
            <span style="font-size: 9.5pt; font-weight: bold; color: #2b6cb0;">${tituloFormato}</span><br/>
            <span style="font-size: 8pt; color: #718096;">Certificación ISO 9001:2015 — Sede Judicial</span>
          </td>
          <td style="width: 22%; font-size: 8pt; text-align: left;">
            <b>Código:</b> ${codigoFormato}<br/>
            <b>Versión:</b> 02<br/>
            <b>Fecha:</b> ${fechaStr}<br/>
            <b>Página:</b> 1 de 1
          </td>
        </tr>
      </table>

      <!-- 1. Datos Generales de la Solicitud -->
      <div class="section-header">1. DATOS GENERALES DEL ÓRGANO SOLICITANTE</div>
      <table>
        <tr>
          <td class="meta-label">Unidad de Gestión:</td>
          <td style="width: 35%;"><b>${unidadGestionNombre || 'Segunda Sala Civil'}</b></td>
          <td class="meta-label">Fecha de Solicitud:</td>
          <td style="width: 25%;">${fechaStr}</td>
        </tr>
        <tr>
          <td class="meta-label">Área Solicitante:</td>
          <td>${areaSolicitanteNombre || 'Segunda Sala Civil'}</td>
          <td class="meta-label">Prioridad:</td>
          <td><b>${prioridad}</b></td>
        </tr>
        <tr>
          <td class="meta-label">Servidor / Solicitante:</td>
          <td><b>${solicitanteNombre}</b></td>
          <td class="meta-label">DNI:</td>
          <td>${solicitanteDni}</td>
        </tr>
        <tr>
          <td class="meta-label">Correo Institucional:</td>
          <td>${solicitanteCorreo}</td>
          <td class="meta-label">Teléfono / Anexo:</td>
          <td>${solicitanteTelefono}</td>
        </tr>
      </table>

      <!-- 2. Área Destino y Procedimiento Institucional -->
      <div class="section-header">2. DESTINO Y PROCEDIMIENTO SGC VINCULADO</div>
      <table>
        <tr>
          <td class="meta-label">Área de Apoyo Destino:</td>
          <td style="width: 40%;"><b>${areaDestinoNombre}</b></td>
          <td class="meta-label">Código Procedimiento:</td>
          <td><b>${codigoProcedimiento}</b></td>
        </tr>
        <tr>
          <td class="meta-label">Nombre del Procedimiento:</td>
          <td colspan="3">${nombreProcedimiento}</td>
        </tr>
        <tr>
          <td class="meta-label">Asunto del Requerimiento:</td>
          <td colspan="3"><b style="color: #2b6cb0;">${asunto || 'Requerimiento de apoyo operativo institucional'}</b></td>
        </tr>
      </table>

      <!-- 3. Detalle de Bienes / Servicios / Equipos -->
      <div class="section-header">3. ESPECIFICACIÓN DETALLADA DEL PEDIDO / SOPORTE</div>
      <table>
        ${tablaItemsHtml}
      </table>

      <!-- 4. Justificación y Sustento Operativo -->
      <div class="section-header">4. JUSTIFICACIÓN Y SUSTENTO DE LA NECESIDAD</div>
      <table>
        <tr>
          <td style="min-height: 60px; padding: 10px; font-size: 9.5pt;">
            ${descripcion ? descripcion.replace(/\n/g, '<br/>') : 'Se requiere la atención del presente requerimiento para garantizar la continuidad operativa del servicio de impartición de justicia, la adecuada atención a los litigantes y el cumplimiento de los estándares de calidad ISO 9001 en la Unidad de Gestión.'}
          </td>
        </tr>
      </table>

      <!-- 5. Firmas y Autorizaciones -->
      <div class="section-header">5. FIRMAS Y AUTORIZACIONES INSTITUCIONALES</div>
      <table style="margin-top: 15px;">
        <tr>
          <td class="firma-box" style="width: 50%;">
            ________________________________________<br/>
            <b>${solicitanteNombre}</b><br/>
            Servidor / Solicitante Responsable<br/>
            ${areaSolicitanteNombre || 'Segunda Sala Civil'}
          </td>
          <td class="firma-box" style="width: 50%;">
            ________________________________________<br/>
            <b>V°B° Jefatura / Presidencia de Sala</b><br/>
            Autorización de Requerimiento<br/>
            Corte Superior de Justicia
          </td>
        </tr>
      </table>

      <div style="margin-top: 15px; font-size: 8pt; color: #718096; text-align: center; border-top: 1px dashed #cbd5e0; padding-top: 5px;">
        * Una vez llenado y firmado el presente formato, debe adjuntarse en el sistema SIGCS (sección 3) para dar inicio formal al flujo de atención en la bandeja del área destino.
      </div>

    </body>
    </html>
  `;

  // Crear Blob y disparar descarga nativa del navegador
  const blob = new Blob(['\ufeff', wordHtmlContent], {
    type: 'application/msword;charset=utf-8',
  });

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const safeArea = (areaDestinoNombre || 'Apoyo').replace(/[^a-zA-Z0-9]/g, '_');
  const safeCodigo = codigoProcedimiento.replace(/[^a-zA-Z0-9]/g, '_');
  anchor.href = url;
  anchor.download = `Formato_${safeCodigo}_${safeArea}_${anioActual}.doc`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

