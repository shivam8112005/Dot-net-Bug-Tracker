import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () => import('./auth/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'signup',
    loadComponent: () => import('./auth/signup/signup.component').then(m => m.SignupComponent)
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./dashboard/dashboard.component').then(m => m.DashboardComponent)
  },
  {
    path: 'teams/:id',
    canActivate: [authGuard],
    loadComponent: () => import('./teams/team-workspace/team-workspace.component').then(m => m.TeamWorkspaceComponent)
  },
  {
    path: 'bugs/personal',
    canActivate: [authGuard],
    loadComponent: () => import('./bugs/personal-bugs/personal-bugs.component').then(m => m.PersonalBugsComponent)
  },
  { path: '**', redirectTo: 'dashboard' }
];
