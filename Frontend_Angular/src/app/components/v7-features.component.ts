import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ShopService } from '../services/shop.service';
import { AttachmentManagerComponent } from './shared-widgets.component';
import { PaginationComponent } from './pagination.component';

// =========================================================================
// POINT 7: STORAGE PLACES & ITEMS INSIDE EACH STORAGE PLACE
// =========================================================================
@Component({
  selector: 'app-storage-places',
  standalone: true,
  imports: [CommonModule, FormsModule, AttachmentManagerComponent, PaginationComponent],
  template: `
  <div class="container py-4">
    <div class="page-header-bar">
      <div>
        <h4 class="page-title"><i class="bi bi-inboxes-fill me-2 text-primary"></i>Storage Places &amp; Shelf / Tray Inventory</h4>
        <small class="text-muted">Organize tables, trays, racks, cabinets, and track every item stored inside each place</small>
      </div>
      <div class="d-flex gap-2">
        <button class="btn btn-primary btn-sm fw-semibold" (click)="openPlaceForm()"><i class="bi bi-plus-circle me-1"></i>New Storage Place</button>
        <button class="btn btn-success btn-sm fw-semibold" (click)="openItemForm()"><i class="bi bi-box-seam me-1"></i>Add Item to Place</button>
      </div>
    </div>

    <!-- Add/Edit Storage Place Form -->
    <div class="card-pro p-4 mb-4" *ngIf="showPlaceForm">
      <h6 class="fw-bold text-primary mb-3">{{ editPlaceId ? 'Edit Storage Place' : 'Create Storage Place (Tray / Table / Rack / Shelf)' }}</h6>
      <div class="row g-3">
        <div class="col-md-3">
          <label class="form-label small fw-bold">Place Name *</label>
          <input class="form-control" [(ngModel)]="placeForm.placeName" placeholder="e.g., Service Bench Tray 1">
        </div>
        <div class="col-md-2">
          <label class="form-label small fw-bold">Code</label>
          <input class="form-control" [(ngModel)]="placeForm.placeCode" placeholder="TRY-01">
        </div>
        <div class="col-md-3">
          <label class="form-label small fw-bold">Category</label>
          <select class="form-select" [(ngModel)]="placeForm.category">
            <option>Tray</option>
            <option>Table</option>
            <option>Rack</option>
            <option>Cabinet</option>
            <option>Shelf</option>
            <option>Locker</option>
          </select>
        </div>
        <div class="col-md-4">
          <label class="form-label small fw-bold">Location / Room Note</label>
          <input class="form-control" [(ngModel)]="placeForm.locationNote" placeholder="Front Repair Counter">
        </div>
        <div class="col-12">
          <app-attachment-manager label="Storage Place Photos / Labels" [(attachmentsJson)]="placeForm.attachmentsJson"></app-attachment-manager>
        </div>
        <div class="col-12 d-flex justify-content-end gap-2">
          <button class="btn btn-outline-secondary btn-sm" (click)="showPlaceForm = false">Cancel</button>
          <button class="btn btn-primary btn-sm px-4 fw-bold" (click)="savePlace()">Save Storage Place</button>
        </div>
      </div>
    </div>

    <!-- Add/Edit Item Inside Storage Place Form -->
    <div class="card-pro p-4 mb-4 border-success" *ngIf="showItemForm">
      <h6 class="fw-bold text-success mb-3">{{ editItemId ? 'Edit Stored Item' : 'Place Item Inside Storage Location' }}</h6>
      <div class="row g-3">
        <div class="col-md-3">
          <label class="form-label small fw-bold">Select Storage Place *</label>
          <select class="form-select" [(ngModel)]="itemForm.storagePlaceId">
            <option [ngValue]="0">-- Choose Place --</option>
            <option *ngFor="let p of places" [ngValue]="p.id">{{ p.placeName }} ({{ p.placeCode }})</option>
          </select>
        </div>
        <div class="col-md-3">
          <label class="form-label small fw-bold">Item Name *</label>
          <input class="form-control" [(ngModel)]="itemForm.itemName" placeholder="e.g., DDR4 RAM Tester">
        </div>
        <div class="col-md-2">
          <label class="form-label small fw-bold">Category</label>
          <input class="form-control" [(ngModel)]="itemForm.itemCategory" placeholder="Spares / Tools">
        </div>
        <div class="col-md-2">
          <label class="form-label small fw-bold">Quantity</label>
          <input type="number" class="form-control" [(ngModel)]="itemForm.quantity">
        </div>
        <div class="col-md-2">
          <label class="form-label small fw-bold">Serial / Tag</label>
          <input class="form-control" [(ngModel)]="itemForm.serialOrTag" placeholder="TAG-01">
        </div>
        <div class="col-md-12">
          <label class="form-label small fw-bold">Notes</label>
          <input class="form-control" [(ngModel)]="itemForm.notes" placeholder="Condition, shelf position, or technician note">
        </div>
        <div class="col-12">
          <app-attachment-manager label="Item Photos / Documents" [(attachmentsJson)]="itemForm.attachmentsJson"></app-attachment-manager>
        </div>
        <div class="col-12 d-flex justify-content-end gap-2">
          <button class="btn btn-outline-secondary btn-sm" (click)="showItemForm = false">Cancel</button>
          <button class="btn btn-success btn-sm px-4 fw-bold" (click)="saveItem()">Save Stored Item</button>
        </div>
      </div>
    </div>

    <!-- Storage Places Cards -->
    <div class="row g-3 mb-4">
      <div class="col-md-4" *ngFor="let p of places">
        <div class="card-pro p-3 h-100 card-hover" [class.border-primary]="selectedPlaceId === p.id" (click)="selectPlace(p.id)">
          <div class="d-flex justify-content-between align-items-start mb-2">
            <div>
              <span class="badge bg-primary-subtle text-primary me-1">{{ p.placeCode || 'LOC' }}</span>
              <span class="badge bg-light text-dark border">{{ p.category }}</span>
              <h5 class="fw-bold mt-1 mb-0 text-dark">{{ p.placeName }}</h5>
            </div>
            <div class="d-flex gap-1" (click)="$event.stopPropagation()">
              <button class="btn btn-xs btn-outline-primary py-0 px-2" (click)="editPlace(p)"><i class="bi bi-pencil"></i></button>
              <button class="btn btn-xs btn-outline-danger py-0 px-2" (click)="deletePlace(p)"><i class="bi bi-trash"></i></button>
            </div>
          </div>
          <p class="small text-muted mb-2"><i class="bi bi-geo-alt me-1"></i>{{ p.locationNote || 'Shop Floor' }}</p>
          <div class="d-flex justify-content-between align-items-center border-top pt-2 small">
            <span><b>{{ countItemsInPlace(p.id) }}</b> Stored Items</span>
            <span><b>{{ countCustodyInPlace(p.id) }}</b> Customer Devices</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Items Table -->
    <div class="card-pro overflow-hidden">
      <div class="p-3 bg-white border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div class="fw-bold text-dark">
          <i class="bi bi-list-ul me-1 text-primary"></i>
          {{ selectedPlaceId ? ('Items in: ' + getPlaceName(selectedPlaceId)) : 'All Stored Items Across Shop' }}
        </div>
        <div class="d-flex gap-2">
          <button *ngIf="selectedPlaceId" class="btn btn-xs btn-outline-secondary" (click)="selectedPlaceId = 0; itemPage = 1">Show All Places</button>
          <input class="form-control form-control-sm" style="width: 220px;" [(ngModel)]="searchText" (ngModelChange)="itemPage = 1" placeholder="Search item or tag...">
        </div>
      </div>
      <div class="table-responsive">
        <table class="table table-pro mb-0">
          <thead>
            <tr>
              <th>Storage Place</th>
              <th>Item Name</th>
              <th>Category</th>
              <th>Qty</th>
              <th>Serial / Tag</th>
              <th>Notes</th>
              <th>Attachments</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let it of pagedItems">
              <td><span class="badge bg-primary-subtle text-primary">{{ it.storagePlaceName }}</span></td>
              <td class="fw-bold">{{ it.itemName }}</td>
              <td>{{ it.itemCategory }}</td>
              <td class="fw-bold">{{ it.quantity }}</td>
              <td>{{ it.serialOrTag || '-' }}</td>
              <td class="small text-muted">{{ it.notes || '-' }}</td>
              <td>
                <div class="d-flex flex-wrap gap-1 align-items-center">
                  <ng-container *ngFor="let a of shop.parseAttachments(it.attachmentsJson)">
                    <a *ngIf="isImg(a)" [href]="shop.resolveFileUrl(a.url)" target="_blank" title="Click to view full photo">
                      <img [src]="shop.resolveFileUrl(a.url)" [alt]="a.fileName" style="width: 42px; height: 34px; object-fit: cover; border-radius: 5px; border: 1px solid #cbd5e1;">
                    </a>
                    <a *ngIf="!isImg(a)" [href]="shop.resolveFileUrl(a.url)" target="_blank" class="badge bg-light text-dark border text-decoration-none"><i class="bi bi-paperclip"></i></a>
                  </ng-container>
                  <span *ngIf="shop.parseAttachments(it.attachmentsJson).length === 0" class="text-muted small">-</span>
                </div>
              </td>
              <td>
                <button class="btn btn-xs btn-outline-primary me-1" (click)="editItem(it)"><i class="bi bi-pencil"></i></button>
                <button class="btn btn-xs btn-outline-danger" (click)="deleteItem(it)"><i class="bi bi-trash"></i></button>
              </td>
            </tr>
            <tr *ngIf="filteredItems.length === 0">
              <td colspan="8" class="text-center text-muted py-4">No items found in this storage selection.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <app-pagination [totalItems]="filteredItems.length" [pageSize]="itemPageSize" [currentPage]="itemPage"
                      (pageChange)="itemPage = $event" (pageSizeChange)="itemPageSize = $event"></app-pagination>
    </div>
  </div>
  `
})
export class StoragePlacesComponent implements OnInit {
  places: any[] = [];
  items: any[] = [];
  collectedItems: any[] = [];
  selectedPlaceId = 0;
  searchText = '';
  itemPage = 1;
  itemPageSize = 10;

  showPlaceForm = false;
  editPlaceId: number | null = null;
  placeForm: any = { placeName: '', placeCode: '', category: 'Tray', locationNote: '', attachmentsJson: '[]' };

  showItemForm = false;
  editItemId: number | null = null;
  itemForm: any = { storagePlaceId: 0, itemName: '', itemCategory: 'Spares', quantity: 1, serialOrTag: '', notes: '', attachmentsJson: '[]' };

  constructor(public shop: ShopService) {}

  ngOnInit() { this.loadAll(); }

  loadAll() {
    this.shop.getStoragePlaces().subscribe(res => this.places = res || []);
    this.shop.getStoragePlaceItems().subscribe(res => this.items = res || []);
    this.shop.getCollectedItems().subscribe(res => this.collectedItems = res || []);
  }

  get filteredItems() {
    return this.items.filter(it => {
      if (this.selectedPlaceId && it.storagePlaceId !== this.selectedPlaceId) return false;
      if (this.searchText) {
        const q = this.searchText.toLowerCase();
        return `${it.itemName} ${it.itemCategory} ${it.serialOrTag} ${it.storagePlaceName}`.toLowerCase().includes(q);
      }
      return true;
    });
  }

  get pagedItems() {
    const start = (this.itemPage - 1) * this.itemPageSize;
    return this.filteredItems.slice(start, start + this.itemPageSize);
  }

  isImg(a: any): boolean { return (a?.contentType || "").startsWith("image/") || /\.(jpg|jpeg|png|webp|gif)$/i.test(a?.fileName || ""); }
  selectPlace(id: number) { this.selectedPlaceId = this.selectedPlaceId === id ? 0 : id; this.itemPage = 1; }
  getPlaceName(id: number) { return this.places.find(p => p.id === id)?.placeName || ''; }
  countItemsInPlace(id: number) { return this.items.filter(i => i.storagePlaceId === id).length; }
  countCustodyInPlace(id: number) { return this.collectedItems.filter(c => c.storagePlaceId === id && c.status !== 'Returned').length; }

  openPlaceForm() {
    this.editPlaceId = null;
    this.placeForm = { placeName: '', placeCode: '', category: 'Tray', locationNote: '', attachmentsJson: '[]' };
    this.showPlaceForm = true;
  }

  editPlace(p: any) {
    this.editPlaceId = p.id;
    this.placeForm = { ...p };
    this.showPlaceForm = true;
  }

  savePlace() {
    if (!this.placeForm.placeName) return;
    const obs = this.editPlaceId ? this.shop.updateStoragePlace(this.editPlaceId, this.placeForm) : this.shop.addStoragePlace(this.placeForm);
    obs.subscribe(() => {
      this.shop.showAlert('success', 'Saved', 'Storage place saved successfully!');
      this.showPlaceForm = false;
      this.loadAll();
    });
  }

  deletePlace(p: any) {
    this.shop.openConfirm('Delete Storage Place', `Remove "${p.placeName}"?`, () => {
      this.shop.deleteStoragePlace(p.id).subscribe(() => { this.shop.showAlert('info', 'Deleted', 'Storage place removed.'); this.loadAll(); });
    });
  }

  openItemForm() {
    this.editItemId = null;
    this.itemForm = { storagePlaceId: this.selectedPlaceId || (this.places[0]?.id || 0), itemName: '', itemCategory: 'Spares', quantity: 1, serialOrTag: '', notes: '', attachmentsJson: '[]' };
    this.showItemForm = true;
  }

  editItem(it: any) {
    this.editItemId = it.id;
    this.itemForm = { ...it };
    this.showItemForm = true;
  }

  saveItem() {
    if (!this.itemForm.storagePlaceId || !this.itemForm.itemName) return;
    const obs = this.editItemId ? this.shop.updateStoragePlaceItem(this.editItemId, this.itemForm) : this.shop.addStoragePlaceItem(this.itemForm);
    obs.subscribe(() => {
      this.shop.showAlert('success', 'Saved', 'Item stored in place!');
      this.showItemForm = false;
      this.loadAll();
    });
  }

  deleteItem(it: any) {
    this.shop.openConfirm('Remove Stored Item', `Delete "${it.itemName}" from ${it.storagePlaceName}?`, () => {
      this.shop.deleteStoragePlaceItem(it.id).subscribe(() => { this.shop.showAlert('info', 'Removed', 'Item removed.'); this.loadAll(); });
    });
  }
}

// =========================================================================
// POINT 8: CUSTOMER COLLECTED ITEMS & STORAGE PLACE RETURN TRACKER
// =========================================================================
@Component({
  selector: 'app-collected-items',
  standalone: true,
  imports: [CommonModule, FormsModule, AttachmentManagerComponent, PaginationComponent],
  template: `
  <div class="container py-4">
    <div class="page-header-bar">
      <div>
        <h4 class="page-title"><i class="bi bi-bag-check-fill me-2 text-primary"></i>Customer Collected Items &amp; Custody Return Tracker</h4>
        <small class="text-muted">Log customer devices collected for repair/testing, assign exact Tray/Rack location, and track returns</small>
      </div>
      <button class="btn btn-primary btn-sm fw-semibold" (click)="openForm()"><i class="bi bi-plus-circle me-1"></i>Log Collected Item</button>
    </div>

    <!-- Form -->
    <div class="card-pro p-4 mb-4" *ngIf="showForm">
      <h6 class="fw-bold text-primary mb-3">{{ editId ? 'Edit Custody Record' : 'Collect Item From Customer' }}</h6>
      <div class="row g-3">
        <div class="col-md-4">
          <label class="form-label small fw-bold">Select Customer (Optional)</label>
          <select class="form-select" [(ngModel)]="form.customerId" (change)="onCustomerSelect()">
            <option [ngValue]="0">-- Walk-in / Manual Entry --</option>
            <option *ngFor="let c of customers" [ngValue]="c.id">{{ c.name }} ({{ c.phone }})</option>
          </select>
        </div>
        <div class="col-md-4">
          <label class="form-label small fw-bold">Customer Name *</label>
          <input class="form-control" [(ngModel)]="form.customerName">
        </div>
        <div class="col-md-4">
          <label class="form-label small fw-bold">Mobile Phone *</label>
          <input class="form-control" [(ngModel)]="form.phone">
        </div>
        <div class="col-md-3">
          <label class="form-label small fw-bold">Item Type *</label>
          <input class="form-control" [(ngModel)]="form.itemName" placeholder="Laptop / CPU / Inverter / DVR">
        </div>
        <div class="col-md-3">
          <label class="form-label small fw-bold">Brand &amp; Model</label>
          <input class="form-control" [(ngModel)]="form.brandModel" placeholder="Dell Latitude 5420">
        </div>
        <div class="col-md-3">
          <label class="form-label small fw-bold">Serial Number</label>
          <input class="form-control" [(ngModel)]="form.serialNo">
        </div>
        <div class="col-md-3">
          <label class="form-label small fw-bold">Storage Place (Tray / Rack) *</label>
          <select class="form-select" [(ngModel)]="form.storagePlaceId">
            <option [ngValue]="0">-- Select Place --</option>
            <option *ngFor="let p of places" [ngValue]="p.id">{{ p.placeName }} ({{ p.placeCode }})</option>
          </select>
        </div>
        <div class="col-md-4">
          <label class="form-label small fw-bold">Accessories Received</label>
          <input class="form-control" [(ngModel)]="form.accessories" placeholder="Charger, Bag, Power Cable">
        </div>
        <div class="col-md-5">
          <label class="form-label small fw-bold">Problem / Purpose of Collection</label>
          <input class="form-control" [(ngModel)]="form.problemOrPurpose" placeholder="No display, OS install, battery test">
        </div>
        <div class="col-md-3">
          <label class="form-label small fw-bold">Collected Date</label>
          <input type="date" class="form-control" [(ngModel)]="form.collectedDate">
        </div>
        <div class="col-12">
          <app-attachment-manager label="Device Condition Photos (Front/Back/Serial)" [(attachmentsJson)]="form.attachmentsJson"></app-attachment-manager>
        </div>
        <div class="col-12 d-flex justify-content-end gap-2">
          <button class="btn btn-outline-secondary btn-sm" (click)="showForm = false">Cancel</button>
          <button class="btn btn-primary btn-sm px-4 fw-bold" (click)="save()">Save Custody Receipt</button>
        </div>
      </div>
    </div>

    <!-- Filter Bar -->
    <div class="card-pro p-3 mb-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
      <div class="btn-group btn-group-sm">
        <button class="btn" [class.btn-primary]="statusFilter==='ALL'" [class.btn-outline-primary]="statusFilter!=='ALL'" (click)="statusFilter='ALL'; page=1">All ({{ items.length }})</button>
        <button class="btn" [class.btn-warning]="statusFilter==='In Custody'" [class.btn-outline-warning]="statusFilter!=='In Custody'" (click)="statusFilter='In Custody'; page=1">In Custody ({{ inCustodyCount }})</button>
        <button class="btn" [class.btn-success]="statusFilter==='Returned'" [class.btn-outline-success]="statusFilter!=='Returned'" (click)="statusFilter='Returned'; page=1">Returned ({{ returnedCount }})</button>
      </div>
      <input class="form-control form-control-sm" style="width: 240px;" [(ngModel)]="searchText" (ngModelChange)="page = 1" placeholder="Search receipt, customer, serial...">
    </div>

    <!-- List -->
    <div class="card-pro overflow-hidden">
      <div class="table-responsive">
        <table class="table table-pro mb-0">
          <thead>
            <tr>
              <th>Receipt</th>
              <th>Customer</th>
              <th>Device &amp; Serial</th>
              <th>Accessories &amp; Purpose</th>
              <th>Storage Location</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let c of pagedItems">
              <td>
                <div class="fw-bold text-primary">{{ c.receiptNo }}</div>
                <small class="text-muted">{{ c.collectedDate }}</small>
              </td>
              <td>
                <div class="fw-bold">{{ c.customerName }}</div>
                <small class="text-muted">{{ c.phone }}</small>
              </td>
              <td>
                <div class="fw-semibold">{{ c.itemName }} &mdash; {{ c.brandModel }}</div>
                <small class="text-muted d-block">SN: {{ c.serialNo || 'N/A' }}</small>
                <div class="d-flex flex-wrap gap-1 mt-1" *ngIf="shop.parseAttachments(c.attachmentsJson).length > 0">
                  <ng-container *ngFor="let a of shop.parseAttachments(c.attachmentsJson)">
                    <a [href]="shop.resolveFileUrl(a.url)" target="_blank" title="View captured/uploaded photo">
                      <img [src]="shop.resolveFileUrl(a.url)" [alt]="a.fileName" style="width: 44px; height: 34px; object-fit: cover; border-radius: 5px; border: 1px solid #cbd5e1;">
                    </a>
                  </ng-container>
                </div>
              </td>
              <td class="small">
                <div><b>Acc:</b> {{ c.accessories || 'None' }}</div>
                <div class="text-muted">{{ c.problemOrPurpose }}</div>
              </td>
              <td>
                <span class="badge bg-info-subtle text-dark border"><i class="bi bi-inboxes me-1"></i>{{ c.storagePlaceName || 'Unassigned' }}</span>
              </td>
              <td>
                <span class="badge" [ngClass]="c.status === 'Returned' ? 'bg-success' : 'bg-warning text-dark'">{{ c.status }}</span>
                <div *ngIf="c.returnDate" class="small text-muted mt-1">Ret: {{ c.returnDate }}</div>
              </td>
              <td>
                <div class="d-flex flex-wrap gap-1">
                  <button *ngIf="c.status !== 'Returned'" class="btn btn-xs btn-success" (click)="markReturned(c)" title="Mark Returned to Customer">
                    <i class="bi bi-check2-circle me-1"></i>Return
                  </button>
                  <button class="btn btn-xs btn-whatsapp" (click)="sendWhatsAppReceipt(c)" title="Send Custody Receipt on WhatsApp">
                    <i class="bi bi-whatsapp"></i>
                  </button>
                  <button class="btn btn-xs btn-outline-primary" (click)="edit(c)"><i class="bi bi-pencil"></i></button>
                  <button class="btn btn-xs btn-outline-danger" (click)="remove(c)"><i class="bi bi-trash"></i></button>
                </div>
              </td>
            </tr>
            <tr *ngIf="filtered.length === 0">
              <td colspan="7" class="text-center text-muted py-4">No collected item records match the filter.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <app-pagination [totalItems]="filtered.length" [pageSize]="pageSize" [currentPage]="page"
                      (pageChange)="page = $event" (pageSizeChange)="pageSize = $event"></app-pagination>
    </div>
  </div>
  `
})
export class CollectedItemsComponent implements OnInit {
  items: any[] = [];
  customers: any[] = [];
  places: any[] = [];
  statusFilter = 'ALL';
  searchText = '';
  page = 1;
  pageSize = 10;
  showForm = false;
  editId: number | null = null;
  form: any = this.emptyForm();

  constructor(public shop: ShopService) {}

  ngOnInit() {
    this.loadAll();
    this.shop.getCustomers().subscribe(res => this.customers = res || []);
    this.shop.getStoragePlaces().subscribe(res => this.places = res || []);
  }

  emptyForm() {
    return {
      customerId: 0, customerName: '', phone: '', itemName: 'Laptop', brandModel: '',
      serialNo: '', accessories: '', problemOrPurpose: '',
      collectedDate: new Date().toISOString().slice(0, 10),
      storagePlaceId: 0, status: 'In Custody', attachmentsJson: '[]'
    };
  }

  loadAll() { this.shop.getCollectedItems().subscribe(res => this.items = res || []); }

  get inCustodyCount() { return this.items.filter(i => i.status !== 'Returned').length; }
  get returnedCount() { return this.items.filter(i => i.status === 'Returned').length; }

  get filtered() {
    return this.items.filter(i => {
      if (this.statusFilter !== 'ALL' && i.status !== this.statusFilter) return false;
      if (this.searchText) {
        const q = this.searchText.toLowerCase();
        return `${i.receiptNo} ${i.customerName} ${i.phone} ${i.itemName} ${i.brandModel} ${i.serialNo}`.toLowerCase().includes(q);
      }
      return true;
    });
  }

  get pagedItems() {
    const start = (this.page - 1) * this.pageSize;
    return this.filtered.slice(start, start + this.pageSize);
  }

  onCustomerSelect() {
    const c = this.customers.find(x => x.id === this.form.customerId);
    if (c) {
      this.form.customerName = c.firmName ? `${c.firmName} (${c.name})` : c.name;
      this.form.phone = c.phone;
    }
  }

  openForm() {
    this.editId = null;
    this.form = this.emptyForm();
    if (this.places.length > 0) this.form.storagePlaceId = this.places[0].id;
    this.showForm = true;
  }

  edit(c: any) {
    this.editId = c.id;
    this.form = { ...c };
    this.showForm = true;
  }

  save() {
    if (!this.form.customerName || !this.form.itemName) return;
    const obs = this.editId ? this.shop.updateCollectedItem(this.editId, this.form) : this.shop.addCollectedItem(this.form);
    obs.subscribe(() => {
      this.shop.showAlert('success', 'Custody Saved', 'Customer collected item recorded!');
      this.showForm = false;
      this.loadAll();
    });
  }

  markReturned(c: any) {
    this.shop.openConfirm('Mark Device Returned', `Confirm "${c.itemName} (${c.receiptNo})" has been handed back to ${c.customerName}?`, () => {
      this.shop.markCollectedItemReturned(c.id, {
        returnDate: new Date().toISOString().slice(0, 10),
        returnNotes: 'Handed over in good working condition'
      }).subscribe(() => {
        this.shop.showAlert('success', 'Returned', 'Device marked as returned!');
        this.loadAll();
      });
    }, 'Confirm Return');
  }

  sendWhatsAppReceipt(c: any) {
    const co = this.shop.settings.companyName || 'Tech Hub Systems';
    const msg = `*${co.toUpperCase()} - ITEM CUSTODY RECEIPT*
Receipt No: *${c.receiptNo}*
Customer: ${c.customerName}
Device: ${c.itemName} (${c.brandModel})
Serial: ${c.serialNo || 'N/A'}
Accessories: ${c.accessories || 'None'}
Storage Shelf: ${c.storagePlaceName}
Status: *${c.status}*
Thank you!`;
    this.shop.sendWhatsAppMsg(c.phone, msg);
  }

  remove(c: any) {
    this.shop.openConfirm('Delete Record', `Delete custody record ${c.receiptNo}?`, () => {
      this.shop.deleteCollectedItem(c.id).subscribe(() => { this.shop.showAlert('info', 'Deleted', 'Record removed.'); this.loadAll(); });
    });
  }
}

// =========================================================================
// POINT 5 & 6: WHATSAPP GREETING / BROCHURE IMAGE & PROMO VIDEO STUDIO
// =========================================================================
@Component({
  selector: 'app-promo-studio',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="container py-4">
    <div class="page-header-bar">
      <div>
        <h4 class="page-title"><i class="bi bi-stars me-2 text-primary"></i>Brochure / WhatsApp Image &amp; Promo Video Studio</h4>
        <small class="text-muted">Design rich brochures, posters &amp; festival greetings with visual effects, 360&deg; content rotation, custom fonts, and promo videos</small>
      </div>
      <div class="btn-group btn-group-sm">
        <button class="btn" [class.btn-primary]="activeTab==='CARD'" [class.btn-outline-primary]="activeTab!=='CARD'" (click)="switchTab('CARD')">
          <i class="bi bi-image-fill me-1"></i>Brochure &amp; Greeting Image Designer
        </button>
        <button class="btn" [class.btn-primary]="activeTab==='VIDEO'" [class.btn-outline-primary]="activeTab!=='VIDEO'" (click)="switchTab('VIDEO')">
          <i class="bi bi-film me-1"></i>Multi-Image Promo Video Studio
        </button>
      </div>
    </div>

    <!-- =================================================================== -->
    <!-- POINT 5: BROCHURE & GREETING IMAGE DESIGNER                         -->
    <!-- =================================================================== -->
    <div class="row g-4" *ngIf="activeTab === 'CARD'">
      <div class="col-lg-5">
        <div class="card-pro p-4 h-100" style="max-height: 84vh; overflow-y: auto;">
          <h6 class="fw-bold text-primary mb-3"><i class="bi bi-palette2 me-1"></i>Brochure &amp; Poster Designer</h6>

          <!-- Occasion / Brochure Presets & Format -->
          <div class="row g-2 mb-2">
            <div class="col-md-6">
              <label class="form-label small fw-bold">Template Preset</label>
              <select class="form-select form-select-sm" [(ngModel)]="occasionPreset" (change)="applyOccasionPreset()">
                <option value="brochure">Product / Service Brochure</option>
                <option value="offer">Mega Sale / Offer Poster</option>
                <option value="christmas">Merry Christmas</option>
                <option value="newyear">Happy New Year</option>
                <option value="onam">Happy Onam</option>
                <option value="diwali">Happy Diwali</option>
                <option value="eid">Eid Mubarak</option>
                <option value="anniversary">Company Anniversary</option>
              </select>
            </div>
            <div class="col-md-6">
              <label class="form-label small fw-bold">Canvas Size &amp; Aspect</label>
              <select class="form-select form-select-sm" [(ngModel)]="canvasFormat" (change)="updateCanvasDimensions()">
                <option value="square">WhatsApp Square (1080 &times; 1080)</option>
                <option value="portrait">Brochure / Portrait (1080 &times; 1350)</option>
                <option value="landscape">Wide Banner (1200 &times; 675)</option>
              </select>
            </div>
          </div>

          <div class="d-flex flex-wrap gap-3 mb-2 small">
            <div class="form-check">
              <input class="form-check-input" type="checkbox" id="chkBorderless" [(ngModel)]="borderlessMode" (change)="renderCardCanvas()">
              <label class="form-check-label fw-semibold" for="chkBorderless">Full-Bleed Image (No Outer Frame)</label>
            </div>
            <div class="form-check">
              <input class="form-check-input" type="checkbox" id="chkShowBrand" [(ngModel)]="showBrandHeader" (change)="renderCardCanvas()">
              <label class="form-check-label fw-semibold" for="chkShowBrand">Stamp Company Logo &amp; Contact</label>
            </div>
          </div>

          <button class="btn btn-ai-glow btn-sm w-100 mb-3" (click)="generateAiCardText()">
            <i class="bi bi-magic me-1"></i>AI Generate Brochure / Greeting Copy
          </button>

          <!-- Brochure / Greeting Text -->
          <div class="mb-2">
            <label class="form-label small fw-bold">Headline</label>
            <input class="form-control form-control-sm" [(ngModel)]="cardHeadline" (input)="renderCardCanvas()">
          </div>
          <div class="mb-2">
            <label class="form-label small fw-bold">Body Message / Brochure Highlights</label>
            <textarea class="form-control form-control-sm" rows="2" [(ngModel)]="cardBodyText" (input)="renderCardCanvas()"></textarea>
          </div>
          <div class="row g-2 mb-2">
            <div class="col-md-7">
              <label class="form-label small fw-bold">Offer / Price Tagline (Optional)</label>
              <input class="form-control form-control-sm" [(ngModel)]="promoBadgeText" (input)="renderCardCanvas()" placeholder="e.g., UP TO 30% OFF • FREE DEMO">
            </div>
            <div class="col-md-5">
              <label class="form-label small fw-bold">Badge Style</label>
              <select class="form-select form-select-sm" [(ngModel)]="badgeStyle" (change)="renderCardCanvas()">
                <option value="none">None</option>
                <option value="pill">Floating Pill</option>
                <option value="ribbon">Corner Ribbon</option>
                <option value="starburst">Starburst Seal</option>
              </select>
            </div>
          </div>

          <!-- Brochure Visual Effects & Overlays -->
          <div class="p-2 rounded-3 border bg-light mb-2">
            <div class="small fw-bold text-primary mb-2"><i class="bi bi-stars me-1"></i>Brochure Visual Effects &amp; Overlays</div>
            <div class="row g-2 mb-2">
              <div class="col-md-6">
                <label class="form-label small fw-semibold mb-1">Graphic Overlay Effect</label>
                <select class="form-select form-select-sm" [(ngModel)]="visualEffect" (change)="renderCardCanvas()">
                  <option value="none">None (Clean)</option>
                  <option value="glass-card">Frosted Glass Content Card</option>
                  <option value="bokeh-glow">Bokeh Light Orbs</option>
                  <option value="sunburst">Radial Sunburst Rays</option>
                  <option value="geometric">Modern Geometric Accents</option>
                  <option value="diagonal-split">Diagonal Brochure Split</option>
                  <option value="sparkle-stars">Festive Sparkles &amp; Stars</option>
                  <option value="tech-grid">Tech Circuit / Grid Mesh</option>
                  <option value="vignette">Studio Spotlight Vignette</option>
                </select>
              </div>
              <div class="col-md-6">
                <label class="form-label small fw-semibold mb-1">Text Style Effect</label>
                <select class="form-select form-select-sm" [(ngModel)]="textEffect" (change)="renderCardCanvas()">
                  <option value="shadow">Soft Drop Shadow</option>
                  <option value="neon-glow">Neon Glow Aura</option>
                  <option value="outline">Bold Contrast Outline</option>
                  <option value="3d-extrude">3D Extruded Block</option>
                  <option value="gold-emboss">Metallic Gold Emboss</option>
                </select>
              </div>
            </div>
            <div class="row g-2">
              <div class="col-md-6">
                <label class="form-label small fw-semibold mb-1">Photo Filter</label>
                <select class="form-select form-select-sm" [(ngModel)]="photoFilter" (change)="renderCardCanvas()">
                  <option value="none">Original Photo</option>
                  <option value="vivid">Vivid &amp; High Contrast</option>
                  <option value="warm">Warm Golden Tone</option>
                  <option value="cool">Cool Tech Blue</option>
                  <option value="grayscale">Monochrome B&amp;W</option>
                  <option value="soft-blur">Soft Artistic Blur</option>
                </select>
              </div>
              <div class="col-md-6">
                <label class="form-label small fw-semibold mb-1">Effect Intensity: {{ effectIntensity }}%</label>
                <input type="range" class="form-range" min="10" max="100" [(ngModel)]="effectIntensity" (input)="renderCardCanvas()">
              </div>
            </div>
          </div>

          <!-- Typography, 360° Content Rotation & Position Controls -->
          <div class="p-2 rounded-3 border bg-light mb-2">
            <div class="small fw-bold text-primary mb-2"><i class="bi bi-arrow-repeat me-1"></i>Typography &amp; 360&deg; Content Direction Rotation</div>
            <div class="row g-2 mb-2">
              <div class="col-md-6">
                <label class="form-label small fw-semibold mb-1">Font Family</label>
                <select class="form-select form-select-sm" [(ngModel)]="fontFamily" (change)="renderCardCanvas()">
                  <option value="Georgia, serif">Classic Serif (Georgia)</option>
                  <option value="'Playfair Display', 'Times New Roman', serif">Royal Editorial Serif</option>
                  <option value="'Segoe UI', Arial, sans-serif">Modern Clean Sans</option>
                  <option value="'Trebuchet MS', sans-serif">Rounded Display Sans</option>
                  <option value="'Brush Script MT', cursive">Festive Script / Calligraphic</option>
                  <option value="'Courier New', monospace">Tech Monospace</option>
                </select>
              </div>
              <div class="col-md-6">
                <label class="form-label small fw-semibold mb-1">Headline Size: {{ headlineSize }}px</label>
                <input type="range" class="form-range" min="28" max="76" [(ngModel)]="headlineSize" (input)="renderCardCanvas()">
              </div>
            </div>

            <!-- 360 Degree Content Rotation -->
            <div class="mb-2 p-2 rounded border bg-white">
              <div class="d-flex justify-content-between align-items-center mb-1">
                <label class="form-label small fw-bold text-dark mb-0">
                  <i class="bi bi-arrow-clockwise text-primary me-1"></i>360&deg; Content Rotation: <span class="text-primary">{{ contentRotation }}&deg;</span>
                </label>
                <div class="btn-group btn-group-xs">
                  <button type="button" class="btn btn-outline-secondary py-0 px-1" (click)="setRotation(0)" title="0° Horizontal">0&deg;</button>
                  <button type="button" class="btn btn-outline-secondary py-0 px-1" (click)="setRotation(45)" title="45° Diagonal">45&deg;</button>
                  <button type="button" class="btn btn-outline-secondary py-0 px-1" (click)="setRotation(90)" title="90° Vertical Down">90&deg;</button>
                  <button type="button" class="btn btn-outline-secondary py-0 px-1" (click)="setRotation(180)" title="180° Inverted">180&deg;</button>
                  <button type="button" class="btn btn-outline-secondary py-0 px-1" (click)="setRotation(270)" title="270° Vertical Up">270&deg;</button>
                  <button type="button" class="btn btn-outline-secondary py-0 px-1" (click)="setRotation(315)" title="315° Tilted">315&deg;</button>
                </div>
              </div>
              <input type="range" class="form-range mb-0" min="0" max="360" step="1" [(ngModel)]="contentRotation" (input)="renderCardCanvas()">
            </div>

            <div class="row g-2">
              <div class="col-md-4">
                <label class="form-label small fw-semibold mb-1">Script Flow</label>
                <select class="form-select form-select-sm" [(ngModel)]="textDirection" (change)="renderCardCanvas()">
                  <option value="ltr">Left-to-Right (LTR)</option>
                  <option value="rtl">Right-to-Left (RTL)</option>
                </select>
              </div>
              <div class="col-md-4">
                <label class="form-label small fw-semibold mb-1">Horizontal Align</label>
                <select class="form-select form-select-sm" [(ngModel)]="textAlign" (change)="renderCardCanvas()">
                  <option value="center">Center</option>
                  <option value="left">Left</option>
                  <option value="right">Right</option>
                </select>
              </div>
              <div class="col-md-4">
                <label class="form-label small fw-semibold mb-1">Vertical Position</label>
                <select class="form-select form-select-sm" [(ngModel)]="verticalPos" (change)="renderCardCanvas()">
                  <option value="top">Top</option>
                  <option value="middle">Middle</option>
                  <option value="bottom">Bottom</option>
                </select>
              </div>
            </div>
          </div>

          <!-- Custom Colors -->
          <div class="p-2 rounded-3 border bg-light mb-2">
            <div class="small fw-bold text-primary mb-2"><i class="bi bi-eyedropper me-1"></i>Text, Accent &amp; Backdrop Colors</div>
            <div class="row g-2 text-center">
              <div class="col-3">
                <label class="form-label small d-block mb-1">Headline</label>
                <input type="color" class="form-control form-control-color w-100" [(ngModel)]="headlineColor" (input)="renderCardCanvas()">
              </div>
              <div class="col-3">
                <label class="form-label small d-block mb-1">Message</label>
                <input type="color" class="form-control form-control-color w-100" [(ngModel)]="bodyColor" (input)="renderCardCanvas()">
              </div>
              <div class="col-3">
                <label class="form-label small d-block mb-1">Bg Start</label>
                <input type="color" class="form-control form-control-color w-100" [(ngModel)]="bgStartColor" (input)="renderCardCanvas()">
              </div>
              <div class="col-3">
                <label class="form-label small d-block mb-1">Bg End</label>
                <input type="color" class="form-control form-control-color w-100" [(ngModel)]="bgEndColor" (input)="renderCardCanvas()">
              </div>
            </div>
          </div>

          <!-- Background Image Picker -->
          <div class="p-2 rounded-3 border bg-light mb-3">
            <div class="small fw-bold text-dark mb-2"><i class="bi bi-image me-1 text-primary"></i>Background Photo &amp; Tint Overlay ({{ bgOverlayOpacity }}%)</div>
            <input type="range" class="form-range mb-2" min="0" max="85" [(ngModel)]="bgOverlayOpacity" (input)="renderCardCanvas()">
            <div class="d-flex flex-wrap gap-2">
              <label class="btn btn-xs btn-primary mb-0">
                <i class="bi bi-upload me-1"></i>Upload Background Image
                <input type="file" accept="image/*" hidden (change)="onCardImageSelected($event)">
              </label>
              <button type="button" class="btn btn-xs btn-outline-dark" (click)="searchGoogleImages()">
                <i class="bi bi-google me-1"></i>Search Photos
              </button>
              <button *ngIf="cardBgImage" type="button" class="btn btn-xs btn-outline-danger" (click)="clearCardImage()">
                Remove Photo
              </button>
            </div>
          </div>

          <!-- Download & WhatsApp Share -->
          <div class="row g-2 align-items-end">
            <div class="col-md-5">
              <label class="form-label small fw-bold">WhatsApp No (Optional)</label>
              <input class="form-control form-control-sm" [(ngModel)]="sharePhone" placeholder="10-digit mobile">
            </div>
            <div class="col-md-7 d-flex gap-2">
              <button class="btn btn-primary btn-sm flex-grow-1 fw-semibold" (click)="downloadCardPng()">
                <i class="bi bi-download me-1"></i>Save PNG
              </button>
              <button class="btn btn-whatsapp btn-sm flex-grow-1 fw-semibold" (click)="shareCardWhatsApp()">
                <i class="bi bi-whatsapp me-1"></i>Send WhatsApp
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="col-lg-7">
        <div class="card-pro p-4 h-100 text-center d-flex flex-column justify-content-center">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <span class="fw-bold text-dark small"><i class="bi bi-eye me-1 text-primary"></i>Live Brochure / Greeting Preview ({{ canvasWidth }} &times; {{ canvasHeight }} &bull; {{ contentRotation }}&deg;)</span>
            <span class="badge bg-success-subtle text-success border">Ready for WhatsApp &amp; Print</span>
          </div>
          <div class="mx-auto" style="max-width: 540px; width: 100%;">
            <canvas id="wishesCardCanvas" [width]="canvasWidth" [height]="canvasHeight" class="w-100 rounded-3 shadow-sm"></canvas>
          </div>
        </div>
      </div>
    </div>

    <!-- =================================================================== -->
    <!-- POINT 6: MULTI-IMAGE THEMED PROMO VIDEO STUDIO                      -->
    <!-- =================================================================== -->
    <div class="row g-4" *ngIf="activeTab === 'VIDEO'">
      <div class="col-lg-6">
        <div class="card-pro p-4 h-100">
          <h6 class="fw-bold text-primary mb-3"><i class="bi bi-camera-reels me-1"></i>Create Promo Video From Your Input Images</h6>

          <div class="row g-2 mb-2">
            <div class="col-md-6">
              <label class="form-label small fw-bold">Video Theme</label>
              <select class="form-select form-select-sm" [(ngModel)]="videoTheme" (change)="drawVideoFrame(0)">
                <option value="sky-wave">Light Sky Corporate Wave</option>
                <option value="festive-gold">Festive Celebration Gold</option>
                <option value="emerald-tech">Emerald Tech Showcase</option>
                <option value="royal-violet">Royal Violet Spotlight</option>
                <option value="sunset-offer">Warm Coral Mega Offer</option>
              </select>
            </div>
            <div class="col-md-6">
              <label class="form-label small fw-bold">Upload Input Images (Slides)</label>
              <label class="btn btn-sm btn-outline-primary w-100 mb-0">
                <i class="bi bi-images me-1"></i>Select Photos ({{ slideImages.length }} selected)
                <input type="file" multiple accept="image/*" hidden (change)="onVideoImagesSelected($event)">
              </label>
            </div>
          </div>

          <div class="mb-2">
            <label class="form-label small fw-bold">Video Headline</label>
            <input class="form-control form-control-sm" [(ngModel)]="promoTitle" (input)="drawVideoFrame(0)">
          </div>
          <div class="mb-2">
            <label class="form-label small fw-bold">Sub-Headline / Offer Details</label>
            <input class="form-control form-control-sm" [(ngModel)]="promoSubtitle" (input)="drawVideoFrame(0)">
          </div>
          <div class="mb-3">
            <label class="form-label small fw-bold">WhatsApp Share Caption</label>
            <textarea class="form-control form-control-sm" rows="2" [(ngModel)]="promoCaption"></textarea>
          </div>

          <div class="d-flex flex-wrap gap-2 mb-2">
            <button class="btn btn-primary btn-sm fw-semibold" [disabled]="recording" (click)="recordCanvasPromoVideo()">
              <i class="bi bi-record-circle-fill me-1"></i>{{ recording ? 'Rendering 5s Video...' : 'Render & Save Video' }}
            </button>
            <button *ngIf="lastRenderedVideoUrl" class="btn btn-whatsapp btn-sm fw-semibold" (click)="shareVideoOnWhatsApp(lastRenderedVideoUrl, promoCaption)">
              <i class="bi bi-whatsapp me-1"></i>Send Video on WhatsApp
            </button>
            <label class="btn btn-outline-secondary btn-sm mb-0">
              <i class="bi bi-upload me-1"></i>Upload MP4/WebM
              <input type="file" accept="video/*" hidden (change)="uploadPromoVideoFile($event)">
            </label>
          </div>

          <canvas id="promoCanvas" width="640" height="360" class="w-100 rounded-3 border mt-2 shadow-sm"></canvas>
        </div>
      </div>

      <!-- Right: Saved Promo Videos Gallery -->
      <div class="col-lg-6">
        <div class="card-pro p-4 h-100">
          <h6 class="fw-bold text-dark mb-3"><i class="bi bi-collection-play-fill me-1 text-primary"></i>Saved Promo Videos Gallery ({{ videos.length }})</h6>
          <div *ngIf="videos.length === 0" class="text-center text-muted py-5">
            <i class="bi bi-film fs-1 d-block mb-2 opacity-50"></i>
            No promo videos saved yet. Add input images, choose a theme, and render your video on the left.
          </div>
          <div class="row g-3">
            <div class="col-12" *ngFor="let v of videos">
              <div class="p-3 rounded-3 border bg-light">
                <div class="d-flex justify-content-between align-items-center mb-2">
                  <div>
                    <b class="text-dark">{{ v.title }}</b>
                    <span class="badge bg-primary-subtle text-primary ms-2">{{ v.theme }}</span>
                  </div>
                  <button class="btn btn-xs btn-outline-danger" (click)="deleteVideo(v)"><i class="bi bi-trash"></i></button>
                </div>
                <video *ngIf="v.fileUrl" [src]="shop.resolveFileUrl(v.fileUrl)" controls class="w-100 rounded border bg-dark mb-2" style="max-height: 200px;"></video>
                <p class="small text-muted mb-2" style="white-space: pre-line;">{{ v.caption }}</p>
                <div class="d-flex flex-wrap gap-2">
                  <a *ngIf="v.fileUrl" [href]="shop.resolveFileUrl(v.fileUrl)" download class="btn btn-xs btn-outline-primary"><i class="bi bi-download me-1"></i>Download Video</a>
                  <button class="btn btn-xs btn-whatsapp" (click)="shareVideoOnWhatsApp(v.fileUrl, v.caption)"><i class="bi bi-whatsapp me-1"></i>Send to WhatsApp</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
  `
})
export class PromoStudioComponent implements OnInit {
  activeTab: 'CARD' | 'VIDEO' = 'CARD';

  // Brochure & WhatsApp Occasion Image Creator State
  occasionPreset = 'brochure';
  canvasFormat: 'square' | 'portrait' | 'landscape' = 'square';
  canvasWidth = 1080;
  canvasHeight = 1080;
  borderlessMode = true;
  showBrandHeader = true;

  cardHeadline = 'NEXT-GEN TECH & SECURITY SOLUTIONS';
  cardBodyText = 'Enterprise Laptops • HD CCTV Surveillance • Pure Sine Wave Inverters & UPS Systems. Sales, Installation & AMC Support.';
  promoBadgeText = 'SPECIAL OFFER • CALL FOR QUOTE';
  badgeStyle: 'none' | 'pill' | 'ribbon' | 'starburst' = 'pill';

  // Visual Effects
  visualEffect: 'none' | 'glass-card' | 'bokeh-glow' | 'sunburst' | 'geometric' | 'diagonal-split' | 'sparkle-stars' | 'tech-grid' | 'vignette' = 'glass-card';
  textEffect: 'shadow' | 'neon-glow' | 'outline' | '3d-extrude' | 'gold-emboss' = 'shadow';
  photoFilter: 'none' | 'vivid' | 'warm' | 'cool' | 'grayscale' | 'soft-blur' = 'none';
  effectIntensity = 60;

  // Typography & 360 Rotation
  fontFamily = "'Segoe UI', Arial, sans-serif";
  headlineSize = 54;
  contentRotation = 0;
  textDirection: 'ltr' | 'rtl' = 'ltr';
  textAlign: 'left' | 'center' | 'right' = 'center';
  verticalPos: 'top' | 'middle' | 'bottom' = 'middle';

  headlineColor = '#fef08a';
  bodyColor = '#ffffff';
  bgStartColor = '#0f172a';
  bgEndColor = '#0284c7';
  bgOverlayOpacity = 35;

  cardBgImage: HTMLImageElement | null = null;
  companyLogoImg: HTMLImageElement | null = null;
  sharePhone = '';

  // Point 6: Multi-Image Video State
  videoTheme = 'sky-wave';
  slideImages: HTMLImageElement[] = [];
  promoTitle = 'TECH HUB SYSTEMS - MEGA TECH FEST';
  promoSubtitle = 'Laptops • CCTV Security • Pure Sine Wave Inverters';
  promoCaption = 'Check out our latest offers! Contact us today for best pricing & installation.';
  videos: any[] = [];
  recording = false;
  lastRenderedVideoUrl = '';

  constructor(public shop: ShopService) {}

  ngOnInit() {
    this.loadVideos();
    if (this.shop.settings.companyLogoBase64) {
      const img = new Image();
      img.onload = () => { this.companyLogoImg = img; this.renderCardCanvas(); };
      img.src = this.shop.settings.companyLogoBase64;
    }
    setTimeout(() => this.renderCardCanvas(), 120);
  }

  switchTab(tab: 'CARD' | 'VIDEO') {
    this.activeTab = tab;
    setTimeout(() => {
      if (tab === 'CARD') this.renderCardCanvas();
      else this.drawVideoFrame(0);
    }, 80);
  }

  loadVideos() { this.shop.getPromoVideos().subscribe(res => this.videos = res || []); }

  setRotation(deg: number) {
    this.contentRotation = deg;
    this.renderCardCanvas();
  }

  updateCanvasDimensions() {
    if (this.canvasFormat === 'square') { this.canvasWidth = 1080; this.canvasHeight = 1080; }
    else if (this.canvasFormat === 'portrait') { this.canvasWidth = 1080; this.canvasHeight = 1350; }
    else { this.canvasWidth = 1200; this.canvasHeight = 675; }
    setTimeout(() => this.renderCardCanvas(), 40);
  }

  applyOccasionPreset() {
    const presets: any = {
      brochure: {
        headline: 'NEXT-GEN TECH & SECURITY SOLUTIONS',
        body: 'Enterprise Laptops • HD CCTV Surveillance • Pure Sine Wave Inverters & UPS Systems. Sales, Installation & AMC Support.',
        badge: 'SPECIAL OFFER • CALL FOR QUOTE',
        badgeStyle: 'pill',
        effect: 'glass-card',
        textFx: 'shadow',
        c1: '#0f172a', c2: '#0284c7', hCol: '#fef08a', bCol: '#ffffff', font: "'Segoe UI', Arial, sans-serif"
      },
      offer: {
        headline: 'MEGA FESTIVE TECH OFFER!',
        body: 'Unbeatable deals on Laptops, CCTV Surveillance, and Pure Sine Wave Inverters. Limited period!',
        badge: 'SAVE UP TO 30%',
        badgeStyle: 'starburst',
        effect: 'sunburst',
        textFx: '3d-extrude',
        c1: '#9f1239', c2: '#be123c', hCol: '#fef08a', bCol: '#ffffff', font: "'Trebuchet MS', sans-serif"
      },
      christmas: {
        headline: 'Merry Christmas & Happy Holidays!',
        body: 'May the joy, warmth, and peace of Christmas fill your home and bring success in the year ahead.',
        badge: 'SEASON’S GREETINGS',
        badgeStyle: 'ribbon',
        effect: 'sparkle-stars',
        textFx: 'gold-emboss',
        c1: '#7f1d1d', c2: '#14532d', hCol: '#fef08a', bCol: '#ffffff', font: 'Georgia, serif'
      },
      newyear: {
        headline: 'Happy New Year 2027!',
        body: 'Wishing you a year filled with fresh opportunities, good health, and boundless success.',
        badge: 'WELCOME 2027',
        badgeStyle: 'pill',
        effect: 'bokeh-glow',
        textFx: 'neon-glow',
        c1: '#0f172a', c2: '#1d4ed8', hCol: '#fde047', bCol: '#f8fafc', font: "'Playfair Display', 'Times New Roman', serif"
      },
      onam: {
        headline: 'Happy & Prosperous Onam!',
        body: 'May the spirit of King Mahabali bless your home with abundance, harmony, and happiness.',
        badge: 'ONAM ASHAMSAGAL',
        badgeStyle: 'pill',
        effect: 'sunburst',
        textFx: 'gold-emboss',
        c1: '#92400e', c2: '#065f46', hCol: '#fef08a', bCol: '#ffffff', font: 'Georgia, serif'
      },
      diwali: {
        headline: 'Happy Diwali — Festival of Lights!',
        body: 'May the divine glow of diyas illuminate your life with prosperity, joy, and good fortune.',
        badge: 'SHUBH DEEPAVALI',
        badgeStyle: 'starburst',
        effect: 'bokeh-glow',
        textFx: 'gold-emboss',
        c1: '#7c2d12', c2: '#b45309', hCol: '#fef08a', bCol: '#fffbeb', font: 'Georgia, serif'
      },
      eid: {
        headline: 'Eid Mubarak!',
        body: 'Wishing you and your loved ones peace, blessings, and happiness on this joyous occasion.',
        badge: 'EID GREETINGS',
        badgeStyle: 'pill',
        effect: 'sparkle-stars',
        textFx: 'gold-emboss',
        c1: '#064e3b', c2: '#0f766e', hCol: '#fde68a', bCol: '#ecfdf5', font: "'Playfair Display', 'Times New Roman', serif"
      },
      anniversary: {
        headline: 'Celebrating Another Milestone!',
        body: 'Thank you for your continued trust and partnership. Enjoy special anniversary privileges with us!',
        badge: 'ANNIVERSARY SPECIAL',
        badgeStyle: 'ribbon',
        effect: 'diagonal-split',
        textFx: 'shadow',
        c1: '#1e1b4b', c2: '#4338ca', hCol: '#fde047', bCol: '#eef2ff', font: "'Segoe UI', Arial, sans-serif"
      }
    };
    const p = presets[this.occasionPreset];
    if (p) {
      this.cardHeadline = p.headline;
      this.cardBodyText = p.body;
      this.promoBadgeText = p.badge;
      this.badgeStyle = p.badgeStyle;
      this.visualEffect = p.effect;
      this.textEffect = p.textFx;
      this.bgStartColor = p.c1;
      this.bgEndColor = p.c2;
      this.headlineColor = p.hCol;
      this.bodyColor = p.bCol;
      this.fontFamily = p.font;
      this.renderCardCanvas();
    }
  }

  generateAiCardText() {
    this.shop.generateAiCardCopy({
      cardType: this.occasionPreset,
      occasionOrTitle: this.occasionPreset.toUpperCase(),
      offerOrHighlight: this.cardBodyText
    }).subscribe(res => {
      this.cardHeadline = res.headline || this.cardHeadline;
      this.cardBodyText = res.bodyText || res.subheadline || this.cardBodyText;
      this.renderCardCanvas();
      this.shop.showAlert('success', 'AI Copy Generated', 'Updated brochure / greeting text!');
    });
  }

  onCardImageSelected(event: any) {
    const file: File = event.target?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => { this.cardBgImage = img; this.renderCardCanvas(); };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  }

  clearCardImage() {
    this.cardBgImage = null;
    this.renderCardCanvas();
  }

  searchGoogleImages() {
    const query = encodeURIComponent(`${this.occasionPreset} brochure background wallpaper hd`);
    window.open(`https://www.google.com/search?tbm=isch&q=${query}`, '_blank');
  }

  private getCanvasFilterString(): string {
    switch (this.photoFilter) {
      case 'vivid': return 'contrast(1.22) saturate(1.35)';
      case 'warm': return 'sepia(0.28) saturate(1.25) brightness(1.04)';
      case 'cool': return 'hue-rotate(15deg) saturate(1.15) contrast(1.08)';
      case 'grayscale': return 'grayscale(1) contrast(1.15)';
      case 'soft-blur': return 'blur(4px) brightness(0.96)';
      default: return 'none';
    }
  }

  private drawVisualEffectOverlay(ctx: CanvasRenderingContext2D, W: number, H: number) {
    const alpha = Math.min(1, Math.max(0.1, this.effectIntensity / 100));
    ctx.save();

    if (this.visualEffect === 'bokeh-glow') {
      const orbs = [
        { x: W * 0.18, y: H * 0.25, r: W * 0.14 },
        { x: W * 0.82, y: H * 0.22, r: W * 0.18 },
        { x: W * 0.75, y: H * 0.78, r: W * 0.15 },
        { x: W * 0.22, y: H * 0.80, r: W * 0.12 },
        { x: W * 0.50, y: H * 0.15, r: W * 0.10 }
      ];
      for (const o of orbs) {
        const g = ctx.createRadialGradient(o.x, o.y, 4, o.x, o.y, o.r);
        g.addColorStop(0, `rgba(255, 255, 255, ${0.42 * alpha})`);
        g.addColorStop(0.6, `rgba(254, 240, 138, ${0.18 * alpha})`);
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (this.visualEffect === 'sunburst') {
      ctx.translate(W / 2, H / 2);
      const rays = 24;
      const radius = Math.hypot(W, H);
      for (let i = 0; i < rays; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        const a1 = (i * 2 * Math.PI) / rays;
        const a2 = ((i + 0.45) * 2 * Math.PI) / rays;
        ctx.arc(0, 0, radius, a1, a2);
        ctx.closePath();
        ctx.fillStyle = `rgba(255, 255, 255, ${0.14 * alpha})`;
        ctx.fill();
      }
    } else if (this.visualEffect === 'geometric') {
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.28 * alpha})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(W - 90, 90, 190, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(90, H - 90, 220, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 255, 255, ${0.12 * alpha})`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(W * 0.36, 0);
      ctx.lineTo(0, H * 0.36);
      ctx.closePath();
      ctx.fill();
    } else if (this.visualEffect === 'diagonal-split') {
      ctx.fillStyle = `rgba(15, 23, 42, ${0.42 * alpha})`;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.56);
      ctx.lineTo(W, H * 0.34);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = this.headlineColor;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.56);
      ctx.lineTo(W, H * 0.34);
      ctx.stroke();
    } else if (this.visualEffect === 'sparkle-stars') {
      const pts = [
        [0.12, 0.20, 18], [0.86, 0.18, 22], [0.90, 0.48, 14], [0.10, 0.55, 16],
        [0.24, 0.14, 12], [0.76, 0.30, 15], [0.16, 0.82, 20], [0.85, 0.80, 18],
        [0.50, 0.12, 16], [0.64, 0.85, 13], [0.35, 0.86, 14]
      ];
      ctx.fillStyle = `rgba(254, 240, 138, ${0.85 * alpha})`;
      for (const [px, py, sz] of pts) {
        const cx = W * px;
        const cy = H * py;
        ctx.beginPath();
        ctx.moveTo(cx, cy - sz);
        ctx.quadraticCurveTo(cx, cy, cx + sz, cy);
        ctx.quadraticCurveTo(cx, cy, cx, cy + sz);
        ctx.quadraticCurveTo(cx, cy, cx - sz, cy);
        ctx.quadraticCurveTo(cx, cy, cx, cy - sz);
        ctx.fill();
      }
    } else if (this.visualEffect === 'tech-grid') {
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.14 * alpha})`;
      ctx.lineWidth = 1.5;
      const step = 64;
      for (let x = 0; x <= W; x += step) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      for (let y = 0; y <= H; y += step) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
    } else if (this.visualEffect === 'vignette') {
      const vg = ctx.createRadialGradient(W / 2, H / 2, W * 0.22, W / 2, H / 2, Math.max(W, H) * 0.72);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, `rgba(0, 0, 0, ${0.78 * alpha})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.restore();
  }

  private drawStyledTextLine(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, fillColor: string, isHeadline: boolean) {
    ctx.save();
    if (this.textEffect === 'neon-glow') {
      ctx.shadowColor = fillColor;
      ctx.shadowBlur = isHeadline ? 26 : 14;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(text, x, y);
      ctx.fillStyle = fillColor;
      ctx.fillText(text, x, y);
    } else if (this.textEffect === 'outline') {
      ctx.lineWidth = isHeadline ? 7 : 4;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.lineJoin = 'round';
      ctx.strokeText(text, x, y);
      ctx.fillStyle = fillColor;
      ctx.fillText(text, x, y);
    } else if (this.textEffect === '3d-extrude') {
      const depth = isHeadline ? 5 : 3;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      for (let d = depth; d >= 1; d--) {
        ctx.fillText(text, x + d, y + d);
      }
      ctx.fillStyle = fillColor;
      ctx.fillText(text, x, y);
    } else if (this.textEffect === 'gold-emboss') {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;
      const g = ctx.createLinearGradient(0, y - 34, 0, y + 12);
      g.addColorStop(0, '#fef9c3');
      g.addColorStop(0.5, fillColor);
      g.addColorStop(1, '#b45309');
      ctx.fillStyle = isHeadline ? g : fillColor;
      ctx.fillText(text, x, y);
    } else {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.68)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = fillColor;
      ctx.fillText(text, x, y);
    }
    ctx.restore();
  }

  private drawBadge(ctx: CanvasRenderingContext2D, W: number, H: number) {
    const label = (this.promoBadgeText || '').trim();
    if (!label || this.badgeStyle === 'none') return;

    ctx.save();
    if (this.badgeStyle === 'ribbon') {
      ctx.translate(W - 140, 140);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = this.headlineColor;
      ctx.fillRect(-260, -28, 520, 56);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 21px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label.slice(0, 26), 0, 8);
    } else if (this.badgeStyle === 'starburst') {
      const cx = W - 155;
      const cy = 195;
      const spikes = 16;
      const outerR = 96;
      const innerR = 76;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const ang = (i * Math.PI) / spikes;
        const px = cx + Math.cos(ang) * r;
        const py = cy + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = this.headlineColor;
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 12;
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 18px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      const parts = label.split('•');
      if (parts.length > 1) {
        ctx.fillText(parts[0].trim().slice(0, 14), cx, cy - 4);
        ctx.fillText(parts[1].trim().slice(0, 14), cx, cy + 20);
      } else {
        ctx.fillText(label.slice(0, 15), cx, cy + 6);
      }
    }
    ctx.restore();
  }

  renderCardCanvas() {
    const canvas = document.getElementById('wishesCardCanvas') as HTMLCanvasElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;

    // 1. Gradient backdrop
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, this.bgStartColor);
    grad.addColorStop(1, this.bgEndColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // 2. Full-bleed background photo with optional photo filter
    if (this.cardBgImage) {
      ctx.save();
      ctx.filter = this.getCanvasFilterString();
      const iw = this.cardBgImage.width;
      const ih = this.cardBgImage.height;
      const scale = Math.max(W / iw, H / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.drawImage(this.cardBgImage, (W - dw) / 2, (H - dh) / 2, dw, dh);
      ctx.restore();

      // Contrast tint overlay
      ctx.fillStyle = `rgba(0, 0, 0, ${this.bgOverlayOpacity / 100})`;
      ctx.fillRect(0, 0, W, H);
    }

    // 3. Brochure Graphic Visual Effects Overlay
    this.drawVisualEffectOverlay(ctx, W, H);

    // Optional outer frame
    if (!this.borderlessMode) {
      ctx.save();
      ctx.strokeStyle = this.headlineColor;
      ctx.lineWidth = 10;
      ctx.strokeRect(28, 28, W - 56, H - 56);
      ctx.restore();
    }

    // 4. Company Logo & Name Header (if enabled)
    if (this.showBrandHeader) {
      let sx = 60;
      if (this.companyLogoImg) {
        ctx.drawImage(this.companyLogoImg, 60, 48, 72, 72);
        sx = 148;
      }
      ctx.save();
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 28px Segoe UI, sans-serif';
      ctx.fillText((this.shop.settings.companyName || 'TECH HUB SYSTEMS').toUpperCase(), sx, 84);
      ctx.font = '18px Segoe UI, sans-serif';
      ctx.fillStyle = this.headlineColor;
      ctx.fillText(this.shop.settings.tagline || '', sx, 112);
      ctx.restore();
    }

    // Corner Ribbon / Starburst Badge (non-rotating)
    this.drawBadge(ctx, W, H);

    // 5. Rotatable Content Block (0° - 360° Content Direction Rotation)
    const maxTextWidth = W - 160;
    ctx.font = `bold ${this.headlineSize}px ${this.fontFamily}`;
    const hLines: string[] = [];
    let hLine = '';
    for (const w of (this.cardHeadline || '').split(' ')) {
      const test = hLine + w + ' ';
      if (ctx.measureText(test).width > maxTextWidth && hLine !== '') {
        hLines.push(hLine.trim());
        hLine = w + ' ';
      } else {
        hLine = test;
      }
    }
    if (hLine.trim()) hLines.push(hLine.trim());

    const bodyFontSize = Math.max(22, Math.round(this.headlineSize * 0.48));
    ctx.font = `${bodyFontSize}px ${this.fontFamily}`;
    const bLines: string[] = [];
    let bLine = '';
    for (const w of (this.cardBodyText || '').split(' ')) {
      const test = bLine + w + ' ';
      if (ctx.measureText(test).width > maxTextWidth && bLine !== '') {
        bLines.push(bLine.trim());
        bLine = w + ' ';
      } else {
        bLine = test;
      }
    }
    if (bLine.trim()) bLines.push(bLine.trim());

    const hasPillBadge = Boolean((this.promoBadgeText || '').trim()) && this.badgeStyle === 'pill';
    const pillHeight = hasPillBadge ? 56 : 0;
    const hLineHeight = this.headlineSize * 1.18;
    const bLineHeight = bodyFontSize * 1.38;
    const totalBlockH = pillHeight + (hLines.length * hLineHeight) + 18 + (bLines.length * bLineHeight);

    const centerY = this.verticalPos === 'top'
      ? Math.max(240, 175 + totalBlockH / 2)
      : (this.verticalPos === 'bottom' ? Math.min(H - 130 - totalBlockH / 2, H - 240) : H * 0.50);

    ctx.save();
    ctx.translate(W / 2, centerY);
    ctx.rotate((this.contentRotation * Math.PI) / 180);

    // Optional Frosted Glass Content Card around rotated content
    if (this.visualEffect === 'glass-card') {
      const alpha = Math.min(0.85, Math.max(0.18, (this.effectIntensity / 100) * 0.65));
      const boxW = W - 110;
      const boxH = totalBlockH + 76;
      ctx.save();
      ctx.fillStyle = `rgba(15, 23, 42, ${alpha})`;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if ((ctx as any).roundRect) {
        (ctx as any).roundRect(-boxW / 2, -boxH / 2, boxW, boxH, 26);
      } else {
        ctx.rect(-boxW / 2, -boxH / 2, boxW, boxH);
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.direction = this.textDirection;
    ctx.textAlign = this.textAlign;
    const anchorX = this.textAlign === 'center' ? 0 : (this.textAlign === 'left' ? -(W / 2 - 80) : (W / 2 - 80));
    let cursorY = -totalBlockH / 2;

    // Floating Pill Badge inside rotated content
    if (hasPillBadge) {
      const badgeTxt = this.promoBadgeText.trim().toUpperCase();
      ctx.font = 'bold 20px Segoe UI, sans-serif';
      const tw = ctx.measureText(badgeTxt).width + 44;
      const bx = this.textAlign === 'center' ? -tw / 2 : (this.textAlign === 'left' ? anchorX : anchorX - tw);
      ctx.save();
      ctx.fillStyle = this.headlineColor;
      ctx.beginPath();
      if ((ctx as any).roundRect) (ctx as any).roundRect(bx, cursorY, tw, 40, 20);
      else ctx.rect(bx, cursorY, tw, 40);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(badgeTxt, bx + tw / 2, cursorY + 27);
      ctx.restore();
      cursorY += pillHeight;
    }

    // Draw Headline lines
    cursorY += this.headlineSize * 0.85;
    ctx.font = `bold ${this.headlineSize}px ${this.fontFamily}`;
    for (const line of hLines) {
      this.drawStyledTextLine(ctx, line, anchorX, cursorY, this.headlineColor, true);
      cursorY += hLineHeight;
    }

    cursorY += 10;

    // Draw Body lines
    ctx.font = `${bodyFontSize}px ${this.fontFamily}`;
    for (const line of bLines) {
      this.drawStyledTextLine(ctx, line, anchorX, cursorY, this.bodyColor, false);
      cursorY += bLineHeight;
    }

    ctx.restore();

    // 6. Bottom Contact Footer (if brand header enabled)
    if (this.showBrandHeader) {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
      ctx.fillRect(0, H - 84, W, 84);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = 'bold 20px Segoe UI, sans-serif';
      ctx.fillText(`WhatsApp / Call: ${this.shop.getCompanyPhonesDisplay()}  •  ${this.shop.settings.companyAddress || ''}`, W / 2, H - 35);
      ctx.restore();
    }
  }

  downloadCardPng() {
    const canvas = document.getElementById('wishesCardCanvas') as HTMLCanvasElement;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `${this.occasionPreset}_Brochure_${this.contentRotation}deg.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  shareCardWhatsApp() {
    const canvas = document.getElementById('wishesCardCanvas') as HTMLCanvasElement;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    this.shop.uploadDataUrl(dataUrl, `brochure_${Date.now()}.png`).subscribe({
      next: (up) => {
        const fullUrl = this.shop.resolveFileUrl(up.url);
        const co = this.shop.settings.companyName || 'Tech Hub Systems';
        const msg = `*${this.cardHeadline}*
${this.cardBodyText}

View Brochure Image: ${fullUrl}
— *${co}* (${this.shop.getCompanyPhonesDisplay()})`;
        if (this.sharePhone && this.sharePhone.replace(/\D/g, '').length >= 10) {
          this.shop.sendWhatsAppMsg(this.sharePhone, msg);
        } else {
          window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
        }
      }
    });
  }

  // ---------------- POINT 6 METHODS ----------------
  onVideoImagesSelected(event: any) {
    const files: FileList = event.target?.files;
    if (!files || files.length === 0) return;
    this.slideImages = [];
    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          this.slideImages.push(img);
          this.drawVideoFrame(0);
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    });
    event.target.value = '';
  }

  drawVideoFrame(progress: number) {
    const canvas = document.getElementById('promoCanvas') as HTMLCanvasElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const themes: any = {
      'sky-wave': ['#0284c7', '#38bdf8', '#fef08a'],
      'festive-gold': ['#b45309', '#f59e0b', '#ffffff'],
      'emerald-tech': ['#047857', '#10b981', '#fef9c3'],
      'royal-violet': ['#5b21b6', '#8b5cf6', '#fde047'],
      'sunset-offer': ['#be123c', '#f43f5e', '#fef08a']
    };
    const [c1, c2, highlight] = themes[this.videoTheme] || themes['sky-wave'];

    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (this.slideImages.length > 0) {
      const idx = Math.min(this.slideImages.length - 1, Math.floor(progress * this.slideImages.length));
      const img = this.slideImages[idx];
      ctx.save();
      ctx.globalAlpha = 0.42;
      const scale = 1 + (progress * 0.08);
      const w = canvas.width * scale;
      const h = canvas.height * scale;
      ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
      ctx.restore();
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Segoe UI, sans-serif';
    ctx.fillText((this.shop.settings.companyName || 'TECH HUB SYSTEMS').toUpperCase(), 28, 52);

    ctx.font = 'bold 22px Segoe UI, sans-serif';
    ctx.fillStyle = highlight;
    ctx.fillText((this.promoTitle || '').slice(0, 42), 28, 138);

    ctx.font = '17px Segoe UI, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText((this.promoSubtitle || '').slice(0, 56), 28, 182);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.fillRect(28, 255, 584, 72);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 15px Segoe UI, sans-serif';
    ctx.fillText(`Call / WhatsApp: ${this.shop.getCompanyPhonesDisplay()}`, 44, 285);
    ctx.font = '13px Segoe UI, sans-serif';
    ctx.fillText(this.shop.settings.companyAddress || 'MG Road, Kochi, Kerala', 44, 310);
  }

  recordCanvasPromoVideo() {
    const canvas = document.getElementById('promoCanvas') as HTMLCanvasElement;
    if (!canvas || !(canvas as any).captureStream) {
      this.shop.showAlert('error', 'Not Supported', 'Browser canvas video capture is unavailable.');
      return;
    }
    this.recording = true;
    const stream = (canvas as any).captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      const file = new File([blob], `promo_${Date.now()}.webm`, { type: 'video/webm' });
      this.shop.uploadFile(file, 'videos').subscribe({
        next: (up) => {
          this.lastRenderedVideoUrl = up.url;
          this.shop.addPromoVideo({
            title: this.promoTitle,
            theme: this.videoTheme,
            fileUrl: up.url,
            caption: this.promoCaption
          }).subscribe(() => {
            this.recording = false;
            this.shop.showAlert('success', 'Promo Video Saved', '5-second promo video rendered and saved to gallery!');
            this.loadVideos();
          });
        },
        error: () => { this.recording = false; }
      });
    };

    recorder.start();
    let frame = 0;
    const interval = setInterval(() => {
      frame++;
      this.drawVideoFrame(frame / 120);
      if (frame >= 120) {
        clearInterval(interval);
        recorder.stop();
      }
    }, 33);
  }

  uploadPromoVideoFile(event: any) {
    const file: File = event.target?.files?.[0];
    if (!file) return;
    this.shop.uploadFile(file, 'videos').subscribe(up => {
      this.lastRenderedVideoUrl = up.url;
      this.shop.addPromoVideo({
        title: this.promoTitle || file.name,
        theme: this.videoTheme,
        fileUrl: up.url,
        caption: this.promoCaption
      }).subscribe(() => {
        this.shop.showAlert('success', 'Uploaded', 'Promo video added to gallery!');
        this.loadVideos();
      });
    });
  }

  shareVideoOnWhatsApp(fileUrl: string, caption: string) {
    const fullUrl = this.shop.resolveFileUrl(fileUrl);
    const co = this.shop.settings.companyName || 'Tech Hub Systems';
    const msg = `*${co.toUpperCase()}*
${caption || this.promoCaption}

Watch Promo Video: ${fullUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  }

  deleteVideo(v: any) {
    this.shop.openConfirm('Delete Promo Video', `Remove "${v.title}"?`, () => {
      this.shop.deletePromoVideo(v.id).subscribe(() => { this.shop.showAlert('info', 'Deleted', 'Video removed.'); this.loadVideos(); });
    });
  }
}


// ============================================================================
// 4. AI PRODUCT CATALOG & NEW MODELS EXPLORER (LIVE STOCK + AI RECOMMENDATIONS)
// ============================================================================
@Component({
  selector: 'app-ai-product-catalog',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="container py-4">
    <div class="page-header-bar">
      <div>
        <h4 class="page-title"><i class="bi bi-stars text-warning me-2"></i>AI Product Catalog &amp; Latest Models</h4>
        <small class="text-muted">Browse live store inventory prices &amp; AI-recommended 2026 product models across every category</small>
      </div>
      <div class="d-flex gap-2">
        <button class="btn btn-sm btn-outline-primary" (click)="refreshAll()"><i class="bi bi-arrow-clockwise me-1"></i>Refresh Catalog</button>
      </div>
    </div>

    <div class="ai-banner-box p-3 mb-4">
      <div class="d-flex justify-content-between align-items-center mb-2">
        <span class="fw-bold text-primary small"><i class="bi bi-robot me-1"></i>AI Model &amp; Price Advisor (e.g., "Intel Core Ultra", "4MP ColorVu", "150Ah Tubular", "Pure Sine Wave")</span>
        <span class="badge bg-primary-subtle text-primary">AI Powered</span>
      </div>
      <div class="row g-2">
        <div class="col-md-3">
          <select class="form-select" [(ngModel)]="selectedType" (change)="queryAiCatalog()">
            <option value="">All Product Types ({{ productTypes.length }})</option>
            <option *ngFor="let pt of productTypes" [value]="pt.name">{{ pt.name }}</option>
          </select>
        </div>
        <div class="col-md-7">
          <input class="form-control" [(ngModel)]="aiPrompt" (keyup.enter)="queryAiCatalog()"
                 placeholder="Ask AI for latest models, specs, or price range in any product category...">
        </div>
        <div class="col-md-2 d-grid">
          <button class="btn btn-ai-glow fw-semibold" (click)="queryAiCatalog()"><i class="bi bi-stars me-1"></i>AI Suggest</button>
        </div>
      </div>
      <div class="small text-muted mt-2" *ngIf="aiSummary">
        <i class="bi bi-info-circle-fill text-primary me-1"></i>{{ aiSummary }}
      </div>
    </div>

    <div class="d-flex flex-wrap gap-2 mb-4">
      <button class="btn btn-sm" [ngClass]="selectedType === '' ? 'btn-primary fw-bold' : 'btn-outline-secondary'" (click)="selectCategory('')">
        All Categories ({{ stocks.length }} In-Stock)
      </button>
      <button *ngFor="let pt of productTypes" class="btn btn-sm"
              [ngClass]="selectedType === pt.name ? 'btn-primary fw-bold' : 'btn-outline-secondary'"
              (click)="selectCategory(pt.name)">
        <i class="bi {{ pt.icon || 'bi-cpu' }} me-1"></i>{{ pt.name }} ({{ countStocksForType(pt.name) }})
      </button>
    </div>

    <div class="mb-4">
      <div class="d-flex justify-content-between align-items-center mb-2">
        <h5 class="fw-bold mb-0 text-dark"><i class="bi bi-boxes text-primary me-2"></i>Live Store Models &amp; Selling Prices ({{ filteredLiveStocks.length }})</h5>
        <span class="badge bg-success-subtle text-success">Synced with TechHubDB.xlsx</span>
      </div>
      <div class="row g-3" *ngIf="filteredLiveStocks.length > 0; else noLiveStockTpl">
        <div class="col-md-6 col-lg-4" *ngFor="let s of filteredLiveStocks">
          <div class="card-pro p-3 h-100 d-flex flex-column justify-content-between">
            <div>
              <div class="d-flex justify-content-between align-items-start mb-2">
                <span class="badge bg-primary-subtle text-primary">{{ s.productType }}</span>
                <span class="badge" [ngClass]="s.quantity > 0 ? 'bg-success' : 'bg-danger'">
                  {{ s.quantity > 0 ? ('In Stock: ' + s.quantity) : 'Out of Stock' }}
                </span>
              </div>
              <h6 class="fw-bold text-dark mb-1">{{ s.brand }} {{ s.model }}</h6>
              <p class="small text-muted mb-2">{{ s.specifications || 'Standard commercial configuration' }}</p>
            </div>
            <div class="border-top pt-2 mt-2 d-flex justify-content-between align-items-center">
              <div>
                <div class="small text-muted">Selling Price (+{{ s.gstPercent }}% GST)</div>
                <div class="fs-5 fw-bold text-success">₹{{ s.sellingPrice | number:'1.2-2' }}</div>
              </div>
              <span class="badge bg-light text-dark border">SN: {{ s.serialNo || 'Batch' }}</span>
            </div>
          </div>
        </div>
      </div>
      <ng-template #noLiveStockTpl>
        <div class="card-pro p-4 text-center text-muted small">
          No live stock items currently recorded under <b>{{ selectedType }}</b>. See AI-recommended latest models below!
        </div>
      </ng-template>
    </div>

    <div>
      <div class="d-flex justify-content-between align-items-center mb-2">
        <h5 class="fw-bold mb-0 text-dark"><i class="bi bi-sparkles text-warning me-2"></i>AI-Recommended 2026 New Models &amp; Benchmark Prices ({{ aiRecommendations.length }})</h5>
        <span class="badge bg-warning-subtle text-dark">AI Market Catalog</span>
      </div>
      <div class="row g-3">
        <div class="col-md-6 col-lg-4" *ngFor="let rec of aiRecommendations">
          <div class="card-pro p-3 h-100 d-flex flex-column justify-content-between border-primary">
            <div>
              <div class="d-flex justify-content-between align-items-center mb-2">
                <span class="badge bg-dark text-white">{{ rec.productType }}</span>
                <span class="badge bg-warning text-dark fw-semibold"><i class="bi bi-stars me-1"></i>{{ rec.badge }}</span>
              </div>
              <h6 class="fw-bold text-dark mb-1">{{ rec.brand }} {{ rec.model }}</h6>
              <p class="small text-muted mb-2">{{ rec.specifications }}</p>
              <div class="p-2 rounded bg-light small text-primary mb-2">
                <i class="bi bi-lightbulb-fill me-1"></i>{{ rec.aiInsight }}
              </div>
            </div>
            <div class="border-top pt-2 mt-2 d-flex justify-content-between align-items-center">
              <div>
                <div class="small text-muted">Est. Retail Price (GST {{ rec.gstPercent }}%)</div>
                <div class="fs-5 fw-bold text-primary">₹{{ rec.estimatedPrice | number:'1.2-2' }}</div>
              </div>
              <span class="badge" [ngClass]="rec.inStockQty > 0 ? 'bg-success' : 'bg-secondary'">
                {{ rec.inStockQty > 0 ? ('In Store: ' + rec.inStockQty) : 'Order on Demand' }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
  `
})
export class AiProductCatalogComponent implements OnInit {
  productTypes: any[] = [];
  stocks: any[] = [];
  aiRecommendations: any[] = [];
  selectedType = '';
  aiPrompt = '';
  aiSummary = '';

  constructor(public shop: ShopService) {}

  ngOnInit() {
    this.refreshAll();
  }

  refreshAll() {
    this.shop.getProductTypes().subscribe((res: any[]) => this.productTypes = res || []);
    this.shop.getStocks().subscribe((res: any[]) => this.stocks = res || []);
    this.queryAiCatalog();
  }

  selectCategory(typeName: string) {
    this.selectedType = typeName;
    this.queryAiCatalog();
  }

  countStocksForType(typeName: string): number {
    return this.stocks.filter(s => s.productType === typeName).length;
  }

  get filteredLiveStocks() {
    return this.stocks.filter(s => {
      if (this.selectedType && s.productType !== this.selectedType) return false;
      if (this.aiPrompt.trim()) {
        const q = this.aiPrompt.toLowerCase();
        const hay = `${s.productType} ${s.brand} ${s.model} ${s.specifications}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  queryAiCatalog() {
    this.shop.getAiProductCatalog(this.selectedType, this.aiPrompt).subscribe({
      next: (res: any) => {
        this.aiRecommendations = res?.items || [];
        this.aiSummary = res?.summary || '';
      },
      error: () => {
        this.shop.showAlert('error', 'AI Catalog Unavailable', 'Could not load AI catalog recommendations.');
      }
    });
  }
}
