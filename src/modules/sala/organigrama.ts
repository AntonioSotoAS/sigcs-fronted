/**
 * Organigrama por unidad de gestión. Por ahora solo la Segunda Sala Civil (UG-SALA-02).
 * Para cambiarlo, edita los nombres y cargos aquí.
 */
export interface NodoOrganigrama {
  id: string
  cargo: string
  personas: string[]
  /** Unidades que dependen de esta (se dibujan debajo) */
  hijos?: NodoOrganigrama[]
  /** Unidad de staff o asesoría (se dibuja al lado, con línea horizontal) */
  staff?: NodoOrganigrama
  /** Resalta la unidad (ej. la propia Sala) */
  destacado?: boolean
}

export const ORGANIGRAMAS: Record<string, { titulo: string; raiz: NodoOrganigrama }> = {
  "UG-SALA-02": {
    titulo: "Gestión de Calidad · Segunda Sala Civil",
    raiz: {
      id: "presidencia",
      cargo: "Presidencia de la CSJ del Santa",
      personas: ["Samuel Sánchez Melgarejo"],
      staff: { id: "sgc", cargo: "Coordinación del SGC", personas: ["Alem Lecca Tapia"] },
      hijos: [
        {
          id: "gad",
          cargo: "Gerencia de Administración Distrital",
          personas: ["Doris Julissa Cisneros García"],
          hijos: [
            {
              id: "uaf",
              cargo: "Unidad de Administración y Finanzas",
              personas: ["Gerardo Gallardo Fernández"],
              hijos: [
                { id: "logistica", cargo: "Coordinación de Logística", personas: ["Pedro García Román"] },
                {
                  id: "rrhh",
                  cargo: "Coordinación de Recursos Humanos",
                  personas: ["Amanda Rebaza Alvarado"],
                  hijos: [{ id: "capacitaciones", cargo: "Responsable de Capacitaciones", personas: ["Marcos Roberto Ynga Herrera"] }],
                },
              ],
            },
            {
              id: "upd",
              cargo: "Unidad de Planeamiento y Desarrollo",
              personas: ["Ronald Berrospi Aguirre"],
              hijos: [{ id: "informatica", cargo: "Coordinación de Informática", personas: ["Miguel Carrión Franco"] }],
            },
            {
              id: "modulo-civil",
              cargo: "Administración Módulo Civil Corporativo",
              personas: ["Cristhian Inciso Rodríguez"],
              hijos: [
                {
                  id: "segunda-sala",
                  cargo: "Segunda Sala Civil",
                  personas: ["Anita Alva Vásquez", "Flor Guerrero Saavedra", "Carlos Plasencia Cruz"],
                  destacado: true,
                  hijos: [{ id: "relatoria", cargo: "Relatoría Segunda Sala Civil", personas: ["Margarita Jacinto Teque"] }],
                },
              ],
            },
          ],
        },
      ],
    },
  },
}
