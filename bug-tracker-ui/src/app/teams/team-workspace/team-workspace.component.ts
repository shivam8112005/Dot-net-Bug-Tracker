import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { Bug, Team, User } from '../../models/models';
import { SidebarComponent } from '../../shared/sidebar/sidebar.component';

@Component({
  selector: 'app-team-workspace',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, SidebarComponent],
  template: `
    <div class="app-shell">
      <app-sidebar></app-sidebar>
      <main class="main-content">

        <div *ngIf="loading" style="text-align:center;padding:60px;color:var(--text-muted)">Loading workspace...</div>
        <ng-container *ngIf="!loading && team">

          <!-- Header -->
          <div class="page-header">
            <div class="breadcrumb"><a routerLink="/dashboard">Dashboard</a> › Teams › {{ team.name }}</div>
            <div class="page-header-row">
              <div>
                <div class="page-title">{{ team.name }}</div>
                <div class="page-subtitle">{{ team.description }}</div>
              </div>
              <div style="display:flex;gap:8px;align-items:center">
                <span class="badge" [ngClass]="isAdmin ? 'badge-admin' : 'badge-developer'">{{ isAdmin ? 'Team Admin' : 'Developer' }}</span>
                <button *ngIf="isAdmin" class="btn btn-primary btn-sm" (click)="showCreateBug = true" id="create-bug-btn">+ Bug</button>
                <button *ngIf="isAdmin" class="btn btn-outline btn-sm" (click)="showInvite = true" id="invite-btn">Invite</button>
                <button *ngIf="!isAdmin" class="btn btn-secondary btn-sm" (click)="sendJoinRequest()" id="join-btn">+ Join Request</button>
                <button *ngIf="isAdmin" class="btn btn-danger btn-sm" (click)="disband()" id="disband-btn">Disband</button>
              </div>
            </div>
          </div>

          <!-- Tabs -->
          <div class="tabs">
            <button class="tab" [class.active]="activeTab === 'bugs'" (click)="activeTab = 'bugs'" id="tab-bugs">🐛 Bugs ({{ bugs.length }})</button>
            <button class="tab" [class.active]="activeTab === 'members'" (click)="activeTab = 'members'" id="tab-members">👥 Members ({{ team.members.length }})</button>
          </div>

          <!-- Bugs Tab -->
          <div *ngIf="activeTab === 'bugs'">
            <div class="card">
              <div *ngIf="bugs.length === 0" class="empty-state">
                <div class="empty-state-icon">🎯</div>
                <div class="empty-state-text">No bugs yet</div>
                <div class="empty-state-sub" *ngIf="isAdmin">Create the first bug for your team</div>
              </div>
              <div class="table-wrap" *ngIf="bugs.length > 0">
                <table>
                  <thead>
                    <tr><th>#</th><th>Title</th><th>Priority</th><th>Status</th><th>Assigned To</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    <tr *ngFor="let bug of bugs">
                      <td style="color:var(--text-muted)">#{{ bug.id }}</td>
                      <td class="bug-title-cell">{{ bug.title }}<div style="font-size:12px;color:var(--text-muted)">{{ bug.description }}</div></td>
                      <td><span [class]="'priority-' + bug.priority.toLowerCase()">{{ bug.priority }}</span></td>
                      <td><span class="badge" [ngClass]="getBadgeClass(bug.status)">{{ getStatusLabel(bug.status) }}</span></td>
                      <td style="font-size:13px">{{ bug.assignedToName || '—' }}</td>
                      <td>
                        <div style="display:flex;gap:4px;flex-wrap:wrap">
                          <button *ngIf="isAdmin && bug.status === 'Open'" class="btn btn-secondary btn-sm" (click)="openAssign(bug)" [id]="'assign-' + bug.id">Assign</button>
                          <button *ngIf="!isAdmin && bug.assignedToUserId === currentUser?.id && bug.status === 'InProgress'" class="btn btn-success btn-sm" (click)="markComplete(bug.id)" [id]="'complete-' + bug.id">Mark Complete</button>
                          <button *ngIf="isAdmin && bug.status === 'CompletedRequest'" class="btn btn-success btn-sm" (click)="approve(bug.id)" [id]="'approve-' + bug.id">Approve</button>
                          <button *ngIf="isAdmin && bug.status === 'ApprovedCompleted'" class="btn btn-secondary btn-sm" (click)="close(bug.id)" [id]="'close-' + bug.id">Close</button>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- Members Tab -->
          <div *ngIf="activeTab === 'members'">
            <div class="card">
              <div class="table-wrap">
                <table>
                  <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th></tr></thead>
                  <tbody>
                    <tr *ngFor="let m of team.members">
                      <td><div style="display:flex;align-items:center;gap:8px"><div class="user-avatar" style="width:28px;height:28px;font-size:12px">{{ m.name.charAt(0).toUpperCase() || '?' }}</div>{{ m.name }}</div></td>
                      <td style="color:var(--text-secondary)">{{ m.email }}</td>
                      <td><span class="badge" [ngClass]="m.role === 'Admin' ? 'badge-admin' : 'badge-developer'">{{ m.role }}</span></td>
                      <td style="font-size:13px;color:var(--text-muted)">{{ m.joinedAt | date:'mediumDate' }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

        </ng-container>

        <!-- Create Bug Modal -->
        <div class="modal-backdrop" *ngIf="showCreateBug" (click)="showCreateBug = false">
          <div class="modal" (click)="$event.stopPropagation()">
            <div class="modal-title">Create Team Bug</div>
            <div class="form-group">
              <label class="form-label">Title *</label>
              <input class="form-control" [(ngModel)]="bugForm.title" placeholder="Bug title..." id="team-bug-title">
            </div>
            <div class="form-group">
              <label class="form-label">Description</label>
              <textarea class="form-control" [(ngModel)]="bugForm.description" placeholder="Describe the bug..."></textarea>
            </div>
            <div class="grid-2">
              <div class="form-group">
                <label class="form-label">Priority</label>
                <select class="form-control" [(ngModel)]="bugForm.priority" id="team-bug-priority">
                  <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Due Date</label>
                <input class="form-control" [(ngModel)]="bugForm.dueDate" type="date">
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary" (click)="showCreateBug = false">Cancel</button>
              <button class="btn btn-primary" (click)="createBug()" id="create-team-bug-submit">Create Bug</button>
            </div>
          </div>
        </div>

        <!-- Assign Modal -->
        <div class="modal-backdrop" *ngIf="assigningBug" (click)="assigningBug = null">
          <div class="modal" (click)="$event.stopPropagation()">
            <div class="modal-title">Assign Bug: {{ assigningBug.title }}</div>
            <div class="form-group">
              <label class="form-label">Assign to member</label>
              <select class="form-control" [(ngModel)]="assignToUserId" id="assign-user-select">
                <option value="">-- Select member --</option>
                <option *ngFor="let m of team?.members" [value]="m.userId">{{ m.name }} ({{ m.role }})</option>
              </select>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary" (click)="assigningBug = null">Cancel</button>
              <button class="btn btn-primary" (click)="assignBug()" id="assign-bug-submit">Assign</button>
            </div>
          </div>
        </div>

        <!-- Invite Modal -->
        <div class="modal-backdrop" *ngIf="showInvite" (click)="showInvite = false">
          <div class="modal" (click)="$event.stopPropagation()">
            <div class="modal-title">Invite Team Member</div>
            <div class="form-group">
              <label class="form-label">Select user from your company</label>
              <select class="form-control" [(ngModel)]="inviteUserId" id="invite-user-select">
                <option value="">-- Select user --</option>
                <option *ngFor="let u of availableUsers" [value]="u.id">{{ u.name }} ({{ u.email }})</option>
              </select>
            </div>
            <div *ngIf="availableUsers.length === 0" class="alert alert-info">No available users to invite.</div>
            <div class="modal-footer">
              <button class="btn btn-secondary" (click)="showInvite = false">Cancel</button>
              <button class="btn btn-primary" (click)="invite()" id="invite-submit">Send Invite</button>
            </div>
          </div>
        </div>

      </main>
    </div>
  `
})
export class TeamWorkspaceComponent implements OnInit {
  team: Team | null = null;
  bugs: Bug[] = [];
  availableUsers: User[] = [];
  currentUser: User | null = null;
  loading = true;
  activeTab: 'bugs' | 'members' = 'bugs';
  showCreateBug = false;
  showInvite = false;
  assigningBug: Bug | null = null;
  assignToUserId: any = '';
  inviteUserId: any = '';
  bugForm = { title: '', description: '', priority: 'Medium', dueDate: '' };

  constructor(private route: ActivatedRoute, private api: ApiService, private auth: AuthService) {}

  ngOnInit() {
    this.currentUser = this.auth.getCurrentUser();
    const id = +this.route.snapshot.params['id'];
    this.api.getTeam(id).subscribe({ next: t => { this.team = t; this.loading = false; this.loadBugs(id); this.loadAvailableUsers(id); }, error: () => this.loading = false });
  }

  get isAdmin(): boolean { return this.team?.currentUserRole === 'Admin'; }

  loadBugs(id: number) { this.api.getTeamBugs(id).subscribe({ next: b => this.bugs = b, error: () => {} }); }

  loadAvailableUsers(id: number) { this.api.getAvailableUsers(id).subscribe({ next: u => this.availableUsers = u, error: () => {} }); }

  getBadgeClass(status: string): string {
    const map: Record<string, string> = { 'Open': 'badge-open', 'InProgress': 'badge-inprogress', 'CompletedRequest': 'badge-pending', 'ApprovedCompleted': 'badge-completed', 'Closed': 'badge-closed' };
    return map[status] ?? 'badge-open';
  }

  getStatusLabel(status: string): string {
    const map: Record<string, string> = { 'Open': 'Open', 'InProgress': 'In Progress', 'CompletedRequest': 'Pending Approval', 'ApprovedCompleted': 'Completed', 'Closed': 'Closed' };
    return map[status] ?? status;
  }

  createBug() {
    if (!this.bugForm.title || !this.team) return;
    this.api.createTeamBug(this.team.id, { ...this.bugForm, dueDate: this.bugForm.dueDate || null }).subscribe({
      next: () => { this.showCreateBug = false; this.loadBugs(this.team!.id); this.bugForm = { title: '', description: '', priority: 'Medium', dueDate: '' }; }, error: () => {}
    });
  }

  openAssign(bug: Bug) { this.assigningBug = bug; this.assignToUserId = ''; }

  assignBug() {
    if (!this.assigningBug || !this.assignToUserId) return;
    this.api.assignBug(this.assigningBug.id, { assignedToUserId: +this.assignToUserId }).subscribe({
      next: () => { this.assigningBug = null; this.loadBugs(this.team!.id); }, error: () => {}
    });
  }

  markComplete(id: number) {
    this.api.markComplete(id).subscribe({ next: () => this.loadBugs(this.team!.id), error: () => {} });
  }

  approve(id: number) {
    this.api.approveBug(id).subscribe({ next: () => this.loadBugs(this.team!.id), error: () => {} });
  }

  close(id: number) {
    this.api.closeBug(id).subscribe({ next: () => this.loadBugs(this.team!.id), error: () => {} });
  }

  invite() {
    if (!this.inviteUserId || !this.team) return;
    this.api.inviteUser({ teamId: this.team.id, userId: +this.inviteUserId }).subscribe({
      next: () => { this.showInvite = false; this.loadAvailableUsers(this.team!.id); }, error: () => {}
    });
  }

  sendJoinRequest() {
    if (!this.team) return;
    this.api.sendJoinRequest({ teamId: this.team.id }).subscribe({ next: () => alert('Join request sent!'), error: e => alert(e.error?.message || 'Could not send request') });
  }

  disband() {
    if (!this.team || !confirm('Are you sure you want to disband this team?')) return;
    this.api.disbandTeam(this.team.id).subscribe({ next: () => history.back(), error: () => {} });
  }
}
