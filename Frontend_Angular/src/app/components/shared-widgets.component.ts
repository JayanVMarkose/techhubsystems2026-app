import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ShopService, AttachmentItem } from '../services/shop.service';

@Component({
  selector: 'app-attachment-manager',
  standalone: true,
  imports: [CommonModule],
  template: `
  <div class="p-3 rounded-3 border bg-light bg-opacity-75">
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
      <span class="fw-bold small text-dark"><i class="bi bi-paperclip me-1 text-primary"></i>{{ label }} ({{ items.length }})</span>
      <div class="d-flex flex-wrap gap-2">
        <label class="btn btn-sm btn-outline-primary mb-0">
          <i class="bi bi-file-earmark-arrow-up me-1"></i>Upload File / Photo / PDF
          <input type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt" hidden (change)="onFilesSelected($event)">
        </label>
        <button type="button" class="btn btn-sm btn-success" (click)="openCameraModal()">
          <i class="bi bi-camera-fill me-1"></i>Live Camera Capture
        </button>
        <label class="btn btn-sm btn-outline-success mb-0" title="Mobile / Device Native Camera">
          <i class="bi bi-phone me-1"></i>Device Camera
          <input type="file" accept="image/*" capture="environment" hidden (change)="onFilesSelected($event)">
        </label>
      </div>
    </div>

    <div *ngIf="uploading" class="small text-primary fw-semibold mb-2">
      <span class="spinner-border spinner-border-sm me-1"></span>Uploading image / attachment to server...
    </div>

    <div *ngIf="items.length === 0 && !uploading" class="small text-muted">
      No files or photos attached yet. Capture live photos via camera or upload bills, serial photos, ID proofs, or warranty cards.
    </div>

    <!-- Image Thumbnails & File Chips -->
    <div class="d-flex flex-wrap gap-2 mt-2" *ngIf="items.length > 0">
      <div *ngFor="let att of items; let i = index" class="border rounded-3 bg-white p-1 shadow-sm d-flex flex-column align-items-center" style="width: 118px;">
        <ng-container *ngIf="isImage(att); else docTpl">
          <img [src]="shop.resolveFileUrl(att.url)" [alt]="att.fileName"
               (click)="previewUrl = shop.resolveFileUrl(att.url); previewName = att.fileName"
               style="width: 106px; height: 74px; object-fit: cover; border-radius: 6px; cursor: pointer;"
               title="Click to enlarge image">
        </ng-container>
        <ng-template #docTpl>
          <a [href]="shop.resolveFileUrl(att.url)" target="_blank"
             class="d-flex align-items-center justify-content-center bg-light rounded-2 text-danger text-decoration-none"
             style="width: 106px; height: 74px;">
            <i class="bi bi-file-earmark-pdf fs-2"></i>
          </a>
        </ng-template>
        <div class="d-flex align-items-center justify-content-between w-100 px-1 pt-1">
          <a [href]="shop.resolveFileUrl(att.url)" target="_blank" class="small text-truncate text-dark text-decoration-none" style="max-width: 78px; font-size: 0.72rem;" [title]="att.fileName">
            {{ att.fileName }}
          </a>
          <button type="button" class="btn-close" style="font-size: 0.55rem;" (click)="removeAt(i)" title="Remove"></button>
        </div>
      </div>
    </div>
  </div>

  <!-- Live Webcam Capture Modal -->
  <div class="modal-backdrop-custom no-print" *ngIf="cameraOpen" (click)="closeCameraModal()">
    <div class="card border-0 shadow-lg rounded-4 modal-card-animate" style="max-width: 560px; width: 94%;" (click)="$event.stopPropagation()">
      <div class="p-3 text-white rounded-top-4 d-flex justify-content-between align-items-center theme-hero-banner">
        <h6 class="mb-0 fw-bold"><i class="bi bi-camera-video-fill me-2"></i>Live Camera Photo Capture</h6>
        <button type="button" class="btn-close btn-close-white" (click)="closeCameraModal()"></button>
      </div>
      <div class="card-body p-3 text-center">
        <div *ngIf="cameraError" class="alert alert-warning small text-start mb-2">
          <i class="bi bi-exclamation-triangle me-1"></i>{{ cameraError }}
        </div>
        <div class="bg-dark rounded-3 overflow-hidden mb-3 position-relative" style="min-height: 260px;">
          <video id="liveCameraVideo" autoplay playsinline muted class="w-100" style="max-height: 340px; object-fit: cover;"></video>
        </div>
        <div class="d-flex justify-content-center gap-2">
          <button type="button" class="btn btn-outline-secondary btn-sm px-3" (click)="closeCameraModal()">Cancel</button>
          <button type="button" class="btn btn-success btn-sm px-4 fw-bold" [disabled]="!!cameraError || uploading" (click)="captureSnapshot()">
            <i class="bi bi-camera-fill me-1"></i>Capture &amp; Attach Photo
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Fullscreen Image Preview Modal -->
  <div class="modal-backdrop-custom no-print" *ngIf="previewUrl" (click)="previewUrl = ''">
    <div class="card border-0 shadow-lg rounded-4 modal-card-animate" style="max-width: 760px; width: 94%;" (click)="$event.stopPropagation()">
      <div class="p-2 px-3 bg-dark text-white rounded-top-4 d-flex justify-content-between align-items-center">
        <span class="small fw-semibold text-truncate">{{ previewName }}</span>
        <div class="d-flex gap-2 align-items-center">
          <a [href]="previewUrl" target="_blank" class="btn btn-xs btn-outline-light">Open Original</a>
          <button type="button" class="btn-close btn-close-white" (click)="previewUrl = ''"></button>
        </div>
      </div>
      <div class="card-body p-2 bg-dark text-center rounded-bottom-4">
        <img [src]="previewUrl" [alt]="previewName" class="img-fluid rounded" style="max-height: 75vh;">
      </div>
    </div>
  </div>
  `
})
export class AttachmentManagerComponent {
  @Input() label = 'Attachments (Photos / Camera / PDFs)';
  @Input() attachmentsJson = '[]';
  @Output() attachmentsJsonChange = new EventEmitter<string>();
  uploading = false;

  cameraOpen = false;
  cameraError = '';
  private mediaStream: MediaStream | null = null;

  previewUrl = '';
  previewName = '';

  constructor(public shop: ShopService) {}

  get items(): AttachmentItem[] {
    return this.shop.parseAttachments(this.attachmentsJson);
  }

  isImage(att: AttachmentItem): boolean {
    return (att.contentType || '').startsWith('image/') || /\.(jpg|jpeg|png|webp|gif)$/i.test(att.fileName || '');
  }

  openCameraModal() {
    this.cameraError = '';
    this.cameraOpen = true;
    setTimeout(async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          this.cameraError = 'Browser camera API is unavailable. Please use the "Device Camera" or "Upload File" button.';
          return;
        }
        this.mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        const videoEl = document.getElementById('liveCameraVideo') as HTMLVideoElement;
        if (videoEl) {
          videoEl.srcObject = this.mediaStream;
        }
      } catch (err: any) {
        this.cameraError = 'Could not access webcam/camera permission. Allow camera access in browser or use "Device Camera".';
      }
    }, 80);
  }

  closeCameraModal() {
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(t => t.stop());
      this.mediaStream = null;
    }
    this.cameraOpen = false;
  }

  captureSnapshot() {
    const videoEl = document.getElementById('liveCameraVideo') as HTMLVideoElement;
    if (!videoEl || !videoEl.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoEl.videoWidth;
    canvas.height = videoEl.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    const fileName = `camera_${Date.now()}.jpg`;
    this.uploading = true;
    this.closeCameraModal();

    this.shop.uploadDataUrl(dataUrl, fileName).subscribe({
      next: (res) => {
        this.uploading = false;
        const current = [...this.items, {
          fileName: res.fileName || fileName,
          url: res.url,
          contentType: 'image/jpeg',
          size: res.size,
          uploadedAt: res.uploadedAt
        }];
        this.emitList(current);
        this.shop.showAlert('success', 'Photo Captured', 'Camera photo attached successfully!');
      },
      error: () => {
        this.uploading = false;
        this.shop.showAlert('error', 'Capture Failed', 'Could not save captured photo to server.');
      }
    });
  }

  onFilesSelected(event: any) {
    const files: FileList = event.target?.files;
    if (!files || files.length === 0) return;
    this.uploading = true;
    let remaining = files.length;
    const current = [...this.items];

    Array.from(files).forEach(file => {
      this.shop.uploadFile(file, 'uploads').subscribe({
        next: (res) => {
          current.push({
            fileName: res.fileName,
            url: res.url,
            contentType: res.contentType,
            size: res.size,
            uploadedAt: res.uploadedAt
          });
          remaining--;
          if (remaining <= 0) {
            this.uploading = false;
            this.emitList(current);
          }
        },
        error: () => {
          remaining--;
          if (remaining <= 0) this.uploading = false;
          this.shop.showAlert('error', 'Upload Failed', `Could not upload ${file.name}`);
        }
      });
    });
    event.target.value = '';
  }

  removeAt(idx: number) {
    const updated = this.items.filter((_, i) => i !== idx);
    this.emitList(updated);
  }

  private emitList(list: AttachmentItem[]) {
    const json = this.shop.serializeAttachments(list);
    this.attachmentsJson = json;
    this.attachmentsJsonChange.emit(json);
  }
}

@Component({
  selector: 'app-payment-history-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, AttachmentManagerComponent],
  template: `
  <div class="modal-backdrop-custom no-print" *ngIf="visible" (click)="close.emit()">
    <div class="card border-0 shadow-lg rounded-4 modal-card-animate" style="max-width: 780px; width: 95%;" (click)="$event.stopPropagation()">
      <div class="p-3 text-white rounded-top-4 d-flex justify-content-between align-items-center theme-hero-banner">
        <div>
          <h5 class="mb-0 fw-bold"><i class="bi bi-cash-stack me-2"></i>Itemized Payment History &mdash; {{ referenceNo }}</h5>
          <small class="opacity-90">{{ parentType }} Record #{{ parentId }} &bull; Total: ₹{{ totalAmount | number }} &bull; Balance: ₹{{ balanceAmount | number }}</small>
        </div>
        <button class="btn-close btn-close-white" (click)="close.emit()"></button>
      </div>
      <div class="card-body p-4" style="max-height: 75vh; overflow-y: auto;">
        <!-- Add New Installment / Payment -->
        <div class="p-3 mb-3 rounded-3 border bg-light" *ngIf="balanceAmount > 0">
          <h6 class="fw-bold text-primary mb-2"><i class="bi bi-plus-circle me-1"></i>Record New Payment Installment</h6>
          <div class="row g-2 align-items-end">
            <div class="col-md-3">
              <label class="form-label small fw-bold mb-1">Date</label>
              <input type="date" class="form-control form-control-sm" [(ngModel)]="newTx.paymentDate">
            </div>
            <div class="col-md-3">
              <label class="form-label small fw-bold mb-1">Amount (₹)</label>
              <input type="number" class="form-control form-control-sm" [(ngModel)]="newTx.amount" [max]="balanceAmount">
            </div>
            <div class="col-md-3">
              <label class="form-label small fw-bold mb-1">Payment Mode</label>
              <select class="form-select form-select-sm" [(ngModel)]="newTx.paymentMode">
                <option>Cash</option>
                <option>UPI / GPay</option>
                <option>Bank Transfer / NEFT</option>
                <option>Card</option>
                <option>Cheque</option>
              </select>
            </div>
            <div class="col-md-3">
              <label class="form-label small fw-bold mb-1">Notes</label>
              <input class="form-control form-control-sm" [(ngModel)]="newTx.notes" placeholder="Receipt / UTR ref">
            </div>
            <div class="col-12 mt-2">
              <app-attachment-manager label="Payment Proof / Screenshot" [(attachmentsJson)]="newTx.attachmentsJson"></app-attachment-manager>
            </div>
            <div class="col-12 text-end mt-2">
              <button class="btn btn-sm btn-success fw-bold px-4" (click)="saveTx()">
                <i class="bi bi-check2-circle me-1"></i>Save Installment
              </button>
            </div>
          </div>
        </div>

        <!-- History Table -->
        <div class="table-responsive">
          <table class="table table-sm table-pro mb-0">
            <thead>
              <tr>
                <th>Date</th>
                <th>Amount Paid</th>
                <th>Mode</th>
                <th>Notes</th>
                <th>Proofs</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngIf="transactions.length === 0">
                <td colspan="5" class="text-center text-muted py-3">No itemized payment entries recorded yet.</td>
              </tr>
              <tr *ngFor="let tx of transactions">
                <td class="fw-semibold">{{ tx.paymentDate }}</td>
                <td class="fw-bold text-success">₹{{ tx.amount | number }}</td>
                <td><span class="badge bg-primary-subtle text-primary">{{ tx.paymentMode }}</span></td>
                <td>{{ tx.notes || '-' }}</td>
                <td>
                  <ng-container *ngFor="let a of shop.parseAttachments(tx.attachmentsJson)">
                    <a [href]="shop.resolveFileUrl(a.url)" target="_blank" class="badge bg-light text-dark border text-decoration-none me-1">
                      <i class="bi bi-paperclip"></i> {{ a.fileName }}
                    </a>
                  </ng-container>
                  <span *ngIf="shop.parseAttachments(tx.attachmentsJson).length === 0" class="text-muted small">-</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
  `
})
export class PaymentHistoryModalComponent {
  @Input() visible = false;
  @Input() parentType = 'Purchase';
  @Input() parentId = 0;
  @Input() referenceNo = '';
  @Input() totalAmount = 0;
  @Input() balanceAmount = 0;
  @Output() close = new EventEmitter<void>();
  @Output() updated = new EventEmitter<void>();

  transactions: any[] = [];
  newTx: any = this.resetForm();

  constructor(public shop: ShopService) {}

  ngOnChanges() {
    if (this.visible && this.parentId > 0) {
      this.newTx = this.resetForm();
      this.load();
    }
  }

  resetForm() {
    return {
      paymentDate: new Date().toISOString().slice(0, 10),
      amount: this.balanceAmount || 0,
      paymentMode: 'UPI / GPay',
      notes: '',
      attachmentsJson: '[]'
    };
  }

  load() {
    this.shop.getPaymentHistory(this.parentType, this.parentId).subscribe(res => this.transactions = res || []);
  }

  saveTx() {
    if (!this.newTx.amount || this.newTx.amount <= 0) {
      this.shop.showAlert('error', 'Invalid Amount', 'Enter a payment amount greater than zero.');
      return;
    }
    const payload = {
      parentType: this.parentType,
      parentId: this.parentId,
      referenceNo: this.referenceNo,
      ...this.newTx
    };
    this.shop.addPaymentTransaction(payload).subscribe(() => {
      this.shop.showAlert('success', 'Payment Recorded', `₹${this.newTx.amount} added to ${this.referenceNo}`);
      this.balanceAmount = Math.max(0, this.balanceAmount - Number(this.newTx.amount));
      this.newTx = this.resetForm();
      this.load();
      this.updated.emit();
    });
  }
}
