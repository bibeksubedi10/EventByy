import clsx from 'clsx'
export default function Card({ children, className, glass = true, hover = false, ...props }) {
  return (
    <div
      className={clsx(
        'rounded-2xl shadow-sm',
        glass ? 'glass' : 'bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5',
        hover && 'transition-all duration-300 hover:-translate-y-1 hover:shadow-xl',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}
