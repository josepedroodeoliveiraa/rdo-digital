import { useState, useCallback, useMemo } from 'react';
import { DailyRecord } from '@/types';
import { mockRDOs } from '@/data/mockData';

// In-memory store for daily records (simulates backend state)
// This allows immediate updates without page reload
let dailyRecordsStore: Map<string, DailyRecord[]> = new Map();

// Initialize store from mock data
mockRDOs.forEach(rdo => {
  dailyRecordsStore.set(rdo.id, [...rdo.dailyRecords]);
});

// Subscribers for real-time updates
type Subscriber = () => void;
const subscribers: Set<Subscriber> = new Set();

const notifySubscribers = () => {
  subscribers.forEach(callback => callback());
};

/**
 * Hook for managing daily records with automatic refresh
 * Provides real-time updates when new records are created
 */
export function useDailyRecords(rdoId: string) {
  const [, forceUpdate] = useState({});
  
  // Subscribe to updates
  const subscribe = useCallback(() => {
    const callback = () => forceUpdate({});
    subscribers.add(callback);
    return () => {
      subscribers.delete(callback);
    };
  }, []);

  // Get records for this RDO
  const records = useMemo(() => {
    return dailyRecordsStore.get(rdoId) || [];
  }, [rdoId]);

  // Add a new daily record - immediately updates all subscribers
  const addRecord = useCallback((record: DailyRecord) => {
    const currentRecords = dailyRecordsStore.get(rdoId) || [];
    
    // Prevent duplicate records for the same date
    const existingIndex = currentRecords.findIndex(
      r => r.date.split('T')[0] === record.date.split('T')[0]
    );
    
    if (existingIndex >= 0) {
      // Update existing record
      currentRecords[existingIndex] = record;
    } else {
      // Add new record
      currentRecords.unshift(record); // Add to beginning (most recent first)
    }
    
    dailyRecordsStore.set(rdoId, [...currentRecords]);
    
    // Notify all subscribers to refresh their lists
    notifySubscribers();
    
    console.log(`📋 Daily Record list refreshed for RDO ${rdoId}`);
    console.log(`📊 Total records: ${currentRecords.length}`);
    
    return record;
  }, [rdoId]);

  // Check if a record exists for a specific date
  const hasRecordForDate = useCallback((date: string) => {
    const dateStr = date.split('T')[0];
    return records.some(r => r.date.split('T')[0] === dateStr);
  }, [records]);

  // Check if today's record exists
  const hasTodayRecord = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return records.some(r => r.date.split('T')[0] === today);
  }, [records]);

  // Get today's record if it exists
  const todayRecord = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return records.find(r => r.date.split('T')[0] === today);
  }, [records]);

  return {
    records,
    addRecord,
    hasRecordForDate,
    hasTodayRecord,
    todayRecord,
    subscribe,
    recordCount: records.length,
  };
}

/**
 * Create a new daily record with all required fields
 */
export function createDailyRecord(
  rdoId: string,
  data: Partial<DailyRecord>
): DailyRecord {
  const currentDate = new Date();
  const dateStr = currentDate.toISOString().split('T')[0];
  
  const record: DailyRecord = {
    id: `dr-${Date.now()}`,
    rdoId,
    status: 'active',
    date: dateStr,
    teamPresent: [],
    servicesDescription: data.servicesDescription || '',
    materialsUsed: [],
    epiChecklist: [],
    epiPhotos: data.epiPhotos || [],
    servicePhotos: data.servicePhotos || [],
    isFinalized: true,
    createdAt: currentDate.toISOString(),
    updatedAt: currentDate.toISOString(),
    ...data,
  };

  return record;
}
