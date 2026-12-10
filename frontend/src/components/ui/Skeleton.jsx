import clsx from 'clsx'
export default function Skeleton({ className }) {
  return <div className={clsx('animate-pulse rounded-lg bg-slate-200/70 dark:bg-white/10', className)} />
}
