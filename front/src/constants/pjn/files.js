export const PJN_FILE_STATUS = {
  OFFICE: 'office',
  LETTER: 'letter',
  TURN: 'turn',
  LOAN: 'loan',
  REMISION: 'remision'
};

export const PJN_FILE_STATUS_VALUES = {
  OFFICE: 'EN DESPACHO',
  TURN: 'GIRO',
  LETTER: 'EN LETRA',
  VIEW: 'VISTA',
  LOAN: 'PRÉSTAMO',
  REMISSION: 'REMISIÓN'
};

export const PJN_FILE_TYPE = {
  FAVORITES: 'favorites',
  ASSIGNED: 'assigned',
  HIDDEN: 'hidden'
};

export const JURISDICTIONS = {
  CSJ: 'CSJ - Corte Suprema de Justicia de la Nación',
  CIV: 'CIV - Cámara Nacional de Apelaciones en lo Civil',
  CAF: 'CAF - Cámara Nacional de Apelaciones en lo Contencioso Administrativo Federal',
  CCF: 'CCF - Cámara Nacional de Apelaciones en lo Civil y Comercial Federal',
  CNE: 'CNE - Cámara Nacional Electoral',
  CSS: 'CSS - Camara Federal de la Seguridad Social',
  CPE: 'CPE - Cámara Nacional de Apelaciones en lo Penal Económico',
  CNT: 'CNT - Cámara Nacional de Apelaciones del Trabajo',
  CFP: 'CFP - Camara Criminal y Correccional Federal',
  CCC: 'CCC - Camara Nacional de Apelaciones en lo Criminal y Correccional',
  COM: 'COM - Camara Nacional de Apelaciones en lo Comercial',
  CPF: 'CPF - Camara Federal de Casación Penal',
  CPN: 'CPN - Camara Nacional Casacion Penal',
  FBB: 'FBB - Justicia Federal de Bahia Blanca',
  FCR: 'FCR - Justicia Federal de Comodoro Rivadavia',
  FCB: 'FCB - Justicia Federal de Córdoba',
  FCT: 'FCT - Justicia Federal de Corrientes',
  FGR: 'FGR - Justicia Federal de General Roca',
  FLP: 'FLP - Justicia Federal de La Plata',
  FMP: 'FMP - Justicia Federal de Mar del Plata',
  FMZ: 'FMZ - Justicia Federal de Mendoza',
  FPO: 'FPO - Justicia Federal de Posadas',
  FPA: 'FPA - Justicia Federal de Paraná',
  FRE: 'FRE - Justicia Federal de Resistencia',
  FSA: 'FSA - Justicia Federal de Salta',
  FRO: 'FRO - Justicia Federal de Rosario',
  FSM: 'FSM - Justicia Federal de San Martin',
  FTU: 'FTU - Justicia Federal de Tucuman'
};

export const JURISDICTION_NUMBER_TO_CODE = {
  0: 'CSJ',
  1: 'CIV',
  2: 'CAF',
  3: 'CCF',
  4: 'CNE',
  5: 'CSS',
  6: 'CPE',
  7: 'CNT',
  8: 'CFP',
  9: 'CCC',
  10: 'COM',
  11: 'CPF',
  12: 'CPN',
  13: 'FBB',
  14: 'FCR',
  15: 'FCB',
  16: 'FCT',
  17: 'FGR',
  18: 'FLP',
  19: 'FMP',
  20: 'FMZ',
  21: 'FPO',
  22: 'FPA',
  23: 'FRE',
  24: 'FSA',
  25: 'FRO',
  26: 'FSM',
  27: 'FTU'
};

export const getJurisdictionCode = jurisdiction => {
  if (JURISDICTIONS[jurisdiction]) {
    return jurisdiction;
  }
  return JURISDICTION_NUMBER_TO_CODE[jurisdiction] || jurisdiction;
};

export const getJurisdictionName = jurisdiction => {
  const code = getJurisdictionCode(jurisdiction);
  return JURISDICTIONS[code] || jurisdiction;
};
