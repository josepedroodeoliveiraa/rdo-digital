export type WorkType = 'own_team' | 'outsourced';

export type PipelineStatus = 
  | 'planning' 
  | 'production' 
  | 'transit' 
  | 'execution' 
  | 'pending' 
  | 'finishing' 
  | 'completed';

export type UserRole = 'leader' | 'supervisor' | 'manager' | 'third_party';

export type RequestType = 'material' | 'tool';
export type RequestReason = 'missing' | 'lost' | 'damaged' | 'technical_adjustment';
export type RequestUrgency = 'low' | 'medium' | 'high' | 'critical';
export type RequestStatus = 
  | 'created' 
  | 'analyzing' 
  | 'approved' 
  | 'rejected' 
  | 'in_progress' 
  | 'completed' 
  | 'cancelled';

export type RDOValidationStatus = 'approved' | 'approved_with_remarks' | 'rejected';

// Scaffold validation status at project level
// Status flow: pending → approved OR pending → rejected
export type ScaffoldValidationStatus = 
  | 'pending'           // Initial status - no validation yet
  | 'approved'          // Approved by supervisor
  | 'rejected';         // Rejected by supervisor

export interface ScaffoldValidationHistory {
  status: ScaffoldValidationStatus;
  responsibleId: string;
  responsibleName: string;
  date: string;          // ISO date string
  time: string;          // HH:mm format
  photo?: string;
  checklist?: {
    structureAssembled: boolean;
    guardrails: boolean;
    toeBoards: boolean;
    safeAccess: boolean;
  };
  rejectionReason?: string;
}

export interface ScaffoldValidation {
  status: ScaffoldValidationStatus;
  responsibleId: string;          // Current responsible user ID
  responsibleName: string;        // Current responsible user name
  lastValidationDate: string;     // ISO date of last status change
  lastValidationTime: string;     // HH:mm of last status change
  rejectionReason?: string;
  photo?: string;
  checklist?: {
    structureAssembled: boolean;
    guardrails: boolean;
    toeBoards: boolean;
    safeAccess: boolean;
  };
  history: ScaffoldValidationHistory[];  // All status transitions
}

export interface User {
  id: string;
  name: string;
  role: UserRole;
  email: string;
  avatar?: string;
}

export interface Location {
  latitude: number;
  longitude: number;
  address: string;
  city: string;
  state: string;
}

export interface RDO {
  id: string;
  client: string;
  location: Location;
  orderId: string;
  contractObject: string;
  startDate: string;
  endDate: string;
  workType: WorkType;
  supervisorId: string;
  status: PipelineStatus;
  equipmentInstalled: string[];
  equipmentRemoved: string[];
  validationStatus?: RDOValidationStatus;
  validationComment?: string;
  validatedAt?: string;
  validatedBy?: string;
  scaffoldValidation?: ScaffoldValidation;
  dailyRecords: DailyRecord[];
  siteVisits: SiteVisit[];
  requests: Request[];
  createdAt: string;
  updatedAt: string;
}

// Supervisor Site Visit - separate from Daily Records
export interface SiteVisit {
  id: string;
  rdoId: string;
  supervisorId: string;
  supervisorName: string;
  date: string;
  checkIn: {
    time: string;
    location: Location;
    photo: string;
  };
  checkOut?: {
    time: string;
    location: Location;
  };
  purpose: 'routine' | 'inspection' | 'issue_resolution' | 'client_meeting' | 'other';
  observations: string;
  issues: string[];
  recommendations: string[];
  photos: Photo[];
  signature?: string;
  signedAt?: string;
  isFinalized: boolean;
  createdAt: string;
  updatedAt: string;
}

// Daily Log status - always starts as 'active' when created
export type DailyRecordStatus = 'active' | 'finalized' | 'archived';

export interface DailyRecord {
  id: string;
  rdoId: string;
  date: string;
  status: DailyRecordStatus; // Default: 'active' - immediately visible in project
  checkIn?: {
    time: string;
    location: Location;
    photo: string;
  };
  checkOut?: {
    time: string;
    location: Location;
  };
  teamPresent: TeamMember[];
  servicesDescription: string;
  occurrences?: string;
  stoppages?: string;
  impediments?: string;
  materialsUsed: string[];
  epiChecklist: EPICheckItem[];
  epiPhotos: Photo[];
  servicePhotos: Photo[];
  observations?: string;
  signature?: string;
  signedAt?: string;
  isFinalized: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  present: boolean;
}

export interface EPICheckItem {
  id: string;
  name: string;
  checked: boolean;
}

export interface Photo {
  id: string;
  url: string;
  type: 'before' | 'during' | 'after' | 'epi';
  caption?: string;
  takenAt: string;
  location?: Location;
}

export interface Request {
  id: string;
  rdoId: string;
  dailyRecordId?: string;
  type: RequestType;
  description: string;
  quantity: number;
  reason: RequestReason;
  urgency: RequestUrgency;
  fulfillmentSource?: 'external_purchase' | 'stock' | 'reallocation';
  photos: Photo[];
  impact: ('deadline' | 'cost')[];
  status: RequestStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  statusHistory: StatusChange[];
}

export interface StatusChange {
  status: RequestStatus;
  changedBy: string;
  changedAt: string;
  comment?: string;
}

export interface Alert {
  id: string;
  rdoId: string;
  type: 
    | 'no_daily_record' 
    | 'no_checkin' 
    | 'no_epi_photos' 
    | 'no_service_photos' 
    | 'blocked'
    | 'deadline_d7'
    | 'deadline_d3'
    | 'deadline_d1'
    | 'deadline_overdue'
    | 'deadline_escalated';
  message: string;
  severity: 'warning' | 'error' | 'critical';
  createdAt: string;
  acknowledged: boolean;
}
