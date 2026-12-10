import { forwardRef } from 'react'
import clsx from 'clsx'

const Input = forwardRef(function Input({ label, error, icon: Icon, className, ...props }, ref) {
  return (
    <label className="block">
      {label && <span className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1.5">{label}</span>}
      <div className="relative">
        {Icon && <Icon size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />}
        <input
          ref={ref}
          className={clsx(
            'w-full rounded-xl border bg-white/70 dark:bg-white/5 px-4 py-2.5 text-sm outline-none transition-all',
            'border-slate-200 dark:border-white/10 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10',
            'text-slate-800 dark:text-slate-100 placeholder:text-slate-400',
            Icon && 'pl-10',
            error && 'border-red-400 focus:border-red-500 focus:ring-red-500/10',
            className
          )}
          {...props}
        />
      </div>
      {error && <span className="text-xs text-red-500 mt-1 block">{error}</span>}
    </label>
  )
})
export default Input
