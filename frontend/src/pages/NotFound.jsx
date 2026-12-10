import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Home, ArrowLeft } from 'lucide-react'
import Button from '@/components/ui/Button'

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-6 text-center">
      <div>
        <motion.h1
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="font-display text-8xl sm:text-9xl font-extrabold text-gradient mb-2"
        >
          404
        </motion.h1>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Looks like this event ended.</h2>
        <p className="text-slate-500 dark:text-slate-400 mb-8 max-w-sm mx-auto">The page you're looking for doesn't exist or may have been moved.</p>
        <div className="flex gap-3 justify-center">
          <Button as={Link} to="/" variant="primary" icon={Home}>Back to home</Button>
          <Button as={Link} to="/events" variant="outline" icon={ArrowLeft}>Browse events</Button>
        </div>
      </div>
    </div>
  )
}
