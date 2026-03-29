import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="auth-container">
      <div class="auth-card">
        <div class="auth-logo">
          <div class="auth-logo-icon">🐛</div>
          <div class="auth-title">Bug Tracker</div>
          <div class="auth-subtitle">Sign in to your account</div>
        </div>
        <div class="alert alert-error" *ngIf="error">{{ error }}</div>
        <form [formGroup]="form" (ngSubmit)="submit()">
          <div class="form-group">
            <label class="form-label">Email address</label>
            <input class="form-control" formControlName="email" type="email" placeholder="you@company.com" id="login-email">
            <div class="text-error" *ngIf="form.get('email')?.invalid && form.get('email')?.touched">Valid email required</div>
          </div>
          <div class="form-group">
            <label class="form-label">Password</label>
            <input class="form-control" formControlName="password" type="password" placeholder="Enter your password" id="login-password">
            <div class="text-error" *ngIf="form.get('password')?.invalid && form.get('password')?.touched">Password required</div>
          </div>
          <button class="btn btn-primary btn-lg" style="width:100%;margin-top:8px" type="submit" [disabled]="loading" id="login-btn">
            {{ loading ? 'Signing in...' : 'Sign In' }}
          </button>
        </form>
        <div class="auth-footer">
          Don't have an account? <a routerLink="/signup">Sign up</a>
        </div>
      </div>
    </div>
  `,
  styles: [`.text-error { color: #EF4444; font-size: 12px; margin-top: 4px; }`]
})
export class LoginComponent {
  form: FormGroup;
  loading = false;
  error = '';

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });
  }

  submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true;
    this.error = '';
    this.auth.login(this.form.value).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: err => { this.error = err.error?.message || 'Login failed'; this.loading = false; }
    });
  }
}
