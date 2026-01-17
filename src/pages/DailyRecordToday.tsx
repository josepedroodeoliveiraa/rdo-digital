import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { useDailyRecords } from '@/hooks/useDailyRecords';
import { mockRDOs } from '@/data/mockData';

/**
 * DailyRecordToday - Date-aware routing component
 * 
 * Route: /rdos/:id/daily-record/today
 * 
 * CRITICAL BEHAVIOR:
 * - ALWAYS resolves to TODAY's record by explicit date comparison (recordDate = today)
 * - NEVER resolves to the most recent record (sorting by date is NOT used)
 * - If no record exists for TODAY, creates a new one with recordDate = today
 * - Multiple records per project ARE allowed (one per date)
 * - recordDate is NEVER null
 * - Missing check-in does NOT block record creation
 */
export default function DailyRecordToday() {
  const { id: rdoId } = useParams();
  const navigate = useNavigate();
  const { getRecordByDate, addRecord } = useDailyRecords(rdoId || '');
  
  const rdo = mockRDOs.find(r => r.id === rdoId);

  useEffect(() => {
    if (!rdoId || !rdo) {
      navigate('/rdos', { replace: true });
      return;
    }

    // Get today's date in local timezone (YYYY-MM-DD)
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    
    console.log(`🔍 [DailyRecordToday] Searching for record where recordDate = ${todayStr} (project: ${rdoId})`);
    
    // EXPLICIT date comparison - NOT sorting, NOT last record
    const existingRecord = getRecordByDate(todayStr);
    
    if (existingRecord) {
      // Found record for TODAY - redirect to it
      console.log(`📂 [DailyRecordToday] Found record for TODAY (${todayStr}):`, existingRecord.id);
      navigate(`/rdos/${rdoId}/daily-record/${existingRecord.id}`, { replace: true });
    } else {
      // NO record for TODAY - create new one
      console.log(`📝 [DailyRecordToday] No record for TODAY (${todayStr}). Creating new record...`);
      
      const newRecord = {
        id: `dr-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        rdoId: rdoId,
        status: 'active' as const,
        date: todayStr, // CRITICAL: recordDate = TODAY, never null
        teamPresent: [],
        servicesDescription: '',
        materialsUsed: [],
        epiChecklist: [],
        epiPhotos: [],
        servicePhotos: [],
        observations: undefined,
        signature: undefined,
        signedAt: undefined,
        isFinalized: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        checkIn: undefined, // Missing check-in does NOT block creation
        checkOut: undefined,
      };
      
      const savedRecord = addRecord(newRecord);
      console.log(`✅ [DailyRecordToday] Created new record for TODAY (${todayStr}):`, savedRecord.id);
      navigate(`/rdos/${rdoId}/daily-record/${savedRecord.id}`, { replace: true });
    }
  }, [rdoId, rdo, getRecordByDate, addRecord, navigate]);

  // Show loading while resolving
  return (
    <AppLayout title="Carregando...">
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-accent" />
          <p className="text-muted-foreground">Abrindo registro de hoje...</p>
        </div>
      </div>
    </AppLayout>
  );
}
