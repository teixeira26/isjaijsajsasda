import i18next from 'i18next';

export const mapFileInformation = (legalCase, part) => [
  {
    title: i18next.t('EvidenceReport:fileNumber'),
    text: legalCase.number
  },
  {
    title: i18next.t('EvidenceReport:fileJurisdiction'),
    text: i18next.t(`JURISDICTIONS:${legalCase.jurisdiction}`)
  },
  {
    title: i18next.t('EvidenceReport:fileDependency'),
    text: legalCase.dependence
  },
  {
    title: i18next.t('EvidenceReport:fileStatus'),
    text: legalCase.status
  },
  {
    title: i18next.t('EvidenceReport:fileCover'),
    text: legalCase.cover
  },
  {
    title: i18next.t('EvidenceReport:part'),
    text: part
  }
];
