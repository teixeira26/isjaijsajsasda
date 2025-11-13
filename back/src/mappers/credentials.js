export const mapCredentialToCreate = ({ systemType, fullName, ...otherFields }) => ({
  fullName,
  portal: systemType,
  credentialType: { type: systemType, typeFields: otherFields }
});

export const mapCredential = ({
  _id,
  credentialType: {
    type,
    typeFields: { username }
  },
  fullName
}) => ({
  id: _id,
  fullName,
  portal: type,
  cuit: username
});

export const mapCredentials = credentials => credentials.map(mapCredential);
