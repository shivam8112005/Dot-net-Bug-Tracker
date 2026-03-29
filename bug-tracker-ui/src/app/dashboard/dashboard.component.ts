import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../services/api.service';
import { AuthService } from '../services/auth.service';
import { Bug, NotificationSummary, Team, User } from '../models/models';
import { SidebarComponent } from '../shared/sidebar/sidebar.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, SidebarComponent],
  template: `
    <div class="app-shell">
      <app-sidebar></app-sidebar>
      <main class="main-content">

        <!-- Page Header -->
        <div class="page-header">
          <div class="page-header-row">
            <div>
              <div class="page-title">👋 Welcome, {{ user?.name }}</div>
              <div class="page-subtitle">Here's what's happening across your workspace</div>
            </div>
          </div>
        </div>

        <!-- Stats row -->
        <div class="grid-4" style="margin-bottom:28px">
          <div class="stat-card">
            <div class="stat-icon" style="background:#EEF2FF">🐛</div>
            <div class="stat-value">{{ personalBugs.length }}</div>
            <div class="stat-label">Personal Bugs</div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background:#ECFDF5">👥</div>
            <div class="stat-value">{{ teams.length }}</div>
            <div class="stat-label">My Teams</div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background:#FEF3C7">📬</div>
            <div class="stat-value">{{ totalNotifications }}</div>
            <div class="stat-label">Pending Actions</div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background:#DBEAFE">✅</div>
            <div class="stat-value">{{ completedCount }}</div>
            <div class="stat-label">Bugs Resolved</div>
          </div>
        </div>

        <!-- Notifications -->
        <div *ngIf="notifications && totalNotifications > 0" class="card" style="margin-bottom:24px; border-left: 4px solid var(--warning)">
          <div class="card-header">
            <div class="card-title">🔔 Pending Actions ({{ totalNotifications }})</div>
          </div>

          <!-- Invitations -->
          <div *ngIf="notifications.pendingInvitations.length > 0" id="invitations">
            <div style="font-size:13px;font-weight:700;color:var(--text-secondary);margin-bottom:8px">Team Invitations</div>
            <div *ngFor="let inv of notifications.pendingInvitations" style="display:flex;align-items:center;justify-content:space-between;padding:10px;background:#F8FAFC;border-radius:8px;margin-bottom:6px">
              <div>
                <span style="font-weight:600">{{ inv.teamName }}</span>
                <span style="color:var(--text-secondary);font-size:13px"> — invited by {{ inv.initiatedByName }}</span>
              </div>
              <div style="display:flex;gap:6px">
                <button class="btn btn-success btn-sm" (click)="respondInvitation(inv.id, true)">Accept</button>
                <button class="btn btn-secondary btn-sm" (click)="respondInvitation(inv.id, false)">Decline</button>
              </div>
            </div>
          </div>

          <!-- Join Requests (for admins) -->
          <div *ngIf="notifications.pendingJoinRequests.length > 0" style="margin-top:12px" id="join-requests">
            <div style="font-size:13px;font-weight:700;color:var(--text-secondary);margin-bottom:8px">Join Requests</div>
            <div *ngFor="let req of notifications.pendingJoinRequests" style="display:flex;align-items:center;justify-content:space-between;padding:10px;background:#F8FAFC;border-radius:8px;margin-bottom:6px">
              <div>
                <span style="font-weight:600">{{ req.userName }}</span>
                <span style="color:var(--text-secondary);font-size:13px"> wants to join {{ req.teamName }}</span>
              </div>
              <div style="display:flex;gap:6px">
                <button class="btn btn-success btn-sm" (click)="respondJoinRequest(req.id, true)">Accept</button>
                <button class="btn btn-secondary btn-sm" (click)="respondJoinRequest(req.id, false)">Reject</button>
              </div>
            </div>
          </div>

          <!-- Bug Approvals -->
          <div *ngIf="notifications.pendingBugApprovals.length > 0" style="margin-top:12px" id="approvals">
            <div style="font-size:13px;font-weight:700;color:var(--text-secondary);margin-bottom:8px">Bug Completion Approvals</div>
            <div *ngFor="let bug of notifications.pendingBugApprovals" style="display:flex;align-items:center;justify-content:space-between;padding:10px;background:#F8FAFC;border-radius:8px;margin-bottom:6px">
              <div>
                <span style="font-weight:600">{{ bug.title }}</span>
                <span style="color:var(--text-secondary);font-size:13px"> — {{ bug.teamName }} · by {{ bug.assignedToName }}</span>
              </div>
              <div style="display:flex;gap:6px">
                <button class="btn btn-success btn-sm" (click)="approveBug(bug.id)">Approve</button>
              </div>
            </div>
          </div>
        </div>

        <!-- Two columns: Personal Bugs + Teams -->
        <div class="grid-2">
          <!-- Personal Bugs -->
          <div class="card">
            <div class="card-header">
              <div class="card-title">🔍 My Personal Bugs</div>
              <a routerLink="/bugs/personal" class="btn btn-outline btn-sm" id="view-all-bugs-btn">View All</a>
            </div>
            <div *ngIf="personalBugs.length === 0" class="empty-state">
              <div class="empty-state-icon">🎉</div>
              <div class="empty-state-text">No personal bugs!</div>
              <div class="empty-state-sub">Go to My Bugs to track tasks</div>
            </div>
            <div *ngFor="let bug of personalBugs.slice(0,5)" style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border)">
              <div>
                <div style="font-weight:600;font-size:14px">{{ bug.title }}</div>
                <div style="font-size:12px;color:var(--text-muted);margin-top:2px">{{ bug.createdAt | date:'mediumDate' }}</div>
              </div>
              <span class="badge" [ngClass]="getBugBadgeClass(bug.status)">{{ bug.status }}</span>
            </div>
          </div>

          <!-- My Teams -->
          <div class="card">
            <div class="card-header">
              <div class="card-title">👥 My Teams</div>
              <button class="btn btn-primary btn-sm" (click)="showCreateTeam = true" id="create-team-btn">+ New Team</button>
            </div>
            <div *ngIf="teams.length === 0" class="empty-state">
              <div class="empty-state-icon">🚀</div>
              <div class="empty-state-text">No teams yet</div>
              <div class="empty-state-sub">Create or join a team</div>
            </div>
            <a *ngFor="let team of teams" [routerLink]="['/teams', team.id]" class="team-card" style="margin-bottom:10px" [id]="'team-' + team.id">
              <div class="team-name">{{ team.name }}</div>
              <div class="team-desc">{{ team.description }}</div>
              <div class="team-meta">
                <span>👤 {{ team.members.length }} members</span>
                <span class="badge" [ngClass]="team.currentUserRole === 'Admin' ? 'badge-admin' : 'badge-developer'">{{ team.currentUserRole }}</span>
              </div>
            </a>
          </div>
        </div>

        <!-- Create Team Modal -->
        <div class="modal-backdrop" *ngIf="showCreateTeam" (click)="showCreateTeam = false">
          <div class="modal" (click)="$event.stopPropagation()">
            <div class="modal-title">Create New Team</div>
            <div class="form-group">
              <label class="form-label">Team Name</label>
              <input class="form-control" [(ngModel)]="newTeam.name" placeholder="e.g. Frontend Team" id="team-name-input">
            </div>
            <div class="form-group">
              <label class="form-label">Description</label>
              <textarea class="form-control" [(ngModel)]="newTeam.description" placeholder="What does this team work on?"></textarea>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary" (click)="showCreateTeam = false">Cancel</button>
              <button class="btn btn-primary" (click)="createTeam()" id="create-team-submit">Create Team</button>
            </div>
          </div>
        </div>

      </main>
    </div>
  `
})
export class DashboardComponent implements OnInit {
  user: User | null = null;
  teams: Team[] = [];
  personalBugs: Bug[] = [];
  notifications: NotificationSummary | null = null;
  showCreateTeam = false;
  newTeam = { name: '', description: '' };

  constructor(private api: ApiService, private auth: AuthService) {}

  ngOnInit() {
    this.user = this.auth.getCurrentUser();
    this.load();
  }

  load() {
    this.api.getMyTeams().subscribe({ next: t => this.teams = t, error: () => {} });
    this.api.getPersonalBugs().subscribe({ next: b => this.personalBugs = b, error: () => {} });
    this.api.getNotifications().subscribe({ next: n => this.notifications = n, error: () => {} });
  }

  get totalNotifications(): number {
    if (!this.notifications) return 0;
    return this.notifications.pendingInvitationsCount + this.notifications.pendingJoinRequestsCount + this.notifications.pendingBugApprovalsCount;
  }

  get completedCount(): number {
    return this.personalBugs.filter(b => b.status === 'ApprovedCompleted' || b.status === 'Closed').length;
  }

  getBugBadgeClass(status: string): string {
    const map: Record<string, string> = {
      'Open': 'badge-open',
      'InProgress': 'badge-inprogress',
      'CompletedRequest': 'badge-pending',
      'ApprovedCompleted': 'badge-completed',
      'Closed': 'badge-closed'
    };
    return map[status] ?? 'badge-open';
  }

  createTeam() {
    if (!this.newTeam.name) return;
    this.api.createTeam(this.newTeam).subscribe({
      next: t => { this.teams.unshift(t); this.showCreateTeam = false; this.newTeam = { name: '', description: '' }; },
      error: () => {}
    });
  }

  respondInvitation(id: number, accept: boolean) {
    this.api.respondInvitation({ invitationId: id, accept }).subscribe({ next: () => this.load(), error: () => {} });
  }

  respondJoinRequest(id: number, accept: boolean) {
    this.api.respondJoinRequest({ invitationId: id, accept }).subscribe({ next: () => this.load(), error: () => {} });
  }

  approveBug(id: number) {
    this.api.approveBug(id).subscribe({ next: () => this.load(), error: () => {} });
  }
}
