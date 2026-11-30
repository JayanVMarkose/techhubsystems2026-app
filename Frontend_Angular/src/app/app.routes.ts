import { inject } from '@angular/core';
import { Routes, Router } from '@angular/router';
import { LoginComponent } from './components/login.component';
import { HomeComponent } from './components/home.component';
import { Page1ProductTypesComponent, Page2AddStockComponent, Page3StockListComponent } from './components/pages1to3.component';
import { Page4AddCustomerComponent, Page5CustomerListComponent, Page6PurchaseComponent, Page7PurchaseHistoryComponent } from './components/pages4to7.component';
import { Page8ServiceComponent, Page9ServiceHistoryComponent, Page10PrintReceiptComponent } from './components/pages8to10.component';
import { ProfitLossComponent } from './components/profit-loss.component';
import { FutureWorksComponent } from './components/future-works.component';
import { CustomerLedgerComponent } from './components/customer-ledger.component';
import { VendorLedgerComponent } from './components/vendor-ledger.component';
import { StoragePlacesComponent, CollectedItemsComponent, PromoStudioComponent, AiProductCatalogComponent } from './components/v7-features.component';
import { ShopService } from './services/shop.service';

const authGuard = () => {
  const shop = inject(ShopService);
  const router = inject(Router);
  if (shop.currentUser && shop.currentUser.username) {
    return true;
  }
  return router.parseUrl('/login');
};

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'home', component: HomeComponent, canActivate: [authGuard] },
  { path: 'product-master', component: Page1ProductTypesComponent, canActivate: [authGuard] },
  { path: 'add-stock', component: Page2AddStockComponent, canActivate: [authGuard] },
  { path: 'stock-inventory', component: Page3StockListComponent, canActivate: [authGuard] },
  { path: 'ai-product-catalog', component: AiProductCatalogComponent, canActivate: [authGuard] },
  { path: 'storage-places', component: StoragePlacesComponent, canActivate: [authGuard] },
  { path: 'collected-items', component: CollectedItemsComponent, canActivate: [authGuard] },
  { path: 'promo-studio', component: PromoStudioComponent, canActivate: [authGuard] },
  { path: 'customer-registration', component: Page4AddCustomerComponent, canActivate: [authGuard] },
  { path: 'customer-directory', component: Page5CustomerListComponent, canActivate: [authGuard] },
  { path: 'customer-ledger', component: CustomerLedgerComponent, canActivate: [authGuard] },
  { path: 'vendor-ledger', component: VendorLedgerComponent, canActivate: [authGuard] },
  { path: 'purchase-entry', component: Page6PurchaseComponent, canActivate: [authGuard] },
  { path: 'purchase-history', component: Page7PurchaseHistoryComponent, canActivate: [authGuard] },
  { path: 'sales-entry', component: Page6PurchaseComponent, canActivate: [authGuard] },
  { path: 'sales-history', component: Page7PurchaseHistoryComponent, canActivate: [authGuard] },
  { path: 'service-entry', component: Page8ServiceComponent, canActivate: [authGuard] },
  { path: 'service-history', component: Page9ServiceHistoryComponent, canActivate: [authGuard] },
  { path: 'print-receipt', component: Page10PrintReceiptComponent, canActivate: [authGuard] },
  { path: 'profit-loss', component: ProfitLossComponent, canActivate: [authGuard] },
  { path: 'future-works', component: FutureWorksComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: 'login' }
];
