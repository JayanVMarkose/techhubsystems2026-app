import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ShopService } from '../services/shop.service';
import { PaginationComponent } from './pagination.component';

@Component({
  selector: 'app-profit-loss',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent],
  template: `
  <div class="container py-4">
    <div class="page-header-bar">
      <div>
        <h4 class="page-title"><i class="bi bi-graph-up-arrow text-success me-2"></i>Profit & Loss & Complete Transaction Ledger</h4>
        <small class="text-muted">All-in-one Stock Valuation, Product Sales Profit & Service Earnings</small>
      </div>
      <div class="d-flex flex-wrap gap-2 align-items-center">
        <div class="btn-group btn-group-sm">
          <button class="btn" [class.btn-primary]="filterType==='ALL'" [class.btn-outline-primary]="filterType!=='ALL'" (click)="setFilterType('ALL')">All Time</button>
          <button class="btn" [class.btn-primary]="filterType==='MONTH'" [class.btn-outline-primary]="filterType!=='MONTH'" (click)="setFilterType('MONTH')">Monthly</button>
          <button class="btn" [class.btn-primary]="filterType==='YEAR'" [class.btn-outline-primary]="filterType!=='YEAR'" (click)="setFilterType('YEAR')">Yearly</button>
        </div>
        <input *ngIf="filterType==='MONTH'" type="month" class="form-control form-control-sm w-auto" [(ngModel)]="selectedMonth" (change)="loadReport()">
        <select *ngIf="filterType==='YEAR'" class="form-select form-select-sm w-auto" [(ngModel)]="selectedYear" (change)="loadReport()">
          <option value="2024">2024</option><option value="2025">2025</option><option value="2026">2026</option><option value="2027">2027</option>
        </select>
        <button class="btn btn-sm btn-dark" onclick="window.print()"><i class="bi bi-printer me-1"></i>Print Report</button>
      </div>
    </div>

    <div class="row g-3 mb-4" *ngIf="report">
      <div class="col-md-3">
        <div class="card-pro p-3 border-start border-4 border-primary h-100">
          <small class="text-muted fw-bold text-uppercase">Current Stock Value</small>
          <h4 class="fw-bold text-primary mt-1 mb-0">₹{{ report.summary.currentStockCostValue | number:'1.2-2' }}</h4>
          <small class="text-muted">Retail Value: ₹{{ report.summary.currentStockRetailValue | number:'1.2-2' }}</small>
        </div>
      </div>
      <div class="col-md-3">
        <div class="card-pro p-3 border-start border-4 border-info h-100">
          <small class="text-muted fw-bold text-uppercase">Product Sales Profit</small>
          <h4 class="fw-bold text-info-emphasis mt-1 mb-0">₹{{ report.summary.productGrossProfit | number:'1.2-2' }}</h4>
          <small class="text-muted">Sales: ₹{{ report.summary.totalProductSalesTaxable | number }} | Cost: ₹{{ report.summary.totalSoldCost | number }}</small>
        </div>
      </div>
      <div class="col-md-3">
        <div class="card-pro p-3 border-start border-4 border-warning h-100">
          <small class="text-muted fw-bold text-uppercase">Service Net Revenue</small>
          <h4 class="fw-bold text-warning-emphasis mt-1 mb-0">₹{{ report.summary.totalServiceTaxable | number:'1.2-2' }}</h4>
          <small class="text-muted">Labor: ₹{{ report.summary.totalServiceLabor | number }} | Parts: ₹{{ report.summary.totalServicePartsCost | number }}</small>
        </div>
      </div>
      <div class="col-md-3">
        <div class="card-pro p-3 border-start border-4 border-success bg-success-subtle h-100">
          <small class="text-success-emphasis fw-bold text-uppercase">Total Net Gross Profit</small>
          <h3 class="fw-bold text-success mt-1 mb-0">₹{{ report.summary.grossProfit | number:'1.2-2' }}</h3>
          <small class="text-success-emphasis">Total Billed (Incl. GST): ₹{{ report.summary.totalRevenueWithGst | number:'1.2-2' }}</small>
        </div>
      </div>
    </div>

    <div class="card-pro overflow-hidden mb-4" *ngIf="report">
      <div class="p-3 bg-white border-bottom d-flex justify-content-between align-items-center">
        <h6 class="fw-bold mb-0"><i class="bi bi-cart-check text-danger me-2"></i>Product Purchases & Margin Breakdown ({{ report.purchases.length }})</h6>
        <span class="badge bg-primary-subtle text-primary">Total Sales (Taxable): ₹{{ report.summary.totalProductSalesTaxable | number:'1.2-2' }}</span>
      </div>
      <div class="table-responsive">
        <table class="table table-pro table-sm table-hover mb-0">
          <thead>
            <tr><th>Invoice</th><th>Date</th><th>Customer / Firm</th><th>Product</th><th>Qty</th><th>Sale (Taxable)</th><th>GST</th><th>Grand Total</th><th>Paid</th><th>Balance</th></tr>
          </thead>
          <tbody>
            <tr *ngFor="let p of pagedPurchases">
              <td class="fw-bold text-primary">{{ p.invoiceNo }}</td>
              <td>{{ p.purchaseDate }}</td>
              <td>{{ p.customerName }}</td>
              <td>{{ p.productType }} - {{ p.productModel }}</td>
              <td>{{ p.quantity }}</td>
              <td>₹{{ p.taxableAmount | number }}</td>
              <td>₹{{ p.gstAmount | number }}</td>
              <td class="fw-bold">₹{{ p.totalAmount | number }}</td>
              <td class="text-success">₹{{ p.paidAmount | number }}</td>
              <td class="text-danger fw-bold">₹{{ p.balanceAmount | number }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <app-pagination [totalItems]="report.purchases.length" [pageSize]="pSize" [currentPage]="pPage"
                      (pageChange)="pPage = $event" (pageSizeChange)="pSize = $event"></app-pagination>
    </div>

    <div class="card-pro overflow-hidden mb-4" *ngIf="report">
      <div class="p-3 bg-white border-bottom d-flex justify-content-between align-items-center">
        <h6 class="fw-bold mb-0"><i class="bi bi-wrench-adjustable text-info me-2"></i>Service & Repair Transactions ({{ report.services.length }})</h6>
        <span class="badge bg-warning-subtle text-dark">Total Service (Taxable): ₹{{ report.summary.totalServiceTaxable | number:'1.2-2' }}</span>
      </div>
      <div class="table-responsive">
        <table class="table table-pro table-sm table-hover mb-0">
          <thead>
            <tr><th>Job No</th><th>Date</th><th>Customer / Firm</th><th>Device & Work</th><th>Service</th><th>Parts</th><th>Taxable</th><th>Total</th><th>Balance</th></tr>
          </thead>
          <tbody>
            <tr *ngFor="let s of pagedServices">
              <td class="fw-bold text-primary">{{ s.serviceNo }}</td>
              <td>{{ s.serviceDate }}</td>
              <td>{{ s.customerName }}</td>
              <td><b>{{ s.deviceModel }}</b> - {{ s.issueDescription }}</td>
              <td>₹{{ s.serviceCharge | number }}</td>
              <td>₹{{ s.partsCharge | number }}</td>
              <td>₹{{ s.taxableAmount | number }}</td>
              <td class="fw-bold">₹{{ s.totalAmount | number }}</td>
              <td class="text-danger fw-bold">₹{{ s.balanceAmount | number }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <app-pagination [totalItems]="report.services.length" [pageSize]="sSize" [currentPage]="sPage"
                      (pageChange)="sPage = $event" (pageSizeChange)="sSize = $event"></app-pagination>
    </div>

    <div class="card-pro overflow-hidden" *ngIf="report">
      <div class="p-3 bg-white border-bottom d-flex justify-content-between align-items-center">
        <h6 class="fw-bold mb-0"><i class="bi bi-boxes text-primary me-2"></i>Stock Inventory Valuation ({{ report.stocks.length }})</h6>
        <span class="badge bg-success-subtle text-success">Stock Asset Value: ₹{{ report.summary.currentStockCostValue | number:'1.2-2' }}</span>
      </div>
      <div class="table-responsive">
        <table class="table table-pro table-sm table-hover mb-0">
          <thead>
            <tr><th>Category</th><th>Brand & Model</th><th>Serial No</th><th>Qty</th><th>Unit Cost</th><th>Unit Selling</th><th>Total Cost Value</th><th>Total Retail Value</th></tr>
          </thead>
          <tbody>
            <tr *ngFor="let st of pagedStocks">
              <td>{{ st.productType }}</td>
              <td class="fw-semibold">{{ st.brand }} {{ st.model }}</td>
              <td>{{ st.serialNo }}</td>
              <td>{{ st.quantity }}</td>
              <td>₹{{ st.purchaseCost | number }}</td>
              <td>₹{{ st.sellingPrice | number }}</td>
              <td class="fw-bold">₹{{ (st.purchaseCost * st.quantity) | number }}</td>
              <td class="text-success fw-bold">₹{{ (st.sellingPrice * st.quantity) | number }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <app-pagination [totalItems]="report.stocks.length" [pageSize]="stSize" [currentPage]="stPage"
                      (pageChange)="stPage = $event" (pageSizeChange)="stSize = $event"></app-pagination>
    </div>
  </div>
  `
})
export class ProfitLossComponent implements OnInit {
  report: any = null;
  filterType = 'ALL';
  selectedMonth = new Date().toISOString().slice(0, 7);
  selectedYear = new Date().getFullYear().toString();
  pPage = 1; pSize = 5; sPage = 1; sSize = 5; stPage = 1; stSize = 5;

  constructor(private shop: ShopService) {}
  ngOnInit() { this.loadReport(); }
  setFilterType(type: string) { this.filterType = type; this.loadReport(); }
  loadReport() {
    let period = '';
    if (this.filterType === 'MONTH') period = this.selectedMonth;
    else if (this.filterType === 'YEAR') period = this.selectedYear;
    this.shop.getProfitLoss(period).subscribe((res: any) => { this.report = res; this.pPage = 1; this.sPage = 1; this.stPage = 1; });
  }
  get pagedPurchases() { return this.report ? this.report.purchases.slice((this.pPage - 1) * this.pSize, this.pPage * this.pSize) : []; }
  get pagedServices() { return this.report ? this.report.services.slice((this.sPage - 1) * this.sSize, this.sPage * this.sSize) : []; }
  get pagedStocks() { return this.report ? this.report.stocks.slice((this.stPage - 1) * this.stSize, this.stPage * this.stSize) : []; }
}
