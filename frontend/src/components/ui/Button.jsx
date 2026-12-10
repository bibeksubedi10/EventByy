import { motion } from 'framer-motion'
import clsx from 'clsx'

const variants = {
  primary: 'gradient-primary text-white shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40',
  accent: 'bg-accent-500 text-white shadow-lg shadow-accent-500/25 hover:bg-accent-600',
  outline: 'border-2 border-primary-500 text-primary-600 dark:text-primary-300 hover:bg-primary-50 dark:hover:bg-primary-500/10',
  ghost: 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5',
  glass: 'glass text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-white/10',
  danger: 'bg-red-500 text-white hover:bg-red-600 shadow-lg shadow-red-500/20',
}

const sizes = {
  sm: 'px-3.5 py-1.5 text-sm rounded-lg',
  md: 'px-5 py-2.5 text-sm rounded-xl',
  lg: 'px-7 py-3.5 text-base rounded-2xl',
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  as: Component = 'button',
  icon: Icon,
  iconRight = false,
  loading = false,
  ...props
}) {
  return (
    <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} className="inline-block">
      <Component
        className={clsx(
          'font-semibold inline-flex items-center justify-center gap-2 transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none',
          variants[variant],
          sizes[size],
          className
        )}
        disabled={loading}
        {...props}
      >
        {loading ? (
          <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
        ) : (
          <>
            {Icon && !iconRight && <Icon size={16} />}
            {children}
            {Icon && iconRight && <Icon size={16} />}
          </>
        )}
      </Component>
    </motion.div>
  )
}
