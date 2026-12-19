import { useEffect, useState } from 'react';
import { Icon } from '../../components/ui';

export function AuthOfflineBanner({ forceVisible = false }: { forceVisible?: boolean }) {
  const [offline, setOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const onOffline = () => setOffline(true);
    const onOnline = () => setOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  if (!offline && !forceVisible) return null;

  return (
    <div
      className="px-lg py-sm rounded-full bg-warning-surface text-on-warning-surface flex items-center gap-sm"
      role="status"
      aria-live="polite"
    >
      <Icon name="wifi_off" size={20} className="shrink-0" />
      <span className="font-label text-label-md">
        No connection. You can continue without an account
      </span>
    </div>
  );
}
