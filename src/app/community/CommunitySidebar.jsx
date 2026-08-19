import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router';
import { ChevronDown, Link2, Menu, X } from 'lucide-react';
import {
  COMMUNITY_PARTNER_PRODUCT_LABEL,
  filterCommunityPartnerNav,
  isPartnerNavActive,
  COMMUNITY_PARTNER_NAV,
} from './communityPartnerNav';

const brandLogoMark = `${process.env.PUBLIC_URL || ''}/brand-logo-mark.png`;

function navTarget(path) {
  const [pathname, search = ''] = path.split('?');
  return { pathname, search: search ? `?${search}` : '' };
}

export function CommunityNavPanel({
  groupName = '',
  features,
  collapsed = false,
  onNavigate,
  showBrandHeader = true,
  onToggleCollapse,
  onCloseMobile,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const navItems = useMemo(
    () => filterCommunityPartnerNav(COMMUNITY_PARTNER_NAV, features),
    [features],
  );
  const [openGroups, setOpenGroups] = useState(() => ({}));

  useEffect(() => {
    const next = {};
    navItems.forEach((item) => {
      if (item.type === 'group' && isPartnerNavActive(item, location.pathname, location.search)) {
        next[item.label] = true;
      }
    });
    if (Object.keys(next).length) {
      setOpenGroups((prev) => ({ ...prev, ...next }));
    }
  }, [location.pathname, location.search, navItems]);

  const go = (path) => {
    const { pathname, search } = navTarget(path);
    if (location.pathname === pathname && location.search === search) {
      onCloseMobile?.();
      return;
    }
    navigate(`${pathname}${search}`);
    onNavigate?.();
    onCloseMobile?.();
  };

  const toggleGroup = (label) => {
    setOpenGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  return (
    <div className="flex flex-col h-full bg-card">
      {showBrandHeader && (
        <div className="flex items-center gap-3 px-4 h-[57px] box-border border-b border-border shrink-0">
          {onCloseMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-muted/40"
              aria-label="Close menu"
            >
              <X className="w-5 h-5 text-muted-foreground" />
            </button>
          ) : onToggleCollapse ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-muted/40"
              aria-label="Toggle sidebar"
            >
              <Menu className="w-5 h-5 text-muted-foreground" />
            </button>
          ) : (
            <img src={brandLogoMark} alt="" className="w-7 h-7 object-contain" width={28} height={28} />
          )}
          {(!collapsed || onCloseMobile) && (
            <div className="min-w-0 flex-1">
              <span className="font-semibold text-foreground text-lg whitespace-nowrap block">
                वाणी Connect
              </span>
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-brand dark:text-brand-muted">
                {COMMUNITY_PARTNER_PRODUCT_LABEL}
              </span>
            </div>
          )}
        </div>
      )}

      <nav className="flex-1 py-3 overflow-y-auto">
        {navItems.map((item) => {
          if (item.type === 'link') {
            const active = isPartnerNavActive(item, location.pathname, location.search);
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => go(item.path)}
                className={`relative w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-brand text-brand-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-muted/40 hover:text-foreground'
                }`}
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                {(!collapsed || onCloseMobile) && (
                  <span className="flex-1 text-left">{item.label}</span>
                )}
              </button>
            );
          }

          const groupOpen = openGroups[item.label] ?? isPartnerNavActive(item, location.pathname, location.search);
          const groupActive = isPartnerNavActive(item, location.pathname, location.search);

          return (
            <div key={item.label} className="mb-0.5">
              <button
                type="button"
                onClick={() => {
                  if (collapsed && !onCloseMobile) {
                    const first = item.children?.[0];
                    if (first) go(first.path);
                    return;
                  }
                  toggleGroup(item.label);
                }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors ${
                  groupActive
                    ? 'text-brand dark:text-brand-muted'
                    : 'text-muted-foreground hover:bg-muted/40 hover:text-foreground'
                }`}
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                {(!collapsed || onCloseMobile) && (
                  <>
                    <span className="flex-1 text-left">{item.label}</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${groupOpen ? 'rotate-180' : ''}`}
                    />
                  </>
                )}
              </button>
              {groupOpen && (!collapsed || onCloseMobile) && (
                <div className="pb-1">
                  {item.children.map((child) => {
                    const { pathname, search } = navTarget(child.path);
                    const childActive =
                      location.pathname === pathname
                      && (search ? location.search === search : !location.search || location.search === search);
                    return (
                      <button
                        key={child.path}
                        type="button"
                        onClick={() => go(child.path)}
                        className={`w-full flex items-center pl-12 pr-4 py-2 text-[13px] transition-colors ${
                          childActive
                            ? 'text-brand dark:text-brand-muted font-semibold bg-brand/5'
                            : 'text-muted-foreground hover:text-foreground hover:bg-muted/30'
                        }`}
                      >
                        {child.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {(!collapsed || onCloseMobile) && (
        <div className="shrink-0 border-t border-border px-4 py-4">
          <div className="flex items-start gap-2">
            <Link2 className="w-4 h-4 text-brand dark:text-brand-muted mt-0.5 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground truncate">
                {groupName || 'Your community'}
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                Partner workspace — profiles you bring stay attributed to your community.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function CommunitySidebar({ groupName = '', features }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className="flex flex-col h-full border-r border-border"
      style={{ width: collapsed ? 60 : 272, transition: 'width 0.25s ease' }}
    >
      <CommunityNavPanel
        groupName={groupName}
        features={features}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((v) => !v)}
      />
    </aside>
  );
}

export function CommunityMobileNavDrawer({ open, onClose, groupName, features }) {
  if (!open) return null;

  return (
    <>
      <button
        type="button"
        aria-label="Close navigation menu"
        className="lg:hidden fixed inset-0 z-50 bg-black/50"
        onClick={onClose}
      />
      <aside className="lg:hidden fixed inset-y-0 left-0 z-[60] w-[min(300px,88vw)] shadow-xl">
        <CommunityNavPanel
          groupName={groupName}
          features={features}
          onCloseMobile={onClose}
        />
      </aside>
    </>
  );
}

/** @deprecated use COMMUNITY_PARTNER_NAV */
export const COMMUNITY_NAV_ITEMS = [];
