/**
 * Valores por defecto del encabezado institucional, tomados de la hoja
 * REPORTE_BASICA_MEDIA del libro original. Solo se usan para prellenar el
 * formulario del año lectivo; cada año guarda sus propios datos.
 */
export const DEFAULT_INSTITUTION = {
  institutionName: "UNIDAD EDUCATIVA “VESTA CEVALLOS INTRIAGO”",
  amieCode: "13H00785",
  district: "Distrito 13D06 - Circuito 01 Bolívar-Junín",
  principalName: "",
  jornada: "MATUTINA",
};

export const JORNADAS = ["MATUTINA", "VESPERTINA", "NOCTURNA"] as const;
