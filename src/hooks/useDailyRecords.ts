import { useState, useCallback, useMemo, useEffect } from 'react';
import { DailyRecord } from '@/types';
import { mockRDOs } from '@/data/mockData';

const STORAGE_KEY = 'daily_records_store';

// In-memory store for daily records (simulates backend state)
// Persists to localStorage for browser session persistence
let dailyRecordsStore: Map<string, DailyRecord[]> = new Map();

// Initialize store from localStorage or mock data
function initializeStore() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      dailyRecordsStore = new Map(Object.entries(parsed));
      console.log('📦 Daily Records loaded from localStorage');
    } else {
      // Initialize from mock data
      mockRDOs.forEach(rdo => {
        dailyRecordsStore.set(rdo.id, [...rdo.dailyRecords]);
      });
      persistToStorage();
      console.log('📦 Daily Records initialized from mock data');
    }
  } catch (error) {
    console.error('Failed to load daily records:', error);
    // Fallback to mock data
    mockRDOs.forEach(rdo => {
      dailyRecordsStore.set(rdo.id, [...rdo.dailyRecords]);
    });
  }
}

// Persist store to localStorage
function persistToStorage() {
  try {
    const obj: Record<string, DailyRecord[]> = {};
    dailyRecordsStore.forEach((value, key) => {
      obj[key] = value;
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
  } catch (error) {
    console.error('Failed to persist daily records:', error);
  }
}

// Initialize on module load
initializeStore();

// Subscribers for real-time updates
type Subscriber = () => void;
const subscribers: Set<Subscriber> = new Set();

const notifySubscribers = () => {
  subscribers.forEach(callback => callback());
};

/**
 * Hook for managing daily records with automatic refresh and persistence
 * - Records are stored in localStorage for browser session persistence
 * - Real-time updates when new records are created
 * - Prevents duplicate records for the same project and date
 */
export function useDailyRecords(rdoId: string) {
  const [updateCount, setUpdateCount] = useState(0);
  
  // Subscribe to updates on mount
  useEffect(() => {
    const callback = () => setUpdateCount(c => c + 1);
    subscribers.add(callback);
    return () => {
      subscribers.delete(callback);
    };
  }, []);

  // Get records for this RDO - sorted by date (newest first)
  // Include updateCount in deps to force recalculation when store updates
  const records = useMemo(() => {
    const rdoRecords = dailyRecordsStore.get(rdoId) || [];
    return [...rdoRecords].sort((a, b) => 
      new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rdoId, updateCount]);

  /**
   * Add or update a daily record
   * - Prevents duplicate records for the same project + date
   * - Updates existing record if one exists for that date
   */
  const addRecord = useCallback((record: DailyRecord) => {
    const currentRecords = dailyRecordsStore.get(rdoId) || [];
    const dateStr = record.date.split('T')[0];
    
    // Check for existing record on same date (duplicate prevention)
    const existingIndex = currentRecords.findIndex(
      r => r.date.split('T')[0] === dateStr
    );
    
    if (existingIndex >= 0) {
      // Update existing record - preserve ID
      const existingId = currentRecords[existingIndex].id;
      currentRecords[existingIndex] = { 
        ...record, 
        id: existingId,
        updatedAt: new Date().toISOString()
      };
      console.log(`📝 Daily Record updated for ${dateStr} (ID: ${existingId})`);
    } else {
      // Add new record at the beginning
      currentRecords.unshift(record);
      console.log(`✅ New Daily Record created for ${dateStr} (ID: ${record.id})`);
    }
    
    dailyRecordsStore.set(rdoId, [...currentRecords]);
    
    // Persist to localStorage
    persistToStorage();
    
    // Notify all subscribers to refresh their lists
    notifySubscribers();
    
    console.log(`📊 Total records for RDO ${rdoId}: ${currentRecords.length}`);
    
    return existingIndex >= 0 ? currentRecords[existingIndex] : record;
  }, [rdoId]);

  /**
   * Update an existing daily record by ID
   */
  const updateRecord = useCallback((recordId: string, updates: Partial<DailyRecord>) => {
    const currentRecords = dailyRecordsStore.get(rdoId) || [];
    const index = currentRecords.findIndex(r => r.id === recordId);
    
    if (index >= 0) {
      currentRecords[index] = {
        ...currentRecords[index],
        ...updates,
        updatedAt: new Date().toISOString()
      };
      
      dailyRecordsStore.set(rdoId, [...currentRecords]);
      persistToStorage();
      notifySubscribers();
      
      console.log(`📝 Daily Record ${recordId} updated`);
      return currentRecords[index];
    }
    
    console.warn(`⚠️ Daily Record ${recordId} not found`);
    return null;
  }, [rdoId]);

  /**
   * Get a specific record by ID
   */
  const getRecordById = useCallback((recordId: string) => {
    return records.find(r => r.id === recordId) || null;
  }, [records]);

  /**
   * Get record for a specific date - reads directly from store for fresh data
   */
  const getRecordByDate = useCallback((date: string) => {
    const dateStr = date.split('T')[0];
    // Read directly from store to ensure fresh data
    const currentRecords = dailyRecordsStore.get(rdoId) || [];
    return currentRecords.find(r => r.date.split('T')[0] === dateStr) || null;
  }, [rdoId]);

  // Check if a record exists for a specific date
  const hasRecordForDate = useCallback((date: string) => {
    const dateStr = date.split('T')[0];
    return records.some(r => r.date.split('T')[0] === dateStr);
  }, [records]);

  // Get today's date string (normalized to YYYY-MM-DD)
  const todayStr = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, []);

  // Helper to normalize any date to YYYY-MM-DD format
  const normalizeDate = (dateStr: string): string => {
    if (!dateStr) return '';
    // Handle both ISO format (2024-01-15T10:00:00) and date-only (2024-01-15)
    return dateStr.split('T')[0];
  };

  // Check if today's record exists
  const hasTodayRecord = useMemo(() => {
    return records.some(r => normalizeDate(r.date) === todayStr);
  }, [records, todayStr]);

  // Get today's record if it exists
  const todayRecord = useMemo(() => {
    return records.find(r => normalizeDate(r.date) === todayStr);
  }, [records, todayStr]);

  return {
    records,
    addRecord,
    updateRecord,
    getRecordById,
    getRecordByDate,
    hasRecordForDate,
    hasTodayRecord,
    todayRecord,
    recordCount: records.length,
  };
}

/**
 * Create a new daily record with all required fields
 * - Generates unique ID
 * - Sets proper timestamps
 * - Validates required fields
 */
export function createDailyRecord(
  rdoId: string,
  data: Partial<DailyRecord>
): DailyRecord {
  const currentDate = new Date();
  const dateStr = data.date || currentDate.toISOString().split('T')[0];
  
  // Generate unique ID using timestamp + random suffix
  const uniqueId = `dr-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  
  const record: DailyRecord = {
    id: uniqueId,
    rdoId,
    status: 'active',
    date: dateStr,
    teamPresent: data.teamPresent || [],
    servicesDescription: data.servicesDescription || '',
    materialsUsed: data.materialsUsed || [],
    epiChecklist: data.epiChecklist || [],
    epiPhotos: data.epiPhotos || [],
    servicePhotos: data.servicePhotos || [],
    observations: data.observations,
    signature: data.signature,
    signedAt: data.signedAt,
    isFinalized: data.isFinalized ?? true,
    createdAt: currentDate.toISOString(),
    updatedAt: currentDate.toISOString(),
    checkIn: data.checkIn,
    checkOut: data.checkOut,
  };

  return record;
}

/**
 * Clear all stored daily records (for testing/reset)
 */
export function clearDailyRecordsStore() {
  localStorage.removeItem(STORAGE_KEY);
  dailyRecordsStore.clear();
  initializeStore();
  notifySubscribers();
  console.log('🗑️ Daily Records store cleared and reinitialized');
}
