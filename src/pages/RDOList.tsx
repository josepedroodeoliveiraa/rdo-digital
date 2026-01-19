import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RDOCard } from '@/components/rdo/RDOCard';
import { StatusFilter } from '@/components/rdo/StatusFilter';
import { mockRDOs } from '@/data/mockData';
import { PipelineStatus } from '@/types';
import { Link } from 'react-router-dom';
import { hasAnyRisk } from '@/lib/riskAnalysis';
import { useAuth } from '@/contexts/AuthContext';

type FilterType = PipelineStatus | 'all' | 'at_risk';

export default function RDOList() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get('status') as PipelineStatus | null;
  const initialFilter = searchParams.get('filter');
  
  const getInitialFilter = (): FilterType => {
    if (initialFilter === 'at_risk') return 'at_risk';
    if (initialStatus) return initialStatus;
    return 'all';
  };

  const [statusFilter, setStatusFilter] = useState<FilterType>(getInitialFilter());
  const [searchQuery, setSearchQuery] = useState('');

  // Update filter when URL params change
  useEffect(() => {
    setStatusFilter(getInitialFilter());
  }, [searchParams]);

  const filteredRDOs = mockRDOs.filter((rdo) => {
    // Handle at_risk filter
    if (statusFilter === 'at_risk') {
      return hasAnyRisk(rdo);
    }
    
    const matchesStatus = statusFilter === 'all' || rdo.status === statusFilter;
    const matchesSearch = 
      rdo.client.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rdo.location.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rdo.orderId.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const isLeader = user?.role === 'leader';

  return (
    <AppLayout title="Obras (RDOs)">
      <div className="animate-fade-in">
        <div className="px-4 pt-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder="Buscar por cliente, cidade ou pedido..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-12"
            />
          </div>
        </div>

        <StatusFilter value={statusFilter} onChange={setStatusFilter} />

        <div className="px-4 space-y-3 pb-4">
          {filteredRDOs.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Nenhum RDO encontrado</p>
            </div>
          ) : (
            filteredRDOs.map((rdo) => (
              <RDOCard key={rdo.id} rdo={rdo} />
            ))
          )}
        </div>

        {/* Only show FAB for leaders */}
        {isLeader && (
          <Link
            to="/rdos/new"
            className="fixed bottom-24 right-4 z-40"
          >
            <Button variant="accent" size="lg" className="rounded-full shadow-lg w-14 h-14 p-0">
              <Plus className="w-6 h-6" />
            </Button>
          </Link>
        )}
      </div>
    </AppLayout>
  );
}
