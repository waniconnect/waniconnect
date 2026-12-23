import { useNavigate } from 'react-router';
import { AppSidebar } from '../common/sidebar';
import {
  AppNavbar,
  BrandNavLockup,
  HEADER_ACTIONS_CLASS,
  LanguageToggle,
  PAGE_HEADER_ROW_CLASS,
  PAGE_HEADER_SHELL_CLASS,
} from '../common/navbar';
import { DarkModeToggle } from '../components/DarkModeToggle';
import { NotificationsPopup } from '../components/NotificationsPopup';
import { AppModeSwitcher } from '../common/AppModeSwitcher';
import { APP_MODE_WEDDING } from '../common/appMode';
import { weddingPageBg } from './weddingChrome';

export function WeddingShell({ children, showModeSwitcher = true }) {
  const navigate = useNavigate();
  return (
    <div className={`wani-app-shell flex overflow-hidden ${weddingPageBg}`}>
      <div className="hidden lg:block"><AppSidebar /></div>
      <div className="flex-1 min-w-0 flex flex-col">
        <header className={`sticky top-0 z-30 ${weddingPageBg} shrink-0`}>
          <div className={PAGE_HEADER_SHELL_CLASS}>
            <div className={`${PAGE_HEADER_ROW_CLASS} items-center`}>
              <BrandNavLockup onClick={() => navigate('/wedding')} />
              <div className={HEADER_ACTIONS_CLASS}>
                <LanguageToggle />
                <NotificationsPopup />
                <DarkModeToggle bare />
              </div>
            </div>
            {showModeSwitcher ? <AppModeSwitcher mode={APP_MODE_WEDDING} /> : null}
          </div>
        </header>
        <main className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 pb-6">
          <div className="max-w-xl mx-auto">{children}</div>
        </main>
        <AppNavbar />
      </div>
    </div>
  );
}
