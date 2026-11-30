import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { ShopService } from '../services/shop.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
  <div class="container py-4">
    <div class="row g-3 mb-4">
      <div class="col-lg-8">
        <div class="card border-0 rounded-4 text-white h-100 p-4 d-flex flex-column justify-content-center theme-hero-banner">
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
            <div class="d-flex flex-wrap align-items-center gap-2">
              <span class="badge bg-white text-primary fw-bold"><i class="bi bi-stars me-1"></i>Tech Hub Systems Pro</span>
              <span class="badge bg-white bg-opacity-25">{{ shop.currentUser?.role }} Access</span>
            </div>
            <button type="button"
                    class="btn btn-danger btn-sm fw-semibold shadow-sm text-nowrap d-inline-flex align-items-center justify-content-center gap-2 px-3 py-2 flex-shrink-0 btn-logout-full"
                    (click)="logout()"
                    title="Logout">
              <i class="bi bi-box-arrow-right"></i>
              <span>Logout</span>
            </button>
          </div>
          <h2 class="fw-bold mb-1">Welcome back, {{ shop.currentUser?.fullName }}</h2>
          <p class="mb-3 opacity-90">Manage sales, GST QR bills, future scheduled works, automated reminders, and live Excel inventory.</p>
          <div class="d-flex flex-wrap gap-2">
            <a routerLink="/purchase-entry" class="btn btn-light fw-semibold text-primary shadow-sm"><i class="bi bi-cart-plus me-1"></i> Sales Entry</a>
            <a routerLink="/future-works" class="btn btn-warning fw-semibold text-dark shadow-sm"><i class="bi bi-calendar2-check me-1"></i> Future Works ({{ stats.activeFutureWorks }})</a>
            <a routerLink="/print-receipt" class="btn btn-outline-light fw-semibold"><i class="bi bi-qr-code-scan me-1"></i> GST & QR Bill</a>
          </div>
        </div>
      </div>
      <div class="col-lg-4">
        <div class="card-pro h-100 p-4 d-flex flex-column justify-content-between">
          <div class="d-flex justify-content-between align-items-center">
            <span class="text-uppercase small fw-bold text-primary">Current Month Services</span>
            <span class="badge bg-primary-subtle text-primary"><i class="bi bi-calendar-check me-1"></i>Live</span>
          </div>
          <div class="my-2">
            <div class="display-4 fw-bold text-dark">{{ stats.currentMonthServiceCount }}</div>
            <div class="small text-muted">Service & Repair Jobs Recorded This Month</div>
          </div>
          <div class="border-top pt-3 d-flex flex-wrap justify-content-between gap-2 small">
            <div><span class="text-muted">Stock:</span> <b class="text-dark">{{ stats.totalStockUnits }}</b></div>
            <div><span class="text-muted">To Get:</span> <b class="text-success">₹{{ stats.totalReceivable | number }}</b></div>
            <div><span class="text-muted">Vendor Due:</span> <b class="text-danger">₹{{ (stats.totalVendorPayable || 0) | number }}</b></div>
          </div>
        </div>
      </div>
    </div>

    <div class="d-flex justify-content-between align-items-center mb-3">
      <h5 class="fw-bold mb-0 text-dark"><i class="bi bi-grid-fill me-2 text-primary"></i>Product Categories</h5>
      <div class="d-flex gap-2"><a routerLink="/ai-product-catalog" class="btn btn-sm btn-ai-glow"><i class="bi bi-stars me-1"></i>AI New Models &amp; Prices</a><a routerLink="/stock-inventory" class="btn btn-sm btn-outline-primary">View All Stock</a></div>
    </div>
    <div class="row g-3 mb-4">
      <div class="col-md-4 col-lg" *ngFor="let pt of productTypes">
        <div class="card-pro text-center p-4 card-hover h-100" (click)="goToStock(pt.name)">
          <div class="rounded-circle bg-primary bg-opacity-10 text-primary mx-auto d-flex align-items-center justify-content-center mb-3" style="width: 60px; height: 60px;">
            <i class="bi {{ pt.icon || 'bi-cpu' }} fs-2"></i>
          </div>
          <h5 class="fw-bold mb-1 text-dark">{{ pt.name }}</h5>
          <p class="text-muted small mb-2">{{ pt.description }}</p>
          <span class="badge bg-light text-dark border">GST {{ pt.defaultGstPercent }}%</span>
        </div>
      </div>
    </div>

    <h5 class="fw-bold mb-3 text-dark"><i class="bi bi-lightning-charge-fill me-2 text-warning"></i>Quick Operations</h5>
    <div class="row g-3">
      <div class="col-md-3" *ngIf="shop.isAdmin">
        <a routerLink="/product-master" class="card-pro p-3 d-block text-decoration-none text-dark card-hover border-warning">
          <div class="fw-bold text-warning-emphasis"><i class="bi bi-shield-lock me-2"></i>Product Type Master</div>
          <small class="text-muted">Admin category & GST setup</small>
        </a>
      </div>
      <div class="col-md-3">
        <a routerLink="/future-works" class="card-pro p-3 d-block text-decoration-none text-dark card-hover border-info">
          <div class="fw-bold text-primary"><i class="bi bi-calendar2-week me-2"></i>Future Works & Alerts</div>
          <small class="text-muted">Schedule, close, SMS & WhatsApp</small>
        </a>
      </div>
      <div class="col-md-3">
        <a routerLink="/add-stock" class="card-pro p-3 d-block text-decoration-none text-dark card-hover">
          <div class="fw-bold text-primary"><i class="bi bi-stars me-2"></i>AI Stock Entry</div>
          <small class="text-muted">Auto-fill specs from text</small>
        </a>
      </div>
      <div class="col-md-3">
        <a routerLink="/stock-inventory" class="card-pro p-3 d-block text-decoration-none text-dark card-hover">
          <div class="fw-bold text-primary"><i class="bi bi-boxes me-2"></i>Stock Gallery</div>
          <small class="text-muted">Stock cards + purchase history</small>
        </a>
      </div>
      <div class="col-md-3">
        <a routerLink="/customer-directory" class="card-pro p-3 d-block text-decoration-none text-dark card-hover">
          <div class="fw-bold text-success"><i class="bi bi-people me-2"></i>Customers & Firms</div>
          <small class="text-muted">Balances & pending days</small>
        </a>
      </div>
      <div class="col-md-3">
        <a routerLink="/customer-ledger" class="card-pro p-3 d-block text-decoration-none text-dark card-hover border-primary">
          <div class="fw-bold text-primary"><i class="bi bi-journal-bookmark-fill me-2"></i>Customer Ledger</div>
          <small class="text-muted">Purchases, services & due details</small>
        </a>
      </div>
      <div class="col-md-3">
        <a routerLink="/vendor-ledger" class="card-pro p-3 d-block text-decoration-none text-dark card-hover border-primary">
          <div class="fw-bold text-primary"><i class="bi bi-truck me-2"></i>Vendors & Supplier Ledger</div>
          <small class="text-muted">Supplied stock, paid & balance to give</small>
        </a>
      </div>
      <div class="col-md-3">
        <a routerLink="/purchase-history" class="card-pro p-3 d-block text-decoration-none text-dark card-hover">
          <div class="fw-bold text-danger"><i class="bi bi-receipt-cutoff me-2"></i>Sales History</div>
          <small class="text-muted">Invoices & WhatsApp share</small>
        </a>
      </div>
      <div class="col-md-3">
        <a routerLink="/service-history" class="card-pro p-3 d-block text-decoration-none text-dark card-hover">
          <div class="fw-bold text-info-emphasis"><i class="bi bi-clipboard-check me-2"></i>Service Reports</div>
          <small class="text-muted">Date/Month/Year filters</small>
        </a>
      </div>
      <div class="col-md-3">
        <a routerLink="/print-receipt" class="card-pro p-3 d-block text-decoration-none text-dark card-hover">
          <div class="fw-bold text-dark"><i class="bi bi-qr-code me-2"></i>Print, QR & WhatsApp Bill</div>
          <small class="text-muted">GPay/UPI QR + GST receipt</small>
        </a>
      </div>
    </div>
  </div>
  `
})
export class HomeComponent implements OnInit {
  productTypes: any[] = [];
  stats: any = { currentMonthServiceCount: 0, totalStockUnits: 0, totalReceivable: 0, totalCustomers: 0, activeFutureWorks: 0 };

  constructor(public shop: ShopService, private router: Router) {}

  ngOnInit() {
    this.shop.getProductTypes().subscribe((res: any[]) => this.productTypes = res);
    this.shop.getDashboardStats().subscribe((res: any) => this.stats = res);
  }

  goToStock(typeName: string) {
    this.router.navigate(['/stock-inventory'], { queryParams: { type: typeName } });
  }

  logout() {
    this.shop.logout();
    this.shop.showAlert('info', 'Signed Out', 'You have been logged out safely.');
    this.router.navigate(['/login']);
  }
}
