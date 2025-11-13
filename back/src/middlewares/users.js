import { ROLES } from '#constants/users.js';

export default (req, _, next) => {
  const { user } = req;
  req.active = !(user && user.role?.type === ROLES.ADMIN);
  return next();
};
