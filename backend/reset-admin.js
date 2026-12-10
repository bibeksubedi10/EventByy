
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

try {
  const currentEmail = String(process.env.ADMIN_EMAIL || process.argv[2] || '').trim().toLowerCase();
  const newEmail = String(process.env.ADMIN_NEW_EMAIL || process.env.ADMIN_EMAIL || process.argv[4] || process.argv[2] || '').trim().toLowerCase();
  const newPassword = process.env.ADMIN_PASSWORD || process.argv[3];

  if (!currentEmail || !newEmail || !newPassword) {
    throw new Error('Set ADMIN_EMAIL, ADMIN_NEW_EMAIL, and ADMIN_PASSWORD before running this script.');
  }
  if (newPassword.length < 12) {
    throw new Error('ADMIN_PASSWORD must contain at least 12 characters.');
  }

  const user = await prisma.user.findUnique({
    where: { email: currentEmail },
  });

  if (!user) {
    console.log('Admin account not found.');
  } else {
    if (newEmail !== currentEmail) {
      const emailOwner = await prisma.user.findUnique({ where: { email: newEmail } });
      if (emailOwner) {
        throw new Error(`The new email "${newEmail}" is already used by another account. Choose an unused email.`);
      }
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await prisma.user.update({
      where: { email: currentEmail },
      data: { email: newEmail, password: hashedPassword },
    });

    console.log('Admin email and password updated successfully.');
    console.log(`New email: ${newEmail}`);
    console.log('Role:', user.role);
  }
} catch (error) {
  console.error('Reset failed:', error.message);
} finally {
  await prisma.$disconnect();
}
