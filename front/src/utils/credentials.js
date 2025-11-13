import { toBase64 } from '#utils/string';

export const mapCredentialsValues = ({ username, password }, systemType) => ({
  systemType,
  username,
  password: toBase64(password)
});
