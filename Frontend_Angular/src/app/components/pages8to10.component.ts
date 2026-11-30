import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ShopService } from '../services/shop.service';
import { PaginationComponent } from './pagination.component';
import { AttachmentManagerComponent, PaymentHistoryModalComponent } from './shared-widgets.component';

@Component({
  selector: 'app-service-entry',
  standalone: true,
  imports: [CommonModule, FormsModule, AttachmentManagerComponent],
  template: `
  <div class="container py-4">
    <div class="page-header-bar">
      <h4 class="page-title"><i class="bi bi-wrench-adjustable-circle-fill text-info me-2"></i>{{ editServiceId ? 'Edit Service Entry (' + s.serviceNo + ')' : 'Service & Repair Entry' }}</h4>
      <button *ngIf="editServiceId" class="btn btn-sm btn-outline-secondary" (click)="resetForm()">Cancel Edit</button>
    </div>
    <div class="card-pro p-4" style="max-width: 950px;">
      <div class="row g-3">
        <div class="col-md-3">
          <label class="form-label fw-bold small">Filter Account</label>
          <select class="form-select" [(ngModel)]="entityFilter">
            <option value="ALL">All (Customer & Firm)</option>
            <option value="Customer">Customer Only</option>
            <option value="Firm">Firm Only</option>
          </select>
        </div>
        <div class="col-md-6">
          <label class="form-label fw-bold small">Select Customer / Firm *</label>
          <select class="form-select" [(ngModel)]="selectedCustId" (change)="onCustSelect()">
            <option [ngValue]="0">-- Choose Registered Customer or Firm --</option>
            <option *ngFor="let c of filteredCustomers" [ngValue]="c.id">[{{ c.entityType }}] {{ c.entityType === 'Firm' ? c.firmName + ' (' + c.name + ')' : c.name }} - {{ c.phone }}</option>
          </select>
        </div>
        <div class="col-md-3"><label class="form-label fw-bold small">Service Date *</label><input type="date" class="form-control" [(ngModel)]="s.serviceDate"></div>

        <div class="col-md-4">
          <label class="form-label fw-bold small">Product Category *</label>
          <select class="form-select" [(ngModel)]="s.productType">
            <option *ngFor="let pt of productTypes" [value]="pt.name">{{ pt.name }}</option>
          </select>
        </div>
        <div class="col-md-8"><label class="form-label fw-bold small">Device Model / Serial *</label><input class="form-control" [(ngModel)]="s.deviceModel" placeholder="e.g., Asus VivoBook / Luminous 150Ah Battery"></div>
        <div class="col-12">
          <div class="d-flex justify-content-between align-items-center mb-1">
            <label class="form-label fw-bold small mb-0">Service / Issue Description *</label>
            <button type="button" class="btn btn-sm btn-ai-glow py-1 px-3" (click)="applyAiDiagnostics()">
              <i class="bi bi-stars me-1"></i>AI Estimate & Polish Notes
            </button>
          </div>
          <textarea class="form-control" rows="2" [(ngModel)]="s.issueDescription" placeholder="Enter short issue like 'ssd upgrade', 'os install', 'smps fault' and click AI Estimate..."></textarea>
        </div>

        <div class="col-md-3"><label class="form-label small fw-semibold">Service Charge (₹)</label><input type="number" class="form-control" [(ngModel)]="s.serviceCharge" (input)="calc()"></div>
        <div class="col-md-3"><label class="form-label small fw-semibold">Spare Parts Charge (₹)</label><input type="number" class="form-control" [(ngModel)]="s.partsCharge" (input)="calc()"></div>
        <div class="col-md-3"><label class="form-label small fw-semibold text-danger">Discount (₹)</label><input type="number" class="form-control" [(ngModel)]="s.discount" (input)="calc()"></div>
        <div class="col-md-3"><label class="form-label small text-primary fw-bold">GST % (Editable)</label><input type="number" class="form-control border-primary" [(ngModel)]="s.gstPercent" (input)="calc()"></div>

        <div class="col-md-4"><label class="form-label fw-bold small">Net Payable Total (₹)</label><input type="number" class="form-control bg-light fw-bold" [value]="s.totalAmount" readonly></div>
        <div class="col-md-4"><label class="form-label fw-bold small text-success">Amount Paid Now (₹)</label><input type="number" class="form-control border-success" [(ngModel)]="s.paidAmount" (input)="calcBalance()"></div>
        <div class="col-md-4"><label class="form-label fw-bold small text-danger">Balance To Get (₹)</label><input type="number" class="form-control bg-danger-subtle text-danger fw-bold" [value]="s.balanceAmount" readonly></div>

        <div class="col-12">
          <div class="p-3 bg-dark text-white rounded-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div>
              <span class="me-3">Taxable: <b>₹{{ s.taxableAmount | number:'1.2-2' }}</b></span>
              <span class="me-3">GST: <b>₹{{ s.gstAmount | number:'1.2-2' }}</b></span>
              <span>Paid: <b class="text-success">₹{{ s.paidAmount | number:'1.2-2' }}</b></span>
            </div>
            <div>
              <span class="fs-5 fw-bold text-info me-3">Total: ₹{{ s.totalAmount | number:'1.2-2' }}</span>
              <span class="fs-5 fw-bold text-danger">Balance: ₹{{ s.balanceAmount | number:'1.2-2' }}</span>
            </div>
          </div>
        </div>

        <div class="col-12">
          <app-attachment-manager label="Device Condition Photos / Job Sheet / Spare Bill" [(attachmentsJson)]="s.attachmentsJson"></app-attachment-manager>
        </div>

        <div class="col-12 d-flex flex-wrap gap-2">
          <button class="btn fw-bold px-4" [ngClass]="editServiceId ? 'btn-warning' : 'btn-primary'" (click)="save()">
            <i class="bi bi-save me-1"></i> {{ editServiceId ? 'Update Service Entry' : 'Save Service Entry' }}
          </button>
          <button class="btn btn-outline-secondary" (click)="resetForm()">Clear Form</button>
          <button *ngIf="lastSavedService" class="btn btn-whatsapp px-4" (click)="shareOnWhatsApp(lastSavedService)">
            <i class="bi bi-whatsapp me-1"></i> Send Last Saved Bill ({{ lastSavedService.serviceNo }}) on WhatsApp
          </button>
        </div>
      </div>
    </div>
  </div>
  `
})
export class Page8ServiceComponent implements OnInit {
  customers: any[] = []; productTypes: any[] = []; entityFilter = 'ALL'; selectedCustId = 0;
  editServiceId: number | null = null; lastSavedService: any = null;

  s: any = this.emptyService();

  constructor(private shop: ShopService) {}
  ngOnInit() {
    this.shop.getCustomers().subscribe((res: any[]) => { this.customers = res; this.checkEditBuffer(); });
    this.shop.getProductTypes().subscribe((res: any[]) => {
      this.productTypes = res;
      if (res.length > 0 && !this.s.productType) this.s.productType = res[0].name;
    });
  }
  emptyService() {
    return {
      serviceNo: '', serviceDate: new Date().toISOString().split('T')[0], customerId: 0, customerName: '', entityType: 'Customer',
      productType: this.productTypes?.[0]?.name || 'Laptop', deviceModel: '', issueDescription: '', serviceCharge: 0, partsCharge: 0,
      discount: 0, taxableAmount: 0, gstPercent: 18, gstAmount: 0, totalAmount: 0, paidAmount: 0, balanceAmount: 0, status: 'Completed', attachmentsJson: '[]'
    };
  }
  applyAiDiagnostics() {
    if (!this.s.issueDescription.trim()) {
      this.shop.showAlert('info', 'AI Service Estimator', 'Type a short keyword in Issue Description (e.g., "ssd upgrade", "os install", "smps", "battery", "cctv") first.');
      return;
    }
    const ai = this.shop.aiSuggestServiceEstimate(this.s.productType, this.s.issueDescription);
    this.s.issueDescription = ai.enhancedDesc;
    this.s.serviceCharge = ai.serviceCharge;
    this.s.partsCharge = ai.partsCharge;
    this.calc();
    this.shop.showAlert('success', 'AI Diagnostics Applied', `Polished repair description & estimated charges (₹${ai.serviceCharge + ai.partsCharge} + GST).`);
  }
  checkEditBuffer() {
    if (this.shop.editServiceBuffer && this.customers.length) {
      const item = this.shop.editServiceBuffer; this.shop.editServiceBuffer = null;
      this.editServiceId = item.id; this.selectedCustId = item.customerId; this.s = { ...item };
    }
  }
  resetForm() {
    this.editServiceId = null;
    this.selectedCustId = 0;
    this.entityFilter = 'ALL';
    this.s = this.emptyService();
  }
  get filteredCustomers() { return this.entityFilter === 'ALL' ? this.customers : this.customers.filter(c => c.entityType === this.entityFilter); }
  onCustSelect() {
    const c = this.customers.find(x => x.id === Number(this.selectedCustId));
    if (c) { this.s.customerId = c.id; this.s.entityType = c.entityType; this.s.customerName = c.entityType === 'Firm' ? `${c.firmName} (${c.name})` : c.name; }
    else { this.s.customerId = 0; this.s.customerName = ''; }
  }
  calc() {
    this.s.taxableAmount = Math.max(0, (Number(this.s.serviceCharge) || 0) + (Number(this.s.partsCharge) || 0) - (Number(this.s.discount) || 0));
    this.s.gstAmount = +(this.s.taxableAmount * ((Number(this.s.gstPercent) || 0) / 100)).toFixed(2);
    this.s.totalAmount = +(this.s.taxableAmount + this.s.gstAmount).toFixed(2);
    this.calcBalance();
  }
  calcBalance() { this.s.balanceAmount = Math.max(0, +(this.s.totalAmount - (Number(this.s.paidAmount) || 0)).toFixed(2)); }
  save() {
    if (!this.s.customerId || !this.s.deviceModel) { this.shop.showAlert('error', 'Missing Details', 'Please select a Customer/Firm and enter the Device Model.'); return; }
    this.calc();
    if (this.editServiceId) {
      this.shop.updateService(this.editServiceId, this.s).subscribe({
        next: () => {
          this.shop.showAlert('success', 'Service Updated', `Service Job ${this.s.serviceNo} updated & entry page cleared!`);
          this.lastSavedService = { ...this.s };
          this.resetForm();
        },
        error: () => this.shop.showAlert('error', 'Update Failed', 'Could not update service entry.')
      });
    } else {
      this.shop.addService(this.s).subscribe({
        next: (res: any) => {
          this.shop.showAlert('success', 'Service Recorded', `Job ${res.serviceNo} saved & entry page cleared!`);
          this.lastSavedService = res;
          this.resetForm();
        },
        error: (e: any) => this.shop.showAlert('error', 'Error', e.error?.message || 'Error saving service entry.')
      });
    }
  }
  shareOnWhatsApp(srv: any) {
    const cust = this.customers.find(c => c.id === srv.customerId);
    const payAmt = srv.balanceAmount > 0 ? srv.balanceAmount : srv.totalAmount;
    const upi = this.shop.buildUpiPaymentLink(payAmt, srv.serviceNo);
    const qrLink = this.shop.buildQrImageUrl(upi);
    const msg = `*TECH HUB SYSTEMS - SERVICE RECEIPT*
Job No: ${srv.serviceNo}
Date: ${srv.serviceDate}
Customer: ${srv.customerName}
Device: ${srv.productType} - ${srv.deviceModel}
Work: ${srv.issueDescription}
Taxable: ₹${srv.taxableAmount}
GST (${srv.gstPercent}%): ₹${srv.gstAmount}
*Net Total: ₹${srv.totalAmount}*
Paid: ₹${srv.paidAmount}
*Balance Due: ₹${srv.balanceAmount}*

*GPay / UPI ID:* ${this.shop.settings.shopUpiId}
*Scan QR to Pay:* ${qrLink}`;
    this.shop.sendWhatsAppMsg(cust?.phone || '', msg);
  }
}

@Component({
  selector: 'app-service-history',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent, PaymentHistoryModalComponent],
  template: `
  <div class="container py-4">
    <div class="page-header-bar">
      <h4 class="page-title"><i class="bi bi-clipboard-data text-primary me-2"></i>Service Details & Reports</h4>
      <div class="btn-group">
        <button class="btn btn-sm" [class.btn-primary]="filterMode==='RANGE'" [class.btn-outline-primary]="filterMode!=='RANGE'" (click)="setFilterMode('RANGE')">Date From - To</button>
        <button class="btn btn-sm" [class.btn-primary]="filterMode==='MONTHLY'" [class.btn-outline-primary]="filterMode!=='MONTHLY'" (click)="setFilterMode('MONTHLY')">Monthly Base</button>
        <button class="btn btn-sm" [class.btn-primary]="filterMode==='YEARLY'" [class.btn-outline-primary]="filterMode!=='YEARLY'" (click)="setFilterMode('YEARLY')">Yearly Base</button>
      </div>
    </div>

    <div class="card-pro p-3 mb-4">
      <div class="row g-3 align-items-end">
        <ng-container *ngIf="filterMode==='RANGE'">
          <div class="col-md-3"><label class="form-label small fw-bold">Date From</label><input type="date" class="form-control form-control-sm" [(ngModel)]="dateFrom" (ngModelChange)="page = 1"></div>
          <div class="col-md-3"><label class="form-label small fw-bold">Date To</label><input type="date" class="form-control form-control-sm" [(ngModel)]="dateTo" (ngModelChange)="page = 1"></div>
        </ng-container>
        <div class="col-md-4" *ngIf="filterMode==='MONTHLY'"><label class="form-label small fw-bold">Select Month & Year</label><input type="month" class="form-control form-control-sm" [(ngModel)]="selectedMonth" (ngModelChange)="page = 1"></div>
        <div class="col-md-4" *ngIf="filterMode==='YEARLY'">
          <label class="form-label small fw-bold">Select Year</label>
          <select class="form-select form-select-sm" [(ngModel)]="selectedYear" (ngModelChange)="page = 1">
            <option value="">All Years</option><option value="2024">2024</option><option value="2025">2025</option><option value="2026">2026</option><option value="2027">2027</option>
          </select>
        </div>
        <div class="col-md-4"><label class="form-label small fw-bold">Customer / Device Search</label><input class="form-control form-control-sm" [(ngModel)]="search" (ngModelChange)="page = 1" placeholder="Customer, firm or device..."></div>
        <div class="col-md-2"><button class="btn btn-sm btn-outline-secondary w-100" (click)="clearFilters()">Reset All</button></div>
      </div>
    </div>

    <div class="card-pro overflow-hidden">
      <div class="table-responsive">
        <table class="table table-pro table-hover mb-0">
          <thead>
            <tr><th>Job No</th><th>Date</th><th>Customer / Firm</th><th>Device & Issue</th><th>Total</th><th>Paid</th><th>Balance</th><th class="text-end">Actions</th></tr>
          </thead>
          <tbody>
            <tr *ngFor="let item of pagedServices">
              <td class="fw-bold text-primary">{{ item.serviceNo }}</td>
              <td>{{ item.serviceDate }}</td>
              <td>{{ item.customerName }}</td>
              <td><b>{{ item.productType }} - {{ item.deviceModel }}</b><div class="small text-muted">{{ item.issueDescription }}</div></td>
              <td class="fw-bold">₹{{ item.totalAmount | number }}</td>
              <td class="text-success">₹{{ item.paidAmount | number }}</td>
              <td><span class="fw-bold" [ngClass]="item.balanceAmount > 0 ? 'text-danger' : 'text-muted'">₹{{ item.balanceAmount | number }}</span></td>
              <td class="text-end text-nowrap">
                <button class="btn btn-sm btn-outline-success me-1" (click)="openPaymentModal(item)" title="Itemized Payment History"><i class="bi bi-cash-stack"></i> Payments</button>
                <button class="btn btn-sm btn-whatsapp me-1" (click)="sendWhatsApp(item)" title="Send Receipt & QR on WhatsApp"><i class="bi bi-whatsapp"></i></button>
                <button class="btn btn-sm btn-outline-primary me-1" (click)="editService(item)" title="Edit Service"><i class="bi bi-pencil"></i></button>
                <button class="btn btn-sm btn-outline-danger" (click)="remove(item)" title="Delete Service"><i class="bi bi-trash"></i></button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <app-pagination [totalItems]="filteredServices.length" [pageSize]="pageSize" [currentPage]="page"
                      (pageChange)="page = $event" (pageSizeChange)="pageSize = $event"></app-pagination>
    </div>

    <app-payment-history-modal
      [visible]="!!payHistoryService"
      parentType="Service"
      [parentId]="payHistoryService?.id || 0"
      [referenceNo]="payHistoryService?.serviceNo || ''"
      [totalAmount]="payHistoryService?.totalAmount || 0"
      [balanceAmount]="payHistoryService?.balanceAmount || 0"
      (close)="payHistoryService = null"
      (updated)="load()">
    </app-payment-history-modal>
  </div>
  `
})
export class Page9ServiceHistoryComponent implements OnInit {
  services: any[] = []; customers: any[] = []; filterMode = 'RANGE'; dateFrom = ''; dateTo = ''; selectedMonth = ''; selectedYear = ''; search = '';
  page = 1; pageSize = 10; payHistoryService: any = null;
  openPaymentModal(item: any) { this.payHistoryService = item; }

  constructor(private shop: ShopService, private router: Router) {}
  ngOnInit() {
    this.load();
    this.shop.getCustomers().subscribe((res: any[]) => this.customers = res);
  }
  load() { this.shop.getServices().subscribe((res: any[]) => this.services = res); }
  setFilterMode(mode: string) { this.filterMode = mode; this.page = 1; }
  clearFilters() { this.dateFrom = ''; this.dateTo = ''; this.selectedMonth = ''; this.selectedYear = ''; this.search = ''; this.page = 1; }
  get filteredServices() {
    return this.services.filter(x => {
      if (this.filterMode === 'RANGE') { if (this.dateFrom && x.serviceDate < this.dateFrom) return false; if (this.dateTo && x.serviceDate > this.dateTo) return false; }
      else if (this.filterMode === 'MONTHLY' && this.selectedMonth) { if (!x.serviceDate.startsWith(this.selectedMonth)) return false; }
      else if (this.filterMode === 'YEARLY' && this.selectedYear) { if (!x.serviceDate.startsWith(this.selectedYear)) return false; }
      if (this.search && !`${x.customerName} ${x.deviceModel} ${x.serviceNo}`.toLowerCase().includes(this.search.toLowerCase())) return false;
      return true;
    });
  }
  get pagedServices() { const start = (this.page - 1) * this.pageSize; return this.filteredServices.slice(start, start + this.pageSize); }
  editService(item: any) { this.shop.editServiceBuffer = item; this.router.navigate(['/service-entry']); }
  sendWhatsApp(item: any) {
    const cust = this.customers.find(c => c.id === item.customerId);
    const payAmt = item.balanceAmount > 0 ? item.balanceAmount : item.totalAmount;
    const upi = this.shop.buildUpiPaymentLink(payAmt, item.serviceNo);
    const qrLink = this.shop.buildQrImageUrl(upi);
    const msg = `*TECH HUB SYSTEMS - SERVICE RECEIPT*
Job No: ${item.serviceNo}
Date: ${item.serviceDate}
Customer: ${item.customerName}
Device: ${item.productType} - ${item.deviceModel}
Work: ${item.issueDescription}
Taxable: ₹${item.taxableAmount}
GST (${item.gstPercent}%): ₹${item.gstAmount}
*Net Total: ₹${item.totalAmount}*
Paid: ₹${item.paidAmount}
*Balance Due: ₹${item.balanceAmount}*

*GPay / UPI ID:* ${this.shop.settings.shopUpiId}
*Scan QR to Pay:* ${qrLink}`;
    this.shop.sendWhatsAppMsg(cust?.phone || '', msg);
  }
  remove(item: any) {
    this.shop.openConfirm('Delete Service Record', `Delete service job "${item.serviceNo}" permanently?`, () => {
      this.shop.deleteService(item.id).subscribe(() => {
        this.shop.showAlert('success', 'Service Deleted', `${item.serviceNo} removed.`);
        this.load();
      });
    });
  }
}

@Component({
  selector: 'app-print-receipt',
  standalone: true,
  imports: [CommonModule, FormsModule, AttachmentManagerComponent],
  template: `
  <div class="container py-4">
    <div class="page-header-bar no-print">
      <h4 class="page-title"><i class="bi bi-printer-fill text-dark me-2"></i>Indian GST Tax Invoice, QR Payment & WhatsApp Share</h4>
      <div class="d-flex flex-wrap gap-2">
        <button class="btn btn-gpay px-3" *ngIf="selectedBill" (click)="openQrModal()">
          <i class="bi bi-qr-code-scan me-1"></i> GPay / UPI QR Code
        </button>
        <button class="btn btn-whatsapp px-3" *ngIf="selectedBill" (click)="shareBillOnWhatsApp()">
          <i class="bi bi-whatsapp me-1"></i> Send Bill + QR on WhatsApp
        </button>
        <button class="btn btn-dark px-4" (click)="printNow()"><i class="bi bi-printer me-1"></i> Print GST Receipt</button>
      </div>
    </div>

    <div class="card-pro p-3 mb-4 no-print">
      <div class="row g-3">
        <div class="col-md-4">
          <label class="form-label fw-bold small">Select Receipt Type</label>
          <select class="form-select" [(ngModel)]="billType" (change)="selectedBill = null">
            <option value="PURCHASE">Product Purchase Tax Invoice</option>
            <option value="SERVICE">Service & Repair Tax Receipt</option>
          </select>
        </div>
        <div class="col-md-8">
          <label class="form-label fw-bold small">Select Invoice / Job Number</label>
          <select class="form-select" [(ngModel)]="selectedBill">
            <option [ngValue]="null">-- Choose Record to Print / Send QR --</option>
            <ng-container *ngIf="billType==='PURCHASE'">
              <option *ngFor="let p of purchases" [ngValue]="p">{{ p.invoiceNo }} | {{ p.purchaseDate }} | {{ p.customerName }} | ₹{{ p.totalAmount }}</option>
            </ng-container>
            <ng-container *ngIf="billType==='SERVICE'">
              <option *ngFor="let s of services" [ngValue]="s">{{ s.serviceNo }} | {{ s.serviceDate }} | {{ s.customerName }} | ₹{{ s.totalAmount }}</option>
            </ng-container>
          </select>
        </div>
      </div>
    </div>

    <div id="indian-receipt-print" class="indian-invoice-box shadow-sm" *ngIf="selectedBill">
      <div class="text-center border-bottom border-dark pb-2 mb-3">
        <span class="badge bg-dark text-white px-3 py-1 mb-1">TAX INVOICE / CASH MEMO</span>
        <div class="d-flex justify-content-center align-items-center gap-2 my-1">
          <img *ngIf="shop.settings.companyLogoBase64" [src]="shop.settings.companyLogoBase64" alt="Logo" style="height: 44px; object-fit: contain;">
          <h3 class="fw-bold mb-0 text-uppercase">{{ shop.settings.companyName || 'TECH HUB SYSTEMS' }}</h3>
        </div>
        <div class="small">{{ shop.settings.tagline || 'Computers, Laptops, CCTV Surveillance, Inverters & Batteries' }}</div>
        <div class="small">{{ shop.settings.companyAddress }} &bull; Ph: {{ shop.getCompanyPhonesDisplay() }}</div>
        <div class="small fw-bold">GSTIN: {{ shop.settings.companyGstin || '32AABCT1234F1Z5' }} | UPI: {{ shop.settings.shopUpiId }}</div>
      </div>

      <div class="row mb-3 small">
        <div class="col-7">
          <strong>Billed To ({{ selectedBill.entityType || 'Customer' }}):</strong><br>
          <span class="fs-6 fw-bold">{{ selectedBill.customerName }}</span><br>
          <span *ngIf="selectedCustomer?.phone">Mobile: {{ selectedCustomer?.phone }}<br></span>
          <span *ngIf="selectedCustomer?.address">{{ selectedCustomer?.address }}, {{ selectedCustomer?.city }}<br></span>
          <span *ngIf="selectedCustomer?.gstin"><strong>Customer GSTIN: {{ selectedCustomer?.gstin }}</strong></span>
        </div>
        <div class="col-5 text-end">
          <div><strong>Invoice / Job No:</strong> {{ selectedBill.invoiceNo || selectedBill.serviceNo }}</div>
          <div><strong>Invoice Date:</strong> {{ selectedBill.purchaseDate || selectedBill.serviceDate }}</div>
          <div><strong>Payment Mode:</strong> {{ selectedBill.paymentMode || 'Cash / UPI' }}</div>
        </div>
      </div>

      <table class="table table-bordered mb-3">
        <thead class="table-light">
          <tr>
            <th>#</th><th>Description of Goods / Services</th><th>HSN / SAC</th><th class="text-center">Qty</th><th class="text-end">Taxable (₹)</th><th class="text-end">CGST ({{ selectedBill.gstPercent/2 }}%)</th><th class="text-end">SGST ({{ selectedBill.gstPercent/2 }}%)</th><th class="text-end">Total (₹)</th>
          </tr>
        </thead>
        <tbody>
          <ng-container *ngIf="billType === 'PURCHASE' && selectedBill.items && selectedBill.items.length > 0; else standardSingleRow">
            <tr *ngFor="let li of selectedBill.items; let idx = index">
              <td>{{ idx + 1 }}</td>
              <td>
                <strong>{{ li.productType }}</strong> - {{ li.productModel }}
                <div class="small text-muted" *ngIf="li.serialNo">Serial No: {{ li.serialNo }}</div>
                <div class="small text-muted">Unit Price: ₹{{ li.unitPrice | number:'1.2-2' }}</div>
              </td>
              <td>8471 / 8507</td>
              <td class="text-center">{{ li.quantity || 1 }}</td>
              <td class="text-end">{{ li.taxableAmount | number:'1.2-2' }}</td>
              <td class="text-end">{{ (li.gstAmount / 2) | number:'1.2-2' }}</td>
              <td class="text-end">{{ (li.gstAmount / 2) | number:'1.2-2' }}</td>
              <td class="text-end fw-bold">{{ li.totalAmount | number:'1.2-2' }}</td>
            </tr>
          </ng-container>
          <ng-template #standardSingleRow>
            <tr>
              <td>1</td>
              <td>
                <strong>{{ selectedBill.productType }}</strong> - {{ selectedBill.productModel || selectedBill.deviceModel }}
                <div class="small text-muted" *ngIf="selectedBill.serialNo">Serial No: {{ selectedBill.serialNo }}</div>
                <div class="small text-muted" *ngIf="selectedBill.issueDescription">Work: {{ selectedBill.issueDescription }}</div>
              </td>
              <td>{{ billType === 'PURCHASE' ? '8471 / 8507' : '998713' }}</td>
              <td class="text-center">{{ selectedBill.quantity || 1 }}</td>
              <td class="text-end">{{ selectedBill.taxableAmount | number:'1.2-2' }}</td>
              <td class="text-end">{{ (selectedBill.gstAmount / 2) | number:'1.2-2' }}</td>
              <td class="text-end">{{ (selectedBill.gstAmount / 2) | number:'1.2-2' }}</td>
              <td class="text-end fw-bold">{{ selectedBill.totalAmount | number:'1.2-2' }}</td>
            </tr>
          </ng-template>
        </tbody>
      </table>

      <div class="row align-items-center">
        <div class="col-4">
          <div class="border border-dark p-2 text-center d-inline-block rounded">
            <img [src]="currentQrImageUrl" alt="Scan & Pay QR" style="width: 115px; height: 115px;">
            <div class="fw-bold" style="font-size: 0.72rem;">Scan with GPay / PhonePe</div>
            <div class="text-muted" style="font-size: 0.68rem;">{{ shop.settings.shopUpiId }}</div>
          </div>
        </div>
        <div class="col-4 small">
          <strong>Terms & Warranty:</strong>
          <ul class="ps-3 mb-0">
            <li>Goods once sold will not be taken back.</li>
            <li>Manufacturer warranty applies on serial items.</li>
            <li>Subject to Kochi Jurisdiction.</li>
          </ul>
        </div>
        <div class="col-4">
          <table class="table table-sm table-bordered mb-0">
            <tr><th>Taxable Value</th><td class="text-end">₹{{ selectedBill.taxableAmount | number:'1.2-2' }}</td></tr>
            <tr><th>Total GST ({{ selectedBill.gstPercent }}%)</th><td class="text-end">₹{{ selectedBill.gstAmount | number:'1.2-2' }}</td></tr>
            <tr class="table-dark"><th>Grand Total</th><td class="text-end fw-bold">₹{{ selectedBill.totalAmount | number:'1.2-2' }}</td></tr>
            <tr><th>Amount Paid</th><td class="text-end text-success fw-bold">₹{{ selectedBill.paidAmount | number:'1.2-2' }}</td></tr>
            <tr><th>Balance To Get</th><td class="text-end text-danger fw-bold">₹{{ selectedBill.balanceAmount | number:'1.2-2' }}</td></tr>
          </table>
        </div>
      </div>

      <div class="row mt-4 pt-3 border-top border-dark small">
        <div class="col-6">Customer Signature</div>
        <div class="col-6 text-end fw-bold">For {{ (shop.settings.companyName || 'TECH HUB SYSTEMS').toUpperCase() }}<br><br>Authorized Signatory</div>
      </div>
    </div>

    <!-- Dedicated GPay / WhatsApp QR Popup -->
    <div class="modal-backdrop-custom no-print" *ngIf="showQrModal && selectedBill" (click)="showQrModal = false">
      <div class="card border-0 shadow-lg rounded-4 modal-card-animate text-center" style="max-width: 440px; width: 94%;" (click)="$event.stopPropagation()">
        <div class="p-3 text-white rounded-top-4 d-flex justify-content-between align-items-center theme-hero-banner">
          <h5 class="mb-0 fw-bold"><i class="bi bi-qr-code-scan me-2"></i>Send GPay / UPI QR Code</h5>
          <button class="btn-close btn-close-white" (click)="showQrModal = false"></button>
        </div>
        <div class="card-body p-4">
          <div class="fw-bold fs-5 text-dark mb-1">{{ selectedBill.customerName }}</div>
          <div class="small text-muted mb-3">Bill Ref: <b>{{ selectedBill.invoiceNo || selectedBill.serviceNo }}</b></div>
          <div class="p-3 bg-white border rounded-4 d-inline-block shadow-sm mb-3">
            <img [src]="currentQrImageUrl" alt="UPI Payment QR" style="width: 225px; height: 225px;">
          </div>
          <div class="fs-4 fw-bold text-primary mb-1">Amount: ₹{{ payableAmountForQr | number:'1.2-2' }}</div>
          <div class="small text-muted mb-3">UPI ID: <b>{{ shop.settings.shopUpiId }}</b></div>
          <div class="d-grid gap-2">
            <a [href]="currentUpiLink" class="btn btn-gpay py-2"><i class="bi bi-google me-1"></i> Open GPay / UPI Payment App</a>
            <button class="btn btn-whatsapp py-2" (click)="sendQrOnlyOnWhatsApp()"><i class="bi bi-whatsapp me-1"></i> Send QR Code Link on WhatsApp</button>
          </div>
        </div>
      </div>
    </div>
  </div>
  `
})
export class Page10PrintReceiptComponent implements OnInit {
  billType = 'PURCHASE'; purchases: any[] = []; services: any[] = []; customers: any[] = []; selectedBill: any = null;
  showQrModal = false;

  constructor(public shop: ShopService) {}
  ngOnInit() {
    this.shop.getPurchases().subscribe((res: any[]) => this.purchases = res);
    this.shop.getServices().subscribe((res: any[]) => this.services = res);
    this.shop.getCustomers().subscribe((res: any[]) => this.customers = res);
  }
  get selectedCustomer() { return this.selectedBill ? this.customers.find(c => c.id === this.selectedBill.customerId) : null; }
  get payableAmountForQr(): number {
    if (!this.selectedBill) return 0;
    return this.selectedBill.balanceAmount > 0 ? this.selectedBill.balanceAmount : this.selectedBill.totalAmount;
  }
  get currentUpiLink(): string {
    const ref = this.selectedBill?.invoiceNo || this.selectedBill?.serviceNo || 'BILL';
    return this.shop.buildUpiPaymentLink(this.payableAmountForQr, ref);
  }
  get currentQrImageUrl(): string {
    return this.shop.buildQrImageUrl(this.currentUpiLink);
  }
  openQrModal() { this.showQrModal = true; }
  printNow() { window.print(); }
  shareBillOnWhatsApp() {
    if (!this.selectedBill) return;
    const b = this.selectedBill;
    const refNo = b.invoiceNo || b.serviceNo;
    const dateVal = b.purchaseDate || b.serviceDate;
    const itemDesc = b.productModel || b.deviceModel;
    const msg = `*TECH HUB SYSTEMS - GST TAX RECEIPT*
Ref No: ${refNo}
Date: ${dateVal}
Customer: ${b.customerName}
Item/Device: ${b.productType} - ${itemDesc}
Taxable Value: ₹${b.taxableAmount}
GST (${b.gstPercent}%): ₹${b.gstAmount}
*Grand Total: ₹${b.totalAmount}*
Amount Paid: ₹${b.paidAmount}
*Balance Due: ₹${b.balanceAmount}*

*Pay via GPay / UPI ID:* ${this.shop.settings.shopUpiId}
*Scan QR Code to Pay:* ${this.currentQrImageUrl}`;
    this.shop.sendWhatsAppMsg(this.selectedCustomer?.phone || '', msg);
  }
  sendQrOnlyOnWhatsApp() {
    if (!this.selectedBill) return;
    const refNo = this.selectedBill.invoiceNo || this.selectedBill.serviceNo;
    const msg = `*TECH HUB SYSTEMS - GPAY / UPI QR PAYMENT*
Bill Ref: ${refNo}
Customer: ${this.selectedBill.customerName}
Payable Amount: *₹${this.payableAmountForQr.toFixed(2)}*
UPI ID: *${this.shop.settings.shopUpiId}*

Scan QR Code with GPay / PhonePe / Paytm:
${this.currentQrImageUrl}`;
    this.shop.sendWhatsAppMsg(this.selectedCustomer?.phone || '', msg);
  }
}
