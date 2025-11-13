const signInMapper = ({ expirationTime = process.env.JWT_EXPIRATION_TIME, token, role, email }) => ({
  expirationTime,
  token,
  role,
  email
});

export default signInMapper;
