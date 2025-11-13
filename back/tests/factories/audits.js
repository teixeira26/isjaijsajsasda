import Audit from '../../src/models/audit.js';
import auditObj from '../mocks/audit.js';

// eslint-disable-next-line import/prefer-default-export
export const createAudit = (values = auditObj) => new Audit(values).save();
