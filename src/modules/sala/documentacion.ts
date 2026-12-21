/**
 * Documentación de la Segunda Sala Civil que se muestra en Inicio.
 * Para agregar un documento: copia el PDF en public/segunda-sala/<seccion>/
 * y agrega una entrada aquí. El orden de este arreglo es el orden del menú.
 */
export interface DocSala {
  id: string
  titulo: string
  descripcion?: string
  /** PDF servido desde /public */
  pdf?: string
  /** Página interna (sin PDF) */
  tipo?: "presentacion" | "panel" | "video"
  /** Video servido desde /public (tipo "video") */
  video?: string
  /** Imagen de portada del video */
  portada?: string
  /** Duración que se muestra, p. ej. "4:35" */
  duracion?: string
}

export interface SeccionSala {
  id: string
  titulo: string
  documentos: DocSala[]
}

export const DOCUMENTACION_SALA: SeccionSala[] = [
  {
    id: "inicio",
    titulo: "Inicio",
    documentos: [
      { id: "presentacion", titulo: "Presentación", tipo: "presentacion" },
      {
        id: "video-tutorial",
        titulo: "Video tutorial",
        tipo: "video",
        descripcion: "Aprende a usar el SIGCS: cómo ingresar, registrar un requerimiento y atenderlo paso a paso.",
        video: "/tutorial/video-tutorial-sigcs.mp4",
        portada: "/tutorial/video-tutorial-portada.jpg",
        duracion: "4:35",
      },
    ],
  },
  {
    id: "contexto",
    titulo: "Contexto de la organización",
    documentos: [
      {
        id: "diseno-sgc",
        titulo: "Diseño del SGC",
        descripcion: "Diseño del sistema de gestión de la calidad bajo la norma ISO 9001:2015: alcance y sedes de la CSJ del Santa.",
        pdf: "/segunda-sala/contexto/diseno-del-sgc.pdf",
      },
      {
        id: "matriz-foda",
        titulo: "Matriz FODA",
        descripcion: "Fortalezas, oportunidades, debilidades y amenazas de la organización — CSJ del Santa.",
        pdf: "/segunda-sala/contexto/matriz-foda.pdf",
      },
    ],
  },
  {
    id: "partes-interesadas",
    titulo: "Partes interesadas",
    documentos: [
      {
        id: "lista-partes-interesadas",
        titulo: "Lista de partes interesadas",
        descripcion: "Matriz de partes interesadas del SGC — CSJ del Santa.",
        pdf: "/segunda-sala/partes-interesadas/lista-partes-interesadas.pdf",
      },
    ],
  },
  {
    id: "manual-calidad",
    titulo: "Manual de calidad",
    documentos: [
      {
        id: "manual-gestion-calidad",
        titulo: "MA-01 · Manual de gestión de la calidad",
        descripcion: "Manual del Sistema de Gestión de la Calidad de la Corte Superior de Justicia del Santa — versión 01.",
        pdf: "/segunda-sala/manual-calidad/manual-gestion-calidad-v01.pdf",
      },
    ],
  },
  {
    id: "mapa-procesos",
    titulo: "Mapa de procesos",
    documentos: [
      {
        id: "mapa-de-procesos",
        titulo: "Mapa de procesos",
        descripcion: "Procesos estratégicos, misionales y de apoyo del SGC y cómo se relacionan.",
        pdf: "/segunda-sala/mapa-procesos/mapa-de-procesos.pdf",
      },
    ],
  },
  {
    id: "politica-calidad",
    titulo: "Política de calidad",
    documentos: [
      {
        id: "politica-de-calidad",
        titulo: "Política de calidad",
        descripcion: "Compromiso de la organización con la calidad del servicio y la mejora continua.",
        pdf: "/segunda-sala/politica-calidad/politica-de-calidad.pdf",
      },
    ],
  },
  {
    id: "riesgos",
    titulo: "Riesgos y oportunidades",
    documentos: [
      {
        id: "riesgos-sig",
        titulo: "SIG y Alta Dirección",
        descripcion: "Matriz de riesgos y oportunidades — SIG y Alta Dirección.",
        pdf: "/segunda-sala/riesgos/sig-alta-direccion.pdf",
      },
      {
        id: "riesgos-gestion",
        titulo: "Gestión",
        descripcion: "Matriz de riesgos y oportunidades — Gestión.",
        pdf: "/segunda-sala/riesgos/gestion.pdf",
      },
      {
        id: "riesgos-operativo",
        titulo: "Operativo",
        descripcion: "Matriz de riesgos y oportunidades — Operativo.",
        pdf: "/segunda-sala/riesgos/operativo.pdf",
      },
      {
        id: "riesgos-logistica",
        titulo: "Logística",
        descripcion: "Matriz de riesgos y oportunidades — Logística.",
        pdf: "/segunda-sala/riesgos/logistica.pdf",
      },
      {
        id: "riesgos-rrhh",
        titulo: "Recursos Humanos",
        descripcion: "Matriz de riesgos y oportunidades — Recursos Humanos.",
        pdf: "/segunda-sala/riesgos/recursos-humanos.pdf",
      },
      {
        id: "riesgos-formato",
        titulo: "Formato P-SGC-10-F01",
        descripcion: "Formato en blanco de la matriz de riesgos y oportunidades (P-SGC-10-F01).",
        pdf: "/segunda-sala/riesgos/formato-p-sgc-10-f01.pdf",
      },
    ],
  },
  {
    id: "objetivos",
    titulo: "Objetivos de calidad",
    documentos: [
      {
        id: "plan-objetivos-gestion",
        titulo: "PC-01 · Plan de calidad de objetivos de gestión",
        descripcion: "Objetivos de calidad, metas, indicadores y responsables de las dependencias del SGC.",
        pdf: "/segunda-sala/objetivos/plan-objetivos-gestion-v02.pdf",
      },
      {
        id: "plan-calidad-procesos-servicios",
        titulo: "PC-02 · Plan de calidad de procesos y servicios",
        descripcion: "Plan de calidad de los procesos y servicios de las dependencias que integran el SGC.",
        pdf: "/segunda-sala/objetivos/plan-calidad-procesos-servicios.pdf",
      },
    ],
  },
  {
    id: "recursos-ti",
    titulo: "Recursos (TI)",
    documentos: [
      {
        id: "p-sis-01",
        titulo: "P-SIS-01 · Atención de requerimientos informáticos",
        descripcion: "Procedimiento para atender los requerimientos informáticos: equipos, suministros, servicios y cuentas de acceso.",
        pdf: "/segunda-sala/recursos-ti/p-sis-01.pdf",
      },
      {
        id: "p-sis-02",
        titulo: "P-SIS-02 · Mantenimiento de equipos informáticos",
        descripcion: "Procedimiento de mantenimiento preventivo y correctivo de los equipos informáticos.",
        pdf: "/segunda-sala/recursos-ti/p-sis-02.pdf",
      },
      {
        id: "p-sis-03",
        titulo: "P-SIS-03 · Gestión y respaldo de base de datos",
        descripcion: "Procedimiento para programar, ejecutar, verificar y restaurar los respaldos de las bases de datos.",
        pdf: "/segunda-sala/recursos-ti/p-sis-03.pdf",
      },
      {
        id: "p-sis-04",
        titulo: "P-SIS-04 · Requerimiento y asignación de equipos informáticos",
        descripcion: "Procedimiento para requerir, evaluar, asignar, reemplazar o reasignar equipos informáticos.",
        pdf: "/segunda-sala/recursos-ti/p-sis-04.pdf",
      },
      {
        id: "ti-matriz-riesgos",
        titulo: "Matriz de riesgos y oportunidades · Informática",
        descripcion: "Riesgos y oportunidades del área de Tecnología de la Información (formato P-SGC-10-F01).",
        pdf: "/segunda-sala/recursos-ti/matriz-riesgos-informatica.pdf",
      },
      {
        id: "ti-matriz-foda",
        titulo: "Matriz FODA · Informática",
        descripcion: "Fortalezas, oportunidades, debilidades y amenazas del área de Informática, con sus estrategias.",
        pdf: "/segunda-sala/recursos-ti/matriz-foda-informatica.pdf",
      },
    ],
  },
  {
    id: "competencia",
    titulo: "Competencia y toma de conciencia",
    documentos: [
      {
        id: "procedimiento-seleccion",
        titulo: "P-RRH-01 · Selección y contratación de personal",
        descripcion: "Selección y contratación de personal (D.L. 728 y D.L. 1057-CAS) según la competencia requerida para cada puesto.",
        pdf: "/segunda-sala/competencia/procedimiento-seleccion.pdf",
      },
      {
        id: "procedimiento-induccion-capacitacion",
        titulo: "P-RRH-02 · Inducción y capacitación del personal",
        descripcion: "Inducción del personal nuevo y capacitación para mantener la competencia y la toma de conciencia.",
        pdf: "/segunda-sala/competencia/procedimiento-induccion-capacitacion.pdf",
      },
      {
        id: "rrhh-plan-capacitacion-2026",
        titulo: "Plan de capacitación 2026",
        descripcion: "Plan de capacitación del personal para el Sistema de Gestión de la Calidad 2026.",
        pdf: "/segunda-sala/competencia/plan-capacitacion-2026.pdf",
      },
      {
        id: "rrhh-indicadores",
        titulo: "Seguimiento de indicadores · Recursos Humanos",
        descripcion: "Indicadores del SGC con su fórmula, fuente, responsable, frecuencia, metas y cumplimiento mensual.",
        pdf: "/segunda-sala/competencia/indicadores-rrhh.pdf",
      },
      {
        id: "rrhh-matriz-riesgos",
        titulo: "Matriz de riesgos y oportunidades · Recursos Humanos",
        descripcion: "Riesgos y oportunidades de la Oficina de Recursos Humanos (formato P-SGC-10-F01).",
        pdf: "/segunda-sala/competencia/matriz-riesgos-rrhh.pdf",
      },
      {
        id: "rrhh-matriz-foda",
        titulo: "Matriz FODA · Recursos Humanos",
        descripcion: "Fortalezas, oportunidades, debilidades y amenazas de la Oficina de Recursos Humanos.",
        pdf: "/segunda-sala/competencia/matriz-foda-rrhh.pdf",
      },
    ],
  },
  {
    id: "control-documentos",
    titulo: "Control de documentos",
    documentos: [
      {
        id: "instructivo-elaboracion-documentos",
        titulo: "Instructivo de elaboración de documentos",
        descripcion: "Cómo elaborar, codificar y dar formato a los documentos del SGC.",
        pdf: "/segunda-sala/control-documentos/instructivo-elaboracion-documentos.pdf",
      },
      {
        id: "control-de-documentos",
        titulo: "Procedimiento de control de documentos",
        descripcion: "Elaboración, revisión, aprobación, distribución y actualización de los documentos del SGC.",
        pdf: "/segunda-sala/control-documentos/control-de-documentos.pdf",
      },
      {
        id: "control-de-registros",
        titulo: "Procedimiento de control de registros",
        descripcion: "Identificación, almacenamiento, protección, conservación y disposición de los registros.",
        pdf: "/segunda-sala/control-documentos/control-de-registros.pdf",
      },
      {
        id: "lista-maestra-documentos",
        titulo: "Lista maestra de documentos",
        descripcion: "Relación de los documentos vigentes del SGC con su código, versión y responsable (formato P-SGC-01-F04).",
        pdf: "/segunda-sala/control-documentos/lista-maestra-documentos.pdf",
      },
    ],
  },
  {
    id: "control-operacional",
    titulo: "Control operacional",
    documentos: [
      {
        id: "p-2sc-01",
        titulo: "P-2SC-01 · Concentración de actos procesales, evaluación y resolución de expedientes en apelación",
        descripcion: "Procedimiento de concentración de actos procesales, evaluación y resolución de los expedientes elevados en apelación.",
        pdf: "/segunda-sala/control-operacional/p-2sc-01.pdf",
      },
      {
        id: "p-2sc-02",
        titulo: "P-2SC-02 · Notificación y remisión de documentos",
        descripcion: "Procedimiento de notificación y remisión de documentos de la Sala.",
        pdf: "/segunda-sala/control-operacional/p-2sc-02.pdf",
      },
      {
        id: "p-2sc-03",
        titulo: "P-2SC-03 · Atención de escritos y oficios",
        descripcion: "Procedimiento para la atención de escritos y oficios.",
        pdf: "/segunda-sala/control-operacional/p-2sc-03.pdf",
      },
      {
        id: "p-2sc-04",
        titulo: "P-2SC-04 · Vista de la causa",
        descripcion: "Procedimiento de vista de la causa de los expedientes elevados en apelación.",
        pdf: "/segunda-sala/control-operacional/p-2sc-04.pdf",
      },
      {
        id: "operativo-matriz-riesgos",
        titulo: "Matriz de riesgos y oportunidades · Segunda Sala Civil",
        descripcion: "Riesgos y oportunidades del proceso operativo de la Segunda Sala Civil (formato P-SGC-10-F01).",
        pdf: "/segunda-sala/control-operacional/matriz-riesgos-operativo.pdf",
      },
      {
        id: "operativo-matriz-foda",
        titulo: "Matriz FODA · Módulo Corporativo Civil",
        descripcion: "Fortalezas, oportunidades, debilidades y amenazas de la Administración del Módulo Corporativo Civil.",
        pdf: "/segunda-sala/control-operacional/matriz-foda-modulo-civil.pdf",
      },
    ],
  },
  {
    id: "requisitos",
    titulo: "Requisitos (quejas)",
    documentos: [
      {
        id: "atencion-de-quejas",
        titulo: "Procedimiento de atención de quejas",
        descripcion: "Recepción, registro, atención y respuesta de las quejas de los usuarios.",
        pdf: "/segunda-sala/requisitos/atencion-de-quejas.pdf",
      },
    ],
  },
  {
    id: "productos-externos",
    titulo: "Productos suministrados externamente (Logística)",
    documentos: [
      {
        id: "p-com-01",
        titulo: "P-COM-01 · Validación y revalidación de proveedores",
        descripcion: "Procedimiento de la Oficina de Logística para validar y revalidar a los proveedores.",
        pdf: "/segunda-sala/productos-externos/p-com-01.pdf",
      },
      {
        id: "p-com-02",
        titulo: "P-COM-02 · Procedimiento de compras",
        descripcion: "Procedimiento de compras en las dependencias que integran el SGC de la CSJ del Santa.",
        pdf: "/segunda-sala/productos-externos/p-com-02.pdf",
      },
      {
        id: "logistica-indicadores",
        titulo: "Seguimiento de indicadores · Logística",
        descripcion: "Indicadores del SGC de Logística: fórmula, fuente, responsable, metas y cumplimiento mensual.",
        pdf: "/segunda-sala/productos-externos/indicadores-logistica.pdf",
      },
      {
        id: "logistica-matriz-riesgos",
        titulo: "Matriz de riesgos y oportunidades · Logística",
        descripcion: "Riesgos y oportunidades de Logística, Patrimonio, Almacén y Transporte (formato P-SGC-10-F01).",
        pdf: "/segunda-sala/productos-externos/matriz-riesgos-logistica.pdf",
      },
      {
        id: "logistica-matriz-foda",
        titulo: "Matriz FODA · Logística",
        descripcion: "Fortalezas, oportunidades, debilidades y amenazas de la Oficina de Logística.",
        pdf: "/segunda-sala/productos-externos/matriz-foda-logistica.pdf",
      },
    ],
  },
  {
    id: "servicio-no-conforme",
    titulo: "Servicio no conforme",
    documentos: [
      {
        id: "procedimiento-servicio-no-conforme",
        titulo: "Procedimiento de control del producto / servicio no conforme",
        descripcion: "Identificación, registro y tratamiento de los servicios no conformes.",
        pdf: "/segunda-sala/servicio-no-conforme/procedimiento-servicio-no-conforme.pdf",
      },
      {
        id: "formato-servicio-no-conforme",
        titulo: "Formato de servicio no conforme",
        descripcion: "Formato para registrar un servicio no conforme.",
        pdf: "/segunda-sala/servicio-no-conforme/formato-servicio-no-conforme.pdf",
      },
    ],
  },
  {
    id: "seguimiento-medicion",
    titulo: "Seguimiento y medición",
    documentos: [
      {
        id: "medicion-analisis-mejora",
        titulo: "P-SGC-07 · Medición, análisis y mejora",
        descripcion: "Cómo se hace el seguimiento, la medición, el análisis y la mejora del SGC.",
        pdf: "/segunda-sala/seguimiento-medicion/medicion-analisis-mejora.pdf",
      },
      {
        id: "indicadores-sgc",
        titulo: "P-SGC-07-F05 · Seguimiento de indicadores del SGC",
        descripcion: "Formato de seguimiento de los indicadores del SGC por proceso, con su meta, colorimetría y resultados mensuales.",
        pdf: "/segunda-sala/seguimiento-medicion/indicadores-sgc.pdf",
      },
    ],
  },
  {
    id: "auditoria",
    titulo: "Auditoría interna",
    documentos: [
      {
        id: "procedimiento-auditorias",
        titulo: "Procedimiento de auditorías",
        descripcion: "Planificación, ejecución e informe de las auditorías internas del SGC.",
        pdf: "/segunda-sala/auditoria/procedimiento-auditorias.pdf",
      },
      {
        id: "programa-anual-auditorias",
        titulo: "Programa anual de auditorías internas",
        descripcion: "Auditorías internas programadas para el año.",
        pdf: "/segunda-sala/auditoria/programa-anual-auditorias.pdf",
      },
      {
        id: "plan-auditoria",
        titulo: "Plan de auditoría",
        descripcion: "Alcance, criterios, equipo auditor y agenda de la auditoría.",
        pdf: "/segunda-sala/auditoria/plan-auditoria.pdf",
      },
      {
        id: "lista-verificacion",
        titulo: "Lista de verificación",
        descripcion: "Preguntas y criterios que se revisan durante la auditoría.",
        pdf: "/segunda-sala/auditoria/lista-verificacion.pdf",
      },
      {
        id: "informe-auditoria-interna",
        titulo: "Informe de auditoría interna",
        descripcion: "Resultados, hallazgos y conclusiones de la auditoría interna.",
        pdf: "/segunda-sala/auditoria/informe-auditoria-interna.pdf",
      },
      {
        id: "acta-reunion",
        titulo: "Acta de reunión",
        descripcion: "Registro de las reuniones de apertura y cierre de la auditoría.",
        pdf: "/segunda-sala/auditoria/acta-reunion.pdf",
      },
    ],
  },
  {
    id: "no-conformidades",
    titulo: "No conformidades y acción correctiva",
    documentos: [
      {
        id: "procedimiento-acciones-correctivas",
        titulo: "Procedimiento de acciones correctivas",
        descripcion: "Cómo se analizan las no conformidades y se definen y verifican las acciones correctivas.",
        pdf: "/segunda-sala/no-conformidades/procedimiento-acciones-correctivas.pdf",
      },
      {
        id: "formato-solicitud-accion-correctiva",
        titulo: "Formato de solicitud de acción correctiva",
        descripcion: "Formato para solicitar una acción correctiva ante una no conformidad.",
        pdf: "/segunda-sala/no-conformidades/formato-solicitud-accion-correctiva.pdf",
      },
      {
        id: "formato-relacion-acciones-correctivas",
        titulo: "Formato de relación de solicitudes de acciones correctivas",
        descripcion: "Registro y seguimiento de las solicitudes de acción correctiva.",
        pdf: "/segunda-sala/no-conformidades/formato-relacion-acciones-correctivas.pdf",
      },
    ],
  },
  {
    id: "comunicacion",
    titulo: "Matriz de comunicación del SGC",
    documentos: [
      {
        id: "procedimiento-comunicacion",
        titulo: "Procedimiento de gestión de la comunicación (P-SGC-08)",
        descripcion: "Qué se comunica, cuándo, a quién, cómo y quién comunica en el SGC.",
        pdf: "/segunda-sala/comunicacion/procedimiento-comunicacion.pdf",
      },
    ],
  },
]

export const DOC_INICIAL = "presentacion"
