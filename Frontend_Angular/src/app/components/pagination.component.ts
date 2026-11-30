import { Component, Input, Output, EventEmitter, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="pagination-bar" *ngIf="totalItems > 0">
    <div class="d-flex align-items-center gap-2 small text-muted">
      <span>Showing <b>{{ startIndex + 1 }}</b> to <b>{{ endIndex }}</b> of <b>{{ totalItems }}</b> entries</span>
      <select class="form-select form-select-sm w-auto" [ngModel]="pageSize" (ngModelChange)="onPageSizeChange($event)">
        <option [ngValue]="5">5 / page</option>
        <option [ngValue]="10">10 / page</option>
        <option [ngValue]="20">20 / page</option>
        <option [ngValue]="50">50 / page</option>
      </select>
    </div>

    <nav aria-label="Grid Pagination">
      <ul class="pagination pagination-sm mb-0">
        <li class="page-item" [class.disabled]="currentPage <= 1">
          <button class="page-link" (click)="goToPage(1)" title="First">&laquo;</button>
        </li>
        <li class="page-item" [class.disabled]="currentPage <= 1">
          <button class="page-link" (click)="goToPage(currentPage - 1)">Prev</button>
        </li>
        <li class="page-item" *ngFor="let p of visiblePages" [class.active]="p === currentPage">
          <button class="page-link" (click)="goToPage(p)">{{ p }}</button>
        </li>
        <li class="page-item" [class.disabled]="currentPage >= totalPages">
          <button class="page-link" (click)="goToPage(currentPage + 1)">Next</button>
        </li>
        <li class="page-item" [class.disabled]="currentPage >= totalPages">
          <button class="page-link" (click)="goToPage(totalPages)" title="Last">&raquo;</button>
        </li>
      </ul>
    </nav>
  </div>
  `
})
export class PaginationComponent implements OnChanges {
  @Input() totalItems = 0;
  @Input() pageSize = 5;
  @Input() currentPage = 1;
  @Output() pageChange = new EventEmitter<number>();
  @Output() pageSizeChange = new EventEmitter<number>();

  totalPages = 1;
  visiblePages: number[] = [];

  ngOnChanges() {
    this.totalPages = Math.max(1, Math.ceil(this.totalItems / this.pageSize));
    if (this.currentPage > this.totalPages) this.currentPage = this.totalPages;
    const start = Math.max(1, this.currentPage - 2);
    const end = Math.min(this.totalPages, start + 4);
    this.visiblePages = [];
    for (let i = start; i <= end; i++) this.visiblePages.push(i);
  }

  get startIndex(): number { return (this.currentPage - 1) * this.pageSize; }
  get endIndex(): number { return Math.min(this.totalItems, this.currentPage * this.pageSize); }

  goToPage(page: number) {
    if (page >= 1 && page <= this.totalPages && page !== this.currentPage) {
      this.currentPage = page;
      this.pageChange.emit(page);
    }
  }

  onPageSizeChange(newSize: number) {
    this.pageSize = Number(newSize);
    this.currentPage = 1;
    this.pageSizeChange.emit(this.pageSize);
    this.pageChange.emit(1);
  }
}
