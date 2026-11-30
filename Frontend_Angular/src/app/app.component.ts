import { Component, ElementRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { ShopService, ToastAlert, ConfirmDialogState, MenuLayoutConfig, NavMenuGroup } from './services/shop.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
  <!-- Toast Alerts -->
  <div class="toast-super-container no-print">
    <div *ngFor="let t of toasts" class="toast-super-card"
         [ngClass]="t.type === 'success' ? 'toast-success-grad' : (t.type === 'error' ? 'toast-error-grad' : 'toast-info-grad')">
      <div class="toast-icon-ring">
        <i class="bi" [ngClass]="t.type === 'success' ? 'bi-check2-circle' : (t.type === 'error' ? 'bi-exclamation-octagon' : 'bi-info-circle')"></i>
      </div>
      <div class="flex-grow-1">
        <div class="fw-bold">{{ t.title }}</div>
        <div class="small opacity-95">{{ t.message }}</div>
      </div>
      <button class="btn-close btn-close-white btn-sm" (click)="shop.dismissAlert(t.id)"></button>
      <div class="toast-progress-bar"></div>
    </div>
  </div>

  <!-- Confirmation Dialog -->
  <div class="modal-backdrop-custom no-print" *ngIf="confirmState" (click)="shop.closeConfirm()">
    <div class="card border-0 shadow-lg rounded-4 modal-card-animate" style="max-width: 430px; width: 92%;" (click)="$event.stopPropagation()">
      <div class="card-body p-4 text-center">
        <div class="rounded-circle bg-danger bg-opacity-10 text-danger mx-auto d-flex align-items-center justify-content-center mb-3" style="width: 64px; height: 64px;">
          <i class="bi bi-exclamation-triangle-fill fs-2"></i>
        </div>
        <h5 class="fw-bold text-dark mb-2">{{ confirmState.title }}</h5>
        <p class="text-muted small mb-4">{{ confirmState.message }}</p>
        <div class="d-flex justify-content-center gap-2">
          <button class="btn btn-outline-secondary px-4" (click)="shop.closeConfirm()">Cancel</button>
          <button class="btn btn-danger px-4 fw-semibold" (click)="executeConfirm()">{{ confirmState.confirmText }}</button>
        </div>
      </div>
    </div>
  </div>

  <!-- Menu & Page Structure Customizer Modal -->
  <div class="modal-backdrop-custom no-print" *ngIf="menuCustomizerOpen && draftLayout" (click)="menuCustomizerOpen = false">
    <div class="card border-0 shadow-lg rounded-4 modal-card-animate" style="max-width: 780px; width: 95%;" (click)="$event.stopPropagation()">
      <div class="p-3 text-white rounded-top-4 d-flex justify-content-between align-items-center theme-hero-banner">
        <div>
          <h5 class="mb-0 fw-bold"><i class="bi bi-layout-wtf me-2"></i>Rearrange Menu &amp; Page Structure</h5>
          <small class="opacity-90">Reorder navigation tabs, move sub-pages up/down, hide unused items, and choose default landing page.</small>
        </div>
        <button class="btn-close btn-close-white" (click)="menuCustomizerOpen = false"></button>
      </div>
      <div class="card-body p-4" style="max-height: 72vh; overflow-y: auto;">
        <!-- Default Home Page Selector -->
        <div class="p-3 mb-3 rounded-3 border bg-light">
          <div class="row g-2 align-items-center">
            <div class="col-md-5">
              <label class="form-label fw-bold small mb-0"><i class="bi bi-house-check me-1 text-primary"></i>Default Landing Page After Login</label>
            </div>
            <div class="col-md-7">
              <select class="form-select form-select-sm" [(ngModel)]="draftLayout.defaultHomeRoute">
                <option value="/home">Dashboard Home (/home)</option>
                <option value="/purchase-entry">New Purchase Entry (/purchase-entry)</option>
                <option value="/service-entry">New Service Entry (/service-entry)</option>
                <option value="/stock-inventory">Stock Inventory (/stock-inventory)</option>
                <option value="/storage-places">Storage Places &amp; Trays (/storage-places)</option>
                <option value="/collected-items">Collected Items &amp; Returns (/collected-items)</option>
                <option value="/future-works">Future Works Calendar (/future-works)</option>
                <option value="/promo-studio">WhatsApp Greeting &amp; Promo Studio (/promo-studio)</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Rearrangeable Menu Sections & Items -->
        <div *ngFor="let grp of draftLayout.groups; let gi = index" class="p-3 mb-2 rounded-3 border bg-white">
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div class="d-flex align-items-center gap-2">
              <input type="checkbox" class="form-check-input" [(ngModel)]="grp.visible" [disabled]="grp.id === 'home' || grp.id === 'admin'">
              <i class="bi {{ grp.icon }} text-primary"></i>
              <input class="form-control form-control-sm fw-bold" style="width: 170px;" [(ngModel)]="grp.label">
              <span *ngIf="grp.adminOnly" class="badge bg-warning text-dark">Admin</span>
            </div>
            <div class="btn-group btn-group-sm">
              <button type="button" class="btn btn-outline-secondary" [disabled]="gi === 0" (click)="moveGroup(gi, -1)" title="Move Left / Up">
                <i class="bi bi-arrow-up"></i>
              </button>
              <button type="button" class="btn btn-outline-secondary" [disabled]="gi === draftLayout.groups.length - 1" (click)="moveGroup(gi, 1)" title="Move Right / Down">
                <i class="bi bi-arrow-down"></i>
              </button>
            </div>
          </div>

          <!-- Sub-items inside dropdown group -->
          <div *ngIf="grp.items && grp.items.length > 0" class="mt-2 ps-4 border-start border-2 border-primary-subtle">
            <div *ngFor="let sub of grp.items; let si = index" class="d-flex flex-wrap justify-content-between align-items-center gap-2 py-1 border-bottom">
              <div class="d-flex align-items-center gap-2">
                <input type="checkbox" class="form-check-input" [(ngModel)]="sub.visible">
                <i class="bi {{ sub.icon }} {{ sub.iconColor || 'text-primary' }}"></i>
                <input class="form-control form-control-sm" style="width: 220px;" [(ngModel)]="sub.label">
                <small class="text-muted">{{ sub.route }}</small>
              </div>
              <div class="btn-group btn-group-sm">
                <button type="button" class="btn btn-xs btn-outline-secondary" [disabled]="si === 0" (click)="moveSubItem(grp, si, -1)">
                  <i class="bi bi-chevron-up"></i>
                </button>
                <button type="button" class="btn btn-xs btn-outline-secondary" [disabled]="si === grp.items.length - 1" (click)="moveSubItem(grp, si, 1)">
                  <i class="bi bi-chevron-down"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="card-footer bg-white border-top p-3 d-flex justify-content-between">
        <button type="button" class="btn btn-outline-danger btn-sm" (click)="resetMenuCustomizer()">
          <i class="bi bi-arrow-counterclockwise me-1"></i>Reset Default Structure
        </button>
        <div class="d-flex gap-2">
          <button type="button" class="btn btn-outline-secondary btn-sm" (click)="menuCustomizerOpen = false">Cancel</button>
          <button type="button" class="btn btn-primary btn-sm px-4 fw-bold" (click)="saveMenuCustomizer()">
            <i class="bi bi-check2-circle me-1"></i>Save Menu Layout
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Login Reminder Popup Modal (Only After Login) -->
  <div class="modal-backdrop-custom no-print" *ngIf="showAppShell && loginReminders.length > 0" (click)="shop.closeLoginReminder()">
    <div class="card border-0 shadow-lg rounded-4 modal-card-animate" style="max-width: 680px; width: 95%;" (click)="$event.stopPropagation()">
      <div class="p-3 text-white rounded-top-4 d-flex justify-content-between align-items-center theme-hero-banner">
        <div>
          <h5 class="mb-0 fw-bold"><i class="bi bi-bell-fill me-2 text-warning"></i>Work Reminder Alert ({{ loginReminders.length }} Pending)</h5>
          <small class="opacity-90">Immediate action needed: Readjust schedule, Send SMS/WhatsApp, or Close work.</small>
        </div>
        <button class="btn-close btn-close-white" (click)="shop.closeLoginReminder()"></button>
      </div>
      <div class="card-body p-4" style="max-height: 70vh; overflow-y: auto;">
        <div *ngFor="let item of loginReminders" class="p-3 mb-3 rounded-3 border bg-light">
          <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
            <div>
              <span class="badge me-2" [ngClass]="item.dayDiff < 0 ? 'bg-danger' : 'bg-warning text-dark'">{{ item.windowTag }}</span>
              <b class="fs-6 text-dark">{{ item.work.workTitle }}</b> ({{ item.work.workNo }})
              <div class="small text-muted mt-1">
                Customer: <b>{{ item.work.customerName }}</b> &bull; Mobile: <b>{{ item.work.phone }}</b> &bull; Date: <b>{{ item.work.scheduledDate }} ({{ item.work.scheduledTime }})</b>
              </div>
            </div>
          </div>

          <div *ngIf="inlineRescheduleId === item.work.id" class="p-2 mb-2 bg-white rounded border">
            <div class="row g-2 align-items-end">
              <div class="col-md-5">
                <label class="form-label small fw-bold mb-1">New Date</label>
                <input type="date" class="form-control form-control-sm" [(ngModel)]="inlineRescheduleDate">
              </div>
              <div class="col-md-4">
                <label class="form-label small fw-bold mb-1">New Time</label>
                <input class="form-control form-control-sm" [(ngModel)]="inlineRescheduleTime">
              </div>
              <div class="col-md-3 d-flex gap-1">
                <button class="btn btn-sm btn-primary w-100" (click)="saveInlineReschedule(item.work)">Save</button>
                <button class="btn btn-sm btn-outline-secondary" (click)="inlineRescheduleId = null">X</button>
              </div>
            </div>
          </div>

          <div class="d-flex flex-wrap gap-2 mt-2">
            <button class="btn btn-sm btn-sms" (click)="sendWorkSms(item.work)"><i class="bi bi-chat-dots-fill me-1"></i>Send Mobile SMS</button>
            <button class="btn btn-sm btn-whatsapp" (click)="sendWorkWhatsApp(item.work)"><i class="bi bi-whatsapp me-1"></i>Send WhatsApp Msg</button>
            <button class="btn btn-sm btn-outline-primary" (click)="startInlineReschedule(item.work)"><i class="bi bi-calendar-range me-1"></i>Readjust Work</button>
            <button class="btn btn-sm btn-success fw-semibold" (click)="closeWorkFromAlert(item.work)"><i class="bi bi-check2-circle me-1"></i>Close Work</button>
          </div>
        </div>
      </div>
      <div class="card-footer bg-white border-0 p-3 d-flex justify-content-between">
        <a routerLink="/future-works" (click)="shop.closeLoginReminder()" class="btn btn-outline-primary btn-sm">Open Full Future Works Menu</a>
        <button class="btn btn-secondary btn-sm px-4" (click)="shop.closeLoginReminder()">Dismiss For Now</button>
      </div>
    </div>
  </div>

  <!-- Dynamic Enterprise Top Navigation Bar -->
  <nav *ngIf="showAppShell" class="navbar navbar-expand-lg enterprise-navbar static-top-nav sticky-top no-print">
    <div class="container-fluid px-3 px-xl-4">
      <a class="navbar-brand fw-bold d-flex align-items-center me-3" [routerLink]="menuLayout.defaultHomeRoute || '/home'" (click)="closeDropdowns()">
        <span class="brand-icon-wrap me-2">
          <img *ngIf="shop.settings.companyLogoBase64" [src]="shop.settings.companyLogoBase64" alt="Logo" style="width:100%;height:100%;object-fit:contain;">
          <i *ngIf="!shop.settings.companyLogoBase64" class="bi bi-cpu-fill"></i>
        </span>
        <span>{{ shop.settings.companyName || 'Tech Hub' }}</span>
      </a>

      <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav">
        <span class="navbar-toggler-icon"></span>
      </button>

      <div class="collapse navbar-collapse" id="mainNav">
        <ul class="navbar-nav me-auto mb-2 mb-lg-0 gap-1 align-items-lg-center">
          <ng-container *ngFor="let grp of menuLayout.groups">
            <ng-container *ngIf="grp.visible && (!grp.adminOnly || shop.isAdmin)">
              <!-- Direct Link Group (e.g., Home, Future Works) -->
              <li class="nav-item" *ngIf="grp.route && (!grp.items || grp.items.length === 0)">
                <a class="nav-link" [routerLink]="grp.route" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: grp.route === '/home' }" (click)="closeDropdowns()">
                  <i class="bi {{ grp.icon }} me-1"></i>{{ grp.label }}
                  <span *ngIf="grp.id === 'future-works' && notifications.length > 0" class="badge bg-danger rounded-pill ms-1 pulse-badge">{{ notifications.length }}</span>
                </a>
              </li>

              <!-- Dropdown Group -->
              <li class="nav-item dropdown" *ngIf="!grp.route || (grp.items && grp.items.length > 0)">
                <a class="nav-link dropdown-toggle" [class.active]="isGroupActive(grp)" href="#" role="button" data-bs-toggle="dropdown">
                  <i class="bi {{ grp.icon }} me-1"></i>{{ grp.label }}
                </a>
                <ul class="dropdown-menu">
                  <ng-container *ngFor="let sub of grp.items">
                    <li *ngIf="sub.visible && (!sub.adminOnly || shop.isAdmin)">
                      <a class="dropdown-item" [routerLink]="sub.route" routerLinkActive="active-item" (click)="closeDropdowns()">
                        <i class="bi {{ sub.icon }} me-2 {{ sub.iconColor || 'text-primary' }}"></i>{{ sub.label }}
                      </a>
                    </li>
                  </ng-container>
                  <ng-container *ngIf="grp.id === 'admin'">
                    <li><hr class="dropdown-divider"></li>
                    <li>
                      <button type="button" class="dropdown-item fw-semibold text-primary" (click)="openMenuCustomizer()">
                        <i class="bi bi-layout-wtf me-2"></i>Rearrange Menu &amp; Page Structure
                      </button>
                    </li>
                  </ng-container>
                </ul>
              </li>
            </ng-container>
          </ng-container>
        </ul>

        <!-- Right Side Controls: Theme Switcher (Light & Dark), Layout Button, Notifications, User & Logout -->
        <div class="d-flex flex-wrap flex-lg-nowrap align-items-center gap-2 ms-lg-2 pt-2 pt-lg-0 flex-shrink-0">
          <!-- Light & Dark Theme Switcher -->
          <div class="dropdown">
            <button class="btn btn-sm btn-white bg-white border" type="button" data-bs-toggle="dropdown" title="Switch Light / Dark Theme">
              <i class="bi" [ngClass]="isDarkTheme ? 'bi-moon-stars-fill text-info' : 'bi-brightness-high-fill text-warning'"></i>
            </button>
            <div class="dropdown-menu dropdown-menu-end p-2" style="width: 265px; max-height: 410px; overflow-y: auto;">
              <div class="small fw-bold text-primary px-2 py-1"><i class="bi bi-sun-fill me-1 text-warning"></i>Light Themes</div>
              <button *ngFor="let t of lightThemes" type="button"
                      class="btn btn-sm w-100 text-start d-flex align-items-center justify-content-between mb-1"
                      [class.btn-primary]="shop.settings.activeTheme === t.id"
                      [class.btn-light]="shop.settings.activeTheme !== t.id"
                      (click)="changeTheme(t.id, $event)">
                <span><span class="d-inline-block rounded-circle me-2 border" [style.background]="t.swatch" style="width:10px;height:10px;"></span>{{ t.label }}</span>
                <i *ngIf="shop.settings.activeTheme === t.id" class="bi bi-check2"></i>
              </button>
              <hr class="my-1">
              <div class="small fw-bold text-info px-2 py-1"><i class="bi bi-moon-stars-fill me-1"></i>Dark Themes</div>
              <button *ngFor="let t of darkThemes" type="button"
                      class="btn btn-sm w-100 text-start d-flex align-items-center justify-content-between mb-1"
                      [class.btn-primary]="shop.settings.activeTheme === t.id"
                      [class.btn-dark]="shop.settings.activeTheme !== t.id"
                      (click)="changeTheme(t.id, $event)">
                <span><span class="d-inline-block rounded-circle me-2 border" [style.background]="t.swatch" style="width:10px;height:10px;"></span>{{ t.label }}</span>
                <i *ngIf="shop.settings.activeTheme === t.id" class="bi bi-check2"></i>
              </button>
            </div>
          </div>

          <!-- Quick Menu Rearrange Button -->
          <button class="btn btn-sm btn-white bg-white border" type="button" (click)="openMenuCustomizer()" title="Rearrange Menu & Page Structure">
            <i class="bi bi-layout-wtf text-primary"></i>
          </button>

          <!-- Notification Bell -->
          <div class="dropdown">
            <button class="btn btn-sm btn-white bg-white border position-relative" type="button" data-bs-toggle="dropdown" title="Pending Work Notifications">
              <i class="bi bi-bell-fill text-primary"></i>
              <span *ngIf="notifications.length > 0" class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                {{ notifications.length }}
              </span>
            </button>
            <div class="dropdown-menu dropdown-menu-end p-3" style="width: 340px; max-height: 400px; overflow-y: auto;">
              <div class="d-flex justify-content-between align-items-center border-bottom pb-2 mb-2">
                <span class="fw-bold small text-primary"><i class="bi bi-bell me-1"></i>Work Notifications ({{ notifications.length }})</span>
                <a routerLink="/future-works" class="small text-decoration-none" (click)="closeDropdowns()">Manage All</a>
              </div>
              <div *ngIf="notifications.length === 0" class="text-center text-muted small py-3">
                All works closed! No active notifications.
              </div>
              <div *ngFor="let n of notifications" class="p-2 mb-2 rounded border bg-light small">
                <div class="d-flex justify-content-between">
                  <span class="badge" [ngClass]="n.severity==='overdue' ? 'bg-danger' : (n.severity==='today' ? 'bg-warning text-dark' : 'bg-info text-dark')">{{ n.windowTag }}</span>
                  <button class="btn btn-xs btn-success py-0 px-2" style="font-size: 0.72rem;" (click)="closeWorkFromAlert(n.work)">Close</button>
                </div>
                <div class="fw-bold mt-1">{{ n.work.workTitle }}</div>
                <div class="text-muted">{{ n.work.customerName }} &bull; {{ n.work.scheduledDate }}</div>
              </div>
            </div>
          </div>

          <span class="badge bg-white text-primary border px-2 py-2 fw-semibold text-nowrap flex-shrink-0">
            <i class="bi bi-person-badge me-1"></i>{{ shop.currentUser?.fullName }}
          </span>
          <button class="btn btn-danger btn-sm fw-semibold shadow-sm text-nowrap d-inline-flex align-items-center justify-content-center gap-2 px-3 py-2 flex-shrink-0 btn-logout-full"
                  type="button"
                  (click)="logout()"
                  title="Logout">
            <i class="bi bi-box-arrow-right"></i>
            <span>Logout</span>
          </button>
        </div>
      </div>
    </div>
  </nav>

  <!-- Live Notification Bar -->
  <div class="notification-ribbon no-print" *ngIf="showAppShell && notifications.length > 0">
    <div class="container-fluid px-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
      <div class="d-flex align-items-center gap-2">
        <span class="badge bg-danger pulse-badge"><i class="bi bi-bell-fill me-1"></i>{{ notifications.length }} Work Alert(s)</span>
        <span class="fw-semibold text-dark">
          {{ notifications[0].windowTag }}: <b>{{ notifications[0].work.workTitle }}</b> for <b>{{ notifications[0].work.customerName }}</b> ({{ notifications[0].work.scheduledDate }})
        </span>
      </div>
      <div class="d-flex flex-wrap gap-1">
        <button class="btn btn-xs btn-sms py-0 px-2" style="font-size: 0.78rem;" (click)="sendWorkSms(notifications[0].work)"><i class="bi bi-chat-dots me-1"></i>SMS</button>
        <button class="btn btn-xs btn-whatsapp py-0 px-2" style="font-size: 0.78rem;" (click)="sendWorkWhatsApp(notifications[0].work)"><i class="bi bi-whatsapp me-1"></i>WhatsApp</button>
        <button class="btn btn-xs btn-success py-0 px-2" style="font-size: 0.78rem;" (click)="closeWorkFromAlert(notifications[0].work)"><i class="bi bi-check2 me-1"></i>Close Work</button>
        <a routerLink="/future-works" class="btn btn-xs btn-outline-primary py-0 px-2" style="font-size: 0.78rem;">View All</a>
      </div>
    </div>
  </div>

  <router-outlet></router-outlet>

  <!-- Floating AI Assistant -->
  <ng-container *ngIf="showAppShell">
    <button class="btn btn-ai-glow ai-fab no-print" (click)="toggleAiDrawer()">
      <i class="bi bi-stars me-1"></i> TechHub AI
    </button>

    <div class="ai-drawer no-print" *ngIf="aiDrawerOpen">
      <div class="p-3 text-white d-flex justify-content-between align-items-center theme-hero-banner">
        <div>
          <h6 class="mb-0 fw-bold"><i class="bi bi-stars me-1"></i>{{ shop.settings.companyName || 'TechHub' }} AI Assistant</h6>
          <small class="opacity-90">Ask about pending works, storage, stock, dues &amp; profit</small>
        </div>
        <button class="btn-close btn-close-white btn-sm" (click)="aiDrawerOpen = false"></button>
      </div>
      <div class="p-3 bg-light" style="max-height: 360px; overflow-y: auto;">
        <div class="d-flex flex-wrap gap-1 mb-3">
          <button class="btn btn-xs btn-outline-primary rounded-pill px-2 py-1 small" (click)="askQuickAi('Future works schedule')">Future Works</button>
          <button class="btn btn-xs btn-outline-primary rounded-pill px-2 py-1 small" (click)="askQuickAi('Storage places and collected items')">Storage &amp; Custody</button>
          <button class="btn btn-xs btn-outline-primary rounded-pill px-2 py-1 small" (click)="askQuickAi('Low stock alerts')">Low Stock</button>
          <button class="btn btn-xs btn-outline-danger rounded-pill px-2 py-1 small" (click)="askQuickAi('Pending customer balances')">Pending Balances</button>
        </div>

        <div *ngFor="let m of aiMessages" class="mb-2">
          <div *ngIf="m.from === 'user'" class="text-end">
            <span class="d-inline-block bg-primary text-white rounded-3 px-3 py-2 small">{{ m.text }}</span>
          </div>
          <div *ngIf="m.from === 'ai'" class="text-start">
            <div class="bg-white border rounded-3 p-2 small shadow-sm">
              <div class="fw-bold text-primary mb-1"><i class="bi bi-cpu me-1"></i>AI Assistant</div>
              <div>{{ m.text }}</div>
              <button *ngIf="m.actionRoute" class="btn btn-sm btn-outline-primary mt-2 py-0 px-2" (click)="goAiRoute(m.actionRoute)">
                {{ m.actionLabel }} <i class="bi bi-arrow-right"></i>
              </button>
            </div>
          </div>
        </div>
      </div>
      <div class="p-2 bg-white border-top">
        <div class="input-group input-group-sm">
          <input class="form-control" [(ngModel)]="aiQueryInput" (keyup.enter)="sendAiQuery()" placeholder="Ask AI anything...">
          <button class="btn btn-ai-glow px-3" (click)="sendAiQuery()"><i class="bi bi-send"></i></button>
        </div>
      </div>
    </div>
  </ng-container>
  `
})
export class AppComponent {
  toasts: ToastAlert[] = [];
  confirmState: ConfirmDialogState | null = null;
  notifications: any[] = [];
  loginReminders: any[] = [];
  inlineRescheduleId: number | null = null;
  inlineRescheduleDate = '';
  inlineRescheduleTime = '';

  menuLayout: MenuLayoutConfig = this.shop.menuLayout;
  menuCustomizerOpen = false;
  draftLayout: MenuLayoutConfig | null = null;

  currentRoute = '';
  isLoginRoute = false;

  aiDrawerOpen = false;
  aiQueryInput = '';
  aiMessages: { from: 'user' | 'ai'; text: string; actionRoute?: string; actionLabel?: string }[] = [
    { from: 'ai', text: 'Hello! Ask me about scheduled future works, storage places, collected customer items, low stock, or monthly profit.' }
  ];

  constructor(public shop: ShopService, private router: Router, private elRef: ElementRef) {
    this.shop.toasts$.subscribe((list: ToastAlert[]) => this.toasts = list);
    this.shop.confirmDialog$.subscribe((state: ConfirmDialogState | null) => this.confirmState = state);
    this.shop.notifications$.subscribe((list: any[]) => this.notifications = list);
    this.shop.loginReminder$.subscribe((list: any[]) => this.loginReminders = list);
    this.shop.menuLayout$.subscribe((cfg: MenuLayoutConfig) => this.menuLayout = cfg);

    this.checkRoute(this.router.url);
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe((e: any) => {
      this.checkRoute(e.urlAfterRedirects || e.url);
      this.closeDropdowns();
    });
  }

  get lightThemes() { return this.shop.availableThemes.filter(t => t.mode === 'Light'); }
  get darkThemes() { return this.shop.availableThemes.filter(t => t.mode === 'Dark'); }
  get isDarkTheme(): boolean { return (this.shop.settings.activeTheme || '').endsWith('-dark'); }

  private checkRoute(url: string) {
    const cleanUrl = (url || '').split('?')[0];
    this.currentRoute = cleanUrl;
    this.isLoginRoute = cleanUrl === '' || cleanUrl === '/' || cleanUrl === '/login';
  }

  get showAppShell(): boolean {
    return !!(this.shop.currentUser && this.shop.currentUser.username && !this.isLoginRoute);
  }

  isGroupActive(grp: NavMenuGroup): boolean {
    const routes = (grp.items || []).map(i => i.route);
    return routes.some(r => this.currentRoute === r || this.currentRoute.startsWith(r + '/'));
  }

  openMenuCustomizer() {
    this.closeDropdowns();
    this.draftLayout = JSON.parse(JSON.stringify(this.menuLayout));
    this.menuCustomizerOpen = true;
  }

  moveGroup(index: number, delta: number) {
    if (!this.draftLayout) return;
    const target = index + delta;
    if (target < 0 || target >= this.draftLayout.groups.length) return;
    const arr = this.draftLayout.groups;
    [arr[index], arr[target]] = [arr[target], arr[index]];
  }

  moveSubItem(grp: NavMenuGroup, index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= grp.items.length) return;
    [grp.items[index], grp.items[target]] = [grp.items[target], grp.items[index]];
  }

  saveMenuCustomizer() {
    if (!this.draftLayout) return;
    this.shop.saveMenuLayout(this.draftLayout);
    this.menuCustomizerOpen = false;
  }

  resetMenuCustomizer() {
    this.shop.resetMenuLayout();
    this.draftLayout = JSON.parse(JSON.stringify(this.shop.menuLayout));
  }

  closeDropdowns() {
    const navEl = this.elRef.nativeElement.querySelector('.enterprise-navbar');
    if (navEl) {
      navEl.querySelectorAll('.dropdown-menu.show').forEach((el: HTMLElement) => el.classList.remove('show'));
      navEl.querySelectorAll('.dropdown-toggle.show').forEach((el: HTMLElement) => {
        el.classList.remove('show');
        el.setAttribute('aria-expanded', 'false');
      });
      const collapseEl = navEl.querySelector('#mainNav.show');
      if (collapseEl) collapseEl.classList.remove('show');
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    const navEl = this.elRef.nativeElement.querySelector('.enterprise-navbar');
    if (navEl && !navEl.contains(event.target)) {
      this.closeDropdowns();
    }
  }

  changeTheme(themeId: string, event: Event) {
    event.stopPropagation();
    this.shop.applyThemeClass(themeId);
    if (this.shop.isAdmin) {
      this.shop.saveAppSettings({ activeTheme: themeId }).subscribe(() => {
        this.shop.showAlert('success', 'Theme Applied', `Switched to ${themeId}`);
      });
    } else {
      this.shop.showAlert('success', 'Theme Applied', `Switched to ${themeId}`);
    }
  }

  closeWorkFromAlert(work: any) {
    this.shop.closeFutureWork(work.id).subscribe(() => {
      this.shop.showAlert('success', 'Work Closed', `${work.workNo} closed! Notifications stopped.`);
      this.shop.refreshNotifications(false);
      this.loginReminders = this.loginReminders.filter(r => r.work.id !== work.id);
    });
  }

  startInlineReschedule(work: any) {
    this.inlineRescheduleId = work.id;
    this.inlineRescheduleDate = work.scheduledDate;
    this.inlineRescheduleTime = work.scheduledTime;
  }

  saveInlineReschedule(work: any) {
    this.shop.rescheduleFutureWork(work.id, {
      scheduledDate: this.inlineRescheduleDate,
      scheduledTime: this.inlineRescheduleTime,
      notes: work.notes
    }).subscribe(() => {
      this.shop.showAlert('success', 'Work Readjusted', `Rescheduled to ${this.inlineRescheduleDate} (${this.inlineRescheduleTime})`);
      this.inlineRescheduleId = null;
      this.shop.refreshNotifications(false);
      this.loginReminders = this.loginReminders.filter(r => r.work.id !== work.id);
    });
  }

  sendWorkSms(w: any) {
    const co = this.shop.settings.companyName || 'Tech Hub Systems';
    const msg = `${co} Reminder (${w.workNo}): Your ${w.workTitle} is scheduled on ${w.scheduledDate} at ${w.scheduledTime}.`;
    this.shop.sendMobileSmsMsg(w.phone, msg);
  }

  sendWorkWhatsApp(w: any) {
    const co = (this.shop.settings.companyName || 'Tech Hub Systems').toUpperCase();
    const msg = `*${co} - WORK REMINDER*
Ref: ${w.workNo}
Hello ${w.customerName},
Reminder for your scheduled *${w.workTitle}* on *${w.scheduledDate}* at *${w.scheduledTime}*.
Thank you!`;
    this.shop.sendWhatsAppMsg(w.phone, msg);
  }

  executeConfirm() {
    if (this.confirmState) { this.confirmState.onConfirm(); this.shop.closeConfirm(); }
  }

  toggleAiDrawer() { this.aiDrawerOpen = !this.aiDrawerOpen; }
  askQuickAi(prompt: string) { this.aiQueryInput = prompt; this.sendAiQuery(); }

  sendAiQuery() {
    const q = this.aiQueryInput.trim();
    if (!q) return;
    this.aiMessages.push({ from: 'user', text: q });
    this.aiQueryInput = '';
    this.shop.askAiAssistant(q).subscribe({
      next: (res: any) => this.aiMessages.push({ from: 'ai', text: res.answer, actionRoute: res.actionRoute, actionLabel: res.actionLabel }),
      error: () => this.aiMessages.push({ from: 'ai', text: 'Unable to reach AI service right now. Check backend connection.' })
    });
  }

  goAiRoute(route: string) {
    this.aiDrawerOpen = false;
    this.router.navigate([route]);
  }

  logout() {
    this.closeDropdowns();
    this.shop.logout();
    this.shop.showAlert('info', 'Signed Out', 'You have been logged out safely.');
    this.router.navigate(['/login']);
  }
}
