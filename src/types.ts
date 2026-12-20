export type UserRole = 'admin' | 'trainer' | 'participant';

export type WorkshopCategory =
  | 'Tailoring'
  | 'Computer Usage'
  | 'First Aid'
  | 'Communication Skills'
  | 'Entrepreneurship'
  | 'Other';

export type WorkshopStatus = 'Active' | 'Upcoming' | 'Completed' | 'Cancelled';
export type AttendanceStatus = 'Present' | 'Absent' | 'Late';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  trainerId?: number | null;
  participantId?: number | null;
}

export interface AuthStatus {
  adminClaimed: boolean;
  hasEnvAdminPasscode: boolean;
  adminEmail: string;
  demoTrainerEmail: string | null;
  demoParticipantEmail: string | null;
}

export interface Workshop {
  id: number;
  title: string;
  category: WorkshopCategory;
  description: string;
  trainerId: number | null;
  trainerName: string | null;
  trainerSpecialty: string | null;
  location: string;
  scheduleDate: string;
  startTime: string;
  endTime: string;
  totalSessions: number;
  capacity: number;
  status: WorkshopStatus;
  imageUrl: string;
  enrolledCount: number;
  attendanceRate: number | null;
  isEnrolled?: boolean;
}

export interface Trainer {
  id: number;
  userId: number;
  name: string;
  email: string;
  specialty: string;
  bio: string;
  phone: string;
  workshopCount: number;
  activeParticipants: number;
}

export interface Participant {
  id: number;
  userId: number;
  name: string;
  email: string;
  phone: string;
  neighborhood: string;
  skillInterest: string;
  emergencyContact: string;
  createdAt: string;
  enrolledCount: number;
  enrolledWorkshops: string | null;
  totalMarked: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  attendanceRate: number;
}

export interface Registration {
  id: number;
  workshopId: number;
  participantId: number;
  status: 'Confirmed' | 'Cancelled';
  registeredAt: string;
  workshopTitle: string;
  category: WorkshopCategory;
  location: string;
  scheduleDate: string;
  startTime: string;
  endTime: string;
  workshopStatus: WorkshopStatus;
  capacity: number;
  trainerName: string | null;
  participantName: string;
  participantEmail: string;
  attendanceRate: number;
}

export interface AttendanceRecord {
  id: number;
  workshopId: number;
  workshopTitle: string;
  category: WorkshopCategory;
  participantId: number;
  participantName: string;
  participantEmail: string;
  sessionDate: string;
  status: AttendanceStatus;
  notes: string;
  markedAt: string;
}

export interface RosterMember {
  participantId: number;
  name: string;
  email: string;
  phone: string;
  neighborhood: string;
  currentStatus: AttendanceStatus | null;
  currentNotes: string | null;
  totalMarked: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  attendanceRate: number;
}

export interface WorkshopReport {
  id: number;
  title: string;
  category: WorkshopCategory;
  location: string;
  scheduleDate: string;
  startTime: string;
  endTime: string;
  capacity: number;
  status: WorkshopStatus;
  trainerName: string | null;
  enrolledCount: number;
  fillRate: number;
  sessionsLogged: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  totalMarked: number;
  attendanceRate: number;
  participants: Array<{
    participantId: number;
    name: string;
    email: string;
    phone: string;
    neighborhood: string;
    registeredAt: string;
    presentCount: number;
    lateCount: number;
    absentCount: number;
    totalMarked: number;
    attendanceRate: number;
  }>;
}

export interface DashboardStats {
  role: UserRole;
  kpis: {
    totalParticipants?: number;
    totalWorkshops?: number;
    activeWorkshops?: number;
    upcomingWorkshops?: number;
    totalAttendanceRecords?: number;
    overallAttendanceRate?: number;
    enrolledWorkshops?: number;
    sessionsAttended?: number;
    totalSessionsMarked?: number;
    attendanceRate?: number;
    presentCount: number;
    lateCount: number;
    absentCount: number;
  };
  recentRegistrations?: Array<{
    id: number;
    registeredAt: string;
    status: string;
    participantName: string;
    participantEmail: string;
    workshopId: number;
    workshopTitle: string;
    category: string;
  }>;
  upcomingWorkshops: Array<{
    id: number;
    title: string;
    category: string;
    location: string;
    scheduleDate: string;
    startTime: string;
    endTime: string;
    capacity?: number;
    enrolledCount?: number;
    status: string;
    trainerName: string | null;
  }>;
  workshopChartStats?: Array<{
    id: number;
    name: string;
    fullTitle: string;
    category: string;
    enrolled: number;
    capacity: number;
    attendanceRate: number;
  }>;
  attendanceTrend?: Array<{
    date: string;
    present: number;
    late: number;
    absent: number;
  }>;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
