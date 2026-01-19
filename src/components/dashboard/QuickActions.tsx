import { Plus, MapPin, FolderOpen, ClipboardList } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

export function QuickActions() {
  const { user } = useAuth();
  
  const isLeader = user?.role === 'leader';
  const isSupervisor = user?.role === 'supervisor';
  const isManager = user?.role === 'manager';

  return (
    <section className="px-4 py-4">
      <h2 className="section-title mb-3">Ações Rápidas</h2>
      <div className="grid grid-cols-2 gap-3">
        {/* Only Leaders can create new RDOs */}
        {isLeader && (
          <Link to="/rdos/new" className="block">
            <Button variant="accent" className="w-full h-auto py-4 flex-col gap-2">
              <Plus className="w-6 h-6" />
              <span className="text-sm">Novo RDO</span>
            </Button>
          </Link>
        )}
        
        {/* Access active projects - all roles */}
        <Link to="/rdos?status=execution,pending" className="block">
          <Button variant={isLeader ? "outline" : "accent"} className="w-full h-auto py-4 flex-col gap-2">
            <FolderOpen className="w-6 h-6" />
            <span className="text-sm">Obras Ativas</span>
          </Button>
        </Link>

        {/* View all projects */}
        <Link to="/rdos" className="block">
          <Button variant="outline" className="w-full h-auto py-4 flex-col gap-2">
            <ClipboardList className="w-6 h-6" />
            <span className="text-sm">Todas as Obras</span>
          </Button>
        </Link>

        {/* Quick check-in - goes to project selection first */}
        {(isLeader || isSupervisor) && (
          <Link to="/checkin" className="block">
            <Button variant="outline" className="w-full h-auto py-4 flex-col gap-2">
              <MapPin className="w-6 h-6" />
              <span className="text-sm">Check-in</span>
            </Button>
          </Link>
        )}
      </div>

      {/* Info text for supervisors */}
      {isSupervisor && (
        <p className="text-xs text-muted-foreground mt-3 text-center">
          Registros diários devem ser criados dentro de cada obra
        </p>
      )}
    </section>
  );
}
