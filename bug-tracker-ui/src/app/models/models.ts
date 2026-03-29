export interface User {
  id: number;
  name: string;
  email: string;
  companyId: number;
  companyName: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Company {
  id: number;
  name: string;
  description?: string;
}

export interface TeamMember {
  userId: number;
  name: string;
  email: string;
  role: string;
  joinedAt: string;
}

export interface Team {
  id: number;
  name: string;
  description?: string;
  companyId: number;
  createdByUserId: number;
  createdByName: string;
  createdAt: string;
  isActive: boolean;
  members: TeamMember[];
  currentUserRole?: string;
}

export interface Bug {
  id: number;
  title: string;
  description?: string;
  type: string;
  status: string;
  priority: string;
  createdByUserId: number;
  createdByName: string;
  assignedToUserId?: number;
  assignedToName?: string;
  teamId?: number;
  teamName?: string;
  createdAt: string;
  updatedAt?: string;
  dueDate?: string;
}

export interface TeamInvitation {
  id: number;
  teamId: number;
  teamName: string;
  userId: number;
  userName: string;
  userEmail: string;
  type: string;
  status: string;
  createdAt: string;
  initiatedByName: string;
}

export interface NotificationSummary {
  pendingInvitationsCount: number;
  pendingJoinRequestsCount: number;
  pendingBugApprovalsCount: number;
  pendingInvitations: TeamInvitation[];
  pendingJoinRequests: TeamInvitation[];
  pendingBugApprovals: Bug[];
}
