'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navItems = [
  { href: '/', icon: 'model_training', label: 'Model Training' },
  { href: '/dashboard', icon: 'query_stats', label: 'Predict' },
  { href: '/models', icon: 'inventory_2', label: 'Models' },
  { href: '/fraud', icon: 'shield', label: 'Fraud Lab' },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 h-full flex flex-col bg-[#111225] w-64 border-r border-[#323348]/20 shadow-[0_0_40px_rgba(0,209,255,0.05)] z-50">
      <div className="p-6">
        <h1 className="text-2xl font-bold tracking-tighter text-[#00d1ff]">Synthetic Observer</h1>
        <p className="font-headline text-[10px] tracking-widest uppercase text-slate-500 mt-1">Quantum Status: Active</p>
      </div>
      <nav className="flex-1 px-4 space-y-1 mt-4">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 font-headline text-sm tracking-tight rounded-lg transition-colors duration-200 ${
                isActive
                  ? 'text-[#00d1ff] border-r-2 border-[#00d1ff] bg-[#1d1e32]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#1d1e32]'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-[#323348]/20 space-y-3">
        <div className="bg-surface-container rounded-xl p-4 flex flex-col gap-1 border border-outline-variant/10">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-secondary-fixed pulse-dot"></div>
            <span className="text-sm font-medium">Backend API</span>
          </div>
          <span className="text-xs text-on-surface-variant font-mono flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">check</span> Connected to :5000
          </span>
        </div>
      </div>
    </aside>
  );
}
