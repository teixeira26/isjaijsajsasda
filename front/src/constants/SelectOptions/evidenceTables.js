import { getOptions } from '#models/select';
import { EVIDENCES_TYPE } from '#constants/pjn/evidences';

const I18N_RESOURCE = 'EvidenceTables';

export const EVIDENCE_TABLES_OPTIONS = getOptions(I18N_RESOURCE, EVIDENCES_TYPE);
