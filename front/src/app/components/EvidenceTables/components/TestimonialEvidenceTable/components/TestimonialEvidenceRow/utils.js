import i18next from 'i18next';

import RowOptions from '../../../RowOptions';
import { HEADERS_IDS } from '../../header';

import { ReactComponent as File } from '#assets/file.svg';
import { ReactComponent as Credential } from '#assets/credential.svg';
import { ReactComponent as Camera } from '#assets/camera.svg';
import { ReactComponent as Download } from '#assets/download-black.svg';
import { withSections } from '#components/DataModal/utils';
import IconButton from '#components/IconButton';
import { getWitnessesNames } from '#models/pjnEvidence';
import { isEmptyElement } from '#utils/array';
import { openNewWindow } from '#utils/window';
import { downloadFromURL } from '#utils/file';

import styles from './styles.module.scss';

export const witnessesDataMapper = witnessesData => ({
  mainTitle: i18next.t('WitnessessDataModal:title'),
  content: withSections(witnessesData, 'WitnessessDataModal')
});

export const getTestimonialEvidenceItems = ({
  audienceDate,
  pdfUrl,
  witnessesData,
  audienceLink,
  callNumber,
  setEvidenceData,
  extraDocumentUrl,
  onDelete,
  onEdit,
  fileId
}) => [
  {
    id: HEADERS_IDS.AUDIENCE_RECORD,
    Component: IconButton,
    label: i18next.t('Buttons:viewPDF'),
    child: <File />,
    onClick: () => openNewWindow(pdfUrl),
    hide: !pdfUrl
  },
  {
    id: HEADERS_IDS.AUDIENCE_RECORD,
    Component: IconButton,
    label: i18next.t('Buttons:downloadDocument'),
    child: <Download />,
    onClick: () => downloadFromURL(extraDocumentUrl, fileId),
    hide: !extraDocumentUrl
  },
  {
    id: HEADERS_IDS.AUDIENCE_DATE,
    child: audienceDate,
    className: styles.label
  },
  {
    id: HEADERS_IDS.WITNESSES_NAMES,
    child: getWitnessesNames(witnessesData),
    className: styles.label
  },
  {
    id: HEADERS_IDS.CALL_NUMBER,
    child: callNumber,
    className: styles.label
  },
  {
    id: HEADERS_IDS.WITNESS_DATA,
    Component: IconButton,
    label: i18next.t('Buttons:viewData'),
    child: <Credential />,
    onClick: () => setEvidenceData(witnessesDataMapper(witnessesData)),
    hide: isEmptyElement(witnessesData)
  },
  {
    id: HEADERS_IDS.VIRTUAL_AUDIENCE,
    Component: IconButton,
    label: i18next.t('Buttons:goToAudience'),
    child: <Camera />,
    onClick: () => openNewWindow(audienceLink),
    hide: !audienceLink
  },
  {
    id: HEADERS_IDS.OPTIONS,
    Component: RowOptions,
    onDelete,
    onEdit
  }
];
