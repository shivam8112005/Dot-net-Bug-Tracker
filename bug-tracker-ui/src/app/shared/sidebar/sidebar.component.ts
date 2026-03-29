import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';
import { NotificationSummary, User } from '../../models/models';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule, RouterLinkActive],
  template: `
    <nav class="sidebar">
      <a class="sidebar-brand" routerLink="/dashboard">
        <div class="sidebar-brand-icon">🐛</div>
        <div class="sidebar-brand-name">Bug<span>Tracker</span></div>
      </a>

      <div class="sidebar-nav">
        <div class="sidebar-section-label">Main</div>
        <a class="sidebar-link" routerLink="/dashboard" routerLinkActive="active" id="nav-dashboard">
          <span class="icon">🏠</span> Dashboard
        </a>
        <a class="sidebar-link" routerLink="/bugs/personal" routerLinkActive="active" id="nav-personal-bugs">
          <span class="icon">🔍</span> My Bugs
        </a>

        <div class="sidebar-section-label" style="margin-top:16px">Notifications</div>
        <a class="sidebar-link" routerLink="/dashboard" [fragment]="'invitations'" id="nav-invitations">
          <span class="icon">✉️</span> Invitations
          <span class="sidebar-badge" *ngIf="notifications && notifications.pendingInvitationsCount > 0">
            {{ notifications.pendingInvitationsCount }}
          </span>
        </a>
        <a class="sidebar-link" routerLink="/dashboard" [fragment]="'join-requests'" id="nav-join-requests">
          <span class="icon">🤝</span> Join Requests
          <span class="sidebar-badge" *ngIf="notifications && notifications.pendingJoinRequestsCount > 0">
            {{ notifications.pendingJoinRequestsCount }}
          </span>
        </a>
        <a class="sidebar-link" routerLink="/dashboard" [fragment]="'approvals'" id="nav-approvals">
          <span class="icon">✅</span> Approvals
          <span class="sidebar-badge" *ngIf="notifications && notifications.pendingBugApprovalsCount > 0">
            {{ notifications.pendingBugApprovalsCount }}
          </span>
        </a>
      </div>

      <div class="sidebar-footer">
        <div class="sidebar-user">
          <div class="user-avatar">{{ userInitial }}</div>
          <div class="user-info">
            <div class="user-name">{{ user?.name }}</div>
            <div class="user-company">{{ user?.companyName }}</div>
          </div>
          <button class="btn btn-secondary btn-sm" (click)="logout()" title="Logout" style="padding:5px 8px">
            ↩
          </button>
        </div>
      </div>
    </nav>
  `
})
export class SidebarComponent implements OnInit {
  user: User | null = null;
  notifications: NotificationSummary | null = null;

  constructor(private auth: AuthService, private api: ApiService, private router: Router) {}

  ngOnInit() {
    this.user = this.auth.getCurrentUser();
    this.refreshNotifications();
  }

  get userInitial(): string {
    return this.user?.name?.[0]?.toUpperCase() ?? '?';
  }

  refreshNotifications() {
    this.api.getNotifications().subscribe({ next: n => this.notifications = n, error: () => {} });
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
