import { wrapAsyncRoutes } from '../lib/asyncRoutes.js'
import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = wrapAsyncRoutes(Router())

router.get('/', async (req, res) => {
  const categories = await prisma.category.findMany({
    include: { _count: { select: { events: true } } },
  })
  const withCounts = categories.map(({ _count, ...c }) => ({ ...c, count: _count.events }))
  res.json({ success: true, data: withCounts })
})

router.post('/', requireAuth, requireRole('admin'), async (req, res) => {
  const { name, icon = 'Music', color = '#6C4CF1' } = req.body
  if (!String(name || '').trim() || String(name).length > 60) return res.status(400).json({ success: false, message: 'Category name is required.' })
  const category = await prisma.category.create({ data: { name: String(name).trim(), icon, color } })
  res.status(201).json({ success: true, data: category })
})

router.delete('/:id', requireAuth, requireRole('admin'), async (req, res) => {
  const category = await prisma.category.findUnique({ where: { id: Number(req.params.id) } })
  if (!category) return res.status(404).json({ success: false, message: 'Category not found.' })
  const linkedEvents = await prisma.event.count({ where: { categoryId: category.id } })
  if (linkedEvents) return res.status(409).json({ success: false, message: 'This category is used by events. Reassign or remove those events first.' })
  await prisma.category.delete({ where: { id: category.id } })
  res.json({ success: true, message: 'Category deleted.' })
})

export default router
