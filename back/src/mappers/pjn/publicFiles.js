import { getViewState } from '../../interactors/pjn/pjn.js';
import { ACTION_FIELDS_REGEX } from '../../regex/pjn/actions.js';
import { FILE_ACTIONS_SELECTOR } from '../../selectors/pjn/actions.js';
import { FILE_VALUES_SELECTOR } from '../../selectors/pjn/files.js';
import { formatToMMDDDate } from '../../utils/date/index.js';
import { getFieldIfExists } from '../../utils/object/index.js';
import { getAllMatchedStrings } from '../../utils/regex.js';
import {
  getInnerHTML,
  getResponseElementBySelector,
  getResponseElementsBySelector
} from '../../utils/scraping.js';

export const getPJNPublicFileRequestData = ({ response, number, year, jurisdiction, captchaResponse }) => ({
  formPublica: 'formPublica',
  'formPublica:expedienteTab-value': 'porExpediente',
  'formPublica:camaraNumAni': jurisdiction,
  'formPublica:numero': number,
  'formPublica:anio': year,
  'g-recaptcha-response': captchaResponse,
  'javax.faces.ViewState': getViewState(response),
  'formPublica:buscarPorNumeroButton': 'formPublica:buscarPorNumeroButton',
  conversationPropagation: 'join'
});

const getLastActionLoadDate = response => {
  const lastAction = getResponseElementBySelector(response, FILE_ACTIONS_SELECTOR);
  const otherFields = getAllMatchedStrings(getInnerHTML(lastAction), ACTION_FIELDS_REGEX, 2);
  const loadDate = otherFields[0];
  return loadDate;
};

export const getPublicPjnFields = response => {
  const fields = getResponseElementsBySelector(response, FILE_VALUES_SELECTOR);
  const [numberAndJurisdiction, , dependence, status, cover] = [...fields].map(field => getInnerHTML(field));
  const number = numberAndJurisdiction.slice(4);
  const jurisdiction = numberAndJurisdiction.slice(0, 3);
  const lastAction = getLastActionLoadDate(response);
  return {
    number,
    jurisdiction,
    dependence,
    status,
    cover,
    ...getFieldIfExists(lastAction, 'lastAction', value => {
      // Para expedientes públicos, crear fecha local sin conversión UTC
      const [day, month, year] = value.split('/');
      const localDate = new Date(year, month - 1, day); // month - 1 porque Date usa 0-11
      return localDate;
    })
  };
};
