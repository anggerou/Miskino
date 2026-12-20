import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Icon, type IconName } from '../ui/Icon';
import { AppLink } from '../ui/AppLink';
import { openPage, shouldOpenInNewTab } from '../../lib/navigation';

interface TabDef {
  to: string;
  label: string;
  icon: IconName;
}

const LEFT_TABS: TabDef[] = [
  { to: '/', label: 'Home', icon: 'home' },
  { to: '/history', label: 'History', icon: 'receipt_long' },
];

const RIGHT_TABS: TabDef[] = [
  { to: '/budget', label: 'Budget', icon: 'savings' },
  { to: '/settings', label: 'Profile', icon: 'person' },
];

function TabItem({ tab, reducedMotion }: { tab: TabDef; reducedMotion: boolean | null }) {
  const { pathname } = useLocation();
  const isActive = tab.to === '/' ? pathname === '/' : pathname.startsWith(tab.to);
  const newTab = shouldOpenInNewTab();
  const baseClass = [
    'relative flex-1 min-w-0 min-h-[48px] px-1 rounded-full inline-flex items-center justify-center transition-colors duration-200',
    isActive
      ? 'text-on-primary'
      : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface',
  ].join(' ');

  const content = (
    <>
      {isActive && (
        <motion.span
          layoutId="bottom-tab-active-pill"
          transition={
            reducedMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 420, damping: 34, mass: 0.8 }
          }
          className="absolute inset-0 rounded-full bg-primary"
          aria-hidden="true"
        />
      )}
      <span className="relative z-10 inline-flex items-center justify-center">
        <Icon name={tab.icon} size={22} strokeWidth={2} />
      </span>
    </>
  );

  if (newTab) {
    return (
      <AppLink to={tab.to} aria-label={tab.label} className={baseClass}>
        {content}
      </AppLink>
    );
  }

  return (
    <NavLink to={tab.to} end={tab.to === '/'} aria-label={tab.label} className={baseClass}>
      {content}
    </NavLink>
  );
}

export function BottomTabBar() {
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 inset-x-0 z-30 max-w-[430px] mx-auto px-md pb-safe pt-sm pointer-events-none"
    >
      <div className="pointer-events-auto rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline p-1 flex items-center justify-between gap-1 shadow-floating-nav">
        {LEFT_TABS.map((tab) => (
          <TabItem key={tab.to} tab={tab} reducedMotion={reducedMotion} />
        ))}

        <motion.button
          type="button"
          onClick={() => openPage('/add', navigate)}
          aria-label="Add transaction"
          whileTap={reducedMotion ? undefined : { scale: 0.94 }}
          transition={{ duration: 0.12, ease: 'easeOut' }}
          className="relative z-20 w-12 h-12 min-w-[48px] min-h-[48px] rounded-full bg-primary text-on-primary inline-flex items-center justify-center shadow-floating-add shrink-0"
        >
          <Icon name="add" size={24} strokeWidth={2.5} />
        </motion.button>

        {RIGHT_TABS.map((tab) => (
          <TabItem key={tab.to} tab={tab} reducedMotion={reducedMotion} />
        ))}
      </div>
    </nav>
  );
}
