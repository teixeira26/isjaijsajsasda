import i18next from 'i18next';

import welcomeImg from '#assets/welcomeImgs/welcome.png';
import fileImportImg from '#assets/welcomeImgs/file-import.png';
import publicFileImg from '#assets/welcomeImgs/public-file.png';
import workAsATeamImg from '#assets/welcomeImgs/team-work.png';
import welcomeImgPlaceholder from '#assets/welcomeImgs/welcome.jpeg';
import fileImportImgPlaceholder from '#assets/welcomeImgs/file-import.jpeg';
import publicFileImgPlaceholder from '#assets/welcomeImgs/public-file.jpeg';
import workAsATeamImgPlaceholder from '#assets/welcomeImgs/team-work.jpeg';

export const STEPS_IDS = {
  WELCOME: 'welcome',
  FILE_IMPORT: 'fileImport',
  ADD_PUBLIC_FILE: 'addPublicFile',
  WORK_AS_A_TEAM: 'workAsATeam'
};

export const STEPS = [
  {
    id: STEPS_IDS.WELCOME,
    title: i18next.t('UbuntuWelcome:welcomeToUbuntu')
  },
  {
    id: STEPS_IDS.FILE_IMPORT,
    title: i18next.t('UbuntuWelcome:fileImport')
  },
  {
    id: STEPS_IDS.ADD_PUBLIC_FILE,
    title: i18next.t('UbuntuWelcome:addPublicFile')
  },
  {
    id: STEPS_IDS.WORK_AS_A_TEAM,
    title: i18next.t('UbuntuWelcome:workAsATeam')
  }
];

export const STEP_COMPONENTS = {
  [STEPS_IDS.WELCOME]: {
    title: i18next.t('UbuntuWelcome:welcomeToUbuntu'),
    descriptionI18nKey: 'UbuntuWelcome:welcomeToUbuntuDescription',
    image: welcomeImg,
    placeholder: welcomeImgPlaceholder
  },
  [STEPS_IDS.FILE_IMPORT]: {
    title: i18next.t('UbuntuWelcome:fileImport'),
    descriptionI18nKey: 'UbuntuWelcome:fileImportDescription',
    image: fileImportImg,
    placeholder: fileImportImgPlaceholder
  },
  [STEPS_IDS.ADD_PUBLIC_FILE]: {
    title: i18next.t('UbuntuWelcome:addPublicFile'),
    descriptionI18nKey: 'UbuntuWelcome:addPublicFileDescription',
    image: publicFileImg,
    placeholder: publicFileImgPlaceholder
  },
  [STEPS_IDS.WORK_AS_A_TEAM]: {
    title: i18next.t('UbuntuWelcome:workAsATeam'),
    descriptionI18nKey: 'UbuntuWelcome:workAsATeamDescription',
    image: workAsATeamImg,
    placeholder: workAsATeamImgPlaceholder
  }
};
