const DEMO_EMAIL = 'alex.fit@example.com';

/**
 * Returns true if the given user object belongs to the read-only public demo account.
 */
const isDemoUser = (user) =>
  Boolean(user?.email && String(user.email).trim().toLowerCase() === DEMO_EMAIL);

module.exports = {
  DEMO_EMAIL,
  isDemoUser,
};
