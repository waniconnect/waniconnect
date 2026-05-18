import { useNavigate, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ALL_NAV_ITEMS } from './sidebar';
import { useAuthContext } from '../../context/AuthContext';
import { DarkModeToggle } from '../components/DarkModeToggle';
import { NotificationsPopup } from '../components/NotificationsPopup';

export function LanguageToggle() {
  const { i18n, t } = useTranslation();
  const isMarathi = i18n.language === 'mr';

  return (
    <button
      onClick={() => i18n.changeLanguage(isMarathi ? 'en' : 'mr')}
      title="Switch language"
      className="flex items-center rounded-full border border-[#E5E7EB] dark:border-[#2d3148] overflow-hidden text-xs font-medium h-8 flex-shrink-0"
    >
      <span className={`px-2.5 h-full flex items-center transition-colors ${!isMarathi ? 'bg-[#6C5CE7] text-white' : 'text-[#6B7280] dark:text-[#8b8fa8] hover:text-[#1A1A1A] dark:hover:text-[#e8e9f3]'}`}>
        EN
      </span>
      <span className={`px-2.5 h-full flex items-center transition-colors ${isMarathi ? 'bg-[#6C5CE7] text-white' : 'text-[#6B7280] dark:text-[#8b8fa8] hover:text-[#1A1A1A] dark:hover:text-[#e8e9f3]'}`}>
        मराठी
      </span>
    </button>
  );
}

export function NavbarUtils() {
  return (
    <div className="flex items-center gap-2">
      <DarkModeToggle />
      <LanguageToggle />
      <NotificationsPopup />
    </div>
  );
}

export function AppNavbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthContext();
  const role = user?.role || 'CANDIDATE';
  const navItems = ALL_NAV_ITEMS.filter((item) => item.roles.includes(role));

  return (
    <>
      {/* Mobile: bottom nav with utility buttons */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-[#1c1f2e] border-t border-[#E5E7EB] dark:border-[#2d3148]">
        <div className="flex items-center">
      {navItems.map((item) => {
        const isChat = item.path.startsWith('/chat');
        const isAdmin = item.path.startsWith('/admin');
        const active = isChat
          ? location.pathname.startsWith('/chat')
          : isAdmin
          ? location.pathname.startsWith('/admin')
          : location.pathname === item.path;
        return (
          <button
            key={item.label}
            onClick={() => navigate(item.path)}
            className={`flex-1 flex flex-col items-center justify-center pt-2 pb-3 gap-1 relative transition-colors ${
              active ? 'text-[#6C5CE7]' : 'text-[#9CA3AF]'
            }`}
          >
            {active && (
              <span className="absolute top-0 left-1/4 right-1/4 h-0.5 bg-[#6C5CE7] rounded-full" />
            )}
            <div className="relative">
              <item.icon className="w-5 h-5" />
              {item.badge && (
                <span className="absolute -top-1 -right-2 bg-[#EF4444] text-white text-[9px] font-bold min-w-[14px] h-3.5 rounded-full flex items-center justify-center px-0.5 leading-none">
                  {item.badge}
                </span>
              )}
            </div>
            <span className="text-[10px] font-medium leading-none">{item.label}</span>
          </button>
        );
      })}
        </div>
      </nav>
    </>
  );
}
