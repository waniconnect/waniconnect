import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router';
import {
  LayoutDashboard, Search, MessageCircle, Settings, Menu,
} from 'lucide-react';

export const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/home',     badge: null },
  { icon: Search,          label: 'Search',    path: '/search',   badge: null },
  { icon: MessageCircle,   label: 'Messages',  path: '/chat/1',   badge: 2 },
  { icon: Settings,        label: 'Settings',  path: '/settings', badge: null },
];

export function AppSidebar() {
  const navigate    = useNavigate();
  const location    = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <aside
      className="flex flex-col h-full bg-white border-r border-[#E5E7EB]"
      style={{ width: sidebarOpen ? 256 : 60, transition: 'width 0.25s ease' }}
    >
      {/* Toggle button */}
      <button
        onClick={() => setSidebarOpen((v) => !v)}
        className="flex items-center gap-3 px-5 py-5 border-b border-[#E5E7EB] w-full hover:bg-[#F8F9FB] transition-colors text-left"
      >
        <div className="w-9 h-9 flex items-center justify-center flex-shrink-0">
          <Menu className="w-5 h-5 text-[#6B7280]" />
        </div>
        {sidebarOpen && (
          <span className="font-semibold text-[#1A1A1A] text-lg whitespace-nowrap">वाणी Connect</span>
        )}
      </button>

      {/* Nav items */}
      <nav className="flex-1 py-4 overflow-y-auto">
        {navItems.map((item) => {
          const active = location.pathname === item.path;
          return (
            <button
              key={item.label}
              onClick={() => navigate(item.path)}
              className={`relative w-full flex items-center gap-3 px-5 py-3 text-sm font-medium transition-colors ${
                active
                  ? 'bg-[#6C5CE715] text-[#6C5CE7]'
                  : 'text-[#6B7280] hover:bg-[#F8F9FB] hover:text-[#1A1A1A]'
              }`}
            >
              {active && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-[#6C5CE7] rounded-r-full" />
              )}
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {sidebarOpen && <span className="flex-1 text-left whitespace-nowrap">{item.label}</span>}
              {sidebarOpen && item.badge && (
                <span className="bg-[#EF4444] text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
