import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ShopService } from '../services/shop.service';
import { PaginationComponent } from './pagination.component';
import { PaymentHistoryModalComponent } from './shared-widgets.component';

@Component({
  selector: 'app-customer-ledger',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent, PaymentHistoryModalComponent],
  template: `
  <div class="container py-4">
    <div class="page-header-bar">
      <div>
        <h4 class="page-title"><i class="bi bi-journal-bookmark-fill text-primary me-2"></i>Customer & Firm Ledger</h4>
        <small class="text-muted">Complete customer statement: Purchase History, Service History, Pending Dues & WhatsApp / QR Reminder</small>
      </div>
      <div class="d-flex gap-2" *ngIf="selectedCustomer">
        <button class="btn btn-sm btn-success fw-semibold" *ngIf="totalBalanceDue > 0" (click)="openPayModal()">
          <i class="bi bi-cash-stack me-1"></i> Record Payment
        </button>
        <button class="btn btn-sm btn-gpay" *ngIf="totalBalanceDue > 0" (click)="openDueQrModal()">
          <i class="bi bi-qr-code-scan me-1"></i> Due Payment QR
        </button>
        <button class="btn btn-sm btn-whatsapp" (click)="sendLedgerWhatsApp()">
          <i class="bi bi-whatsapp me-1"></i> Send Statement on WhatsApp
        </button>
        <button class="btn btn-sm btn-dark no-print" onclick="window.print()">
          <i class="bi bi-printer me-1"></i> Print Ledger
        </button>
      </div>
    </div>

    <!-- Customer / Firm Selection Bar -->
    <div class="card-pro p-3 mb-4 no-print">
      <div class="row g-3 align-items-end">
        <div class="col-md-3">
          <label class="form-label fw-bold small">Filter Account Type</label>
          <select class="form-select" [(ngModel)]="entityFilter" (change)="onFilterChange()">
            <option value="ALL">All (Customers & Firms)</option>
            <option value="Customer">Individual Customers</option>
            <option value="Firm">Business / Firms</option>
          </select>
        </div>
        <div class="col-md-6">
          <label class="form-label fw-bold small">Select Customer / Firm *</label>
          <select class="form-select" [(ngModel)]="selectedCustomerId" (change)="onCustomerSelect()">
            <option [ngValue]="0">-- Choose a Customer or Firm to View Ledger --</option>
            <option *ngFor="let c of filteredCustomers" [ngValue]="c.id">
              [{{ c.entityType }}] {{ c.entityType === 'Firm' ? c.firmName + ' (' + c.name + ')' : c.name }} &mdash; {{ c.phone }} {{ c.totalBalanceToGet > 0 ? '(Due: ₹' + c.totalBalanceToGet + ')' : '' }}
            </option>
          </select>
        </div>
        <div class="col-md-3">
          <label class="form-label fw-bold small">Quick Search</label>
          <input class="form-control" [(ngModel)]="quickSearch" (ngModelChange)="onQuickSearch()" placeholder="Type name, firm or phone...">
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div *ngIf="!selectedCustomer" class="card-pro p-5 text-center text-muted">
      <i class="bi bi-person-lines-fill fs-1 text-primary opacity-50 d-block mb-2"></i>
      <h5 class="fw-bold text-dark">Select a Customer or Firm</h5>
      <p class="small mb-0">Choose an account from the dropdown above to inspect their full purchase history, service records, and due amount details.</p>
    </div>

    <!-- Selected Customer Ledger -->
    <ng-container *ngIf="selectedCustomer">
      <!-- Customer Profile & Due Summary Banner -->
      <div class="card-pro p-4 mb-4">
        <div class="row g-3 align-items-center">
          <div class="col-lg-5 border-end-lg">
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="badge" [ngClass]="selectedCustomer.entityType === 'Firm' ? 'bg-primary' : 'bg-secondary'">
                {{ selectedCustomer.entityType }}
              </span>
              <span *ngIf="selectedCustomer.gstin" class="badge bg-light text-dark border">GSTIN: {{ selectedCustomer.gstin }}</span>
            </div>
            <h4 class="fw-bold text-dark mb-1">
              {{ selectedCustomer.entityType === 'Firm' ? selectedCustomer.firmName : selectedCustomer.name }}
            </h4>
            <div class="small text-muted" *ngIf="selectedCustomer.entityType === 'Firm'">
              Contact Person: <b>{{ selectedCustomer.name }}</b>
            </div>
            <div class="small text-muted mt-1">
              <i class="bi bi-telephone-fill text-primary me-1"></i><b>{{ selectedCustomer.phone }}</b>
              <span *ngIf="selectedCustomer.altPhone"> / {{ selectedCustomer.altPhone }}</span>
              <span *ngIf="selectedCustomer.email"> &bull; <i class="bi bi-envelope me-1"></i>{{ selectedCustomer.email }}</span>
            </div>
            <div class="small text-muted mt-1" *ngIf="selectedCustomer.address || selectedCustomer.city">
              <i class="bi bi-geo-alt-fill text-danger me-1"></i>{{ selectedCustomer.address }}{{ selectedCustomer.city ? ', ' + selectedCustomer.city : '' }} {{ selectedCustomer.pinCode }}
            </div>
          </div>

          <div class="col-lg-7">
            <div class="row g-2">
              <div class="col-6 col-md-3">
                <div class="p-3 rounded-3 bg-light border text-center h-100">
                  <small class="text-muted d-block fw-semibold">Total Billed</small>
                  <div class="fs-5 fw-bold text-dark mt-1">₹{{ totalBilledAmount | number:'1.2-2' }}</div>
                  <small class="text-muted">{{ customerPurchases.length }} Bills / {{ customerServices.length }} Jobs</small>
                </div>
              </div>
              <div class="col-6 col-md-3">
                <div class="p-3 rounded-3 bg-success-subtle border border-success-subtle text-center h-100">
                  <small class="text-success-emphasis d-block fw-semibold">Total Paid</small>
                  <div class="fs-5 fw-bold text-success mt-1">₹{{ totalPaidAmount | number:'1.2-2' }}</div>
                  <small class="text-success-emphasis">Received</small>
                </div>
              </div>
              <div class="col-6 col-md-3">
                <div class="p-3 rounded-3 border text-center h-100"
                     [ngClass]="totalBalanceDue > 0 ? 'bg-danger-subtle border-danger' : 'bg-light'">
                  <small class="d-block fw-bold" [ngClass]="totalBalanceDue > 0 ? 'text-danger' : 'text-muted'">Total Due Amount</small>
                  <div class="fs-5 fw-bold mt-1" [ngClass]="totalBalanceDue > 0 ? 'text-danger' : 'text-success'">
                    ₹{{ totalBalanceDue | number:'1.2-2' }}
                  </div>
                  <small [ngClass]="totalBalanceDue > 0 ? 'text-danger fw-semibold' : 'text-muted'">
                    {{ totalBalanceDue > 0 ? (selectedCustomer.pendingDays + ' Days Pending') : 'No Pending Dues' }}
                  </small>
                </div>
              </div>
              <div class="col-6 col-md-3">
                <div class="p-3 rounded-3 bg-primary-subtle border border-primary-subtle text-center h-100">
                  <small class="text-primary-emphasis d-block fw-semibold">Due Split</small>
                  <div class="small fw-bold text-dark mt-1">Sales Due: ₹{{ purchaseDueAmount | number }}</div>
                  <div class="small fw-bold text-dark">Service Due: ₹{{ serviceDueAmount | number }}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Pending Dues Breakdown (Highlighted when Balance > 0) -->
      <div class="card-pro overflow-hidden mb-4 border-danger" *ngIf="pendingDueItems.length > 0">
        <div class="p-3 bg-danger-subtle border-bottom border-danger-subtle d-flex flex-wrap justify-content-between align-items-center gap-2">
          <h6 class="fw-bold text-danger mb-0">
            <i class="bi bi-exclamation-circle-fill me-2"></i>Pending Due Invoices & Service Jobs ({{ pendingDueItems.length }})
          </h6>
          <div class="d-flex gap-2">
            <button class="btn btn-sm btn-sms" (click)="sendDueSms()">
              <i class="bi bi-chat-dots-fill me-1"></i>Send Due SMS
            </button>
            <button class="btn btn-sm btn-whatsapp" (click)="sendLedgerWhatsApp()">
              <i class="bi bi-whatsapp me-1"></i>Send Due + QR on WhatsApp
            </button>
          </div>
        </div>
        <div class="table-responsive">
          <table class="table table-pro table-sm table-hover mb-0">
            <thead>
              <tr>
                <th>Type</th>
                <th>Ref No</th>
                <th>Date</th>
                <th>Description</th>
                <th class="text-end">Bill Total</th>
                <th class="text-end">Paid</th>
                <th class="text-end">Due Balance</th>
                <th class="text-center">Pending Age</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let d of pagedPendingDues">
                <td>
                  <span class="badge" [ngClass]="d.kind === 'Purchase' ? 'bg-primary' : 'bg-info text-dark'">{{ d.kind }}</span>
                </td>
                <td class="fw-bold text-primary">{{ d.refNo }}</td>
                <td>{{ d.date }}</td>
                <td>{{ d.description }}</td>
                <td class="text-end">₹{{ d.totalAmount | number:'1.2-2' }}</td>
                <td class="text-end text-success">₹{{ d.paidAmount | number:'1.2-2' }}</td>
                <td class="text-end fw-bold text-danger">₹{{ d.balanceAmount | number:'1.2-2' }}</td>
                <td class="text-center">
                  <span class="badge bg-danger-subtle text-danger border border-danger-subtle">{{ d.daysPending }} Days</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <app-pagination [totalItems]="pendingDueItems.length" [pageSize]="dueSize" [currentPage]="duePage"
                        (pageChange)="duePage = $event" (pageSizeChange)="dueSize = $event"></app-pagination>
      </div>

      <!-- Purchase History Section -->
      <div class="card-pro overflow-hidden mb-4">
        <div class="p-3 bg-white border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2">
          <h6 class="fw-bold mb-0"><i class="bi bi-cart-check-fill text-danger me-2"></i>Customer Purchase History ({{ customerPurchases.length }})</h6>
          <div class="d-flex gap-3 small">
            <span>Total Purchases: <b>₹{{ purchaseTotalAmount | number:'1.2-2' }}</b></span>
            <span>Paid: <b class="text-success">₹{{ purchasePaidAmount | number:'1.2-2' }}</b></span>
            <span>Due: <b class="text-danger">₹{{ purchaseDueAmount | number:'1.2-2' }}</b></span>
          </div>
        </div>
        <div *ngIf="customerPurchases.length === 0" class="p-4 text-center text-muted small">
          No product purchases recorded for this customer yet.
        </div>
        <div class="table-responsive" *ngIf="customerPurchases.length > 0">
          <table class="table table-pro table-sm table-hover mb-0">
            <thead>
              <tr>
                <th>Invoice No</th>
                <th>Date</th>
                <th>Product & Model</th>
                <th>Serial No</th>
                <th class="text-center">Qty</th>
                <th class="text-end">Taxable</th>
                <th class="text-end">GST</th>
                <th class="text-end">Grand Total</th>
                <th class="text-end">Paid</th>
                <th class="text-end">Due Balance</th>
                <th>Mode</th>
                <th class="text-end">History</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let p of pagedPurchases">
                <td class="fw-bold text-primary">{{ p.invoiceNo }}</td>
                <td>{{ p.purchaseDate }}</td>
                <td><span class="badge bg-secondary me-1">{{ p.productType }}</span>{{ p.productModel }}</td>
                <td class="small text-muted">{{ p.serialNo }}</td>
                <td class="text-center">{{ p.quantity }}</td>
                <td class="text-end">₹{{ p.taxableAmount | number:'1.2-2' }}</td>
                <td class="text-end">₹{{ p.gstAmount | number:'1.2-2' }}</td>
                <td class="text-end fw-bold">₹{{ p.totalAmount | number:'1.2-2' }}</td>
                <td class="text-end text-success">₹{{ p.paidAmount | number:'1.2-2' }}</td>
                <td class="text-end fw-bold" [ngClass]="p.balanceAmount > 0 ? 'text-danger' : 'text-muted'">
                  ₹{{ p.balanceAmount | number:'1.2-2' }}
                </td>
                <td><span class="badge bg-light text-dark border">{{ p.paymentMode }}</span></td>
                <td class="text-end">
                  <button class="btn btn-xs btn-outline-success" (click)="openTxPopup('Purchase', p)" title="View Payment Installments">
                    <i class="bi bi-cash-stack"></i> Payments
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <app-pagination [totalItems]="customerPurchases.length" [pageSize]="pSize" [currentPage]="pPage"
                        (pageChange)="pPage = $event" (pageSizeChange)="pSize = $event"></app-pagination>
      </div>

      <!-- Service History Section -->
      <div class="card-pro overflow-hidden">
        <div class="p-3 bg-white border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2">
          <h6 class="fw-bold mb-0"><i class="bi bi-wrench-adjustable-circle-fill text-info me-2"></i>Customer Service & Repair History ({{ customerServices.length }})</h6>
          <div class="d-flex gap-3 small">
            <span>Total Service: <b>₹{{ serviceTotalAmount | number:'1.2-2' }}</b></span>
            <span>Paid: <b class="text-success">₹{{ servicePaidAmount | number:'1.2-2' }}</b></span>
            <span>Due: <b class="text-danger">₹{{ serviceDueAmount | number:'1.2-2' }}</b></span>
          </div>
        </div>
        <div *ngIf="customerServices.length === 0" class="p-4 text-center text-muted small">
          No service or repair jobs recorded for this customer yet.
        </div>
        <div class="table-responsive" *ngIf="customerServices.length > 0">
          <table class="table table-pro table-sm table-hover mb-0">
            <thead>
              <tr>
                <th>Job No</th>
                <th>Date</th>
                <th>Device & Work Description</th>
                <th class="text-end">Service</th>
                <th class="text-end">Parts</th>
                <th class="text-end">GST</th>
                <th class="text-end">Total</th>
                <th class="text-end">Paid</th>
                <th class="text-end">Due Balance</th>
                <th>Status</th>
                <th class="text-end">History</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let s of pagedServices">
                <td class="fw-bold text-primary">{{ s.serviceNo }}</td>
                <td>{{ s.serviceDate }}</td>
                <td>
                  <b>{{ s.productType }} - {{ s.deviceModel }}</b>
                  <div class="small text-muted">{{ s.issueDescription }}</div>
                </td>
                <td class="text-end">₹{{ s.serviceCharge | number:'1.2-2' }}</td>
                <td class="text-end">₹{{ s.partsCharge | number:'1.2-2' }}</td>
                <td class="text-end">₹{{ s.gstAmount | number:'1.2-2' }}</td>
                <td class="text-end fw-bold">₹{{ s.totalAmount | number:'1.2-2' }}</td>
                <td class="text-end text-success">₹{{ s.paidAmount | number:'1.2-2' }}</td>
                <td class="text-end fw-bold" [ngClass]="s.balanceAmount > 0 ? 'text-danger' : 'text-muted'">
                  ₹{{ s.balanceAmount | number:'1.2-2' }}
                </td>
                <td><span class="badge bg-success-subtle text-success">{{ s.status || 'Completed' }}</span></td>
                <td class="text-end">
                  <button class="btn btn-xs btn-outline-success" (click)="openTxPopup('Service', s)" title="View Payment Installments">
                    <i class="bi bi-cash-stack"></i> Payments
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <app-pagination [totalItems]="customerServices.length" [pageSize]="sSize" [currentPage]="sPage"
                        (pageChange)="sPage = $event" (pageSizeChange)="sSize = $event"></app-pagination>
      </div>
    </ng-container>

    <!-- Record Payment Modal -->
    <div class="modal-backdrop-custom no-print" *ngIf="payCustomerModal" (click)="payCustomerModal = false">
      <div class="card border-0 shadow-lg rounded-4 modal-card-animate" style="max-width: 500px; width: 94%;" (click)="$event.stopPropagation()">
        <div class="p-3 text-white rounded-top-4 d-flex justify-content-between align-items-center theme-hero-banner">
          <h5 class="mb-0 fw-bold"><i class="bi bi-cash-coin me-2"></i>Receive Due Payment</h5>
          <button class="btn-close btn-close-white" (click)="payCustomerModal = false"></button>
        </div>
        <div class="card-body p-4">
          <div class="p-3 bg-light rounded-3 border mb-3">
            <div class="fw-bold text-dark">{{ selectedCustomer?.firmName || selectedCustomer?.name }}</div>
            <div class="small text-muted">Current Ledger Due: <b class="text-danger">₹{{ totalBalanceDue | number:'1.2-2' }}</b></div>
          </div>
          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label small fw-bold">Amount Received (₹) *</label>
              <input type="number" class="form-control border-success fw-bold text-success" [(ngModel)]="payForm.amountReceived">
            </div>
            <div class="col-md-6">
              <label class="form-label small fw-bold">Payment Mode</label>
              <select class="form-select" [(ngModel)]="payForm.paymentMode">
                <option>Cash</option>
                <option>UPI / GPay</option>
                <option>Bank Transfer / NEFT</option>
                <option>Card</option>
                <option>Cheque</option>
              </select>
            </div>
            <div class="col-12">
              <label class="form-label small fw-bold">Notes / Ref Number</label>
              <input class="form-control" [(ngModel)]="payForm.notes" placeholder="e.g., Ledger settlement via NEFT">
            </div>
          </div>
        </div>
        <div class="card-footer bg-white border-0 p-3 d-flex justify-content-end gap-2">
          <button class="btn btn-outline-secondary" (click)="payCustomerModal = false">Cancel</button>
          <button class="btn btn-success fw-bold px-4" (click)="submitPayment()"><i class="bi bi-check2-circle me-1"></i>Apply Payment</button>
        </div>
      </div>
    </div>
    
    <!-- Due Payment QR Modal -->
    <div class="modal-backdrop-custom no-print" *ngIf="showQrModal && selectedCustomer" (click)="showQrModal = false">
      <div class="card border-0 shadow-lg rounded-4 modal-card-animate text-center" style="max-width: 440px; width: 94%;" (click)="$event.stopPropagation()">
        <div class="p-3 text-white rounded-top-4 d-flex justify-content-between align-items-center theme-hero-banner">
          <h5 class="mb-0 fw-bold"><i class="bi bi-qr-code-scan me-2"></i>Customer Due Payment QR</h5>
          <button class="btn-close btn-close-white" (click)="showQrModal = false"></button>
        </div>
        <div class="card-body p-4">
          <div class="fw-bold fs-5 text-dark mb-1">{{ selectedCustomer.firmName || selectedCustomer.name }}</div>
          <div class="small text-muted mb-3">Pending Ledger Balance</div>
          <div class="p-3 bg-white border rounded-4 d-inline-block shadow-sm mb-3">
            <img [src]="qrImageUrl" alt="UPI Due QR" style="width: 220px; height: 220px;">
          </div>
          <div class="fs-4 fw-bold text-danger mb-1">Total Due: ₹{{ totalBalanceDue | number:'1.2-2' }}</div>
          <div class="small text-muted mb-3">UPI ID: <b>{{ shop.settings.shopUpiId }}</b></div>
          <div class="d-grid gap-2">
            <a [href]="upiDeepLink" class="btn btn-gpay py-2"><i class="bi bi-google me-1"></i> Open GPay / UPI Payment App</a>
            <button class="btn btn-whatsapp py-2" (click)="sendLedgerWhatsApp()"><i class="bi bi-whatsapp me-1"></i> Send Statement & QR on WhatsApp</button>
          </div>
        </div>
      </div>
    </div>

    <app-payment-history-modal
      [visible]="!!txModalTarget"
      [parentType]="txModalType"
      [parentId]="txModalTarget?.id || 0"
      [referenceNo]="txModalTarget?.invoiceNo || txModalTarget?.serviceNo || ''"
      [totalAmount]="txModalTarget?.totalAmount || 0"
      [balanceAmount]="txModalTarget?.balanceAmount || 0"
      (close)="txModalTarget = null"
      (updated)="reloadCustomerLedger()">
    </app-payment-history-modal>
  </div>
  `
})
export class CustomerLedgerComponent implements OnInit {
  customers: any[] = [];
  allPurchases: any[] = [];
  allServices: any[] = [];

  entityFilter = 'ALL';
  quickSearch = '';
  selectedCustomerId = 0;
  selectedCustomer: any = null;

  customerPurchases: any[] = [];
  customerServices: any[] = [];

  duePage = 1; dueSize = 5;
  pPage = 1; pSize = 5;
  sPage = 1; sSize = 5;

  showQrModal = false;
  upiDeepLink = '';
  qrImageUrl = '';
  
  payCustomerModal = false;
  payForm: any = { amountReceived: 0, paymentMode: 'UPI / GPay', notes: '' };
  txModalTarget: any = null;
  txModalType = 'Purchase';
  openTxPopup(type: string, row: any) { this.txModalType = type; this.txModalTarget = row; }
  reloadCustomerLedger() {
    this.shop.getCustomers().subscribe((customers: any[]) => {
      this.customers = customers;
      this.selectedCustomer = this.customers.find(c => c.id === this.selectedCustomerId) || null;
    });
    this.shop.getPurchases().subscribe((purchases: any[]) => {
      this.allPurchases = purchases;
      if (this.selectedCustomer) this.customerPurchases = this.allPurchases.filter(p => p.customerId === this.selectedCustomer.id);
    });
    this.shop.getServices().subscribe((services: any[]) => {
      this.allServices = services;
      if (this.selectedCustomer) this.customerServices = this.allServices.filter(s => s.customerId === this.selectedCustomer.id);
    });
  }

  constructor(public shop: ShopService) {}

  ngOnInit() {
    this.shop.getCustomers().subscribe((res: any[]) => this.customers = res);
    this.shop.getPurchases().subscribe((res: any[]) => this.allPurchases = res);
    this.shop.getServices().subscribe((res: any[]) => this.allServices = res);
  }

  get filteredCustomers() {
    const q = this.quickSearch.trim().toLowerCase();
    return this.customers.filter(c => {
      if (this.entityFilter !== 'ALL' && c.entityType !== this.entityFilter) return false;
      if (q && !`${c.name} ${c.firmName} ${c.phone} ${c.city}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }

  onFilterChange() {
    this.selectedCustomerId = 0;
    this.selectedCustomer = null;
    this.customerPurchases = [];
    this.customerServices = [];
  }

  onQuickSearch() {
    const matches = this.filteredCustomers;
    if (matches.length === 1) {
      this.selectedCustomerId = matches[0].id;
      this.onCustomerSelect();
    }
  }

  onCustomerSelect() {
    const id = Number(this.selectedCustomerId);
    this.selectedCustomer = this.customers.find(c => c.id === id) || null;
    this.duePage = 1;
    this.pPage = 1;
    this.sPage = 1;
    if (this.selectedCustomer) {
      this.customerPurchases = this.allPurchases.filter(p => p.customerId === id);
      this.customerServices = this.allServices.filter(s => s.customerId === id);
    } else {
      this.customerPurchases = [];
      this.customerServices = [];
    }
  }

  get pagedPendingDues() { return this.pendingDueItems.slice((this.duePage - 1) * this.dueSize, this.duePage * this.dueSize); }
  get pagedPurchases() { return this.customerPurchases.slice((this.pPage - 1) * this.pSize, this.pPage * this.pSize); }
  get pagedServices() { return this.customerServices.slice((this.sPage - 1) * this.sSize, this.sPage * this.sSize); }

  get purchaseTotalAmount() { return this.customerPurchases.reduce((sum, x) => sum + (Number(x.totalAmount) || 0), 0); }
  get purchasePaidAmount() { return this.customerPurchases.reduce((sum, x) => sum + (Number(x.paidAmount) || 0), 0); }
  get purchaseDueAmount() { return this.customerPurchases.reduce((sum, x) => sum + (Number(x.balanceAmount) || 0), 0); }

  get serviceTotalAmount() { return this.customerServices.reduce((sum, x) => sum + (Number(x.totalAmount) || 0), 0); }
  get servicePaidAmount() { return this.customerServices.reduce((sum, x) => sum + (Number(x.paidAmount) || 0), 0); }
  get serviceDueAmount() { return this.customerServices.reduce((sum, x) => sum + (Number(x.balanceAmount) || 0), 0); }

  get totalBilledAmount() { return this.purchaseTotalAmount + this.serviceTotalAmount; }
  get totalPaidAmount() { return this.purchasePaidAmount + this.servicePaidAmount; }
  get totalBalanceDue() { return this.purchaseDueAmount + this.serviceDueAmount; }

  get pendingDueItems() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const calcAge = (dateStr: string) => {
      const d = new Date(dateStr + 'T00:00:00');
      if (isNaN(d.getTime())) return 0;
      return Math.max(0, Math.round((today.getTime() - d.getTime()) / (1000 * 60 * 60 * 24)));
    };

    const pDues = this.customerPurchases
      .filter(p => (Number(p.balanceAmount) || 0) > 0)
      .map(p => ({
        kind: 'Purchase',
        refNo: p.invoiceNo,
        date: p.purchaseDate,
        description: `${p.productType} - ${p.productModel} (Qty: ${p.quantity})`,
        totalAmount: p.totalAmount,
        paidAmount: p.paidAmount,
        balanceAmount: p.balanceAmount,
        daysPending: calcAge(p.purchaseDate)
      }));

    const sDues = this.customerServices
      .filter(s => (Number(s.balanceAmount) || 0) > 0)
      .map(s => ({
        kind: 'Service',
        refNo: s.serviceNo,
        date: s.serviceDate,
        description: `${s.productType} - ${s.deviceModel}: ${s.issueDescription}`,
        totalAmount: s.totalAmount,
        paidAmount: s.paidAmount,
        balanceAmount: s.balanceAmount,
        daysPending: calcAge(s.serviceDate)
      }));

    return [...pDues, ...sDues].sort((a, b) => a.date.localeCompare(b.date));
  }

  openPayModal() {
    this.payForm = { amountReceived: this.totalBalanceDue, paymentMode: 'UPI / GPay', notes: 'Ledger settlement' };
    this.payCustomerModal = true;
  }

  submitPayment() {
    if (!this.selectedCustomer || Number(this.payForm.amountReceived) <= 0) {
      this.shop.showAlert('error', 'Invalid Amount', 'Please enter a valid amount.');
      return;
    }
    this.shop.updateCustomerBalance(this.selectedCustomer.id, {
      amountReceived: Number(this.payForm.amountReceived),
      paymentMode: this.payForm.paymentMode,
      notes: this.payForm.notes
    }).subscribe((res: any) => {
      this.shop.showAlert('success', 'Payment Applied', `Paid ₹${this.payForm.amountReceived}. Remaining Ledger Balance: ₹${res.remainingBalance}`);
      this.payCustomerModal = false;
      // Refresh the specific customer's data seamlessly
      this.shop.getCustomers().subscribe((customers: any[]) => {
        this.customers = customers;
        this.selectedCustomer = this.customers.find(c => c.id === this.selectedCustomerId) || null;
      });
      this.shop.getPurchases().subscribe((purchases: any[]) => {
        this.allPurchases = purchases;
        if(this.selectedCustomer) this.customerPurchases = this.allPurchases.filter(p => p.customerId === this.selectedCustomer.id);
      });
      this.shop.getServices().subscribe((services: any[]) => {
        this.allServices = services;
        if(this.selectedCustomer) this.customerServices = this.allServices.filter(s => s.customerId === this.selectedCustomer.id);
      });
    });
  }

  openDueQrModal() {
    if (!this.selectedCustomer) return;
    const label = this.selectedCustomer.firmName || this.selectedCustomer.name;
    this.upiDeepLink = this.shop.buildUpiPaymentLink(this.totalBalanceDue, `Ledger Due - ${label}`);
    this.qrImageUrl = this.shop.buildQrImageUrl(this.upiDeepLink);
    this.showQrModal = true;
  }

  sendDueSms() {
    if (!this.selectedCustomer) return;
    const name = this.selectedCustomer.firmName || this.selectedCustomer.name;
    const msg = `Tech Hub Systems Statement for ${name}: Total Billed Rs.${this.totalBilledAmount.toFixed(2)}, Paid Rs.${this.totalPaidAmount.toFixed(2)}, Pending Due Balance Rs.${this.totalBalanceDue.toFixed(2)}. Kindly arrange payment. Thank you!`;
    this.shop.sendMobileSmsMsg(this.selectedCustomer.phone, msg);
  }

  sendLedgerWhatsApp() {
    if (!this.selectedCustomer) return;
    const name = this.selectedCustomer.firmName || this.selectedCustomer.name;
    const upi = this.shop.buildUpiPaymentLink(this.totalBalanceDue > 0 ? this.totalBalanceDue : this.totalBilledAmount, `Ledger-${name}`);
    const qrLink = this.shop.buildQrImageUrl(upi);
    const dueLines = this.pendingDueItems.length > 0
      ? '\n*Pending Due Bills:*\n' + this.pendingDueItems.map(d => `- ${d.refNo} (${d.date}): Due ₹${d.balanceAmount}`).join('\n')
      : '\nAll bills settled. Zero pending balance!';

    const msg = `*TECH HUB SYSTEMS - CUSTOMER LEDGER STATEMENT*
Account: *${name}*
Purchases: ${this.customerPurchases.length} (₹${this.purchaseTotalAmount.toFixed(2)})
Services: ${this.customerServices.length} (₹${this.serviceTotalAmount.toFixed(2)})
Total Billed: ₹${this.totalBilledAmount.toFixed(2)}
Total Paid: ₹${this.totalPaidAmount.toFixed(2)}
*Total Balance Due: ₹${this.totalBalanceDue.toFixed(2)}*${dueLines}

*GPay / UPI ID:* ${this.shop.settings.shopUpiId}
${this.totalBalanceDue > 0 ? '*Scan QR to Pay Due:* ' + qrLink : ''}`;
    this.shop.sendWhatsAppMsg(this.selectedCustomer.phone, msg);
  }
}
