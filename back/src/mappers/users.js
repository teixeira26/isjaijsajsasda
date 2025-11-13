import { ROLES } from '#constants/users.js';
import Credential from '#models/systemCredential.js';
import { valueOrUndefined } from '#utils/object/index.js';

export default ({
  name,
  surname,
  role,
  phone,
  email,
  createdAt,
  updatedAt,
  favoriteCases,
  active,
  id,
  country,
  province,
  picture,
  didOnboarding,
  lastUpdateDate,
  onFreeTrial,
  freeTrialEndDate,
  onChangePaymentMethodFlow,
  mercadoPagoSubscription,
  receiveNews,
  credentials,
  workspace,
  termsAndConditions
}) => ({
  name,
  surname,
  phone,
  role,
  email,
  createdAt,
  updatedAt,
  active,
  id,
  country,
  province,
  picture,
  didOnboarding,
  favoriteCases,
  lastUpdateDate,
  onFreeTrial,
  freeTrialEndDate,
  onChangePaymentMethodFlow,
  mercadoPagoSubscription: mercadoPagoSubscription?.toObject?.() || {},
  receiveNews,
  credentials,
  workspace,
  termsAndConditions
});

export const getCredentials = user => {
  const systemCredentials = Credential.find({ lawyers: user?.id }).then(() => ({
    username: systemCredentials.username,
    password: systemCredentials.password
  }));
};

export const mapNewUser = ({ picture, ...user }) => ({
  ...user,
  role: { type: ROLES.LAWYER },
  name: user?.given_name,
  surname: user?.family_name,
  picture: valueOrUndefined((user?.authWithGoogle || user?.authWithMicrosoft) && picture)
});
