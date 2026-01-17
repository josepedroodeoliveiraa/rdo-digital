import { Plus, MapPin, Camera, ClipboardCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';

export function QuickActions() {
  return (
    <section className="px-4 py-4">
      <h2 className="section-title mb-3">Ações Rápidas</h2>
      <div className="grid grid-cols-2 gap-3">
        <Link to="/rdos/new" className="block">
          <Button variant="accent" className="w-full h-auto py-4 flex-col gap-2">
            <Plus className="w-6 h-6" />
            <span className="text-sm">Novo RDO</span>
          </Button>
        </Link>
        <Link to="/checkin" className="block">
          <Button variant="outline" className="w-full h-auto py-4 flex-col gap-2">
            <MapPin className="w-6 h-6" />
            <span className="text-sm">Check-in</span>
          </Button>
        </Link>
        <Link to="/daily-record" className="block">
          <Button variant="outline" className="w-full h-auto py-4 flex-col gap-2">
            <ClipboardCheck className="w-6 h-6" />
            <span className="text-sm">Registro Diário</span>
          </Button>
        </Link>
        <Link to="/photo-capture" className="block">
          <Button variant="outline" className="w-full h-auto py-4 flex-col gap-2">
            <Camera className="w-6 h-6" />
            <span className="text-sm">Fotos</span>
          </Button>
        </Link>
      </div>
    </section>
  );
}
