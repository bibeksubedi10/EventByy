// Initializes only platform categories and, optionally, the first administrator.
// No fake attendees, organizers, events, bookings, or tickets are created.
// Set INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD in backend/.env before seeding
// if you want to create the first administrator account.
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

const categories = [
  { name: 'Music & Concerts', icon: 'Music', color: '#6C4CF1' },
  { name: 'Tech & Business', icon: 'Laptop', color: '#4B9DFF' },
  { name: 'Arts & Culture', icon: 'Palette', color: '#FF6B6B' },
  { name: 'Sports & Fitness', icon: 'Dumbbell', color: '#22C55E' },
  { name: 'Food & Drink', icon: 'UtensilsCrossed', color: '#F59E0B' },
  { name: 'College Fest', icon: 'GraduationCap', color: '#A855F7' },
]

async function main() {
  for (const category of categories) {
    await prisma.category.upsert({ where: { name: category.name }, update: {}, create: category })
  }

  const email = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.INITIAL_ADMIN_PASSWORD
  if (email && password) {
    if (password.length < 12) throw new Error('INITIAL_ADMIN_PASSWORD must contain at least 12 characters.')
    const passwordHash = await bcrypt.hash(password, 12)
    await prisma.user.upsert({
      where: { email },
      update: {},
      create: { name: 'Platform Administrator', email, password: passwordHash, role: 'ADMIN', status: 'active', isVerified: true },
    })
    console.log(`Initial administrator configured for ${email}.`)
  } else {
    console.log('No administrator was created. Set INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD in backend/.env to create one.')
  }
  console.log('Database initialization complete. No demo event or user records were inserted.')
}

main().catch((error) => { console.error(error); process.exitCode = 1 }).finally(async () => { await prisma.$disconnect() })
