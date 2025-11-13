import { arrayOf, bool, number, shape, string } from 'prop-types';

export const comment = shape({
  content: string,
  date: string
});

export const action = shape({
  id: string,
  description: string,
  type: string,
  presentationDate: string,
  loadDate: string,
  comments: arrayOf(comment)
});

export const associated = shape({
  dependence: string,
  cover: string,
  status: string,
  lastAction: string,
  fileNumber: string
});

export const interveningProsecutor = shape({
  prosecution: string,
  prosecutor: string
});

const personalInformation = shape({
  name: string,
  email: string,
  contact: string
});

export const interveningExpert = shape({
  profession: string,
  ...personalInformation
});

export const interveningPart = shape({
  type: string,
  ...personalInformation
});

export const generalData = shape({
  interveners: shape({
    interveningParts: arrayOf(interveningPart),
    interveningExperts: arrayOf(interveningExpert),
    interveningProsecutors: arrayOf(interveningProsecutor)
  }),
  associates: arrayOf(associated)
});

export const fileDetails = shape({
  number: string,
  jurisdiction: string,
  dependence: string,
  actualSituation: string,
  cover: string,
  part: string,
  state: string,
  actions: arrayOf(action),
  generalData
});

export const publicFilePropType = shape({
  id: string,
  isPublic: bool,
  isImported: bool,
  isArchived: bool,
  cover: string,
  status: string,
  notesImported: bool,
  actionsImported: bool,
  lastAction: string
});

export const assigneesPropType = arrayOf(
  shape({
    id: string,
    name: string,
    surname: string,
    picture: string,
    zIndex: number
  })
);

export const credentialsPropType = arrayOf(
  shape({
    id: string,
    isMarkedAsFavorite: bool,
    isPublic: bool
  })
);
