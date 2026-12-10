import { Link } from 'react-router-dom'
import { ChevronRight, Home } from 'lucide-react'
export default function Breadcrumb({ items }) {
  return (
    <div className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 mb-6 flex-wrap">
      <Link to="/" className="hover:text-primary-500"><Home size={14} /></Link>
      {items.map((item, i) => (
        <span key={i} className="flex items-center gap-1.5">
          <ChevronRight size={13} />
          {item.to ? <Link to={item.to} className="hover:text-primary-500">{item.label}</Link> : <span className="text-slate-700 dark:text-slate-200 font-medium">{item.label}</span>}
        </span>
      ))}
    </div>
  )
}
