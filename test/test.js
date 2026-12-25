const bcrypt = require('bcryptjs');
const User = require('../models/User');

test('accepts the right password and rejects a wrong one', async () => {
  const hash = await bcrypt.hash('correct horse', 4);
  expect(await User.verifyPassword('correct horse', hash)).toBe(true);
  expect(await User.verifyPassword('wrong horse', hash)).toBe(false);
});
