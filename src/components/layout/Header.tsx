import { Bell, Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { mockAlerts } from '@/data/mockData';
import { useAuth } from '@/contexts/AuthContext';

interface HeaderProps {
  title?: string;
  showBack?: boolean;
}

export function Header({ title = 'RDO Digital' }: HeaderProps) {
  const { user } = useAuth();
  const unacknowledgedAlerts = mockAlerts.filter(a => !a.acknowledged).length;

  return (
    <header className="sticky top-0 z-40 bg-primary text-primary-foreground safe-area-pt">
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-accent flex items-center justify-center">
            <span className="text-accent-foreground font-bold text-lg">RD</span>
          </div>
          <div>
            <h1 className="font-bold text-lg">{title}</h1>
            <p className="text-xs text-primary-foreground/70">{user?.name || 'Usuário'}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon-sm" className="relative text-primary-foreground hover:bg-primary-foreground/10">
            <Bell className="w-5 h-5" />
            {unacknowledgedAlerts > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-destructive-foreground text-xs font-bold rounded-full flex items-center justify-center">
                {unacknowledgedAlerts}
              </span>
            )}
          </Button>
          <Button variant="ghost" size="icon-sm" className="text-primary-foreground hover:bg-primary-foreground/10">
            <Menu className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </header>
  );
}
