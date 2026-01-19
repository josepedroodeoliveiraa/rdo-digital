import { User, Settings, LogOut, ChevronRight, Shield, Bell, HelpCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';

const menuItems = [
  { icon: Bell, label: 'Notificações', path: '/settings/notifications' },
  { icon: Shield, label: 'Segurança', path: '/settings/security' },
  { icon: Settings, label: 'Configurações', path: '/settings' },
  { icon: HelpCircle, label: 'Ajuda e Suporte', path: '/help' },
];

const roleLabels: Record<string, string> = {
  leader: 'Líder de Obra',
  supervisor: 'Supervisor Regional',
  manager: 'Gestor',
  third_party: 'Encarregado Terceiro',
};

export default function Profile() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <AppLayout title="Perfil">
      <div className="animate-fade-in">
        {/* Profile Header */}
        <div className="px-4 py-6 bg-primary text-primary-foreground">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full bg-accent flex items-center justify-center">
              <User className="w-10 h-10 text-accent-foreground" />
            </div>
            <div>
              <h2 className="text-xl font-bold">{user?.name || 'Usuário'}</h2>
              <p className="text-primary-foreground/70">{roleLabels[user?.role || 'third_party']}</p>
              <p className="text-sm text-primary-foreground/60">{user?.email}</p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 px-4 py-4">
          <div className="touch-card text-center">
            <p className="text-2xl font-bold text-foreground">12</p>
            <p className="text-xs text-muted-foreground">Obras Ativas</p>
          </div>
          <div className="touch-card text-center">
            <p className="text-2xl font-bold text-foreground">48</p>
            <p className="text-xs text-muted-foreground">Registros</p>
          </div>
          <div className="touch-card text-center">
            <p className="text-2xl font-bold text-foreground">156</p>
            <p className="text-xs text-muted-foreground">Fotos</p>
          </div>
        </div>

        {/* Menu */}
        <div className="px-4 py-4 space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                className="touch-card flex items-center gap-4 w-full text-left"
              >
                <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                  <Icon className="w-5 h-5 text-secondary-foreground" />
                </div>
                <span className="flex-1 font-medium text-foreground">{item.label}</span>
                <ChevronRight className="w-5 h-5 text-muted-foreground" />
              </button>
            );
          })}
        </div>

        {/* Logout */}
        <div className="px-4 py-4">
          <Button variant="destructive" className="w-full" size="lg" onClick={handleLogout}>
            <LogOut className="w-5 h-5 mr-2" />
            Sair
          </Button>
        </div>

        {/* Version */}
        <div className="px-4 py-4 text-center">
          <p className="text-xs text-muted-foreground">RDO Digital v1.0.0</p>
        </div>
      </div>
    </AppLayout>
  );
}
