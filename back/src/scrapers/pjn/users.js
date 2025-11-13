import { getWithSession } from '#utils/request.js';

export const getPjnUserPageRequest = ({ client }) =>
  getWithSession({ url: 'http://scw.pjn.gov.ar/scw/editDatosPersonales.seam', client });
