import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';
import { Company } from '../../models/models';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="auth-container">
      <div class="auth-card">
        <div class="auth-logo">
          <div class="auth-logo-icon">🐛</div>
          <div class="auth-title">Create Account</div>
          <div class="auth-subtitle">Join your team's bug tracker</div>
        </div>
        <div class="alert alert-error" *ngIf="error">{{ error }}</div>

        <form [formGroup]="form" (ngSubmit)="submit()">
          <div class="form-group">
            <label class="form-label">Full Name</label>
            <input class="form-control" formControlName="name" type="text" placeholder="John Doe" id="signup-name">
          </div>
          <div class="form-group">
            <label class="form-label">Email address</label>
            <input class="form-control" formControlName="email" type="email" placeholder="you@company.com" id="signup-email">
          </div>
          <div class="form-group">
            <label class="form-label">Password</label>
            <input class="form-control" formControlName="password" type="password" placeholder="Min 6 characters" id="signup-password">
          </div>

          <div class="form-group">
            <label class="form-label">Company / Organization</label>
            <div *ngIf="!showNewCompany">
              <select class="form-control" formControlName="companyId" id="signup-company">
                <option value="">-- Select existing company --</option>
                <option *ngFor="let c of companies" [value]="c.id">{{ c.name }}</option>
              </select>
              <button type="button" class="btn btn-outline btn-sm" style="margin-top:8px" (click)="showNewCompany = true" id="add-company-btn">
                + Add New Company
              </button>
            </div>
            <div *ngIf="showNewCompany">
              <input class="form-control" formControlName="newCompanyName" type="text" placeholder="Enter company name" id="new-company-name">
              <button type="button" class="btn btn-secondary btn-sm" style="margin-top:8px" (click)="cancelNewCompany()">Cancel</button>
            </div>
          </div>

          <button class="btn btn-primary btn-lg" style="width:100%;margin-top:8px" type="submit" [disabled]="loading" id="signup-btn">
            {{ loading ? 'Creating...' : 'Create Account' }}
          </button>
        </form>
        <div class="auth-footer">Already have an account? <a routerLink="/login">Sign in</a></div>
      </div>
    </div>
  `
})
export class SignupComponent implements OnInit {
  form: FormGroup;
  companies: Company[] = [];
  loading = false;
  error = '';
  showNewCompany = false;

  constructor(private fb: FormBuilder, private auth: AuthService, private api: ApiService, private router: Router) {
    this.form = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      companyId: [''],
      newCompanyName: ['']
    });
  }

  ngOnInit() {
    this.api.getCompanies().subscribe({ next: c => this.companies = c, error: () => {} });
  }

  cancelNewCompany() {
    this.showNewCompany = false;
    this.form.patchValue({ newCompanyName: '' });
  }

  submit() {
    this.error = '';
    const v = this.form.value;

    if (!v.name || !v.email || !v.password) { this.error = 'All fields are required.'; return; }
    if (this.showNewCompany && !v.newCompanyName) { this.error = 'Enter company name.'; return; }
    if (!this.showNewCompany && !v.companyId) { this.error = 'Select or create a company.'; return; }

    const payload: any = { name: v.name, email: v.email, password: v.password };
    if (this.showNewCompany) payload.newCompanyName = v.newCompanyName;
    else payload.companyId = +v.companyId;

    this.loading = true;
    this.auth.signup(payload).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: err => { this.error = err.error?.message || 'Signup failed.'; this.loading = false; }
    });
  }
}
