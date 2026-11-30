import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ShopService } from '../services/shop.service';
import { PaginationComponent } from './pagination.component';
import { AttachmentManagerComponent, PaymentHistoryModalComponent } from './shared-widgets.component';

@Component({
  selector: 'app-vendor-ledger',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent, AttachmentManagerComponent, PaymentHistoryModalComponent],
  template: `
  <div class="container py-4">
    <div class="page-header-bar">
      <div>
        <h4 class="page-title"><i class="bi bi-truck text-primary me-2"></i>Vendors & Supplier Ledger</h4>
        <small class="text-muted">Manage suppliers, view supplied stock history, full amount, total paid, and remaining balance to give</small>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <button class="btn btn-sm btn-primary fw-semibold" (click)="openAddVendorModal()">
          <i class="bi bi-plus-circle me-1"></i> Add New Vendor
        </button>
        <button *ngIf="selectedVendor" class="btn btn-sm btn-success fw-semibold" (click)="openPayVendorModal(selectedVendor)">
          <i class="bi bi-cash-coin me-1"></i> Record Payment to Vendor
        </button>
        <button *ngIf="selectedVendor" class="btn btn-sm btn-whatsapp" (click)="sendVendorWhatsApp()">
          <i class="bi bi-whatsapp me-1"></i> WhatsApp Statement
        </button>
        <button *ngIf="selectedVendor" class="btn btn-sm btn-dark no-print" onclick="window.print()">
          <i class="bi bi-printer me-1"></i> Print Ledger
        </button>
      </div>
    </div>

    <!-- Overall Vendor Summary Strip -->
    <div class="row g-3 mb-4 no-print">
      <div class="col-md-3">
        <div class="card-pro p-3 text-center">
          <small class="text-muted fw-bold d-block">Total Registered Vendors</small>
          <div class="fs-4 fw-bold text-primary mt-1">{{ vendors.length }}</div>
        </div>
      </div>
      <div class="col-md-3">
        <div class="card-pro p-3 text-center">
          <small class="text-muted fw-bold d-block">Total Supplier Purchases</small>
          <div class="fs-4 fw-bold text-dark mt-1">₹{{ allVendorsFullAmount | number:'1.2-2' }}</div>
        </div>
      </div>
      <div class="col-md-3">
        <div class="card-pro p-3 text-center bg-success-subtle border-success-subtle">
          <small class="text-success-emphasis fw-bold d-block">Total Paid To Vendors</small>
          <div class="fs-4 fw-bold text-success mt-1">₹{{ allVendorsPaidAmount | number:'1.2-2' }}</div>
        </div>
      </div>
      <div class="col-md-3">
        <div class="card-pro p-3 text-center bg-danger-subtle border-danger">
          <small class="text-danger fw-bold d-block">Total Balance To Give</small>
          <div class="fs-4 fw-bold text-danger mt-1">₹{{ allVendorsBalanceToGive | number:'1.2-2' }}</div>
        </div>
      </div>
    </div>

    <!-- Vendor Selector & Search -->
    <div class="card-pro p-3 mb-4 no-print">
      <div class="row g-3 align-items-end">
        <div class="col-md-6">
          <label class="form-label fw-bold small">Select Vendor to Inspect Ledger *</label>
          <select class="form-select" [(ngModel)]="selectedVendorId" (change)="onVendorSelect()">
            <option [ngValue]="0">-- Choose Vendor / Supplier --</option>
            <option *ngFor="let v of vendors" [ngValue]="v.id">
              {{ v.vendorName }} ({{ v.contactPerson || v.phone }}) &mdash; Balance To Give: ₹{{ v.totalBalanceToGive | number:'1.2-2' }}
            </option>
          </select>
        </div>
        <div class="col-md-4">
          <label class="form-label fw-bold small">Search Vendor Directory</label>
          <input class="form-control" [(ngModel)]="search" (ngModelChange)="vPage = 1" placeholder="Search vendor name, phone, city, GSTIN...">
        </div>
        <div class="col-md-2">
          <button *ngIf="selectedVendor" class="btn btn-outline-secondary w-100" (click)="clearSelection()">Show All Vendors</button>
        </div>
      </div>
    </div>

    <!-- Selected Vendor Detailed Ledger -->
    <ng-container *ngIf="selectedVendor && ledgerData">
      <div class="card-pro p-4 mb-4">
        <div class="row g-3 align-items-center">
          <div class="col-lg-5 border-end-lg">
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="badge bg-primary">Supplier / Vendor</span>
              <span *ngIf="selectedVendor.gstin" class="badge bg-light text-dark border">GSTIN: {{ selectedVendor.gstin }}</span>
            </div>
            <h4 class="fw-bold text-dark mb-1">{{ selectedVendor.vendorName }}</h4>
            <div class="small text-muted" *ngIf="selectedVendor.contactPerson">Contact: <b>{{ selectedVendor.contactPerson }}</b></div>
            <div class="small text-muted mt-1">
              <i class="bi bi-telephone-fill text-primary me-1"></i><b>{{ selectedVendor.phone }}</b>
              <span *ngIf="selectedVendor.email"> &bull; <i class="bi bi-envelope me-1"></i>{{ selectedVendor.email }}</span>
            </div>
            <div class="small text-muted mt-1" *ngIf="selectedVendor.address || selectedVendor.city">
              <i class="bi bi-geo-alt-fill text-danger me-1"></i>{{ selectedVendor.address }}{{ selectedVendor.city ? ', ' + selectedVendor.city : '' }}
            </div>
            <div class="mt-3 d-flex gap-2 no-print">
              <button class="btn btn-sm btn-outline-primary" (click)="openEditVendorModal(selectedVendor)"><i class="bi bi-pencil me-1"></i>Edit Vendor</button>
              <button class="btn btn-sm btn-success fw-semibold" (click)="openPayVendorModal(selectedVendor)"><i class="bi bi-cash-stack me-1"></i>Pay Vendor</button>
            </div>
          </div>

          <div class="col-lg-7">
            <div class="row g-2">
              <div class="col-md-4">
                <div class="p-3 rounded-3 bg-light border text-center h-100">
                  <small class="text-muted d-block fw-semibold">Full Purchase Amount</small>
                  <div class="fs-5 fw-bold text-dark mt-1">₹{{ ledgerData.summary.fullAmount | number:'1.2-2' }}</div>
                  <small class="text-muted">{{ ledgerData.stocks.length }} Stock Entries</small>
                </div>
              </div>
              <div class="col-md-4">
                <div class="p-3 rounded-3 bg-success-subtle border border-success-subtle text-center h-100">
                  <small class="text-success-emphasis d-block fw-semibold">Total Paid Amount</small>
                  <div class="fs-5 fw-bold text-success mt-1">₹{{ ledgerData.summary.totalPaid | number:'1.2-2' }}</div>
                  <small class="text-success-emphasis">{{ ledgerData.payments.length }} Payments</small>
                </div>
              </div>
              <div class="col-md-4">
                <div class="p-3 rounded-3 border text-center h-100"
                     [ngClass]="ledgerData.summary.balanceToGive > 0 ? 'bg-danger-subtle border-danger' : 'bg-light'">
                  <small class="d-block fw-bold" [ngClass]="ledgerData.summary.balanceToGive > 0 ? 'text-danger' : 'text-muted'">Balance To Give</small>
                  <div class="fs-5 fw-bold mt-1" [ngClass]="ledgerData.summary.balanceToGive > 0 ? 'text-danger' : 'text-success'">
                    ₹{{ ledgerData.summary.balanceToGive | number:'1.2-2' }}
                  </div>
                  <small [ngClass]="ledgerData.summary.balanceToGive > 0 ? 'text-danger fw-semibold' : 'text-muted'">
                    {{ ledgerData.summary.balanceToGive > 0 ? 'Payable Due' : 'Account Settled' }}
                  </small>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Supplied Stock History -->
      <div class="card-pro overflow-hidden mb-4">
        <div class="p-3 bg-white border-bottom d-flex justify-content-between align-items-center">
          <h6 class="fw-bold mb-0"><i class="bi bi-boxes text-primary me-2"></i>Stock Supplied By {{ selectedVendor.vendorName }} ({{ ledgerData.stocks.length }})</h6>
        </div>
        <div *ngIf="ledgerData.stocks.length === 0" class="p-4 text-center text-muted small">
          No stock entries linked to this vendor yet. Select this vendor when adding stock in Add Stock Details.
        </div>
        <div class="table-responsive" *ngIf="ledgerData.stocks.length > 0">
          <table class="table table-pro table-sm table-hover mb-0">
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Brand & Model</th>
                <th>Serial No</th>
                <th class="text-center">Qty</th>
                <th class="text-end">Unit Cost</th>
                <th class="text-end">Full Amount</th>
                <th class="text-end">Paid</th>
                <th class="text-end">Balance To Give</th>
                <th class="text-end">History</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let s of pagedVendorStocks">
                <td>{{ s.addedDate }}</td>
                <td><span class="badge bg-primary-subtle text-primary">{{ s.productType }}</span></td>
                <td class="fw-semibold">{{ s.brand }} {{ s.model }}</td>
                <td class="small text-muted">{{ s.serialNo }}</td>
                <td class="text-center">{{ s.quantity }}</td>
                <td class="text-end">₹{{ s.purchaseCost | number:'1.2-2' }}</td>
                <td class="text-end fw-bold">₹{{ (s.purchaseCost * s.quantity) | number:'1.2-2' }}</td>
                <td class="text-end text-success">₹{{ s.paidToVendor | number:'1.2-2' }}</td>
                <td class="text-end fw-bold" [ngClass]="s.vendorBalanceAmount > 0 ? 'text-danger' : 'text-muted'">
                  ₹{{ s.vendorBalanceAmount | number:'1.2-2' }}
                </td>
                <td class="text-end">
                  <button class="btn btn-xs btn-outline-success" (click)="openStockPayHistory(s)"><i class="bi bi-cash-stack"></i> Payments</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <app-pagination [totalItems]="ledgerData.stocks.length" [pageSize]="stSize" [currentPage]="stPage"
                        (pageChange)="stPage = $event" (pageSizeChange)="stSize = $event"></app-pagination>
      </div>

      <!-- Vendor Payment History -->
      <div class="card-pro overflow-hidden mb-4">
        <div class="p-3 bg-white border-bottom d-flex justify-content-between align-items-center">
          <h6 class="fw-bold mb-0"><i class="bi bi-receipt text-success me-2"></i>Payments Made To {{ selectedVendor.vendorName }} ({{ ledgerData.payments.length }})</h6>
          <button class="btn btn-sm btn-success no-print" (click)="openPayVendorModal(selectedVendor)">
            <i class="bi bi-plus-lg me-1"></i>New Vendor Payment
          </button>
        </div>
        <div *ngIf="ledgerData.payments.length === 0" class="p-4 text-center text-muted small">
          No separate payment vouchers recorded for this vendor yet.
        </div>
        <div class="table-responsive" *ngIf="ledgerData.payments.length > 0">
          <table class="table table-pro table-sm table-hover mb-0">
            <thead>
              <tr>
                <th>Voucher No</th>
                <th>Date</th>
                <th>Mode</th>
                <th>Reference / UTR</th>
                <th>Notes</th>
                <th class="text-end">Paid Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let pay of pagedVendorPayments">
                <td class="fw-bold text-primary">{{ pay.paymentNo }}</td>
                <td>{{ pay.paymentDate }}</td>
                <td><span class="badge bg-light text-dark border">{{ pay.paymentMode }}</span></td>
                <td>{{ pay.referenceNo || '-' }}</td>
                <td class="small text-muted">{{ pay.notes }}</td>
                <td class="text-end fw-bold text-success">₹{{ pay.paidAmount | number:'1.2-2' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <app-pagination [totalItems]="ledgerData.payments.length" [pageSize]="paySize" [currentPage]="payPage"
                        (pageChange)="payPage = $event" (pageSizeChange)="paySize = $event"></app-pagination>
      </div>
    </ng-container>

    <!-- All Vendors Directory Table -->
    <div class="card-pro overflow-hidden no-print">
      <div class="p-3 bg-white border-bottom fw-bold">
        <i class="bi bi-building me-2 text-primary"></i>Registered Vendors & Payables Summary
      </div>
      <div class="table-responsive">
        <table class="table table-pro table-hover mb-0">
          <thead>
            <tr>
              <th>Vendor Name</th>
              <th>Contact & Phone</th>
              <th>City / GSTIN</th>
              <th class="text-end">Full Amount</th>
              <th class="text-end">Total Paid</th>
              <th class="text-end">Balance To Give</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let v of pagedVendors">
              <td class="fw-bold text-dark">{{ v.vendorName }}</td>
              <td>{{ v.contactPerson }}<div class="small text-muted">{{ v.phone }}</div></td>
              <td>{{ v.city }}<div class="small text-muted">{{ v.gstin || 'Unregistered' }}</div></td>
              <td class="text-end fw-semibold">₹{{ v.totalFullAmount | number:'1.2-2' }}</td>
              <td class="text-end text-success fw-semibold">₹{{ v.totalPaidAmount | number:'1.2-2' }}</td>
              <td class="text-end fw-bold" [ngClass]="v.totalBalanceToGive > 0 ? 'text-danger' : 'text-success'">
                ₹{{ v.totalBalanceToGive | number:'1.2-2' }}
              </td>
              <td class="text-end text-nowrap">
                <button class="btn btn-sm btn-outline-primary me-1" (click)="selectVendorFromRow(v)" title="Open Vendor Ledger">
                  <i class="bi bi-journal-text me-1"></i>Ledger
                </button>
                <button class="btn btn-sm btn-success me-1" (click)="openPayVendorModal(v)" title="Pay Vendor">
                  <i class="bi bi-cash-coin"></i>
                </button>
                <button class="btn btn-sm btn-outline-secondary me-1" (click)="openEditVendorModal(v)" title="Edit Vendor">
                  <i class="bi bi-pencil"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" (click)="deleteVendor(v)" title="Delete Vendor">
                  <i class="bi bi-trash"></i>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <app-pagination [totalItems]="filteredVendors.length" [pageSize]="vSize" [currentPage]="vPage"
                      (pageChange)="vPage = $event" (pageSizeChange)="vSize = $event"></app-pagination>
    </div>

    <!-- Add / Edit Vendor Modal -->
    <div class="modal-backdrop-custom no-print" *ngIf="vendorModalOpen" (click)="vendorModalOpen = false">
      <div class="card border-0 shadow-lg rounded-4 modal-card-animate" style="max-width: 680px; width: 95%;" (click)="$event.stopPropagation()">
        <div class="p-3 text-white rounded-top-4 d-flex justify-content-between align-items-center theme-hero-banner">
          <h5 class="mb-0 fw-bold"><i class="bi bi-truck me-2"></i>{{ editingVendorId ? 'Edit Vendor Details' : 'Register New Vendor / Supplier' }}</h5>
          <button class="btn-close btn-close-white" (click)="vendorModalOpen = false"></button>
        </div>
        <div class="card-body p-4">
          <div class="row g-3">
            <div class="col-md-6"><label class="form-label small fw-bold">Vendor / Supplier Name *</label><input class="form-control" [(ngModel)]="vendorForm.vendorName" placeholder="e.g., Ingram Micro India Pvt Ltd"></div>
            <div class="col-md-6"><label class="form-label small fw-bold">Contact Person</label><input class="form-control" [(ngModel)]="vendorForm.contactPerson" placeholder="Account Manager Name"></div>
            <div class="col-md-4"><label class="form-label small fw-bold">Primary Mobile *</label><input class="form-control" [(ngModel)]="vendorForm.phone" placeholder="10-digit Mobile"></div>
            <div class="col-md-4"><label class="form-label small fw-bold">Alternate Phone</label><input class="form-control" [(ngModel)]="vendorForm.altPhone"></div>
            <div class="col-md-4"><label class="form-label small fw-bold">Email</label><input class="form-control" [(ngModel)]="vendorForm.email"></div>
            <div class="col-md-8"><label class="form-label small fw-bold">Address</label><input class="form-control" [(ngModel)]="vendorForm.address"></div>
            <div class="col-md-4"><label class="form-label small fw-bold">City</label><input class="form-control" [(ngModel)]="vendorForm.city"></div>
            <div class="col-md-4"><label class="form-label small fw-bold">State</label><input class="form-control" [(ngModel)]="vendorForm.state"></div>
            <div class="col-md-4"><label class="form-label small fw-bold">PIN Code</label><input class="form-control" [(ngModel)]="vendorForm.pinCode"></div>
            <div class="col-md-4"><label class="form-label small fw-bold">GSTIN</label><input class="form-control text-uppercase" [(ngModel)]="vendorForm.gstin"></div>
            <div class="col-12">
              <app-attachment-manager label="Vendor GST Certificate / Agreement / Visiting Card" [(attachmentsJson)]="vendorForm.attachmentsJson"></app-attachment-manager>
            </div>
          </div>
        </div>
        <div class="card-footer bg-white border-0 p-3 d-flex justify-content-end gap-2">
          <button class="btn btn-outline-secondary" (click)="vendorModalOpen = false">Cancel</button>
          <button class="btn btn-primary fw-bold px-4" (click)="saveVendor()"><i class="bi bi-check-lg me-1"></i>Save Vendor</button>
        </div>
      </div>
    </div>

    <!-- Record Vendor Payment Modal -->
    <div class="modal-backdrop-custom no-print" *ngIf="payModalVendor" (click)="payModalVendor = null">
      <div class="card border-0 shadow-lg rounded-4 modal-card-animate" style="max-width: 500px; width: 94%;" (click)="$event.stopPropagation()">
        <div class="p-3 text-white rounded-top-4 d-flex justify-content-between align-items-center theme-hero-banner">
          <h5 class="mb-0 fw-bold"><i class="bi bi-cash-coin me-2"></i>Pay Vendor & Update Balance</h5>
          <button class="btn-close btn-close-white" (click)="payModalVendor = null"></button>
        </div>
        <div class="card-body p-4">
          <div class="p-3 bg-light rounded-3 border mb-3">
            <div class="fw-bold text-dark">{{ payModalVendor.vendorName }}</div>
            <div class="small text-muted">Current Balance To Give: <b class="text-danger">₹{{ payModalVendor.totalBalanceToGive | number:'1.2-2' }}</b></div>
          </div>
          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label small fw-bold">Payment Date *</label>
              <input type="date" class="form-control" [(ngModel)]="payForm.paymentDate">
            </div>
            <div class="col-md-6">
              <label class="form-label small fw-bold">Amount Paid Now (₹) *</label>
              <input type="number" class="form-control border-success fw-bold" [(ngModel)]="payForm.paidAmount">
            </div>
            <div class="col-md-6">
              <label class="form-label small fw-bold">Payment Mode</label>
              <select class="form-select" [(ngModel)]="payForm.paymentMode">
                <option>Bank Transfer / NEFT</option>
                <option>UPI / GPay</option>
                <option>Cash</option>
                <option>Cheque</option>
              </select>
            </div>
            <div class="col-md-6">
              <label class="form-label small fw-bold">UTR / Cheque / Ref No</label>
              <input class="form-control" [(ngModel)]="payForm.referenceNo" placeholder="Optional reference">
            </div>
            <div class="col-12">
              <label class="form-label small fw-bold">Notes / Remarks</label>
              <input class="form-control" [(ngModel)]="payForm.notes" placeholder="e.g., Part payment against stock invoice">
            </div>
            <div class="col-12">
              <app-attachment-manager label="Payment Receipt / NEFT UTR Screenshot" [(attachmentsJson)]="payForm.attachmentsJson"></app-attachment-manager>
            </div>
          </div>
        </div>
        <div class="card-footer bg-white border-0 p-3 d-flex justify-content-end gap-2">
          <button class="btn btn-outline-secondary" (click)="payModalVendor = null">Cancel</button>
          <button class="btn btn-success fw-bold px-4" (click)="submitVendorPayment()"><i class="bi bi-check2-circle me-1"></i>Save Payment</button>
        </div>
      </div>
    </div>

    <app-payment-history-modal
      [visible]="!!stockPayModal"
      parentType="Stock"
      [parentId]="stockPayModal?.id || 0"
      [referenceNo]="stockPayModal ? (stockPayModal.brand + ' ' + stockPayModal.model) : ''"
      [totalAmount]="stockPayModal ? (stockPayModal.purchaseCost * stockPayModal.quantity) : 0"
      [balanceAmount]="stockPayModal?.vendorBalanceAmount || 0"
      (close)="stockPayModal = null"
      (updated)="loadVendors()">
    </app-payment-history-modal>
  </div>
  `
})
export class VendorLedgerComponent implements OnInit {
  vendors: any[] = [];
  search = '';
  vPage = 1; vSize = 10;
  stPage = 1; stSize = 5;
  payPage = 1; paySize = 5;

  selectedVendorId = 0;
  selectedVendor: any = null;
  ledgerData: any = null;

  vendorModalOpen = false;
  editingVendorId: number | null = null;
  vendorForm: any = this.emptyVendor();

  payModalVendor: any = null;
  stockPayModal: any = null;
  openStockPayHistory(s: any) { this.stockPayModal = s; }
  payForm: any = { paymentDate: new Date().toISOString().split('T')[0], paidAmount: 0, paymentMode: 'Bank Transfer / NEFT', referenceNo: '', notes: '', attachmentsJson: '[]' };

  constructor(public shop: ShopService) {}

  ngOnInit() {
    this.loadVendors();
  }

  emptyVendor() {
    return { vendorName: '', contactPerson: '', phone: '', altPhone: '', email: '', address: '', city: 'Kochi', state: 'Kerala', pinCode: '', gstin: '', attachmentsJson: '[]' };
  }

  loadVendors() {
    this.shop.getVendors().subscribe((res: any[]) => {
      this.vendors = res;
      if (this.selectedVendorId > 0) {
        this.selectedVendor = this.vendors.find(v => v.id === Number(this.selectedVendorId)) || null;
        if (this.selectedVendor) this.loadLedger(this.selectedVendor.id);
      }
    });
  }

  get filteredVendors() {
    const q = this.search.trim().toLowerCase();
    if (!q) return this.vendors;
    return this.vendors.filter(v => `${v.vendorName} ${v.contactPerson} ${v.phone} ${v.city} ${v.gstin}`.toLowerCase().includes(q));
  }

  get pagedVendors() {
    return this.filteredVendors.slice((this.vPage - 1) * this.vSize, this.vPage * this.vSize);
  }

  get pagedVendorStocks() {
    return this.ledgerData?.stocks ? this.ledgerData.stocks.slice((this.stPage - 1) * this.stSize, this.stPage * this.stSize) : [];
  }

  get pagedVendorPayments() {
    return this.ledgerData?.payments ? this.ledgerData.payments.slice((this.payPage - 1) * this.paySize, this.payPage * this.paySize) : [];
  }

  get allVendorsFullAmount() { return this.vendors.reduce((s, v) => s + (Number(v.totalFullAmount) || 0), 0); }
  get allVendorsPaidAmount() { return this.vendors.reduce((s, v) => s + (Number(v.totalPaidAmount) || 0), 0); }
  get allVendorsBalanceToGive() { return this.vendors.reduce((s, v) => s + (Number(v.totalBalanceToGive) || 0), 0); }

  onVendorSelect() {
    const id = Number(this.selectedVendorId);
    this.selectedVendor = this.vendors.find(v => v.id === id) || null;
    if (this.selectedVendor) {
      this.loadLedger(id);
    } else {
      this.ledgerData = null;
    }
  }

  selectVendorFromRow(v: any) {
    this.selectedVendorId = v.id;
    this.onVendorSelect();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  clearSelection() {
    this.selectedVendorId = 0;
    this.selectedVendor = null;
    this.ledgerData = null;
  }

  loadLedger(vendorId: number) {
    this.stPage = 1;
    this.payPage = 1;
    this.shop.getVendorLedger(vendorId).subscribe((res: any) => this.ledgerData = res);
  }

  openAddVendorModal() {
    this.editingVendorId = null;
    this.vendorForm = this.emptyVendor();
    this.vendorModalOpen = true;
  }

  openEditVendorModal(v: any) {
    this.editingVendorId = v.id;
    this.vendorForm = { ...v };
    this.vendorModalOpen = true;
  }

  saveVendor() {
    if (!this.vendorForm.vendorName || !this.vendorForm.phone) {
      this.shop.showAlert('error', 'Missing Details', 'Vendor Name and Phone Number are required.');
      return;
    }
    if (this.editingVendorId) {
      this.shop.updateVendor(this.editingVendorId, this.vendorForm).subscribe(() => {
        this.shop.showAlert('success', 'Vendor Updated', `${this.vendorForm.vendorName} updated!`);
        this.vendorModalOpen = false;
        this.loadVendors();
      });
    } else {
      this.shop.addVendor(this.vendorForm).subscribe((created: any) => {
        this.shop.showAlert('success', 'Vendor Registered', `${created.vendorName} added!`);
        this.vendorModalOpen = false;
        this.selectedVendorId = created.id;
        this.loadVendors();
      });
    }
  }

  deleteVendor(v: any) {
    this.shop.openConfirm('Delete Vendor', `Delete vendor "${v.vendorName}" from directory?`, () => {
      this.shop.deleteVendor(v.id).subscribe(() => {
        this.shop.showAlert('success', 'Vendor Deleted', `${v.vendorName} removed.`);
        if (this.selectedVendorId === v.id) this.clearSelection();
        this.loadVendors();
      });
    });
  }

  openPayVendorModal(v: any) {
    this.payModalVendor = v;
    this.payForm = {
      paymentDate: new Date().toISOString().split('T')[0],
      paidAmount: v.totalBalanceToGive > 0 ? v.totalBalanceToGive : 0,
      paymentMode: 'Bank Transfer / NEFT',
      referenceNo: '',
      notes: '',
      attachmentsJson: '[]'
    };
  }

  submitVendorPayment() {
    if (!this.payModalVendor || Number(this.payForm.paidAmount) <= 0) {
      this.shop.showAlert('error', 'Invalid Amount', 'Please enter a valid payment amount greater than 0.');
      return;
    }
    const payload = {
      vendorId: this.payModalVendor.id,
      vendorName: this.payModalVendor.vendorName,
      paymentDate: this.payForm.paymentDate,
      paidAmount: Number(this.payForm.paidAmount),
      paymentMode: this.payForm.paymentMode,
      referenceNo: this.payForm.referenceNo,
      notes: this.payForm.notes,
      attachmentsJson: this.payForm.attachmentsJson || '[]'
    };
    this.shop.addVendorPayment(payload).subscribe(() => {
      this.shop.showAlert('success', 'Vendor Payment Recorded', `Paid ₹${payload.paidAmount} to ${payload.vendorName} & updated ledger balance!`);
      this.payModalVendor = null;
      this.loadVendors();
    });
  }

  sendVendorWhatsApp() {
    if (!this.selectedVendor || !this.ledgerData) return;
    const s = this.ledgerData.summary;
    const msg = `*TECH HUB SYSTEMS - VENDOR LEDGER SUMMARY*
Vendor: *${this.selectedVendor.vendorName}*
Full Purchase Amount: ₹${Number(s.fullAmount).toFixed(2)}
Total Paid: ₹${Number(s.totalPaid).toFixed(2)}
*Balance To Give: ₹${Number(s.balanceToGive).toFixed(2)}*
Thank you for your continued supply partnership!`;
    this.shop.sendWhatsAppMsg(this.selectedVendor.phone, msg);
  }
}
