import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ShopService } from '../services/shop.service';
import { PaginationComponent } from './pagination.component';
import { AttachmentManagerComponent, PaymentHistoryModalComponent } from './shared-widgets.component';

@Component({
  selector: 'app-product-master',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent, AttachmentManagerComponent, PaymentHistoryModalComponent],
  template: `
  <div class="container py-4">
    <div *ngIf="!shop.isAdmin" class="alert alert-danger">
      <i class="bi bi-exclamation-triangle-fill me-2"></i> Access Denied! Only Admin login can access Product Type Master & Theme Settings.
    </div>
    <div *ngIf="shop.isAdmin">
      <div class="page-header-bar">
        <h4 class="page-title"><i class="bi bi-shield-lock text-primary me-2"></i>Admin Master & Theme Settings</h4>
        <span class="badge bg-primary text-white">Admin Exclusive Control</span>
      </div>

      <!-- Admin Company Static Details, Logo, Theme & UPI QR Settings Card -->
      <div class="card-pro p-4 mb-4">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h6 class="fw-bold text-primary mb-0"><i class="bi bi-building-gear me-1"></i>Company Static Profile, Logo, UPI &amp; Light Theme Settings</h6>
          <button class="btn btn-primary btn-sm px-4 fw-bold" (click)="saveSettings()"><i class="bi bi-check2-circle me-1"></i>Save Company &amp; App Settings</button>
        </div>
        <div class="row g-3 align-items-end">
          <div class="col-md-4">
            <label class="form-label fw-bold small">Company Name *</label>
            <input class="form-control" [(ngModel)]="themeSettings.companyName" placeholder="Tech Hub Systems">
          </div>
          <div class="col-md-4">
            <label class="form-label fw-bold small">Company Tagline</label>
            <input class="form-control" [(ngModel)]="themeSettings.tagline" placeholder="Enterprise IT Sales, CCTV, Inverter & Repair">
          </div>
          <div class="col-md-4">
            <label class="form-label fw-bold small"><i class="bi bi-palette-fill text-primary me-1"></i>Light Application Theme</label>
            <select class="form-select" [(ngModel)]="themeSettings.activeTheme" (change)="previewTheme()">
              <option *ngFor="let t of shop.availableThemes" [value]="t.id">{{ t.label }}</option>
            </select>
          </div>

          <div class="col-md-6">
            <label class="form-label fw-bold small">Company Full Address</label>
            <input class="form-control" [(ngModel)]="themeSettings.companyAddress" placeholder="MG Road, Kochi, Kerala - 682016">
          </div>
          <div class="col-md-3">
            <label class="form-label fw-bold small">Primary Phone Number</label>
            <input class="form-control" [(ngModel)]="themeSettings.companyPhone1" placeholder="9847000001">
          </div>
          <div class="col-md-3">
            <label class="form-label fw-bold small">Secondary Phone / Landline</label>
            <input class="form-control" [(ngModel)]="themeSettings.companyPhone2" placeholder="0484-2350001">
          </div>

          <div class="col-md-3">
            <label class="form-label fw-bold small">Company Email</label>
            <input class="form-control" [(ngModel)]="themeSettings.companyEmail" placeholder="info@techhubsystems.in">
          </div>
          <div class="col-md-3">
            <label class="form-label fw-bold small">Company GSTIN</label>
            <input class="form-control text-uppercase" [(ngModel)]="themeSettings.companyGstin" placeholder="32AABCT1234F1Z5">
          </div>
          <div class="col-md-3">
            <label class="form-label fw-bold small"><i class="bi bi-qr-code text-primary me-1"></i>Shop GPay / UPI ID</label>
            <input class="form-control" [(ngModel)]="themeSettings.shopUpiId" placeholder="yourshop@okaxis">
          </div>
          <div class="col-md-3">
            <label class="form-label fw-bold small">Shop UPI Display Name</label>
            <input class="form-control" [(ngModel)]="themeSettings.shopUpiName" placeholder="Tech Hub Systems">
          </div>

          <div class="col-md-12">
            <div class="p-3 rounded-3 border bg-light d-flex flex-wrap align-items-center justify-content-between gap-3">
              <div class="d-flex align-items-center gap-3">
                <div class="border rounded-3 bg-white d-flex align-items-center justify-content-center overflow-hidden" style="width: 68px; height: 68px;">
                  <img *ngIf="themeSettings.companyLogoBase64" [src]="themeSettings.companyLogoBase64" alt="Company Logo" style="max-width:100%; max-height:100%; object-fit:contain;">
                  <i *ngIf="!themeSettings.companyLogoBase64" class="bi bi-building fs-2 text-muted"></i>
                </div>
                <div>
                  <div class="fw-bold small text-dark">Company Brand Logo (Navbar, Invoices &amp; Promo Cards)</div>
                  <div class="small text-muted">Upload PNG, JPG, or SVG logo from your computer.</div>
                </div>
              </div>
              <div class="d-flex gap-2">
                <label class="btn btn-sm btn-outline-primary mb-0 fw-semibold">
                  <i class="bi bi-upload me-1"></i>{{ themeSettings.companyLogoBase64 ? 'Change / Edit Logo' : 'Upload Logo' }}
                  <input type="file" accept="image/*" hidden (change)="onLogoSelected($event)">
                </label>
                <button *ngIf="themeSettings.companyLogoBase64" type="button" class="btn btn-sm btn-outline-danger" (click)="themeSettings.companyLogoBase64 = ''">
                  <i class="bi bi-trash me-1"></i>Remove Logo
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="row g-4">
        <div class="col-md-5">
          <div class="card-pro p-4">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <h6 class="fw-bold mb-0">{{ editId ? 'Edit Product Category' : 'Add New Product Category' }}</h6>
              <button *ngIf="editId" class="btn btn-sm btn-outline-secondary" (click)="cancelEdit()">Cancel Edit</button>
            </div>
            <div class="mb-2">
              <label class="form-label small fw-semibold">Product Type Name *</label>
              <input class="form-control" [(ngModel)]="model.name" placeholder="e.g., Printer, Networking, UPS">
            </div>
            <div class="mb-2">
              <label class="form-label small fw-semibold">Bootstrap Icon Class</label>
              <input class="form-control" [(ngModel)]="model.icon" placeholder="e.g., bi-printer, bi-router">
            </div>
            <div class="mb-2">
              <label class="form-label small fw-semibold">Default GST % *</label>
              <input type="number" class="form-control" [(ngModel)]="model.defaultGstPercent">
            </div>
            <div class="mb-2">
              <label class="form-label small fw-semibold">Dynamic Spec Fields (Comma Separated)</label>
              <input class="form-control" [(ngModel)]="model.fieldsSchema" placeholder="Brand,Model,PrintType,PPM,SerialNo">
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold">Description</label>
              <input class="form-control" [(ngModel)]="model.description" placeholder="Short category summary">
            </div>
            <div class="mb-3">
              <app-attachment-manager label="Category Brochure / Sample Image" [(attachmentsJson)]="model.attachmentsJson"></app-attachment-manager>
            </div>
            <div class="d-flex gap-2">
              <button class="btn flex-grow-1 fw-bold" [ngClass]="editId ? 'btn-warning' : 'btn-primary'" (click)="save()">
                <i class="bi me-1" [ngClass]="editId ? 'bi-pencil-square' : 'bi-save'"></i>
                {{ editId ? 'Update Product Type' : 'Save Product Type' }}
              </button>
              <button class="btn btn-outline-secondary" (click)="resetForm()">Clear</button>
            </div>
          </div>
        </div>
        <div class="col-md-7">
          <div class="card-pro overflow-hidden">
            <div class="p-3 border-bottom bg-white fw-bold">Configured Product Categories</div>
            <div class="table-responsive">
              <table class="table table-pro table-hover mb-0">
                <thead>
                  <tr><th>Category</th><th>Default GST</th><th>Custom Fields Schema</th><th class="text-end">Actions</th></tr>
                </thead>
                <tbody>
                  <tr *ngFor="let item of pagedList">
                    <td><i class="bi {{ item.icon }} me-2 text-primary"></i><b>{{ item.name }}</b></td>
                    <td><span class="badge bg-info-subtle text-dark">{{ item.defaultGstPercent }}%</span></td>
                    <td class="small text-muted">{{ item.fieldsSchema }}</td>
                    <td class="text-end text-nowrap">
                      <button class="btn btn-sm btn-outline-primary me-1" (click)="startEdit(item)" title="Edit"><i class="bi bi-pencil"></i></button>
                      <button class="btn btn-sm btn-outline-danger" (click)="remove(item)" title="Delete"><i class="bi bi-trash"></i></button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <app-pagination [totalItems]="list.length" [pageSize]="pageSize" [currentPage]="page"
                            (pageChange)="page = $event" (pageSizeChange)="pageSize = $event"></app-pagination>
          </div>
        </div>
      </div>
    </div>
  </div>
  `
})
export class Page1ProductTypesComponent implements OnInit {
  list: any[] = [];
  page = 1; pageSize = 5;
  editId: number | null = null;
  model: any = this.emptyModel();
  themeSettings: any = { activeTheme: 'sky-blue', shopUpiId: '', shopUpiName: '' };

  constructor(public shop: ShopService) {}
  ngOnInit() {
    this.load();
    this.themeSettings = { ...this.shop.settings };
  }
  previewTheme() {
    this.shop.applyThemeClass(this.themeSettings.activeTheme);
  }
  onLogoSelected(event: any) {
    const file: File = event.target?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { this.themeSettings.companyLogoBase64 = reader.result as string; };
    reader.readAsDataURL(file);
    event.target.value = '';
  }
  saveSettings() {
    this.shop.saveAppSettings(this.themeSettings).subscribe(() => {
      this.shop.showAlert('success', 'Company & App Settings Saved', 'Company profile, logo, theme, and UPI QR settings updated.');
    });
  }
  emptyModel() { return { name: '', icon: 'bi-cpu', defaultGstPercent: 18, fieldsSchema: 'Brand,Model,Specs,SerialNo', description: '', attachmentsJson: '[]' }; }
  load() { this.shop.getProductTypes().subscribe((res: any[]) => this.list = res); }
  get pagedList() { const start = (this.page - 1) * this.pageSize; return this.list.slice(start, start + this.pageSize); }
  startEdit(item: any) { this.editId = item.id; this.model = { ...item }; }
  cancelEdit() { this.editId = null; this.resetForm(); }
  resetForm() { this.editId = null; this.model = this.emptyModel(); }
  save() {
    if (!this.model.name) { this.shop.showAlert('error', 'Validation Error', 'Product type name is required.'); return; }
    if (this.editId) {
      this.shop.updateProductType(this.editId, this.model).subscribe(() => {
        this.shop.showAlert('success', 'Category Updated', `${this.model.name} updated & page cleared.`);
        this.resetForm(); this.load();
      });
    } else {
      this.shop.addProductType(this.model).subscribe(() => {
        this.shop.showAlert('success', 'Category Added', `${this.model.name} saved & page cleared.`);
        this.resetForm(); this.load();
      });
    }
  }
  remove(item: any) {
    this.shop.openConfirm('Delete Product Category', `Are you sure you want to remove "${item.name}"?`, () => {
      this.shop.deleteProductType(item.id).subscribe(() => {
        this.shop.showAlert('success', 'Category Deleted', `${item.name} has been removed.`);
        this.load();
      });
    });
  }
}

@Component({
  selector: 'app-add-stock',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent, AttachmentManagerComponent, PaymentHistoryModalComponent],
  template: `
  <div class="container py-4">
    <div class="page-header-bar">
      <h4 class="page-title"><i class="bi bi-plus-circle text-primary me-2"></i>{{ editStockId ? 'Edit Stock Details' : 'Add Stock Details' }}</h4>
      <button *ngIf="editStockId" class="btn btn-sm btn-outline-secondary" (click)="resetForm()">Cancel Edit Mode</button>
    </div>

    <div class="ai-banner-box p-3 mb-4" style="max-width: 920px;">
      <div class="d-flex justify-content-between align-items-center mb-2">
        <span class="fw-bold text-primary small"><i class="bi bi-stars me-1"></i>AI Smart Stock Quick-Fill (Paste supplier description to auto-fill)</span>
        <span class="badge bg-primary-subtle text-primary">AI Auto-Extract</span>
      </div>
      <div class="input-group">
        <input class="form-control" [(ngModel)]="aiStockPrompt" (keyup.enter)="applyAiStockFill()"
               placeholder="e.g., Dell Latitude 5440 Laptop i7-1355U 16GB RAM 512GB NVMe 5 units cost 52000 sell 61500">
        <button class="btn btn-ai-glow px-3" (click)="applyAiStockFill()"><i class="bi bi-magic me-1"></i>AI Fill Form</button>
      </div>
    </div>

    <div class="card-pro p-4 mb-4" style="max-width: 920px;">
      <div class="row g-3">
        <div class="col-md-6">
          <label class="form-label fw-bold small">Select Product Type *</label>
          <select class="form-select" [(ngModel)]="stock.productType" (change)="onTypeChange()">
            <option value="">-- Choose Product Type --</option>
            <option *ngFor="let pt of productTypes" [value]="pt.name">{{ pt.name }}</option>
          </select>
        </div>
        <div class="col-md-6">
          <label class="form-label fw-bold small">Stock Entry Date *</label>
          <input type="date" class="form-control" [(ngModel)]="stock.addedDate">
        </div>

        <ng-container *ngIf="stock.productType">
          <div class="col-md-6">
            <label class="form-label small fw-semibold">Brand / Manufacturer *</label>
            <input class="form-control" [(ngModel)]="stock.brand" placeholder="e.g., Dell, HP, Hikvision, Luminous, Exide">
          </div>
          <div class="col-md-6">
            <label class="form-label small fw-semibold">Model Name / Number *</label>
            <input class="form-control" [(ngModel)]="stock.model" placeholder="e.g., Latitude 5440 / Zelio 1100">
          </div>

          <div class="col-12 bg-light p-3 rounded-3 border">
            <div class="small fw-bold text-primary mb-2">Specific Technical Details for {{ stock.productType }}</div>
            <div class="row g-2">
              <div class="col-md-4" *ngFor="let field of dynamicFields">
                <label class="form-label small mb-1">{{ field }}</label>
                <input class="form-control form-control-sm" [(ngModel)]="specValues[field]" [placeholder]="'Enter ' + field">
              </div>
            </div>
          </div>

          <div class="col-md-4">
            <label class="form-label small fw-semibold">Serial / Batch No *</label>
            <input class="form-control" [(ngModel)]="stock.serialNo" placeholder="SN-XXXX">
          </div>
          <div class="col-md-4">
            <label class="form-label small fw-semibold">Purchase Cost (₹) *</label>
            <input type="number" class="form-control" [(ngModel)]="stock.purchaseCost" (input)="recalcVendorBal()">
          </div>
          <div class="col-md-4">
            <label class="form-label small fw-semibold d-flex justify-content-between">
              <span>Selling Price (₹) *</span>
              <a *ngIf="stock.purchaseCost > 0" href="javascript:void(0)" class="text-decoration-none text-primary" (click)="aiSuggestPrice()">
                <i class="bi bi-stars"></i> AI Price (+18%)
              </a>
            </label>
            <input type="number" class="form-control" [(ngModel)]="stock.sellingPrice">
          </div>
          <div class="col-md-6">
            <label class="form-label small fw-semibold">GST %</label>
            <input type="number" class="form-control" [(ngModel)]="stock.gstPercent">
          </div>
          <div class="col-md-6">
            <label class="form-label small fw-semibold">Quantity (Units) *</label>
            <input type="number" class="form-control" [(ngModel)]="stock.quantity" (input)="recalcVendorBal()">
          </div>

          <!-- Vendor Details (New Section) -->
          <div class="col-12 mt-2 border-top pt-2">
            <div class="fw-bold text-primary small mb-2"><i class="bi bi-truck me-1"></i>Link to Supplier / Vendor</div>
            <div class="row g-2">
              <div class="col-md-4">
                <label class="form-label small fw-semibold">Select Vendor (Optional)</label>
                <select class="form-select form-select-sm" [(ngModel)]="stock.vendorId" (change)="onVendorChange()">
                  <option [ngValue]="0">-- No Vendor Linked --</option>
                  <option *ngFor="let v of vendors" [ngValue]="v.id">{{ v.vendorName }}</option>
                </select>
              </div>
              <div class="col-md-4">
                <label class="form-label small fw-semibold">Amount Paid to Vendor (₹)</label>
                <input type="number" class="form-control form-control-sm" [(ngModel)]="stock.paidToVendor" (input)="recalcVendorBal()" [disabled]="!stock.vendorId">
              </div>
              <div class="col-md-4">
                <label class="form-label small fw-semibold">Balance to Give (₹)</label>
                <input type="number" class="form-control form-control-sm bg-light fw-bold" [ngClass]="stock.vendorBalanceAmount > 0 ? 'text-danger' : ''" [value]="stock.vendorBalanceAmount" readonly>
              </div>
            </div>
          </div>

          <div class="col-12 mt-2">
            <app-attachment-manager label="Stock Invoice / Product Photos / Warranty Docs" [(attachmentsJson)]="stock.attachmentsJson"></app-attachment-manager>
          </div>

          <div class="col-12 mt-3 d-flex gap-2">
            <button class="btn px-4 fw-bold" [ngClass]="editStockId ? 'btn-warning' : 'btn-primary'" (click)="saveStock()">
              <i class="bi me-1" [ngClass]="editStockId ? 'bi-pencil-square' : 'bi-save'"></i>
              {{ editStockId ? 'Update Stock Entry' : 'Save Stock' }}
            </button>
            <button class="btn btn-outline-secondary" (click)="resetForm()">Clear Form</button>
          </div>
        </ng-container>
      </div>
    </div>

    <div class="card-pro overflow-hidden">
      <div class="p-3 border-bottom fw-bold">Current Stock Entries</div>
      <div class="table-responsive">
        <table class="table table-pro table-hover mb-0">
          <thead>
            <tr><th>Category</th><th>Brand & Model</th><th>Serial No</th><th>Cost</th><th>Price</th><th>Qty</th><th class="text-end">Actions</th></tr>
          </thead>
          <tbody>
            <tr *ngFor="let s of pagedStocks">
              <td><span class="badge bg-primary-subtle text-primary">{{ s.productType }}</span></td>
              <td class="fw-semibold">{{ s.brand }} {{ s.model }}</td>
              <td>{{ s.serialNo }}</td>
              <td>₹{{ s.purchaseCost | number }}</td>
              <td class="fw-bold">₹{{ s.sellingPrice | number }}</td>
              <td>{{ s.quantity }}</td>
              <td class="text-end text-nowrap">
                <button class="btn btn-sm btn-outline-success me-1" (click)="openStockPaymentHistory(s)" title="Vendor Payment History">
                  <i class="bi bi-cash-stack"></i> Payments
                </button>
                <button class="btn btn-sm btn-outline-info me-1" (click)="openHistoryPopup(s)" title="Stock Purchase History">
                  <i class="bi bi-receipt"></i> Sales
                </button>
                <button class="btn btn-sm btn-outline-primary me-1" (click)="startEdit(s)" title="Edit Stock"><i class="bi bi-pencil"></i></button>
                <button class="btn btn-sm btn-outline-danger" (click)="deleteStock(s)" title="Delete Stock"><i class="bi bi-trash"></i></button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <app-pagination [totalItems]="recentStocks.length" [pageSize]="pageSize" [currentPage]="page"
                      (pageChange)="page = $event" (pageSizeChange)="pageSize = $event"></app-pagination>
    </div>

    <div class="modal-backdrop-custom" *ngIf="historyStock" (click)="historyStock = null">
      <div class="card border-0 shadow-lg rounded-4 modal-card-animate" style="max-width: 780px; width: 95%;" (click)="$event.stopPropagation()">
        <div class="p-3 text-white rounded-top-4 d-flex justify-content-between align-items-center theme-hero-banner">
          <div>
            <h5 class="mb-0 fw-bold"><i class="bi bi-receipt-cutoff me-2"></i>Stock Purchase History</h5>
            <small class="opacity-90">{{ historyStock.brand }} {{ historyStock.model }} (SN: {{ historyStock.serialNo }})</small>
          </div>
          <button class="btn-close btn-close-white" (click)="historyStock = null"></button>
        </div>
        <div class="card-body p-4">
          <div class="row g-2 mb-3">
            <div class="col-md-4"><div class="p-2 bg-light rounded border text-center"><small class="text-muted d-block">Total Invoices</small><b class="fs-5 text-primary">{{ stockPurchases.length }}</b></div></div>
            <div class="col-md-4"><div class="p-2 bg-light rounded border text-center"><small class="text-muted d-block">Total Units Sold</small><b class="fs-5 text-dark">{{ totalUnitsSold }} Units</b></div></div>
            <div class="col-md-4"><div class="p-2 bg-light rounded border text-center"><small class="text-muted d-block">Total Sales Value</small><b class="fs-5 text-success">₹{{ totalSalesValue | number:'1.2-2' }}</b></div></div>
          </div>

          <div *ngIf="stockPurchases.length === 0" class="alert alert-info mb-0 text-center">
            No customer purchases have been recorded for this stock item yet.
          </div>

          <div class="table-responsive" *ngIf="stockPurchases.length > 0">
            <table class="table table-pro table-sm table-hover mb-0">
              <thead>
                <tr><th>Invoice No</th><th>Date</th><th>Customer / Firm</th><th>Qty</th><th>Unit Price</th><th>Total</th><th>Balance Due</th></tr>
              </thead>
              <tbody>
                <tr *ngFor="let sp of stockPurchases">
                  <td class="fw-bold text-primary">{{ sp.invoiceNo }}</td>
                  <td>{{ sp.purchaseDate }}</td>
                  <td>{{ sp.customerName }}</td>
                  <td>{{ sp.quantity }}</td>
                  <td>₹{{ sp.unitPrice | number }}</td>
                  <td class="fw-bold">₹{{ sp.totalAmount | number }}</td>
                  <td class="fw-bold" [ngClass]="sp.balanceAmount > 0 ? 'text-danger' : 'text-success'">₹{{ sp.balanceAmount | number }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div class="card-footer bg-white border-0 p-3 text-end">
          <button class="btn btn-secondary px-4" (click)="historyStock = null">Close</button>
        </div>
      </div>
    </div>

    <app-payment-history-modal
      [visible]="!!payModalStock"
      parentType="Stock"
      [parentId]="payModalStock?.id || 0"
      [referenceNo]="payModalStock ? (payModalStock.brand + ' ' + payModalStock.model) : ''"
      [totalAmount]="payModalStock ? (payModalStock.purchaseCost * payModalStock.quantity) : 0"
      [balanceAmount]="payModalStock?.vendorBalanceAmount || 0"
      (close)="payModalStock = null"
      (updated)="loadStocks()">
    </app-payment-history-modal>
  </div>
  `
})
export class Page2AddStockComponent implements OnInit {
  productTypes: any[] = []; recentStocks: any[] = []; vendors: any[] = [];
  page = 1; pageSize = 5;
  dynamicFields: string[] = []; specValues: { [key: string]: string } = {};
  editStockId: number | null = null;
  historyStock: any = null; stockPurchases: any[] = []; payModalStock: any = null;
  openStockPaymentHistory(s: any) { this.payModalStock = s; }
  aiStockPrompt = '';

  stock: any = this.emptyStock();

  constructor(private shop: ShopService) {}
  ngOnInit() {
    this.shop.getProductTypes().subscribe((res: any[]) => this.productTypes = res);
    this.shop.getVendors().subscribe((res: any[]) => this.vendors = res);
    this.loadStocks(); this.shop.getVendors().subscribe((res: any[]) => this.vendors = res);
  }
  onVendorChange() {
    const v = this.vendors.find(x => x.id === Number(this.stock.vendorId));
    if (v) this.stock.vendorName = v.vendorName;
    else { this.stock.vendorName = ''; this.stock.paidToVendor = 0; }
    this.recalcVendorBal();
  }
  recalcVendorBal() {
    const fullCost = (Number(this.stock.purchaseCost) || 0) * (Number(this.stock.quantity) || 0);
    this.stock.vendorBalanceAmount = Math.max(0, fullCost - (Number(this.stock.paidToVendor) || 0));
  }
  
  emptyStock() {
    return {
      productType: '', brand: '', model: '', specifications: '', serialNo: '',
      purchaseCost: 0, sellingPrice: 0, gstPercent: 18, quantity: 1,
      addedDate: new Date().toISOString().split('T')[0], vendorId: 0, vendorName: '', paidToVendor: 0, vendorBalanceAmount: 0, attachmentsJson: '[]'
    };
  }
  loadStocks() { this.shop.getStocks().subscribe((res: any[]) => this.recentStocks = res); }
  get pagedStocks() { const start = (this.page - 1) * this.pageSize; return this.recentStocks.slice(start, start + this.pageSize); }

  applyAiStockFill() {
    if (!this.aiStockPrompt.trim()) {
      this.shop.showAlert('info', 'AI Quick-Fill', 'Enter product details like "HP Pavilion Laptop i7 16GB RAM 512GB SSD 3 units cost 55000 sell 64000".');
      return;
    }
    const parsed = this.shop.aiParseStockText(this.aiStockPrompt, this.productTypes);
    this.stock.productType = parsed.productType || (this.productTypes[0]?.name || 'Computer');
    this.onTypeChange();
    this.stock.brand = parsed.brand;
    this.stock.model = parsed.model;
    this.stock.serialNo = parsed.serialNo;
    this.stock.purchaseCost = parsed.purchaseCost;
    this.stock.sellingPrice = parsed.sellingPrice;
    this.stock.quantity = parsed.quantity;
    Object.assign(this.specValues, parsed.specs);
    this.shop.showAlert('success', 'AI Form Auto-Filled', `Extracted ${this.stock.productType} details from your prompt!`);
  }

  aiSuggestPrice() {
    if (this.stock.purchaseCost > 0) {
      this.stock.sellingPrice = Math.round(Number(this.stock.purchaseCost) * 1.18);
      this.shop.showAlert('info', 'AI Pricing Applied', `Suggested selling price set to ₹${this.stock.sellingPrice} (18% margin).`);
    }
  }

  openHistoryPopup(item: any) {
    this.historyStock = item;
    this.stockPurchases = [];
    this.shop.getPurchasesByStock(item.id).subscribe((res: any[]) => this.stockPurchases = res);
  }
  get totalUnitsSold() { return this.stockPurchases.reduce((acc, x) => acc + (x.quantity || 0), 0); }
  get totalSalesValue() { return this.stockPurchases.reduce((acc, x) => acc + (x.totalAmount || 0), 0); }

  onTypeChange() {
    const found = this.productTypes.find(p => p.name === this.stock.productType);
    this.specValues = {};
    if (found) {
      if (!this.editStockId) this.stock.gstPercent = found.defaultGstPercent;
      this.dynamicFields = found.fieldsSchema.split(',').map((s: string) => s.trim()).filter((s: string) => s && s !== 'Brand' && s !== 'Model' && s !== 'SerialNo');
    } else {
      this.dynamicFields = [];
    }
  }

  startEdit(item: any) {
    this.editStockId = item.id; this.stock = { ...item }; this.onTypeChange();
    if (item.specifications) {
      item.specifications.split('|').forEach((pair: string) => {
        const parts = pair.split(':');
        if (parts.length >= 2) this.specValues[parts[0].trim()] = parts.slice(1).join(':').trim();
      });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  resetForm() {
    this.editStockId = null;
    this.specValues = {};
    this.dynamicFields = [];
    this.aiStockPrompt = '';
    this.stock = this.emptyStock();
  }

  saveStock() {
    if (!this.stock.productType || !this.stock.brand || !this.stock.model) {
      this.shop.showAlert('error', 'Missing Fields', 'Please select product type and enter Brand & Model.');
      return;
    }
    const specs = Object.entries(this.specValues).filter(([_, v]) => v).map(([k, v]) => `${k}: ${v}`).join(' | ');
    this.stock.specifications = specs || this.stock.specifications || 'Standard Configuration';

    if (this.editStockId) {
      this.shop.updateStock(this.editStockId, this.stock).subscribe(() => {
        this.shop.showAlert('success', 'Stock Updated', `${this.stock.brand} ${this.stock.model} updated & entry page cleared!`);
        this.resetForm(); this.loadStocks(); this.shop.getVendors().subscribe((res: any[]) => this.vendors = res);
      });
    } else {
      this.shop.addStock(this.stock).subscribe(() => {
        this.shop.showAlert('success', 'Stock Added', `${this.stock.brand} ${this.stock.model} saved & entry page cleared!`);
        this.resetForm(); this.loadStocks(); this.shop.getVendors().subscribe((res: any[]) => this.vendors = res);
      });
    }
  }

  deleteStock(item: any) {
    this.shop.openConfirm('Delete Stock Item', `Remove "${item.brand} ${item.model}" (${item.serialNo}) from inventory?`, () => {
      this.shop.deleteStock(item.id).subscribe(() => {
        this.shop.showAlert('success', 'Stock Deleted', 'Inventory record removed.');
        this.loadStocks(); this.shop.getVendors().subscribe((res: any[]) => this.vendors = res);
      });
    });
  }
}

@Component({
  selector: 'app-stock-inventory',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent, AttachmentManagerComponent, PaymentHistoryModalComponent],
  template: `
  <div class="container py-4">
    <div class="page-header-bar">
      <h4 class="page-title"><i class="bi bi-boxes text-primary me-2"></i>Stock Inventory</h4>
      <div class="btn-group flex-wrap">
        <button class="btn btn-sm" [class.btn-primary]="selectedType==='ALL'" [class.btn-outline-primary]="selectedType!=='ALL'" (click)="setType('ALL')">All ({{ stocks.length }})</button>
        <button *ngFor="let pt of productTypes" class="btn btn-sm"
          [class.btn-primary]="selectedType===pt.name" [class.btn-outline-primary]="selectedType!==pt.name"
          (click)="setType(pt.name)">{{ pt.name }}</button>
      </div>
    </div>

    <div class="row g-3 mb-3">
      <div class="col-md-4" *ngFor="let item of pagedStocks">
        <div class="card-pro h-100 card-hover p-4 d-flex flex-column justify-content-between" (click)="openPopup(item)">
          <div>
            <div class="d-flex justify-content-between align-items-start mb-2">
              <span class="badge bg-primary-subtle text-primary px-3 py-2 rounded-pill">{{ item.productType }}</span>
              <div class="d-flex align-items-center gap-1">
                <span class="badge" [ngClass]="item.quantity > 2 ? 'bg-success' : (item.quantity > 0 ? 'bg-warning text-dark' : 'bg-danger')">
                  {{ item.quantity }} In Stock
                </span>
                <button class="btn btn-sm btn-outline-danger py-0 px-2" (click)="deleteItem($event, item)" title="Delete Stock"><i class="bi bi-trash"></i></button>
              </div>
            </div>
            <h5 class="fw-bold mt-2 mb-1">{{ item.brand }} {{ item.model }}</h5>
            <p class="text-muted small mb-1 text-truncate">{{ item.specifications }}</p>
            <div class="small text-muted mb-2" *ngIf="item.vendorName">
              <i class="bi bi-truck text-primary me-1"></i><span class="fw-semibold">Supplier:</span> {{ item.vendorName }}
              <span *ngIf="item.vendorBalanceAmount > 0" class="badge bg-danger-subtle text-danger ms-1">Due: ₹{{ item.vendorBalanceAmount }}</span>
            </div>
          </div>
          <div class="border-top pt-3">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <div>
                <small class="text-muted d-block">Selling Price</small>
                <span class="fs-5 fw-bold text-dark">₹{{ item.sellingPrice | number }}</span>
              </div>
              <div class="d-flex gap-1">
                <button class="btn btn-sm btn-outline-info rounded-pill" (click)="openPurchaseHistory($event, item)" title="View Purchase History">
                  <i class="bi bi-receipt-cutoff me-1"></i>Sales History
                </button>
                <button class="btn btn-sm btn-outline-primary rounded-pill"><i class="bi bi-pencil-square"></i></button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="card-pro overflow-hidden">
      <app-pagination [totalItems]="filteredStocks.length" [pageSize]="pageSize" [currentPage]="page"
                      (pageChange)="page = $event" (pageSizeChange)="pageSize = $event"></app-pagination>
    </div>

    <div class="modal-backdrop-custom" *ngIf="activePopup" (click)="activePopup = null">
      <div class="card border-0 shadow-lg rounded-4 modal-card-animate" style="max-width: 600px; width: 94%;" (click)="$event.stopPropagation()">
        <div class="p-3 text-white rounded-top-4 d-flex justify-content-between align-items-center theme-hero-banner">
          <h5 class="mb-0 fw-bold"><i class="bi bi-cpu me-2"></i>{{ isEditingPopup ? 'Edit Stock Item' : activePopup.brand + ' ' + activePopup.model }}</h5>
          <button class="btn-close btn-close-white" (click)="activePopup = null"></button>
        </div>
        <div class="card-body p-4" *ngIf="!isEditingPopup">
          <div class="row g-2 mb-3">
            <div class="col-6"><small class="text-muted">Category</small><div class="fw-bold">{{ activePopup.productType }}</div></div>
            <div class="col-6"><small class="text-muted">Serial Number</small><div class="fw-bold text-primary">{{ activePopup.serialNo }}</div></div>
            <div class="col-6"><small class="text-muted">Purchase Cost</small><div class="fw-bold">₹{{ activePopup.purchaseCost | number }}</div></div>
            <div class="col-6"><small class="text-muted">Selling Price</small><div class="fw-bold text-success">₹{{ activePopup.sellingPrice | number }} (+{{ activePopup.gstPercent }}% GST)</div></div>
            <div class="col-6"><small class="text-muted">Available Qty</small><div class="fw-bold">{{ activePopup.quantity }} Units</div></div>
            <div class="col-6"><small class="text-muted">Added Date</small><div class="fw-bold">{{ activePopup.addedDate }}</div></div>
            <div class="col-12 mt-2" *ngIf="activePopup.vendorName">
              <div class="p-2 border rounded-3 bg-light">
                <small class="text-muted d-block fw-bold"><i class="bi bi-truck me-1"></i>Supplier Details</small>
                <div class="d-flex justify-content-between small mt-1">
                  <span>Vendor: <b>{{ activePopup.vendorName }}</b></span>
                  <span>Paid: <b class="text-success">₹{{ activePopup.paidToVendor }}</b></span>
                  <span>Bal to Give: <b class="text-danger">₹{{ activePopup.vendorBalanceAmount }}</b></span>
                </div>
              </div>
            </div>
          </div>
          <div class="p-3 bg-light rounded-3 border mb-2">
            <small class="text-muted fw-bold d-block mb-1">Technical Specifications</small>
            <div>{{ activePopup.specifications }}</div>
          </div>
          <div class="d-flex flex-wrap gap-1" *ngIf="shop.parseAttachments(activePopup.attachmentsJson).length > 0">
            <a *ngFor="let a of shop.parseAttachments(activePopup.attachmentsJson)" [href]="shop.resolveFileUrl(a.url)" target="_blank" class="badge bg-light text-dark border text-decoration-none">
              <i class="bi bi-paperclip"></i> {{ a.fileName }}
            </a>
          </div>
        </div>

        <div class="card-body p-4" *ngIf="isEditingPopup">
          <div class="row g-2">
            <div class="col-md-6"><label class="form-label small fw-bold">Brand</label><input class="form-control form-control-sm" [(ngModel)]="editForm.brand"></div>
            <div class="col-md-6"><label class="form-label small fw-bold">Model</label><input class="form-control form-control-sm" [(ngModel)]="editForm.model"></div>
            <div class="col-md-6"><label class="form-label small fw-bold">Serial No</label><input class="form-control form-control-sm" [(ngModel)]="editForm.serialNo"></div>
            <div class="col-md-6"><label class="form-label small fw-bold">Quantity</label><input type="number" class="form-control form-control-sm" [(ngModel)]="editForm.quantity"></div>
            <div class="col-md-4"><label class="form-label small fw-bold">Purchase Cost (₹)</label><input type="number" class="form-control form-control-sm" [(ngModel)]="editForm.purchaseCost"></div>
            <div class="col-md-4"><label class="form-label small fw-bold">Selling Price (₹)</label><input type="number" class="form-control form-control-sm" [(ngModel)]="editForm.sellingPrice"></div>
            <div class="col-md-4"><label class="form-label small fw-bold">GST %</label><input type="number" class="form-control form-control-sm" [(ngModel)]="editForm.gstPercent"></div>
            <div class="col-12"><label class="form-label small fw-bold">Specifications</label><input class="form-control form-control-sm" [(ngModel)]="editForm.specifications"></div>
            
            <div class="col-12 mt-2 pt-2 border-top">
              <label class="form-label small fw-bold text-primary"><i class="bi bi-truck me-1"></i>Link Vendor</label>
              <div class="row g-2">
                <div class="col-md-5">
                  <select class="form-select form-select-sm" [(ngModel)]="editForm.vendorId" (change)="onPopupVendorChange()">
                    <option [ngValue]="0">-- No Vendor Linked --</option>
                    <option *ngFor="let v of vendors" [ngValue]="v.id">{{ v.vendorName }}</option>
                  </select>
                </div>
                <div class="col-md-3">
                  <input type="number" class="form-control form-control-sm" [(ngModel)]="editForm.paidToVendor" (input)="recalcPopupVendorBal()" placeholder="Paid ₹">
                </div>
                <div class="col-md-4">
                  <input type="number" class="form-control form-control-sm bg-light" [value]="editForm.vendorBalanceAmount" readonly placeholder="Balance ₹">
                </div>
              </div>
            </div>
            <div class="col-12 mt-2">
              <app-attachment-manager label="Stock Photos / Documents" [(attachmentsJson)]="editForm.attachmentsJson"></app-attachment-manager>
            </div>
          </div>
        </div>

        <div class="card-footer bg-white border-0 p-3 d-flex flex-wrap justify-content-between gap-2">
          <div class="d-flex flex-wrap gap-2">
            <button *ngIf="!isEditingPopup" class="btn btn-outline-danger" (click)="deleteItem($event, activePopup)"><i class="bi bi-trash me-1"></i>Delete</button>
            <button *ngIf="!isEditingPopup" class="btn btn-primary" (click)="enablePopupEdit()"><i class="bi bi-pencil-square me-1"></i>Edit</button>
            <button *ngIf="!isEditingPopup" class="btn btn-success fw-semibold" (click)="openStockPayModal($event, activePopup)"><i class="bi bi-cash-stack me-1"></i>Payments</button>
            <button *ngIf="!isEditingPopup" class="btn btn-info text-white fw-semibold" (click)="openPurchaseHistory($event, activePopup)"><i class="bi bi-receipt-cutoff me-1"></i>Purchase History</button>
            <button *ngIf="isEditingPopup" class="btn btn-success" (click)="savePopupEdit()"><i class="bi bi-check-lg me-1"></i>Save Changes</button>
            <button *ngIf="isEditingPopup" class="btn btn-outline-secondary" (click)="isEditingPopup = false">Cancel</button>
          </div>
          <button class="btn btn-secondary" (click)="activePopup = null">Close</button>
        </div>
      </div>
    </div>

    <div class="modal-backdrop-custom" *ngIf="historyModalStock" (click)="historyModalStock = null">
      <div class="card border-0 shadow-lg rounded-4 modal-card-animate" style="max-width: 820px; width: 95%;" (click)="$event.stopPropagation()">
        <div class="p-3 text-white rounded-top-4 d-flex justify-content-between align-items-center theme-hero-banner">
          <div>
            <h5 class="mb-0 fw-bold"><i class="bi bi-receipt-cutoff me-2"></i>Purchase History for Stock</h5>
            <small class="opacity-90">{{ historyModalStock.brand }} {{ historyModalStock.model }} &bull; Serial: {{ historyModalStock.serialNo }}</small>
          </div>
          <button class="btn-close btn-close-white" (click)="historyModalStock = null"></button>
        </div>
        <div class="card-body p-4">
          <div class="row g-3 mb-3">
            <div class="col-md-3"><div class="p-2 bg-light rounded-3 border text-center"><small class="text-muted d-block">Remaining Stock</small><b class="fs-5 text-primary">{{ historyModalStock.quantity }} Units</b></div></div>
            <div class="col-md-3"><div class="p-2 bg-light rounded-3 border text-center"><small class="text-muted d-block">Total Orders</small><b class="fs-5 text-dark">{{ stockPurchaseList.length }} Bills</b></div></div>
            <div class="col-md-3"><div class="p-2 bg-light rounded-3 border text-center"><small class="text-muted d-block">Total Units Sold</small><b class="fs-5 text-info-emphasis">{{ stockSoldQty }} Units</b></div></div>
            <div class="col-md-3"><div class="p-2 bg-light rounded-3 border text-center"><small class="text-muted d-block">Total Revenue</small><b class="fs-5 text-success">₹{{ stockSoldRevenue | number:'1.2-2' }}</b></div></div>
          </div>

          <div *ngIf="stockPurchaseList.length === 0" class="alert alert-warning text-center mb-0">
            <i class="bi bi-info-circle me-1"></i> No purchases found for <b>{{ historyModalStock.brand }} {{ historyModalStock.model }}</b> yet.
          </div>

          <div class="card-pro overflow-hidden" *ngIf="stockPurchaseList.length > 0">
            <div class="table-responsive">
              <table class="table table-pro table-sm table-hover mb-0">
                <thead>
                  <tr><th>Invoice No</th><th>Date</th><th>Customer / Firm</th><th>Qty</th><th>Rate</th><th>Total (Incl. GST)</th><th>Paid</th><th>Balance</th></tr>
                </thead>
                <tbody>
                  <tr *ngFor="let p of pagedStockPurchases">
                    <td class="fw-bold text-primary">{{ p.invoiceNo }}</td>
                    <td>{{ p.purchaseDate }}</td>
                    <td>{{ p.customerName }}</td>
                    <td>{{ p.quantity }}</td>
                    <td>₹{{ p.unitPrice | number }}</td>
                    <td class="fw-bold">₹{{ p.totalAmount | number }}</td>
                    <td class="text-success">₹{{ p.paidAmount | number }}</td>
                    <td class="fw-bold" [ngClass]="p.balanceAmount > 0 ? 'text-danger' : 'text-muted'">₹{{ p.balanceAmount | number }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <app-pagination [totalItems]="stockPurchaseList.length" [pageSize]="histPageSize" [currentPage]="histPage"
                            (pageChange)="histPage = $event" (pageSizeChange)="histPageSize = $event"></app-pagination>
          </div>
        </div>
        <div class="card-footer bg-white border-0 p-3 text-end">
          <button class="btn btn-secondary px-4" (click)="historyModalStock = null">Close</button>
        </div>
      </div>
    </div>

    <app-payment-history-modal
      [visible]="!!payModalStock"
      parentType="Stock"
      [parentId]="payModalStock?.id || 0"
      [referenceNo]="payModalStock ? (payModalStock.brand + ' ' + payModalStock.model) : ''"
      [totalAmount]="payModalStock ? (payModalStock.purchaseCost * payModalStock.quantity) : 0"
      [balanceAmount]="payModalStock?.vendorBalanceAmount || 0"
      (close)="payModalStock = null"
      (updated)="loadStocks()">
    </app-payment-history-modal>
  </div>
  `
})
export class Page3StockListComponent implements OnInit {
  stocks: any[] = []; productTypes: any[] = []; vendors: any[] = []; selectedType = 'ALL';
  page = 1; pageSize = 6;
  activePopup: any = null; isEditingPopup = false; editForm: any = {};
  historyModalStock: any = null; stockPurchaseList: any[] = [];
  histPage = 1; histPageSize = 5;

  payModalStock: any = null;
  openStockPayModal(e: Event, item: any) { e.stopPropagation(); this.activePopup = null; this.payModalStock = item; }
  constructor(public shop: ShopService, private route: ActivatedRoute) {}
  ngOnInit() {
    this.route.queryParams.subscribe((p: any) => { if (p['type']) this.selectedType = p['type']; });
    this.shop.getProductTypes().subscribe((res: any[]) => this.productTypes = res);
    this.shop.getVendors().subscribe((res: any[]) => this.vendors = res);
    this.loadStocks(); this.shop.getVendors().subscribe((res: any[]) => this.vendors = res);
  }
  loadStocks() { this.shop.getStocks().subscribe((res: any[]) => this.stocks = res); }
  setType(t: string) { this.selectedType = t; this.page = 1; }
  get filteredStocks() { return this.selectedType === 'ALL' ? this.stocks : this.stocks.filter(s => s.productType === this.selectedType); }
  get pagedStocks() { const start = (this.page - 1) * this.pageSize; return this.filteredStocks.slice(start, start + this.pageSize); }
  get pagedStockPurchases() { const start = (this.histPage - 1) * this.histPageSize; return this.stockPurchaseList.slice(start, start + this.histPageSize); }
  get stockSoldQty() { return this.stockPurchaseList.reduce((acc, x) => acc + (x.quantity || 0), 0); }
  get stockSoldRevenue() { return this.stockPurchaseList.reduce((acc, x) => acc + (x.totalAmount || 0), 0); }

  openPopup(item: any) { this.activePopup = item; this.isEditingPopup = false; }
  openPurchaseHistory(event: Event, item: any) {
    event.stopPropagation();
    this.activePopup = null; this.historyModalStock = item; this.histPage = 1; this.stockPurchaseList = [];
    this.shop.getPurchasesByStock(item.id).subscribe((res: any[]) => this.stockPurchaseList = res);
  }
  enablePopupEdit() { this.editForm = { ...this.activePopup }; this.isEditingPopup = true; }
  onPopupVendorChange() {
    const v = this.vendors.find(x => x.id === Number(this.editForm.vendorId));
    if (v) this.editForm.vendorName = v.vendorName;
    else { this.editForm.vendorName = ''; this.editForm.paidToVendor = 0; }
    this.recalcPopupVendorBal();
  }
  recalcPopupVendorBal() {
    const fullCost = (Number(this.editForm.purchaseCost) || 0) * (Number(this.editForm.quantity) || 0);
    this.editForm.vendorBalanceAmount = Math.max(0, fullCost - (Number(this.editForm.paidToVendor) || 0));
  }
  savePopupEdit() {
    this.shop.updateStock(this.editForm.id, this.editForm).subscribe(() => {
      this.shop.showAlert('success', 'Stock Updated', `${this.editForm.brand} ${this.editForm.model} updated!`);
      this.activePopup = null; this.isEditingPopup = false; this.loadStocks(); this.shop.getVendors().subscribe((res: any[]) => this.vendors = res);
    });
  }
  deleteItem(event: Event, item: any) {
    event.stopPropagation();
    this.shop.openConfirm('Delete Stock Item', `Delete "${item.brand} ${item.model}" permanently?`, () => {
      this.shop.deleteStock(item.id).subscribe(() => {
        this.shop.showAlert('success', 'Stock Deleted', 'Item removed from inventory.');
        this.activePopup = null; this.loadStocks(); this.shop.getVendors().subscribe((res: any[]) => this.vendors = res);
      });
    });
  }
}
