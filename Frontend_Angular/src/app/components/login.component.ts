import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ShopService } from '../services/shop.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="container min-vh-100 d-flex align-items-center justify-content-center">
    <div class="card shadow-lg border-0 rounded-4 overflow-hidden modal-card-animate" style="max-width: 440px; width: 100%;">
      <div class="p-4 text-center text-white theme-hero-banner">
        <div class="bg-white bg-opacity-20 rounded-circle d-inline-flex align-items-center justify-content-center mb-2" style="width: 66px; height: 66px;">
          <i class="bi bi-cpu-fill fs-1 text-white"></i>
        </div>
        <h3 class="fw-bold mb-0">Tech Hub Systems</h3>
        <small class="opacity-90">Light-Blue AI Enterprise Billing & Work Suite</small>
      </div>
      <div class="card-body p-4 bg-white">
        <div *ngIf="!showChangePwd">
          <h5 class="fw-bold mb-3 text-center text-dark">Account Sign In</h5>
          <div class="mb-3">
            <label class="form-label fw-semibold small">Username</label>
            <input type="text" class="form-control" [(ngModel)]="username" placeholder="Enter admin or staff">
          </div>
          <div class="mb-3">
            <label class="form-label fw-semibold small">Password</label>
            <input type="password" class="form-control" [(ngModel)]="password" placeholder="Enter password" (keyup.enter)="onLogin()">
          </div>
          <button class="btn btn-primary w-100 fw-bold py-2 mb-3" (click)="onLogin()">
            <i class="bi bi-box-arrow-in-right me-1"></i> Sign In
          </button>
          <div class="text-center border-top pt-3">
            <button class="btn btn-link text-decoration-none btn-sm fw-semibold" (click)="showChangePwd = true">
              <i class="bi bi-key me-1"></i> Change Password
            </button>
            <div class="text-muted small mt-1">Default Logins: <b>admin / admin123</b> &bull; <b>staff / staff123</b></div>
          </div>
        </div>

        <div *ngIf="showChangePwd">
          <h5 class="fw-bold mb-3 text-center">Update Password</h5>
          <div class="mb-2">
            <label class="form-label small fw-semibold">Username</label>
            <input type="text" class="form-control" [(ngModel)]="cpUser" placeholder="admin or staff">
          </div>
          <div class="mb-2">
            <label class="form-label small fw-semibold">Current Password</label>
            <input type="password" class="form-control" [(ngModel)]="oldPassword">
          </div>
          <div class="mb-3">
            <label class="form-label small fw-semibold">New Password</label>
            <input type="password" class="form-control" [(ngModel)]="newPassword">
          </div>
          <button class="btn btn-success w-100 fw-bold mb-2" (click)="onChangePassword()">Save New Password</button>
          <button class="btn btn-outline-secondary w-100 btn-sm" (click)="showChangePwd = false">Back to Sign In</button>
        </div>
      </div>
    </div>
  </div>
  `
})
export class LoginComponent {
  username = ''; password = '';
  showChangePwd = false; cpUser = ''; oldPassword = ''; newPassword = '';

  constructor(private shop: ShopService, private router: Router) {}

  onLogin() {
    this.shop.login({ username: this.username, password: this.password }).subscribe({
      next: (user: any) => {
        this.shop.setUser(user);
        this.shop.showAlert('success', 'Welcome Back!', `Signed in as ${user.fullName} (${user.role})`);
        this.router.navigate([this.shop.menuLayout.defaultHomeRoute || '/home']);
      },
      error: (err: any) => this.shop.showAlert('error', 'Authentication Failed', err.error?.message || 'Invalid credentials or API offline.')
    });
  }

  onChangePassword() {
    this.shop.changePassword({ username: this.cpUser, oldPassword: this.oldPassword, newPassword: this.newPassword }).subscribe({
      next: (res: any) => {
        this.shop.showAlert('success', 'Password Updated', res.message);
        this.oldPassword = ''; this.newPassword = ''; this.showChangePwd = false;
      },
      error: (err: any) => this.shop.showAlert('error', 'Update Failed', err.error?.message || 'Could not update password.')
    });
  }
}
