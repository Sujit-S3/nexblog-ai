import jwt from 'jsonwebtoken';
export const sessionCookieOptions = () => {
  const prod = process.env.NODE_ENV === 'production';
  return { httpOnly: true, path: '/', maxAge: 7 * 24 * 60 * 60 * 1000,
    ...(prod ? { sameSite: 'none', secure: true } : { sameSite: 'lax' }) };
};
export const publicUser = (user) => {
  const { password, ...rest } = user._doc || user;
  return rest;
};
export const issueSession = (res, user) => {
  const token = jwt.sign({ id: user._id, isAdmin: user.isAdmin }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.cookie('access_token', token, sessionCookieOptions());
  return token;
};
export const clearSession = (res) => {
  const { maxAge, ...opts } = sessionCookieOptions();
  res.clearCookie('access_token', opts);
};
