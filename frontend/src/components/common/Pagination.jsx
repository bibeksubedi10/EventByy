import { ChevronLeft, ChevronRight } from 'lucide-react'
export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null
  const pages = Array.from({ length: totalPages }).map((_, i) => i + 1)
  return (
    <div className="flex items-center justify-center gap-1.5 mt-10">
      <button disabled={page === 1} onClick={() => onChange(page - 1)} className="p-2 rounded-lg glass disabled:opacity-40 text-slate-600 dark:text-slate-300">
        <ChevronLeft size={16} />
      </button>
      {pages.map((p) => (
        <button
          key={p}
          onClick={() => onChange(p)}
          className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${p === page ? 'bg-primary-500 text-white' : 'glass text-slate-600 dark:text-slate-300 hover:bg-primary-50 dark:hover:bg-white/10'}`}
        >
          {p}
        </button>
      ))}
      <button disabled={page === totalPages} onClick={() => onChange(page + 1)} className="p-2 rounded-lg glass disabled:opacity-40 text-slate-600 dark:text-slate-300">
        <ChevronRight size={16} />
      </button>
    </div>
  )
}
