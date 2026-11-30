import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ShopService } from '../services/shop.service';
import { PaginationComponent } from './pagination.component';
import { AttachmentManagerComponent, PaymentHistoryModalComponent } from './shared-widgets.component';

@Component({
  selector: 'app-customer-registration',
  standalone: true,
  imports: [CommonModule, FormsModule, AttachmentManagerComponent],
  template: `
  <div class="container py-4">
    <div class="page-header-bar">
      <h4 class="page-title"><i class="bi bi-person-plus-fill text-success me-2"></i>Customer & Firm Registration</h4>
    </div>

    <div class="ai-banner-box p-3 mb-4" style="max-width: 850px;">
      <div class="d-flex justify-content-between align-items-center mb-2">
        <span class="fw-bold text-primary small"><i class="bi bi-stars me-1"></i>AI Smart Contact Extractor (Paste visiting card, WhatsApp signature or GST details)</span>
        <span class="badge bg-primary-subtle text-primary">AI Auto-Fill</span>
      </div>
      <div class="input-group">
        <input class="form-control" [(ngModel)]="aiCustomerPrompt" (keyup.enter)="applyAiCustomerFill()"
               placeholder="e.g., Orion IT Solutions Pvt Ltd, Rajesh Nair, 9847099887, rajesh@orionit.in, Kakkanad Kochi 682030, 32AABCO1234F1Z2">
        <button class="btn btn-ai-glow px-3" (click)="applyAiCustomerFill()"><i class="bi bi-magic me-1"></i>AI Fill Details</button>
      </div>
    </div>

    <div class="card-pro p-4" style="max-width: 850px;">
      <div class="row g-3">
        <div class="col-md-4">
          <label class="form-label fw-bold small">Account Type *</label>
          <select class="form-select" [(ngModel)]="c.entityType">
            <option value="Customer">Individual Customer</option>
            <option value="Firm">Business / Firm</option>
          </select>
        </div>
        <div class="col-md-4">
          <label class="form-label fw-bold small">{{ c.entityType === 'Firm' ? 'Contact Person Name *' : 'Customer Full Name *' }}</label>
          <input class="form-control" [(ngModel)]="c.name" placeholder="Full Name">
        </div>
        <div class="col-md-4" *ngIf="c.entityType === 'Firm'">
          <label class="form-label fw-bold small">Firm / Company Name *</label>
          <input class="form-control" [(ngModel)]="c.firmName" placeholder="Registered Firm Name">
        </div>
        <div class="col-md-4">
          <label class="form-label fw-bold small">Primary Mobile Number (WhatsApp) *</label>
          <input class="form-control" [(ngModel)]="c.phone" placeholder="10-digit Mobile">
        </div>
        <div class="col-md-4"><label class="form-label small fw-semibold">Alternate Phone</label><input class="form-control" [(ngModel)]="c.altPhone"></div>
        <div class="col-md-4"><label class="form-label small fw-semibold">Email Address</label><input type="email" class="form-control" [(ngModel)]="c.email"></div>
        <div class="col-md-8"><label class="form-label fw-bold small">Street / Building Address *</label><input class="form-control" [(ngModel)]="c.address"></div>
        <div class="col-md-4"><label class="form-label small fw-semibold">City *</label><input class="form-control" [(ngModel)]="c.city"></div>
        <div class="col-md-4"><label class="form-label small fw-semibold">State</label><input class="form-control" [(ngModel)]="c.state"></div>
        <div class="col-md-4"><label class="form-label small fw-semibold">PIN Code</label><input class="form-control" [(ngModel)]="c.pinCode"></div>
        <div class="col-md-4"><label class="form-label small fw-semibold">GSTIN (Optional for Individual)</label><input class="form-control text-uppercase" [(ngModel)]="c.gstin" placeholder="32AAAAA0000A1Z5"></div>
        <div class="col-12">
          <app-attachment-manager label="Customer ID Proof / GST Certificate / Visiting Card" [(attachmentsJson)]="c.attachmentsJson"></app-attachment-manager>
        </div>
        <div class="col-12 mt-3 d-flex gap-2">
          <button class="btn btn-success px-4 fw-bold" (click)="save()"><i class="bi bi-check-circle me-1"></i> Save {{ c.entityType }} Details</button>
          <button class="btn btn-outline-secondary" (click)="resetForm()">Clear Form</button>
        </div>
      </div>
    </div>
  </div>
  `
})
export class Page4AddCustomerComponent {
  aiCustomerPrompt = '';
  c: any = this.emptyCustomer();
  constructor(private shop: ShopService) {}
  emptyCustomer() {
    return { entityType: 'Customer', name: '', firmName: '', phone: '', altPhone: '', email: '', address: '', city: '', state: 'Kerala', pinCode: '', gstin: '', attachmentsJson: '[]' };
  }
  applyAiCustomerFill() {
    if (!this.aiCustomerPrompt.trim()) {
      this.shop.showAlert('info', 'AI Contact Extractor', 'Paste contact details, phone, email, address or GSTIN to auto-fill.');
      return;
    }
    this.c = this.shop.aiParseCustomerText(this.aiCustomerPrompt);
    this.shop.showAlert('success', 'AI Details Extracted', `Detected ${this.c.entityType}: ${this.c.firmName || this.c.name}`);
  }
  resetForm() {
    this.aiCustomerPrompt = '';
    this.c = this.emptyCustomer();
  }
  save() {
    if (!this.c.name || !this.c.phone) { this.shop.showAlert('error', 'Missing Details', 'Name and Mobile Number are required.'); return; }
    const label = this.c.firmName || this.c.name;
    const typeLabel = this.c.entityType;
    this.shop.addCustomer(this.c).subscribe(() => {
      this.shop.showAlert('success', `${typeLabel} Registered`, `${label} saved & entry page cleared!`);
      this.resetForm();
    });
  }
}

@Component({
  selector: 'app-customer-directory',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent, AttachmentManagerComponent, PaymentHistoryModalComponent],
  template: `
  <div class="container py-4">
    <div class="page-header-bar">
      <h4 class="page-title"><i class="bi bi-people-fill text-success me-2"></i>Customers & Firms Directory</h4>
      <input class="form-control w-auto" [(ngModel)]="search" (ngModelChange)="page = 1" placeholder="Search name, firm, phone, GSTIN...">
    </div>
    <div class="card-pro overflow-hidden">
      <div class="table-responsive">
        <table class="table table-pro table-hover mb-0">
          <thead>
            <tr><th>Type</th><th>Name / Firm Name</th><th>Contact</th><th>Address</th><th>GSTIN</th><th>Balance To Get</th><th>Pending Days</th><th class="text-end">Actions</th></tr>
          </thead>
          <tbody>
            <tr *ngFor="let item of pagedList">
              <td><span class="badge" [ngClass]="item.entityType==='Firm' ? 'bg-primary' : 'bg-secondary'">{{ item.entityType }}</span></td>
              <td><div class="fw-bold" *ngIf="item.firmName">{{ item.firmName }}</div><div>{{ item.name }}</div></td>
              <td>{{ item.phone }}<div class="small text-muted">{{ item.email }}</div></td>
              <td class="small">{{ item.address }}, {{ item.city }}</td>
              <td><span class="badge bg-light text-dark border">{{ item.gstin || 'Unregistered' }}</span></td>
              <td><span class="fw-bold" [ngClass]="item.totalBalanceToGet > 0 ? 'text-danger' : 'text-success'">₹{{ item.totalBalanceToGet | number:'1.2-2' }}</span></td>
              <td>
                <span *ngIf="item.totalBalanceToGet > 0" class="badge bg-danger-subtle text-danger border border-danger-subtle">{{ item.pendingDays }} Days Pending</span>
                <span *ngIf="item.totalBalanceToGet <= 0" class="badge bg-success-subtle text-success">Settled</span>
              </td>
              <td class="text-end text-nowrap">
                <button *ngIf="item.totalBalanceToGet > 0" class="btn btn-sm btn-success me-1" (click)="openPayModal(item)" title="Receive Balance Payment"><i class="bi bi-cash-coin"></i></button>
                <button class="btn btn-sm btn-outline-primary me-1" (click)="openEditModal(item)" title="Edit Customer/Firm"><i class="bi bi-pencil"></i></button>
                <button class="btn btn-sm btn-outline-danger" (click)="remove(item)" title="Delete Customer"><i class="bi bi-trash"></i></button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <app-pagination [totalItems]="filtered.length" [pageSize]="pageSize" [currentPage]="page"
                      (pageChange)="page = $event" (pageSizeChange)="pageSize = $event"></app-pagination>
    </div>

    <div class="modal-backdrop-custom" *ngIf="editingCustomer" (click)="editingCustomer = null">
      <div class="card border-0 shadow-lg rounded-4 modal-card-animate" style="max-width: 650px; width: 94%;" (click)="$event.stopPropagation()">
        <div class="p-3 text-white rounded-top-4 d-flex justify-content-between align-items-center theme-hero-banner">
          <h5 class="mb-0 fw-bold"><i class="bi bi-pencil-square me-2"></i>Edit {{ editingCustomer.entityType }} Details</h5>
          <button class="btn-close btn-close-white" (click)="editingCustomer = null"></button>
        </div>
        <div class="card-body p-4">
          <div class="row g-3">
            <div class="col-md-4"><label class="form-label small fw-bold">Account Type</label><select class="form-select form-select-sm" [(ngModel)]="editingCustomer.entityType"><option value="Customer">Customer</option><option value="Firm">Firm</option></select></div>
            <div class="col-md-4"><label class="form-label small fw-bold">Contact / Full Name</label><input class="form-control form-control-sm" [(ngModel)]="editingCustomer.name"></div>
            <div class="col-md-4" *ngIf="editingCustomer.entityType === 'Firm'"><label class="form-label small fw-bold">Firm Name</label><input class="form-control form-control-sm" [(ngModel)]="editingCustomer.firmName"></div>
            <div class="col-md-4"><label class="form-label small fw-bold">Primary Mobile</label><input class="form-control form-control-sm" [(ngModel)]="editingCustomer.phone"></div>
            <div class="col-md-4"><label class="form-label small fw-bold">Alternate Phone</label><input class="form-control form-control-sm" [(ngModel)]="editingCustomer.altPhone"></div>
            <div class="col-md-4"><label class="form-label small fw-bold">Email</label><input class="form-control form-control-sm" [(ngModel)]="editingCustomer.email"></div>
            <div class="col-md-8"><label class="form-label small fw-bold">Address</label><input class="form-control form-control-sm" [(ngModel)]="editingCustomer.address"></div>
            <div class="col-md-4"><label class="form-label small fw-bold">City</label><input class="form-control form-control-sm" [(ngModel)]="editingCustomer.city"></div>
            <div class="col-md-4"><label class="form-label small fw-bold">State</label><input class="form-control form-control-sm" [(ngModel)]="editingCustomer.state"></div>
            <div class="col-md-4"><label class="form-label small fw-bold">PIN Code</label><input class="form-control form-control-sm" [(ngModel)]="editingCustomer.pinCode"></div>
            <div class="col-md-4"><label class="form-label small fw-bold">GSTIN</label><input class="form-control form-control-sm text-uppercase" [(ngModel)]="editingCustomer.gstin"></div>
            <div class="col-12">
              <app-attachment-manager label="Customer Documents & Photos" [(attachmentsJson)]="editingCustomer.attachmentsJson"></app-attachment-manager>
            </div>
          </div>
        </div>
        <div class="card-footer bg-white border-0 p-3 d-flex justify-content-end gap-2">
          <button class="btn btn-outline-secondary" (click)="editingCustomer = null">Cancel</button>
          <button class="btn btn-success fw-bold" (click)="saveEdit()"><i class="bi bi-check-lg me-1"></i>Update Details</button>
        </div>
      </div>
    </div>

    <!-- Receive Payment Modal -->
    <div class="modal-backdrop-custom no-print" *ngIf="payCustomerModal" (click)="payCustomerModal = null">
      <div class="card border-0 shadow-lg rounded-4 modal-card-animate" style="max-width: 500px; width: 94%;" (click)="$event.stopPropagation()">
        <div class="p-3 text-white rounded-top-4 d-flex justify-content-between align-items-center theme-hero-banner">
          <h5 class="mb-0 fw-bold"><i class="bi bi-cash-coin me-2"></i>Receive Customer Payment</h5>
          <button class="btn-close btn-close-white" (click)="payCustomerModal = null"></button>
        </div>
        <div class="card-body p-4">
          <div class="p-3 bg-light rounded-3 border mb-3">
            <div class="fw-bold text-dark">{{ payCustomerModal.firmName || payCustomerModal.name }}</div>
            <div class="small text-muted">Current Ledger Due: <b class="text-danger">₹{{ payCustomerModal.totalBalanceToGet | number:'1.2-2' }}</b></div>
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
              <input class="form-control" [(ngModel)]="payForm.notes" placeholder="e.g., Settled old bills via GPay">
            </div>
          </div>
        </div>
        <div class="card-footer bg-white border-0 p-3 d-flex justify-content-end gap-2">
          <button class="btn btn-outline-secondary" (click)="payCustomerModal = null">Cancel</button>
          <button class="btn btn-success fw-bold px-4" (click)="submitPayment()"><i class="bi bi-check2-circle me-1"></i>Apply Payment</button>
        </div>
      </div>
    </div>
  </div>
  `
})
export class Page5CustomerListComponent implements OnInit {
  list: any[] = []; search = ''; page = 1; pageSize = 10; editingCustomer: any = null;
  payCustomerModal: any = null; payForm: any = { amountReceived: 0, paymentMode: 'Cash', notes: '' };
  constructor(private shop: ShopService) {}
  ngOnInit() { this.load(); }
  load() { this.shop.getCustomers().subscribe((res: any[]) => this.list = res); }
  get filtered() {
    const q = this.search.toLowerCase();
    return this.list.filter(x => `${x.name} ${x.firmName} ${x.phone} ${x.gstin} ${x.city}`.toLowerCase().includes(q));
  }
  get pagedList() { const start = (this.page - 1) * this.pageSize; return this.filtered.slice(start, start + this.pageSize); }
  openEditModal(item: any) { this.editingCustomer = { ...item }; }
  openPayModal(item: any) {
    this.payCustomerModal = item;
    this.payForm = { amountReceived: item.totalBalanceToGet > 0 ? item.totalBalanceToGet : 0, paymentMode: 'UPI / GPay', notes: '' };
  }
  submitPayment() {
    if (!this.payCustomerModal || Number(this.payForm.amountReceived) <= 0) {
      this.shop.showAlert('error', 'Invalid Amount', 'Please enter a valid amount greater than 0.');
      return;
    }
    this.shop.updateCustomerBalance(this.payCustomerModal.id, {
      amountReceived: Number(this.payForm.amountReceived),
      paymentMode: this.payForm.paymentMode,
      notes: this.payForm.notes
    }).subscribe((res: any) => {
      this.shop.showAlert('success', 'Payment Received', `Paid ₹${this.payForm.amountReceived}. Remaining Balance: ₹${res.remainingBalance}`);
      this.payCustomerModal = null;
      this.load();
    });
  }
  saveEdit() {
    this.shop.updateCustomer(this.editingCustomer.id, this.editingCustomer).subscribe(() => {
      this.shop.showAlert('success', 'Customer Updated', `${this.editingCustomer.firmName || this.editingCustomer.name} updated.`);
      this.editingCustomer = null; this.load();
    });
  }
  remove(item: any) {
    this.shop.openConfirm('Delete Account', `Delete "${item.firmName || item.name}" from directory?`, () => {
      this.shop.deleteCustomer(item.id).subscribe(() => {
        this.shop.showAlert('success', 'Account Deleted', 'Customer/Firm record removed.');
        this.load();
      });
    });
  }
}

@Component({
  selector: 'app-purchase-entry',
  standalone: true,
  imports: [CommonModule, FormsModule, AttachmentManagerComponent],
  template: `
  <div class="container py-4">
    <div class="page-header-bar">
      <h4 class="page-title"><i class="bi bi-cart-check-fill text-danger me-2"></i>{{ editPurchaseId ? 'Edit Sales Invoice (' + p.invoiceNo + ')' : 'Customer Sales Entry (Multi-Item Billing)' }}</h4>
      <button *ngIf="editPurchaseId" class="btn btn-sm btn-outline-secondary" (click)="resetForm()">Cancel Edit</button>
    </div>

    <div class="ai-banner-box p-3 mb-4" style="max-width: 1120px;">
      <div class="d-flex justify-content-between align-items-center mb-2">
        <span class="fw-bold text-primary small"><i class="bi bi-stars me-1"></i>AI Multi-Item Quick-Bill Assistant (e.g., "Rahul Menon 2 HP Pavilion Laptop and 1 Hikvision paid 50000")</span>
        <span class="badge bg-primary-subtle text-primary">AI Natural Order</span>
      </div>
      <div class="input-group">
        <input class="form-control" [(ngModel)]="aiPurchasePrompt" (keyup.enter)="applyAiPurchase()"
               placeholder="Type customer name, quantities, product models and paid amount...">
        <button class="btn btn-ai-glow px-3" (click)="applyAiPurchase()"><i class="bi bi-magic me-1"></i>AI Fill Sales Bill</button>
      </div>
    </div>

    <div class="card-pro p-4" style="max-width: 1120px;">
      <div class="row g-3">
        <div class="col-md-6">
          <label class="form-label fw-bold small">Select Customer / Firm *</label>
          <select class="form-select" [(ngModel)]="selectedCustomerId" (change)="onCustomerSelect()">
            <option [ngValue]="0">-- Select Registered Customer/Firm --</option>
            <option *ngFor="let c of customers" [ngValue]="c.id">{{ c.entityType === 'Firm' ? c.firmName + ' (' + c.name + ')' : c.name }} - {{ c.phone }}</option>
          </select>
        </div>
        <div class="col-md-3"><label class="form-label fw-bold small">Sales Date *</label><input type="date" class="form-control" [(ngModel)]="p.purchaseDate"></div>
        <div class="col-md-3">
          <label class="form-label fw-bold small">Payment Mode</label>
          <select class="form-select" [(ngModel)]="p.paymentMode">
            <option>Cash</option><option>UPI / GPay</option><option>Card</option><option>Bank Transfer / NEFT</option><option>Credit / Partial</option>
          </select>
        </div>

        <div class="col-12 mt-3">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <h6 class="fw-bold mb-0 text-dark"><i class="bi bi-list-check me-2 text-danger"></i>Sales Items ({{ items.length }} {{ items.length === 1 ? 'Item' : 'Items' }})</h6>
            <button type="button" class="btn btn-sm btn-primary fw-semibold" (click)="addLineItem()">
              <i class="bi bi-plus-circle me-1"></i> Add Another Item
            </button>
          </div>

          <div class="table-responsive border rounded-3">
            <table class="table table-sm align-middle mb-0">
              <thead class="table-light">
                <tr>
                  <th style="width: 36px;">#</th>
                  <th style="min-width: 150px;">Product Type *</th>
                  <th style="min-width: 240px;">Stock Model *</th>
                  <th style="width: 85px;">Qty *</th>
                  <th style="width: 120px;">Unit Price (₹)</th>
                  <th style="width: 85px;">GST %</th>
                  <th class="text-end" style="width: 120px;">Line Total (₹)</th>
                  <th class="text-center" style="width: 52px;">Del</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let item of items; let i = index">
                  <td class="fw-bold text-muted ps-2">{{ i + 1 }}</td>
                  <td>
                    <select class="form-select form-select-sm" [(ngModel)]="item.productType" (change)="onLineTypeChange(item)">
                      <option value="">-- Type --</option>
                      <option *ngFor="let pt of productTypes" [value]="pt.name">{{ pt.name }}</option>
                    </select>
                  </td>
                  <td>
                    <select class="form-select form-select-sm" [(ngModel)]="item.stockId" (change)="onLineStockSelect(item)">
                      <option [ngValue]="0">-- Choose Model --</option>
                      <option *ngFor="let s of getFilteredStocks(item.productType)" [ngValue]="s.id" [disabled]="s.quantity <= 0 && !editPurchaseId">
                        {{ s.brand }} {{ s.model }} (₹{{ s.sellingPrice }}) [Avail: {{ s.quantity }}]
                      </option>
                    </select>
                    <div class="small text-muted" *ngIf="item.serialNo">SN: {{ item.serialNo }}</div>
                  </td>
                  <td>
                    <input type="number" min="1" class="form-control form-control-sm" [(ngModel)]="item.quantity" (input)="recalculateAll()">
                  </td>
                  <td>
                    <input type="number" class="form-control form-control-sm" [(ngModel)]="item.unitPrice" (input)="recalculateAll()">
                  </td>
                  <td>
                    <input type="number" class="form-control form-control-sm border-primary" [(ngModel)]="item.gstPercent" (input)="recalculateAll()">
                  </td>
                  <td class="text-end fw-bold text-dark">
                    ₹{{ item.totalAmount | number:'1.2-2' }}
                    <div class="small text-muted fw-normal">Tax: ₹{{ item.gstAmount | number:'1.2-2' }}</div>
                  </td>
                  <td class="text-center">
                    <button type="button" class="btn btn-sm btn-outline-danger" (click)="removeLineItem(i)" [disabled]="items.length === 1" title="Remove Item">
                      <i class="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="col-md-4"><label class="form-label fw-bold small">Combined Grand Total (₹)</label><input type="number" class="form-control bg-light fw-bold" [value]="p.totalAmount" readonly></div>
        <div class="col-md-4"><label class="form-label fw-bold small text-success">Amount Paid Now (₹) *</label><input type="number" class="form-control border-success" [(ngModel)]="p.paidAmount" (input)="recalculateBalance()"></div>
        <div class="col-md-4"><label class="form-label fw-bold small text-danger">Balance To Get (₹)</label><input type="number" class="form-control bg-danger-subtle text-danger fw-bold" [value]="p.balanceAmount" readonly></div>

        <div class="col-12">
          <div class="p-3 bg-dark text-white rounded-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div>
              <span class="me-3">Items: <b>{{ items.length }}</b> (Units: <b>{{ totalUnits }}</b>)</span>
              <span class="me-3">Taxable: <b>₹{{ p.taxableAmount | number:'1.2-2' }}</b></span>
              <span class="me-3">Total GST: <b>₹{{ p.gstAmount | number:'1.2-2' }}</b></span>
              <span>Paid: <b class="text-success">₹{{ p.paidAmount | number:'1.2-2' }}</b></span>
            </div>
            <div>
              <span class="fs-5 fw-bold text-warning me-3">Grand Total: ₹{{ p.totalAmount | number:'1.2-2' }}</span>
              <span class="fs-5 fw-bold text-danger">Balance: ₹{{ p.balanceAmount | number:'1.2-2' }}</span>
            </div>
          </div>
        </div>

        <div class="col-12">
          <app-attachment-manager label="Signed Bill / Delivery Challan / Payment Screenshot" [(attachmentsJson)]="p.attachmentsJson"></app-attachment-manager>
        </div>

        <div class="col-12 d-flex flex-wrap gap-2">
          <button class="btn px-4 fw-bold" [ngClass]="editPurchaseId ? 'btn-warning' : 'btn-danger'" (click)="savePurchase()">
            <i class="bi bi-check2-circle me-1"></i> {{ editPurchaseId ? 'Update Sales Invoice' : 'Save Sales Invoice & Update Stock' }}
          </button>
          <button class="btn btn-outline-secondary" (click)="resetForm()">Clear Form</button>
          <button *ngIf="lastSavedPurchase" class="btn btn-whatsapp px-3" (click)="shareOnWhatsApp(lastSavedPurchase)">
            <i class="bi bi-whatsapp me-1"></i> WhatsApp Bill ({{ lastSavedPurchase.invoiceNo }})
          </button>
          <button *ngIf="lastSavedPurchase" class="btn btn-gpay px-3" (click)="openQrModal(lastSavedPurchase)">
            <i class="bi bi-qr-code-scan me-1"></i> Send GPay / WhatsApp QR
          </button>
        </div>
      </div>
    </div>

    <div class="modal-backdrop-custom" *ngIf="qrBill" (click)="qrBill = null">
      <div class="card border-0 shadow-lg rounded-4 modal-card-animate text-center" style="max-width: 440px; width: 94%;" (click)="$event.stopPropagation()">
        <div class="p-3 text-white rounded-top-4 d-flex justify-content-between align-items-center theme-hero-banner">
          <h5 class="mb-0 fw-bold"><i class="bi bi-qr-code-scan me-2"></i>GPay / UPI Payment QR</h5>
          <button class="btn-close btn-close-white" (click)="qrBill = null"></button>
        </div>
        <div class="card-body p-4">
          <div class="fw-bold fs-5 text-dark mb-1">{{ qrBill.customerName }}</div>
          <div class="small text-muted mb-3">Invoice: <b>{{ qrBill.invoiceNo }}</b></div>
          <div class="p-3 bg-white border rounded-4 d-inline-block shadow-sm mb-3">
            <img [src]="qrImageUrl" alt="UPI Payment QR" style="width: 220px; height: 220px;">
          </div>
          <div class="fs-4 fw-bold text-primary mb-1">Payable: ₹{{ qrPayAmount | number:'1.2-2' }}</div>
          <div class="small text-muted mb-3">UPI ID: <b>{{ shop.settings.shopUpiId }}</b></div>
          <div class="d-grid gap-2">
            <a [href]="upiDeepLink" class="btn btn-gpay py-2"><i class="bi bi-google me-1"></i> Open in GPay / UPI App</a>
            <button class="btn btn-whatsapp py-2" (click)="sendQrOnWhatsApp()"><i class="bi bi-whatsapp me-1"></i> Share QR Code Link on WhatsApp</button>
          </div>
        </div>
      </div>
    </div>
  </div>
  `
})
export class Page6PurchaseComponent implements OnInit {
  customers: any[] = []; productTypes: any[] = []; allStocks: any[] = [];
  selectedCustomerId = 0; editPurchaseId: number | null = null; lastSavedPurchase: any = null;
  aiPurchasePrompt = '';
  qrBill: any = null; qrImageUrl = ''; upiDeepLink = ''; qrPayAmount = 0;
  payHistoryPurchase: any = null;
  openPaymentModal(item: any) { this.payHistoryPurchase = item; }

  p: any = this.emptyPurchase();
  items: any[] = [this.emptyLineItem()];

  constructor(public shop: ShopService, private router: Router) {}
  ngOnInit() {
    this.shop.getCustomers().subscribe((res: any[]) => { this.customers = res; this.checkEditBuffer(); });
    this.shop.getProductTypes().subscribe((res: any[]) => this.productTypes = res);
    this.shop.getStocks().subscribe((res: any[]) => { this.allStocks = res; this.checkEditBuffer(); });
  }
  emptyLineItem() {
    return {
      productType: '', stockId: 0, productModel: '', serialNo: '',
      quantity: 1, unitPrice: 0, taxableAmount: 0, gstPercent: 18, gstAmount: 0, totalAmount: 0
    };
  }
  emptyPurchase() {
    return {
      invoiceNo: '', purchaseDate: new Date().toISOString().split('T')[0], customerId: 0, customerName: '', entityType: 'Customer',
      productType: '', stockId: 0, productModel: '', serialNo: '', quantity: 1,
      unitPrice: 0, taxableAmount: 0, gstPercent: 18, gstAmount: 0, totalAmount: 0,
      paidAmount: 0, balanceAmount: 0, paymentMode: 'Cash', attachmentsJson: '[]', itemsJson: '[]'
    };
  }
  get totalUnits(): number {
    return this.items.reduce((acc, x) => acc + (Number(x.quantity) || 0), 0);
  }
  getFilteredStocks(productType: string) {
    if (!productType) return this.allStocks;
    return this.allStocks.filter(s => s.productType === productType);
  }
  addLineItem() {
    this.items.push(this.emptyLineItem());
  }
  removeLineItem(idx: number) {
    if (this.items.length > 1) {
      this.items.splice(idx, 1);
      this.recalculateAll();
    }
  }
  onLineTypeChange(item: any) {
    const pt = this.productTypes.find(x => x.name === item.productType);
    if (pt) item.gstPercent = pt.defaultGstPercent;
    item.stockId = 0;
    item.productModel = '';
    item.serialNo = '';
    item.unitPrice = 0;
    this.recalculateAll();
  }
  onLineStockSelect(item: any) {
    const s = this.allStocks.find(x => x.id === Number(item.stockId));
    if (s) {
      item.productType = s.productType;
      item.productModel = `${s.brand} ${s.model}`;
      item.serialNo = s.serialNo;
      item.unitPrice = s.sellingPrice;
      item.gstPercent = s.gstPercent;
      this.recalculateAll();
      if (!this.editPurchaseId) {
        this.p.paidAmount = this.p.totalAmount;
        this.recalculateBalance();
      }
    }
  }
  recalculateAll() {
    let sumTaxable = 0;
    let sumGst = 0;
    let sumTotal = 0;
    for (const item of this.items) {
      item.taxableAmount = +((Number(item.quantity) || 0) * (Number(item.unitPrice) || 0)).toFixed(2);
      item.gstAmount = +(item.taxableAmount * ((Number(item.gstPercent) || 0) / 100)).toFixed(2);
      item.totalAmount = +(item.taxableAmount + item.gstAmount).toFixed(2);
      sumTaxable += item.taxableAmount;
      sumGst += item.gstAmount;
      sumTotal += item.totalAmount;
    }
    this.p.taxableAmount = +sumTaxable.toFixed(2);
    this.p.gstAmount = +sumGst.toFixed(2);
    this.p.totalAmount = +sumTotal.toFixed(2);
    if (this.items.length > 0) {
      this.p.productType = this.items[0].productType;
      this.p.stockId = this.items[0].stockId;
      this.p.productModel = this.items[0].productModel;
      this.p.serialNo = this.items[0].serialNo;
      this.p.quantity = this.totalUnits;
      this.p.unitPrice = this.items[0].unitPrice;
      this.p.gstPercent = this.p.taxableAmount > 0 ? +((this.p.gstAmount / this.p.taxableAmount) * 100).toFixed(2) : this.items[0].gstPercent;
    }
    this.recalculateBalance();
  }
  recalculateBalance() {
    this.p.balanceAmount = Math.max(0, +(this.p.totalAmount - (Number(this.p.paidAmount) || 0)).toFixed(2));
  }
  applyAiPurchase() {
    const q = this.aiPurchasePrompt.toLowerCase();
    if (!q.trim()) return;
    const matchedCust = this.customers.find(c => q.includes(c.name.toLowerCase()) || (c.firmName && q.includes(c.firmName.toLowerCase())));
    if (matchedCust) { this.selectedCustomerId = matchedCust.id; this.onCustomerSelect(); }

    const matchedStocks = this.allStocks.filter(s =>
      q.includes(s.model.toLowerCase()) || q.includes(s.brand.toLowerCase()) || q.includes(s.productType.toLowerCase())
    );
    if (matchedStocks.length > 0) {
      this.items = matchedStocks.map(s => {
        const li = this.emptyLineItem();
        li.productType = s.productType;
        li.stockId = s.id;
        li.productModel = `${s.brand} ${s.model}`;
        li.serialNo = s.serialNo;
        li.unitPrice = s.sellingPrice;
        li.gstPercent = s.gstPercent;
        const regex = new RegExp('\\b(\\d+)\\s*(?:x|nos?|units?|pcs?)?\\s*(?:' + s.brand.toLowerCase() + '|' + s.model.toLowerCase().split(' ')[0] + '|' + s.productType.toLowerCase() + ')', 'i');
        const m = q.match(regex);
        li.quantity = m ? Math.max(1, parseInt(m[1], 10)) : 1;
        return li;
      });
      this.recalculateAll();
    }

    const paidMatch = q.match(/paid\s*(?:rs\.?|₹)?\s*(\d+(?:\.\d+)?)/i);
    if (paidMatch) {
      this.p.paidAmount = parseFloat(paidMatch[1]);
      this.recalculateBalance();
    } else if (q.includes('full paid') || q.includes('cash')) {
      this.p.paidAmount = this.p.totalAmount;
      this.recalculateBalance();
    }
    this.shop.showAlert('success', 'AI Multi-Item Sales Bill Populated', `Matched ${this.items.length} item(s) and calculated combined totals.`);
  }
  checkEditBuffer() {
    if (this.shop.editPurchaseBuffer && this.customers.length && this.allStocks.length) {
      const item = this.shop.editPurchaseBuffer;
      this.shop.editPurchaseBuffer = null;
      this.editPurchaseId = item.id;
      this.selectedCustomerId = item.customerId;
      this.p = { ...item };
      if (Array.isArray(item.items) && item.items.length > 0) {
        this.items = item.items.map((x: any) => ({ ...x }));
      } else {
        this.items = [{
          productType: item.productType, stockId: item.stockId, productModel: item.productModel,
          serialNo: item.serialNo, quantity: item.quantity, unitPrice: item.unitPrice,
          taxableAmount: item.taxableAmount, gstPercent: item.gstPercent, gstAmount: item.gstAmount, totalAmount: item.totalAmount
        }];
      }
      this.recalculateAll();
    }
  }
  resetForm() {
    this.editPurchaseId = null;
    this.selectedCustomerId = 0;
    this.aiPurchasePrompt = '';
    this.p = this.emptyPurchase();
    this.items = [this.emptyLineItem()];
  }
  loadStocks() { this.shop.getStocks().subscribe((res: any[]) => this.allStocks = res); }
  onCustomerSelect() {
    const c = this.customers.find(x => x.id === Number(this.selectedCustomerId));
    if (c) { this.p.customerId = c.id; this.p.entityType = c.entityType; this.p.customerName = c.entityType === 'Firm' ? `${c.firmName} (${c.name})` : c.name; }
    else { this.p.customerId = 0; this.p.customerName = ''; }
  }
  savePurchase() {
    if (!this.p.customerId) {
      this.shop.showAlert('error', 'Missing Customer', 'Please select a Customer or Firm.');
      return;
    }
    if (this.items.length === 0 || this.items.some(x => !x.stockId || x.quantity <= 0)) {
      this.shop.showAlert('error', 'Incomplete Items', 'Please select a valid Stock Model and Quantity for every line item.');
      return;
    }
    this.recalculateAll();
    const payload = {
      ...this.p,
      items: this.items,
      itemsJson: JSON.stringify(this.items)
    };
    if (this.editPurchaseId) {
      this.shop.updatePurchase(this.editPurchaseId, payload).subscribe({
        next: (res: any) => {
          this.shop.showAlert('success', 'Sales Invoice Updated', `${res.message} Entry page cleared!`);
          this.lastSavedPurchase = { ...payload };
          this.resetForm();
          this.loadStocks();
        },
        error: (e: any) => this.shop.showAlert('error', 'Update Failed', e.error?.message || 'Error updating sales invoice.')
      });
    } else {
      this.shop.addPurchase(payload).subscribe({
        next: (res: any) => {
          this.shop.showAlert('success', 'Sales Invoice Saved', `Invoice ${res.invoiceNo} (${this.items.length} item(s)) created & stock updated!`);
          this.lastSavedPurchase = res;
          this.resetForm();
          this.loadStocks();
        },
        error: (e: any) => this.shop.showAlert('error', 'Stock Alert', e.error?.message || 'Error saving sales invoice.')
      });
    }
  }
  shareOnWhatsApp(inv: any) {
    const cust = this.customers.find(c => c.id === inv.customerId);
    const payAmt = inv.balanceAmount > 0 ? inv.balanceAmount : inv.totalAmount;
    const upi = this.shop.buildUpiPaymentLink(payAmt, inv.invoiceNo);
    const qrLink = this.shop.buildQrImageUrl(upi);
    const lines = (inv.items && inv.items.length > 0)
      ? inv.items.map((li: any, idx: number) => `${idx + 1}. ${li.productType} - ${li.productModel} (x${li.quantity}) = ₹${li.totalAmount}`).join('\n')
      : `${inv.productType} - ${inv.productModel} (Qty: ${inv.quantity})`;
    const msg = `*TECH HUB SYSTEMS - TAX INVOICE*
Invoice No: ${inv.invoiceNo}
Date: ${inv.purchaseDate}
Customer: ${inv.customerName}
*Items:*
${lines}
Taxable: ₹${inv.taxableAmount}
Total GST: ₹${inv.gstAmount}
*Grand Total: ₹${inv.totalAmount}*
Paid: ₹${inv.paidAmount}
*Balance Due: ₹${inv.balanceAmount}*

*Pay via GPay / UPI ID:* ${this.shop.settings.shopUpiId}
*Scan QR Code to Pay:* ${qrLink}`;
    this.shop.sendWhatsAppMsg(cust?.phone || '', msg);
  }
  openQrModal(inv: any) {
    this.qrBill = inv;
    this.qrPayAmount = inv.balanceAmount > 0 ? inv.balanceAmount : inv.totalAmount;
    this.upiDeepLink = this.shop.buildUpiPaymentLink(this.qrPayAmount, inv.invoiceNo);
    this.qrImageUrl = this.shop.buildQrImageUrl(this.upiDeepLink);
  }
  sendQrOnWhatsApp() {
    if (!this.qrBill) return;
    const cust = this.customers.find(c => c.id === this.qrBill.customerId);
    const msg = `*TECH HUB SYSTEMS - GPAY / UPI QR PAYMENT*
Invoice: ${this.qrBill.invoiceNo}
Customer: ${this.qrBill.customerName}
Amount Payable: *₹${this.qrPayAmount.toFixed(2)}*
UPI ID: *${this.shop.settings.shopUpiId}*

Open QR Code to Scan & Pay via GPay / PhonePe / Paytm:
${this.qrImageUrl}`;
    this.shop.sendWhatsAppMsg(cust?.phone || '', msg);
  }
}

@Component({
  selector: 'app-purchase-history',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent, AttachmentManagerComponent, PaymentHistoryModalComponent],
  template: `
  <div class="container py-4">
    <div class="page-header-bar">
      <h4 class="page-title"><i class="bi bi-clock-history text-danger me-2"></i>Sales History</h4>
    </div>
    <div class="card-pro p-3 mb-4">
      <div class="row g-2 align-items-end">
        <div class="col-md-3">
          <label class="form-label small fw-bold">Customer / Firm (Autocomplete)</label>
          <input class="form-control form-control-sm" list="custList7" [(ngModel)]="filterCustomer" (ngModelChange)="page = 1" placeholder="Type customer name...">
          <datalist id="custList7">
            <option *ngFor="let c of customers" [value]="c.entityType === 'Firm' ? c.firmName + ' (' + c.name + ')' : c.name"></option>
          </datalist>
        </div>
        <div class="col-md-2"><label class="form-label small fw-bold">Date From</label><input type="date" class="form-control form-control-sm" [(ngModel)]="dateFrom" (ngModelChange)="page = 1"></div>
        <div class="col-md-2"><label class="form-label small fw-bold">Date To</label><input type="date" class="form-control form-control-sm" [(ngModel)]="dateTo" (ngModelChange)="page = 1"></div>
        <div class="col-md-2">
          <label class="form-label small fw-bold">Product Type</label>
          <select class="form-select form-select-sm" [(ngModel)]="filterType" (ngModelChange)="page = 1">
            <option value="">All Types</option>
            <option *ngFor="let pt of productTypes" [value]="pt.name">{{ pt.name }}</option>
          </select>
        </div>
        <div class="col-md-3">
          <label class="form-label small fw-bold">Amount Range (₹ Min - Max)</label>
          <div class="input-group input-group-sm">
            <input type="number" class="form-control" [(ngModel)]="minAmt" (ngModelChange)="page = 1" placeholder="Min ₹">
            <input type="number" class="form-control" [(ngModel)]="maxAmt" (ngModelChange)="page = 1" placeholder="Max ₹">
            <button class="btn btn-outline-secondary" (click)="resetFilters()">Reset</button>
          </div>
        </div>
      </div>
    </div>

    <div class="card-pro overflow-hidden">
      <div class="table-responsive">
        <table class="table table-pro table-hover mb-0">
          <thead>
            <tr><th>Invoice</th><th>Date</th><th>Customer / Firm</th><th>Sold Items</th><th>Total</th><th>Paid</th><th>Balance</th><th class="text-end">Actions</th></tr>
          </thead>
          <tbody>
            <tr *ngFor="let item of pagedPurchases">
              <td class="fw-bold text-primary">{{ item.invoiceNo }}</td>
              <td>{{ item.purchaseDate }}</td>
              <td>{{ item.customerName }}</td>
              <td>
                <ng-container *ngIf="item.items && item.items.length > 1; else singleItemTpl">
                  <div *ngFor="let li of item.items" class="small">
                    <span class="badge bg-secondary me-1">{{ li.productType }}</span>{{ li.productModel }} (x{{ li.quantity }})
                  </div>
                </ng-container>
                <ng-template #singleItemTpl>
                  <span class="badge bg-secondary me-1">{{ item.productType }}</span>{{ item.productModel }} (x{{ item.quantity }})
                </ng-template>
              </td>
              <td class="fw-bold">₹{{ item.totalAmount | number }}</td>
              <td class="text-success">₹{{ item.paidAmount | number }}</td>
              <td><span class="fw-bold" [ngClass]="item.balanceAmount > 0 ? 'text-danger' : 'text-muted'">₹{{ item.balanceAmount | number }}</span></td>
              <td class="text-end text-nowrap">
                <button class="btn btn-sm btn-outline-success me-1" (click)="openPaymentModal(item)" title="Itemized Payment History & Installments"><i class="bi bi-cash-stack"></i> Payments</button>
                <button class="btn btn-sm btn-gpay me-1" (click)="openQrModal(item)" title="GPay / UPI QR Code"><i class="bi bi-qr-code-scan"></i></button>
                <button class="btn btn-sm btn-whatsapp me-1" (click)="sendWhatsApp(item)" title="Send Bill & QR on WhatsApp"><i class="bi bi-whatsapp"></i></button>
                <button class="btn btn-sm btn-outline-primary me-1" (click)="editPurchase(item)" title="Edit Sales Invoice"><i class="bi bi-pencil"></i></button>
                <button class="btn btn-sm btn-outline-danger" (click)="remove(item)" title="Delete Sales Invoice (Restores Stock)"><i class="bi bi-trash"></i></button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <app-pagination [totalItems]="filteredPurchases.length" [pageSize]="pageSize" [currentPage]="page"
                      (pageChange)="page = $event" (pageSizeChange)="pageSize = $event"></app-pagination>
    </div>

    <div class="modal-backdrop-custom" *ngIf="qrBill" (click)="qrBill = null">
      <div class="card border-0 shadow-lg rounded-4 modal-card-animate text-center" style="max-width: 440px; width: 94%;" (click)="$event.stopPropagation()">
        <div class="p-3 text-white rounded-top-4 d-flex justify-content-between align-items-center theme-hero-banner">
          <h5 class="mb-0 fw-bold"><i class="bi bi-qr-code-scan me-2"></i>GPay / UPI QR Payment</h5>
          <button class="btn-close btn-close-white" (click)="qrBill = null"></button>
        </div>
        <div class="card-body p-4">
          <div class="fw-bold fs-5 text-dark mb-1">{{ qrBill.customerName }}</div>
          <div class="small text-muted mb-3">Invoice: <b>{{ qrBill.invoiceNo }}</b></div>
          <div class="p-3 bg-white border rounded-4 d-inline-block shadow-sm mb-3">
            <img [src]="qrImageUrl" alt="UPI Payment QR" style="width: 220px; height: 220px;">
          </div>
          <div class="fs-4 fw-bold text-primary mb-1">Payable: ₹{{ qrPayAmount | number:'1.2-2' }}</div>
          <div class="small text-muted mb-3">UPI ID: <b>{{ shop.settings.shopUpiId }}</b></div>
          <div class="d-grid gap-2">
            <a [href]="upiDeepLink" class="btn btn-gpay py-2"><i class="bi bi-google me-1"></i> Pay via GPay / UPI App</a>
            <button class="btn btn-whatsapp py-2" (click)="sendQrOnWhatsApp()"><i class="bi bi-whatsapp me-1"></i> Send QR Code Link on WhatsApp</button>
          </div>
        </div>
      </div>
    </div>

    <app-payment-history-modal
      [visible]="!!payHistoryPurchase"
      parentType="Purchase"
      [parentId]="payHistoryPurchase?.id || 0"
      [referenceNo]="payHistoryPurchase?.invoiceNo || ''"
      [totalAmount]="payHistoryPurchase?.totalAmount || 0"
      [balanceAmount]="payHistoryPurchase?.balanceAmount || 0"
      (close)="payHistoryPurchase = null"
      (updated)="load()">
    </app-payment-history-modal>
  </div>
  `
})
export class Page7PurchaseHistoryComponent implements OnInit {
  purchases: any[] = []; customers: any[] = []; productTypes: any[] = [];
  filterCustomer = ''; dateFrom = ''; dateTo = ''; filterType = '';
  minAmt: number | null = null; maxAmt: number | null = null;
  page = 1; pageSize = 10;
  qrBill: any = null; qrImageUrl = ''; upiDeepLink = ''; qrPayAmount = 0;
  payHistoryPurchase: any = null;
  openPaymentModal(item: any) { this.payHistoryPurchase = item; }

  constructor(public shop: ShopService, private router: Router) {}
  ngOnInit() {
    this.load();
    this.shop.getCustomers().subscribe((res: any[]) => this.customers = res);
    this.shop.getProductTypes().subscribe((res: any[]) => this.productTypes = res);
  }
  load() { this.shop.getPurchases().subscribe((res: any[]) => this.purchases = res); }
  resetFilters() { this.filterCustomer = ''; this.dateFrom = ''; this.dateTo = ''; this.filterType = ''; this.minAmt = null; this.maxAmt = null; this.page = 1; }
  get filteredPurchases() {
    return this.purchases.filter(x => {
      if (this.filterCustomer && !x.customerName.toLowerCase().includes(this.filterCustomer.toLowerCase())) return false;
      if (this.dateFrom && x.purchaseDate < this.dateFrom) return false;
      if (this.dateTo && x.purchaseDate > this.dateTo) return false;
      if (this.filterType && !x.productType.includes(this.filterType) && !(x.items && x.items.some((li: any) => li.productType === this.filterType))) return false;
      if (this.minAmt !== null && x.totalAmount < this.minAmt) return false;
      if (this.maxAmt !== null && x.totalAmount > this.maxAmt) return false;
      return true;
    });
  }
  get pagedPurchases() { const start = (this.page - 1) * this.pageSize; return this.filteredPurchases.slice(start, start + this.pageSize); }
  editPurchase(item: any) { this.shop.editPurchaseBuffer = item; this.router.navigate(['/purchase-entry']); }
  sendWhatsApp(item: any) {
    const cust = this.customers.find(c => c.id === item.customerId);
    const payAmt = item.balanceAmount > 0 ? item.balanceAmount : item.totalAmount;
    const upi = this.shop.buildUpiPaymentLink(payAmt, item.invoiceNo);
    const qrLink = this.shop.buildQrImageUrl(upi);
    const lines = (item.items && item.items.length > 0)
      ? item.items.map((li: any, idx: number) => `${idx + 1}. ${li.productType} - ${li.productModel} (x${li.quantity}) = ₹${li.totalAmount}`).join('\n')
      : `${item.productType} - ${item.productModel} (Qty: ${item.quantity})`;
    const msg = `*TECH HUB SYSTEMS - TAX INVOICE*
Invoice No: ${item.invoiceNo}
Date: ${item.purchaseDate}
Customer: ${item.customerName}
*Items:*
${lines}
Taxable: ₹${item.taxableAmount}
Total GST: ₹${item.gstAmount}
*Grand Total: ₹${item.totalAmount}*
Paid: ₹${item.paidAmount}
*Balance Due: ₹${item.balanceAmount}*

*GPay / UPI ID:* ${this.shop.settings.shopUpiId}
*Scan QR to Pay:* ${qrLink}`;
    this.shop.sendWhatsAppMsg(cust?.phone || '', msg);
  }
  openQrModal(item: any) {
    this.qrBill = item;
    this.qrPayAmount = item.balanceAmount > 0 ? item.balanceAmount : item.totalAmount;
    this.upiDeepLink = this.shop.buildUpiPaymentLink(this.qrPayAmount, item.invoiceNo);
    this.qrImageUrl = this.shop.buildQrImageUrl(this.upiDeepLink);
  }
  sendQrOnWhatsApp() {
    if (!this.qrBill) return;
    const cust = this.customers.find(c => c.id === this.qrBill.customerId);
    const msg = `*TECH HUB SYSTEMS - GPAY / UPI QR PAYMENT*
Invoice: ${this.qrBill.invoiceNo}
Customer: ${this.qrBill.customerName}
Amount Payable: *₹${this.qrPayAmount.toFixed(2)}*
UPI ID: *${this.shop.settings.shopUpiId}*

Scan QR Code via GPay / PhonePe / Paytm:
${this.qrImageUrl}`;
    this.shop.sendWhatsAppMsg(cust?.phone || '', msg);
  }
  remove(item: any) {
    this.shop.openConfirm('Delete Sales Invoice', `Delete invoice "${item.invoiceNo}"? Stock quantity will be restored automatically.`, () => {
      this.shop.deletePurchase(item.id).subscribe(() => {
        this.shop.showAlert('success', 'Invoice Deleted', `${item.invoiceNo} removed & stock restored.`);
        this.load();
      });
    });
  }
}
