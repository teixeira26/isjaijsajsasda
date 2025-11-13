import i18next from 'i18next';

import { ReactComponent as Download } from '#assets/download-file.svg';
import { BUTTON_INTENTS } from '#components/StyledButton/constants';

import { BUTTONS_IDS } from './constants';

export const getButtons = ({ openEvidenceUploadModal, openEvidenceReportModal }) => [
  {
    key: BUTTONS_IDS.ADD_EVIDENCE,
    stylized: true,
    className: '!w-72',
    buttonChildren: i18next.t(`EvidenceButtons:${BUTTONS_IDS.ADD_EVIDENCE}`),
    onClick: openEvidenceUploadModal
  },
  {
    key: BUTTONS_IDS.GENERATE_REPORT,
    stylized: true,
    className: '!w-72 !whitespace-nowrap',
    intent: BUTTON_INTENTS.SECONDARY,
    buttonChildren: i18next.t(`EvidenceButtons:${BUTTONS_IDS.GENERATE_REPORT}`),
    Icon: Download,
    onClick: openEvidenceReportModal
  }
];
