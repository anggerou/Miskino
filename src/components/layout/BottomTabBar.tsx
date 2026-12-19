import { NavLink, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Icon, type IconName } from '../ui/Icon';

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

function TabItem({ tab }: { tab: TabDef }) {
  return (
    <NavLink
      to={tab.to}
      end={tab.to === '/'}
      aria-label={tab.label}
      className={({ isActive }) =>
        [
          'flex-1 min-w-0 min-h-[48px] px-1 rounded-full inline-flex items-center justify-center transition-colors duration-state-change ease-state-change',
          isActive
            ? 'bg-primary text-on-primary'
            : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface',
        ].join(' ')
      }
    >
      <Icon name={tab.icon} size={22} strokeWidth={2} />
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
          <TabItem key={tab.to} tab={tab} />
        ))}

        <motion.button
          type="button"
          onClick={() => navigate('/add')}
          aria-label="Add transaction"
          whileTap={reducedMotion ? undefined : { scale: 0.94 }}
          transition={{ duration: 0.12, ease: 'easeOut' }}
          className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-full bg-primary text-on-primary inline-flex items-center justify-center shadow-floating-add shrink-0"
        >
          <Icon name="add" size={24} strokeWidth={2.5} />
        </motion.button>

        {RIGHT_TABS.map((tab) => (
          <TabItem key={tab.to} tab={tab} />
        ))}
      </div>
    </nav>
  );
}
