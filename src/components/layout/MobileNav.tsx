import { Home, FileText, AlertTriangle, ClipboardList, User, Calculator } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { mockAlerts } from '@/data/mockData';

const navItems = [
  { icon: Home, label: 'Início', path: '/' },
  { icon: FileText, label: 'RDOs', path: '/rdos' },
  { icon: AlertTriangle, label: 'Alertas', path: '/alerts' },
  { icon: Calculator, label: 'Preços', path: '/precificador' },
  { icon: User, label: 'Perfil', path: '/profile' },
];

export function MobileNav() {
  const location = useLocation();
  const unacknowledgedAlerts = mockAlerts.filter(a => !a.acknowledged).length;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border safe-area-pb">
      <div className="flex items-center justify-around px-2 py-2">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path || 
            (item.path !== '/' && location.pathname.startsWith(item.path));
          const Icon = item.icon;
          const showBadge = item.path === '/alerts' && unacknowledgedAlerts > 0;

          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "nav-item relative flex-1",
                isActive 
                  ? "text-accent" 
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <div className="relative">
                <Icon className="w-6 h-6" />
                {showBadge && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-destructive-foreground text-xs font-bold rounded-full flex items-center justify-center alert-pulse">
                    {unacknowledgedAlerts}
                  </span>
                )}
              </div>
              <span className="text-xs font-medium">{item.label}</span>
              {isActive && (
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-accent" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
