import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { Bug } from '../../models/models';
import { SidebarComponent } from '../../shared/sidebar/sidebar.component';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-personal-bugs',
  standalone: true,
  imports: [CommonModule, FormsModule, SidebarComponent, RouterModule],
  template: `
    <div class="app-shell">
      <app-sidebar></app-sidebar>
      <main class="main-content">

        <div class="page-header">
          <div class="page-header-row">
            <div>
              <div class="breadcrumb"><a routerLink="/dashboard">Dashboard</a> › My Bugs</div>
              <div class="page-title">🔍 My Personal Bugs</div>
              <div class="page-subtitle">Bugs and tasks tracked just for you</div>
            </div>
            <button class="btn btn-primary" (click)="showCreate = true" id="new-bug-btn">+ New Bug</button>
          </div>
        </div>

        <!-- Bug Table -->
        <div class="card">
          <div *ngIf="bugs.length === 0" class="empty-state">
            <div class="empty-state-icon">🎉</div>
            <div class="empty-state-text">No bugs tracked yet</div>
            <div class="empty-state-sub">Create your first bug to get started</div>
          </div>

          <div class="table-wrap" *ngIf="bugs.length > 0">
            <table>
              <thead>
                <tr>
                  <th>#</th><th>Title</th><th>Priority</th><th>Status</th><th>Due Date</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let bug of bugs" class="bug-row">
                  <td style="color:var(--text-muted)">#{{ bug.id }}</td>
                  <td class="bug-title-cell">{{ bug.title }}<div style="font-size:12px;color:var(--text-muted);margin-top:2px">{{ bug.description }}</div></td>
                  <td><span [class]="'priority-' + bug.priority.toLowerCase()">{{ bug.priority }}</span></td>
                  <td><span class="badge" [ngClass]="getBadgeClass(bug.status)">{{ getStatusLabel(bug.status) }}</span></td>
                  <td style="font-size:13px;color:var(--text-muted)">{{ bug.dueDate ? (bug.dueDate | date:'mediumDate') : '—' }}</td>
                  <td>
                    <div style="display:flex;gap:6px">
                      <button class="btn btn-secondary btn-sm" (click)="editBug(bug)" [id]="'edit-bug-' + bug.id">Edit</button>
                      <button class="btn btn-danger btn-sm" (click)="deleteBug(bug.id)" [id]="'delete-bug-' + bug.id">Delete</button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Create/Edit Modal -->
        <div class="modal-backdrop" *ngIf="showCreate || editingBug" (click)="closeModal()">
          <div class="modal" (click)="$event.stopPropagation()">
            <div class="modal-title">{{ editingBug ? 'Edit Bug' : 'New Personal Bug' }}</div>
            <div class="form-group">
              <label class="form-label">Title *</label>
              <input class="form-control" [(ngModel)]="bugForm.title" placeholder="Bug title..." id="bug-title-input">
            </div>
            <div class="form-group">
              <label class="form-label">Description</label>
              <textarea class="form-control" [(ngModel)]="bugForm.description" placeholder="What's the bug?"></textarea>
            </div>
            <div class="grid-2">
              <div class="form-group">
                <label class="form-label">Priority</label>
                <select class="form-control" [(ngModel)]="bugForm.priority" id="bug-priority">
                  <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Due Date</label>
                <input class="form-control" [(ngModel)]="bugForm.dueDate" type="date" id="bug-due-date">
              </div>
            </div>
            <div *ngIf="error" class="alert alert-error">{{ error }}</div>
            <div class="modal-footer">
              <button class="btn btn-secondary" (click)="closeModal()">Cancel</button>
              <button class="btn btn-primary" (click)="saveBug()" id="save-bug-btn">{{ editingBug ? 'Save' : 'Create' }}</button>
            </div>
          </div>
        </div>

      </main>
    </div>
  `
})
export class PersonalBugsComponent implements OnInit {
  bugs: Bug[] = [];
  showCreate = false;
  editingBug: Bug | null = null;
  bugForm = { title: '', description: '', priority: 'Medium', dueDate: '' };
  error = '';

  constructor(private api: ApiService) {}

  ngOnInit() { this.load(); }

  load() { this.api.getPersonalBugs().subscribe({ next: b => this.bugs = b, error: () => {} }); }

  getBadgeClass(status: string): string {
    const map: Record<string, string> = { 'Open': 'badge-open', 'InProgress': 'badge-inprogress', 'CompletedRequest': 'badge-pending', 'ApprovedCompleted': 'badge-completed', 'Closed': 'badge-closed' };
    return map[status] ?? 'badge-open';
  }

  getStatusLabel(status: string): string {
    const map: Record<string, string> = { 'Open': 'Open', 'InProgress': 'In Progress', 'CompletedRequest': 'Pending', 'ApprovedCompleted': 'Completed', 'Closed': 'Closed' };
    return map[status] ?? status;
  }

  editBug(bug: Bug) {
    this.editingBug = bug;
    this.bugForm = { title: bug.title, description: bug.description ?? '', priority: bug.priority, dueDate: bug.dueDate ? bug.dueDate.split('T')[0] : '' };
  }

  closeModal() { this.showCreate = false; this.editingBug = null; this.bugForm = { title: '', description: '', priority: 'Medium', dueDate: '' }; this.error = ''; }

  saveBug() {
    if (!this.bugForm.title) { this.error = 'Title is required'; return; }
    const payload = { ...this.bugForm, dueDate: this.bugForm.dueDate || null };
    if (this.editingBug) {
      this.api.updateBug(this.editingBug.id, payload).subscribe({ next: () => { this.closeModal(); this.load(); }, error: e => this.error = e.error?.message || 'Error' });
    } else {
      this.api.createPersonalBug(payload).subscribe({ next: () => { this.closeModal(); this.load(); }, error: e => this.error = e.error?.message || 'Error' });
    }
  }

  deleteBug(id: number) {
    if (confirm('Delete this bug?')) {
      this.api.deleteBug(id).subscribe({ next: () => this.load(), error: () => {} });
    }
  }
}
