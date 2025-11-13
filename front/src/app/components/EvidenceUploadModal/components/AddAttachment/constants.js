import i18next from 'i18next';

export const ADD_ATTACHMENT_OPTIONS_IDS = {
  UBUNTU: 'ubuntu',
  EXTERNAL_DEVICE: 'externalDevice',
  CONTINUE: 'continue'
};

export const ADD_ATTACHMENT_OPTIONS = {
  [ADD_ATTACHMENT_OPTIONS_IDS.UBUNTU]: {
    label: i18next.t(`AddAttachmentOptions:${ADD_ATTACHMENT_OPTIONS_IDS.UBUNTU}.label`),
    description: i18next.t(`AddAttachmentOptions:${ADD_ATTACHMENT_OPTIONS_IDS.UBUNTU}.description`),
    tooltipMessage: i18next.t(`AddAttachmentOptions:${ADD_ATTACHMENT_OPTIONS_IDS.UBUNTU}.tooltipMessage`),
    value: ADD_ATTACHMENT_OPTIONS_IDS.UBUNTU
  },
  [ADD_ATTACHMENT_OPTIONS_IDS.EXTERNAL_DEVICE]: {
    label: i18next.t(`AddAttachmentOptions:${ADD_ATTACHMENT_OPTIONS_IDS.EXTERNAL_DEVICE}.label`),
    tooltipMessage: i18next.t(
      `AddAttachmentOptions:${ADD_ATTACHMENT_OPTIONS_IDS.EXTERNAL_DEVICE}.tooltipMessage`
    ),
    value: ADD_ATTACHMENT_OPTIONS_IDS.EXTERNAL_DEVICE
  },
  [ADD_ATTACHMENT_OPTIONS_IDS.CONTINUE]: {
    label: i18next.t(`AddAttachmentOptions:${ADD_ATTACHMENT_OPTIONS_IDS.CONTINUE}.label`),
    description: i18next.t(`AddAttachmentOptions:${ADD_ATTACHMENT_OPTIONS_IDS.CONTINUE}.description`),
    value: ADD_ATTACHMENT_OPTIONS_IDS.CONTINUE
  }
};
