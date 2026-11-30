import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ShopService } from '../services/shop.service';
import { PaginationComponent } from './pagination.component';
import { AttachmentManagerComponent } from './shared-widgets.component';

@Component({
  selector: 'app-future-works',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent, AttachmentManagerComponent],
  template: `
  <div class="container py-4">
    <div class="page-header-bar">
      <div>
        <h4 class="page-title"><i class="bi bi-calendar2-check-fill text-primary me-2"></i>Future Works & Task Scheduler</h4>
        <small class="text-muted">Automated alerts trigger 1 day before, on the scheduled date, and every day after until closed.</small>
      </div>
      <div class="d-flex gap-2">
        <button class="btn btn-sm" [class.btn-primary]="statusFilter==='Pending'" [class.btn-outline-primary]="statusFilter!=='Pending'" (click)="statusFilter='Pending'; page=1">Pending Works</button>
        <button class="btn btn-sm" [class.btn-success]="statusFilter==='Closed'" [class.btn-outline-success]="statusFilter!=='Closed'" (click)="statusFilter='Closed'; page=1">Closed Works</button>
        <button class="btn btn-sm" [class.btn-dark]="statusFilter==='ALL'" [class.btn-outline-dark]="statusFilter!=='ALL'" (click)="statusFilter='ALL'; page=1">All</button>
      </div>
    </div>

    <!-- Add / Edit Future Work Form -->
    <div class="card-pro p-4 mb-4">
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h6 class="fw-bold text-primary mb-0">
          <i class="bi bi-plus-circle-dotted me-1"></i>{{ editWorkId ? 'Edit Future Work (' + work.workNo + ')' : 'Schedule New Future Work' }}
        </h6>
        <button *ngIf="editWorkId" class="btn btn-sm btn-outline-secondary" (click)="resetForm()">Cancel Edit</button>
      </div>

      <div class="row g-3">
        <div class="col-md-4">
          <label class="form-label fw-bold small">Select Customer / Firm *</label>
          <select class="form-select" [(ngModel)]="selectedCustId" (change)="onCustomerSelect()">
            <option [ngValue]="0">-- Choose Customer / Firm (or type below) --</option>
            <option *ngFor="let c of customers" [ngValue]="c.id">{{ c.entityType === 'Firm' ? c.firmName + ' (' + c.name + ')' : c.name }} - {{ c.phone }}</option>
          </select>
        </div>
        <div class="col-md-4">
          <label class="form-label fw-bold small">Customer / Firm Name *</label>
          <input class="form-control" [(ngModel)]="work.customerName" placeholder="Customer or Firm Name">
        </div>
        <div class="col-md-4">
          <label class="form-label fw-bold small">Mobile Number (SMS / WhatsApp) *</label>
          <input class="form-control" [(ngModel)]="work.phone" placeholder="10-digit Mobile Number">
        </div>

        <div class="col-md-5">
          <label class="form-label fw-bold small">Work Title / Requirement *</label>
          <input class="form-control" [(ngModel)]="work.workTitle" placeholder="e.g., 4-Camera CCTV Installation / Inverter Setup">
        </div>
        <div class="col-md-3">
          <label class="form-label fw-bold small">Category / Type</label>
          <select class="form-select" [(ngModel)]="work.workType">
            <option *ngFor="let pt of productTypes" [value]="pt.name">{{ pt.name }}</option>
            <option value="AMC / General">AMC / General</option>
          </select>
        </div>
        <div class="col-md-2">
          <label class="form-label fw-bold small">Scheduled Date *</label>
          <input type="date" class="form-control" [(ngModel)]="work.scheduledDate">
        </div>
        <div class="col-md-2">
          <label class="form-label fw-bold small">Time Slot</label>
          <input class="form-control" [(ngModel)]="work.scheduledTime" placeholder="10:30 AM">
        </div>

        <div class="col-md-3">
          <label class="form-label fw-bold small">Priority</label>
          <select class="form-select" [(ngModel)]="work.priority">
            <option value="High">High Priority</option>
            <option value="Medium">Medium Priority</option>
            <option value="Low">Low Priority</option>
          </select>
        </div>
        <div class="col-md-3">
          <label class="form-label fw-bold small">Estimated Amount (₹)</label>
          <input type="number" class="form-control" [(ngModel)]="work.estimatedAmount">
        </div>
        <div class="col-md-3">
          <label class="form-label fw-bold small">Assigned Technician</label>
          <input class="form-control" [(ngModel)]="work.assignedTo" placeholder="e.g., Service Team">
        </div>
        <div class="col-md-3">
          <label class="form-label fw-bold small">Notes / Site Address</label>
          <input class="form-control" [(ngModel)]="work.notes" placeholder="Site landmark or parts needed">
        </div>

        <div class="col-12">
          <app-attachment-manager label="Site Diagram / Quotation / Reference Photos" [(attachmentsJson)]="work.attachmentsJson"></app-attachment-manager>
        </div>

        <div class="col-12 d-flex gap-2">
          <button class="btn px-4 fw-bold" [ngClass]="editWorkId ? 'btn-warning' : 'btn-primary'" (click)="saveWork()">
            <i class="bi bi-calendar-plus me-1"></i>{{ editWorkId ? 'Update Scheduled Work' : 'Save Future Work' }}
          </button>
          <button class="btn btn-outline-secondary" (click)="resetForm()">Clear Form</button>
        </div>
      </div>
    </div>

    <!-- Scheduled Works List -->
    <div class="card-pro overflow-hidden">
      <div class="p-3 border-bottom bg-white d-flex justify-content-between align-items-center">
        <span class="fw-bold"><i class="bi bi-list-task text-primary me-2"></i>Scheduled Works ({{ filteredWorks.length }})</span>
        <span class="small text-muted">Closing a work immediately stops all notifications for it.</span>
      </div>
      <div class="table-responsive">
        <table class="table table-pro table-hover mb-0">
          <thead>
            <tr>
              <th>Work No & Date</th>
              <th>Customer / Firm</th>
              <th>Work Details</th>
              <th>Priority & Est.</th>
              <th>Status</th>
              <th class="text-end">Actions (Notify / Readjust / Close)</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let w of pagedWorks">
              <td>
                <div class="fw-bold text-primary">{{ w.workNo }}</div>
                <div class="small fw-semibold">{{ w.scheduledDate }} &bull; {{ w.scheduledTime }}</div>
                <span class="badge mt-1" [ngClass]="getAlertBadgeClass(w)">{{ getAlertWindowLabel(w) }}</span>
              </td>
              <td>
                <div class="fw-bold">{{ w.customerName }}</div>
                <div class="small text-muted"><i class="bi bi-telephone me-1"></i>{{ w.phone }}</div>
              </td>
              <td>
                <span class="badge bg-info-subtle text-dark me-1">{{ w.workType }}</span>
                <b>{{ w.workTitle }}</b>
                <div class="small text-muted">{{ w.notes }} ({{ w.assignedTo }})</div>
              </td>
              <td>
                <span class="badge" [ngClass]="w.priority==='High' ? 'bg-danger' : (w.priority==='Medium' ? 'bg-warning text-dark' : 'bg-secondary')">{{ w.priority }}</span>
                <div class="fw-bold mt-1">₹{{ w.estimatedAmount | number }}</div>
              </td>
              <td>
                <span class="badge px-3 py-2" [ngClass]="w.status==='Closed' ? 'bg-success' : 'bg-warning text-dark'">
                  <i class="bi me-1" [ngClass]="w.status==='Closed' ? 'bi-check-circle-fill' : 'bi-hourglass-split'"></i>{{ w.status }}
                </span>
                <div *ngIf="w.closedDate" class="small text-muted mt-1">Closed: {{ w.closedDate }}</div>
              </td>
              <td class="text-end text-nowrap">
                <button class="btn btn-sm btn-sms me-1" (click)="sendSmsReminder(w)" title="Send Mobile SMS Reminder">
                  <i class="bi bi-chat-dots-fill me-1"></i>SMS
                </button>
                <button class="btn btn-sm btn-whatsapp me-1" (click)="sendWhatsAppReminder(w)" title="Send WhatsApp Reminder">
                  <i class="bi bi-whatsapp me-1"></i>WhatsApp
                </button>
                <button *ngIf="w.status !== 'Closed'" class="btn btn-sm btn-outline-primary me-1" (click)="openReadjustModal(w)" title="Readjust / Reschedule Work">
                  <i class="bi bi-calendar-range me-1"></i>Readjust
                </button>
                <button *ngIf="w.status !== 'Closed'" class="btn btn-sm btn-success me-1 fw-semibold" (click)="closeWork(w)" title="Close Work & Stop Notifications">
                  <i class="bi bi-check2-all me-1"></i>Close Work
                </button>
                <button class="btn btn-sm btn-outline-secondary me-1" (click)="startEdit(w)" title="Edit"><i class="bi bi-pencil"></i></button>
                <button class="btn btn-sm btn-outline-danger" (click)="deleteWork(w)" title="Delete"><i class="bi bi-trash"></i></button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <app-pagination [totalItems]="filteredWorks.length" [pageSize]="pageSize" [currentPage]="page"
                      (pageChange)="page = $event" (pageSizeChange)="pageSize = $event"></app-pagination>
    </div>

    <!-- Readjust / Reschedule Modal -->
    <div class="modal-backdrop-custom" *ngIf="readjustTarget" (click)="readjustTarget = null">
      <div class="card border-0 shadow-lg rounded-4 modal-card-animate" style="max-width: 480px; width: 94%;" (click)="$event.stopPropagation()">
        <div class="p-3 text-white rounded-top-4 d-flex justify-content-between align-items-center theme-hero-banner">
          <h5 class="mb-0 fw-bold"><i class="bi bi-calendar-range me-2"></i>Readjust Scheduled Work</h5>
          <button class="btn-close btn-close-white" (click)="readjustTarget = null"></button>
        </div>
        <div class="card-body p-4">
          <div class="mb-3 p-2 bg-light rounded border small">
            <b>{{ readjustTarget.workNo }}</b> &mdash; {{ readjustTarget.workTitle }}<br>
            Customer: <b>{{ readjustTarget.customerName }}</b>
          </div>
          <div class="mb-3">
            <label class="form-label fw-bold small">New Scheduled Date *</label>
            <input type="date" class="form-control" [(ngModel)]="readjustForm.scheduledDate">
          </div>
          <div class="mb-3">
            <label class="form-label fw-bold small">New Time Slot</label>
            <input class="form-control" [(ngModel)]="readjustForm.scheduledTime" placeholder="e.g., 02:30 PM">
          </div>
          <div class="mb-2">
            <label class="form-label fw-bold small">Updated Notes</label>
            <textarea class="form-control" rows="2" [(ngModel)]="readjustForm.notes"></textarea>
          </div>
        </div>
        <div class="card-footer bg-white border-0 p-3 d-flex justify-content-end gap-2">
          <button class="btn btn-outline-secondary" (click)="readjustTarget = null">Cancel</button>
          <button class="btn btn-primary fw-bold" (click)="saveReadjust()">Save New Schedule</button>
        </div>
      </div>
    </div>
  </div>
  `
})
export class FutureWorksComponent implements OnInit {
  works: any[] = []; customers: any[] = []; productTypes: any[] = [];
  selectedCustId = 0; editWorkId: number | null = null;
  statusFilter = 'Pending'; page = 1; pageSize = 8;

  readjustTarget: any = null;
  readjustForm = { scheduledDate: '', scheduledTime: '', notes: '' };

  work: any = this.emptyWork();

  constructor(private shop: ShopService) {}

  ngOnInit() {
    this.loadAll();
    this.shop.getCustomers().subscribe((res: any[]) => this.customers = res);
    this.shop.getProductTypes().subscribe((res: any[]) => this.productTypes = res);
  }

  emptyWork() {
    return {
      workNo: '', customerId: 0, customerName: '', phone: '', workTitle: '', workType: 'Computer',
      scheduledDate: new Date().toISOString().split('T')[0], scheduledTime: '10:30 AM',
      priority: 'Medium', estimatedAmount: 0, assignedTo: 'Service Team', notes: '', status: 'Pending', attachmentsJson: '[]'
    };
  }

  loadAll() {
    this.shop.getFutureWorks().subscribe((res: any[]) => this.works = res);
    this.shop.refreshNotifications(false);
  }

  get filteredWorks() {
    if (this.statusFilter === 'ALL') return this.works;
    return this.works.filter(w => w.status === this.statusFilter);
  }
  get pagedWorks() { const start = (this.page - 1) * this.pageSize; return this.filteredWorks.slice(start, start + this.pageSize); }

  onCustomerSelect() {
    const c = this.customers.find(x => x.id === Number(this.selectedCustId));
    if (c) {
      this.work.customerId = c.id;
      this.work.customerName = c.entityType === 'Firm' ? `${c.firmName} (${c.name})` : c.name;
      this.work.phone = c.phone;
    }
  }

  resetForm() {
    this.editWorkId = null;
    this.selectedCustId = 0;
    this.work = this.emptyWork();
  }

  startEdit(item: any) {
    this.editWorkId = item.id;
    this.selectedCustId = item.customerId || 0;
    this.work = { ...item };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  saveWork() {
    if (!this.work.customerName || !this.work.workTitle || !this.work.scheduledDate) {
      this.shop.showAlert('error', 'Missing Details', 'Customer name, Work Title, and Scheduled Date are required.');
      return;
    }
    if (this.editWorkId) {
      this.shop.updateFutureWork(this.editWorkId, this.work).subscribe(() => {
        this.shop.showAlert('success', 'Work Updated', `${this.work.workNo} updated & form cleared!`);
        this.resetForm(); this.loadAll();
      });
    } else {
      this.shop.addFutureWork(this.work).subscribe((res: any) => {
        this.shop.showAlert('success', 'Future Work Scheduled', `${res.workNo} scheduled & form cleared!`);
        this.resetForm(); this.loadAll();
      });
    }
  }

  closeWork(item: any) {
    this.shop.openConfirm('Close Scheduled Work', `Mark "${item.workTitle}" (${item.workNo}) as Closed? All notifications for this task will stop.`, () => {
      this.shop.closeFutureWork(item.id).subscribe(() => {
        this.shop.showAlert('success', 'Work Closed', `${item.workNo} marked as Closed. Notifications cleared!`);
        this.loadAll();
      });
    }, 'Yes, Close Work');
  }

  openReadjustModal(item: any) {
    this.readjustTarget = item;
    this.readjustForm = { scheduledDate: item.scheduledDate, scheduledTime: item.scheduledTime, notes: item.notes };
  }

  saveReadjust() {
    if (!this.readjustForm.scheduledDate) return;
    this.shop.rescheduleFutureWork(this.readjustTarget.id, this.readjustForm).subscribe(() => {
      this.shop.showAlert('success', 'Schedule Readjusted', `Updated to ${this.readjustForm.scheduledDate} (${this.readjustForm.scheduledTime})`);
      this.readjustTarget = null;
      this.loadAll();
    });
  }

  deleteWork(item: any) {
    this.shop.openConfirm('Delete Scheduled Work', `Delete "${item.workTitle}" permanently?`, () => {
      this.shop.deleteFutureWork(item.id).subscribe(() => {
        this.shop.showAlert('success', 'Work Deleted', 'Future work entry removed.');
        this.loadAll();
      });
    });
  }

  getDayDiff(dateStr: string): number {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(dateStr + 'T00:00:00');
    return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  }

  getAlertWindowLabel(w: any): string {
    if (w.status === 'Closed') return 'Completed & Closed';
    const diff = this.getDayDiff(w.scheduledDate);
    if (diff === 1) return 'Alert: 1 Day Before (Tomorrow)';
    if (diff === 0) return 'Alert: Due Today';
    if (diff < 0) return `Alert: ${Math.abs(diff)} Day(s) Overdue`;
    return `In ${diff} Days`;
  }

  getAlertBadgeClass(w: any): string {
    if (w.status === 'Closed') return 'bg-success-subtle text-success';
    const diff = this.getDayDiff(w.scheduledDate);
    if (diff < 0) return 'bg-danger text-white';
    if (diff === 0) return 'bg-warning text-dark';
    if (diff === 1) return 'bg-info text-dark';
    return 'bg-light text-muted border';
  }

  sendWhatsAppReminder(w: any) {
    const msg = `*TECH HUB SYSTEMS - WORK REMINDER*
Ref: ${w.workNo}
Hello ${w.customerName},
This is a reminder regarding your scheduled *${w.workTitle}* (${w.workType}).
Date: *${w.scheduledDate}* at *${w.scheduledTime}*
Estimated Amount: ₹${w.estimatedAmount}
For rescheduling, call us anytime. Thank you!`;
    this.shop.sendWhatsAppMsg(w.phone, msg);
  }

  sendSmsReminder(w: any) {
    const msg = `Tech Hub Systems Reminder (${w.workNo}): Your ${w.workTitle} is scheduled on ${w.scheduledDate} at ${w.scheduledTime}. Est: Rs.${w.estimatedAmount}.`;
    this.shop.sendMobileSmsMsg(w.phone, msg);
  }
}
