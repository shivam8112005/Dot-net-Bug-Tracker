import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Bug, Company, NotificationSummary, Team, TeamInvitation, User } from '../models/models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private base = 'http://localhost:5000/api';

  constructor(private http: HttpClient) {}

  // Company
  getCompanies(): Observable<Company[]> {
    return this.http.get<Company[]>(`${this.base}/company`);
  }
  createCompany(data: any): Observable<Company> {
    return this.http.post<Company>(`${this.base}/company`, data);
  }

  // Teams
  createTeam(data: any): Observable<Team> {
    return this.http.post<Team>(`${this.base}/teams`, data);
  }
  getMyTeams(): Observable<Team[]> {
    return this.http.get<Team[]>(`${this.base}/teams/my`);
  }
  getTeam(id: number): Observable<Team> {
    return this.http.get<Team>(`${this.base}/teams/${id}`);
  }
  getAvailableUsers(teamId: number): Observable<User[]> {
    return this.http.get<User[]>(`${this.base}/teams/${teamId}/available-users`);
  }
  inviteUser(data: any): Observable<any> {
    return this.http.post(`${this.base}/teams/invite`, data);
  }
  sendJoinRequest(data: any): Observable<any> {
    return this.http.post(`${this.base}/teams/join-request`, data);
  }
  respondInvitation(data: any): Observable<any> {
    return this.http.post(`${this.base}/teams/respond-invitation`, data);
  }
  respondJoinRequest(data: any): Observable<any> {
    return this.http.post(`${this.base}/teams/respond-join-request`, data);
  }
  disbandTeam(id: number): Observable<any> {
    return this.http.delete(`${this.base}/teams/${id}/disband`);
  }

  // Personal Bugs
  createPersonalBug(data: any): Observable<Bug> {
    return this.http.post<Bug>(`${this.base}/bugs/personal`, data);
  }
  getPersonalBugs(): Observable<Bug[]> {
    return this.http.get<Bug[]>(`${this.base}/bugs/personal`);
  }
  updateBug(id: number, data: any): Observable<Bug> {
    return this.http.put<Bug>(`${this.base}/bugs/${id}`, data);
  }
  deleteBug(id: number): Observable<any> {
    return this.http.delete(`${this.base}/bugs/${id}`);
  }

  // Team Bugs
  createTeamBug(teamId: number, data: any): Observable<Bug> {
    return this.http.post<Bug>(`${this.base}/bugs/team/${teamId}`, data);
  }
  getTeamBugs(teamId: number): Observable<Bug[]> {
    return this.http.get<Bug[]>(`${this.base}/bugs/team/${teamId}`);
  }
  assignBug(bugId: number, data: any): Observable<Bug> {
    return this.http.put<Bug>(`${this.base}/bugs/${bugId}/assign`, data);
  }
  markComplete(bugId: number): Observable<Bug> {
    return this.http.put<Bug>(`${this.base}/bugs/${bugId}/complete`, {});
  }
  approveBug(bugId: number): Observable<Bug> {
    return this.http.put<Bug>(`${this.base}/bugs/${bugId}/approve`, {});
  }
  closeBug(bugId: number): Observable<Bug> {
    return this.http.put<Bug>(`${this.base}/bugs/${bugId}/close`, {});
  }

  // Notifications
  getNotifications(): Observable<NotificationSummary> {
    return this.http.get<NotificationSummary>(`${this.base}/notifications`);
  }
}
