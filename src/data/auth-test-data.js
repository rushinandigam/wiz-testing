const institutionId = Number(process.env.INSTITUTION_ID);

export const authUsers = {
  head: {
    role: 'head',
    iid: institutionId,
    uid: process.env.HEAD_UID,
    password: process.env.HEAD_PASSWORD,
    newPassword: process.env.HEAD_NEW_PASSWORD,
  },

  monitor: {
    role: 'monitor',
    iid: institutionId,
    uid: process.env.MONITOR_UID,
    password: process.env.MONITOR_PASSWORD,
    newPassword: process.env.MONITOR_NEW_PASSWORD,
  },

  student: {
    role: 'student',
    iid: institutionId,
    uid: process.env.STUDENT_UID,
    password: process.env.STUDENT_PASSWORD,
    newPassword: process.env.STUDENT_NEW_PASSWORD,
  },
};

export function getUser(role) {
  const user = authUsers[role];

  if (!user) {
    throw new Error(`Unknown user role: ${role}`);
  }

  const missing = Object.entries(user)
    .filter(([key, value]) => value === undefined || value === '')
    .map(([key]) => key);

  if (missing.length) {
    throw new Error(
      `Missing environment values for ${role}: ${missing.join(', ')}`
    );
  }

  if (!Number.isInteger(user.iid) || user.iid <= 0) {
    throw new Error('INSTITUTION_ID must be a valid positive integer');
  }

  return user;
}
