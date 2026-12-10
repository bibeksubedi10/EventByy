import { motion } from 'framer-motion'

export default function SectionHeading({ eyebrow, title, subtitle, center = false, className }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className={`${center ? 'text-center mx-auto' : ''} max-w-2xl mb-10 ${className || ''}`}
    >
      {eyebrow && <span className="inline-block text-xs font-bold uppercase tracking-widest text-primary-500 mb-3">{eyebrow}</span>}
      <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-800 dark:text-white leading-tight">{title}</h2>
      {subtitle && <p className="mt-3 text-slate-500 dark:text-slate-400">{subtitle}</p>}
    </motion.div>
  )
}
