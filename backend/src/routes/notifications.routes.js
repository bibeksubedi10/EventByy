import { wrapAsyncRoutes } from '../lib/asyncRoutes.js'
import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { requireAuth } from '../middleware/auth.js'

const router = wrapAsyncRoutes(Router())

router.get('/', requireAuth, async (req, res) => {
  const list = await prisma.notification.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
  })
  res.json({ success: true, data: list })
})

router.patch('/:id/read', requireAuth, async (req, res) => {
  const n = await prisma.notification.findFirst({
    where: { id: Number(req.params.id), userId: req.user.id },
  })
  if (!n) return res.status(404).json({ success: false, message: 'Notification not found.' })
  const updated = await prisma.notification.update({ where: { id: n.id }, data: { isRead: true } })
  res.json({ success: true, data: updated })
})

export default router
