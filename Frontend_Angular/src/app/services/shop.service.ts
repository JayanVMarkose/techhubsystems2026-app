import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';

export interface ToastAlert { id: number; type: 'success' | 'error' | 'info'; title: string; message: string; }
export interface ConfirmDialogState { title: string; message: string; confirmText: string; onConfirm: () => void; }
export interface AttachmentItem { fileName: string; url: string; contentType: string; size?: number; uploadedAt?: string; }
export interface NavMenuItem {
  id: string;
  label: string;
  route: string;
  icon: string;
  iconColor?: string;
  visible: boolean;
  adminOnly?: boolean;
}
export interface NavMenuGroup {
  id: string;
  label: string;
  icon: string;
  route?: string;
  visible: boolean;
  adminOnly?: boolean;
  items: NavMenuItem[];
}
export interface MenuLayoutConfig {
  defaultHomeRoute: string;
  groups: NavMenuGroup[];
}


@Injectable({ providedIn: 'root' })
export class ShopService {
  readonly serverOrigin = 'https://techhubsystems2026-app.onrender.com';
  private baseUrl = 'https://techhubsystems2026-app.onrender.com/api/shop';
  private userSubject = new BehaviorSubject<any>(JSON.parse(localStorage.getItem('techHubUser') || 'null'));
  currentUser$ = this.userSubject.asObservable();

  private toastsSubject = new BehaviorSubject<ToastAlert[]>([]);
  toasts$ = this.toastsSubject.asObservable();

  private confirmSubject = new BehaviorSubject<ConfirmDialogState | null>(null);
  confirmDialog$ = this.confirmSubject.asObservable();

  private notificationsSubject = new BehaviorSubject<any[]>([]);
  notifications$ = this.notificationsSubject.asObservable();

  private loginReminderSubject = new BehaviorSubject<any[]>([]);
  loginReminder$ = this.loginReminderSubject.asObservable();

  settings: any = {
    activeTheme: localStorage.getItem('techHubTheme') || 'soft-sky-light',
    shopUpiId: 'techhubsystems@okaxis',
    shopUpiName: 'Tech Hub Systems',
    companyName: 'Tech Hub Systems',
    tagline: 'Enterprise IT Sales, CCTV, Inverter & Repair Suite',
    companyAddress: 'MG Road, Kochi, Kerala - 682016',
    companyPhone1: '9847000001',
    companyPhone2: '0484-2350001',
    companyEmail: 'info@techhubsystems.in',
    companyGstin: '32AABCT1234F1Z5',
    companyWebsite: 'www.techhubsystems.in',
    companyLogoBase64: '',
    menuLayoutJson: ''
  };

  readonly availableThemes = [
    { id: 'soft-sky-light', label: 'Soft Sky Light (Default)', swatch: '#38bdf8', mode: 'Light' },
    { id: 'mint-breeze-light', label: 'Mint Breeze Light', swatch: '#34d399', mode: 'Light' },
    { id: 'lavender-cloud-light', label: 'Lavender Cloud Light', swatch: '#a78bfa', mode: 'Light' },
    { id: 'warm-sand-light', label: 'Warm Sand Light', swatch: '#fbbf24', mode: 'Light' },
    { id: 'pearl-white-light', label: 'Pearl White Light', swatch: '#94a3b8', mode: 'Light' },
    { id: 'midnight-obsidian-dark', label: 'Midnight Obsidian Dark', swatch: '#0f172a', mode: 'Dark' },
    { id: 'cyber-neon-dark', label: 'Cyber Neon Dark', swatch: '#06b6d4', mode: 'Dark' },
    { id: 'emerald-night-dark', label: 'Emerald Night Dark', swatch: '#10b981', mode: 'Dark' },
    { id: 'royal-indigo-dark', label: 'Royal Indigo Dark', swatch: '#7c3aed', mode: 'Dark' },
    { id: 'crimson-carbon-dark', label: 'Crimson Carbon Dark', swatch: '#e11d48', mode: 'Dark' }
  ];

  private menuLayoutSubject = new BehaviorSubject<MenuLayoutConfig>(this.buildDefaultMenuLayout());
  menuLayout$ = this.menuLayoutSubject.asObservable();

  editPurchaseBuffer: any = null;
  editServiceBuffer: any = null;

  constructor(private http: HttpClient) {
    this.applyThemeClass(this.settings.activeTheme);
    this.loadMenuLayoutFromStorage();
    this.loadSettingsFromServer();
    if (this.currentUser) {
      this.refreshNotifications();
    }
  }

  get currentUser() { return this.userSubject.value; }
  get isAdmin(): boolean { return this.currentUser?.role === 'Admin'; }

  applyThemeClass(themeId: string) {
    const validIds = this.availableThemes.map(t => t.id);
    const valid = validIds.includes(themeId) ? themeId : 'soft-sky-light';
    this.settings.activeTheme = valid;
    localStorage.setItem('techHubTheme', valid);
    document.body.className = `theme-${valid}`;
  }

  loadSettingsFromServer() {
    this.http.get<any>(`${this.baseUrl}/settings`).subscribe({
      next: (res) => {
        if (res) {
          this.settings = { ...this.settings, ...res };
          this.applyThemeClass(this.settings.activeTheme);
    this.loadMenuLayoutFromStorage();
        }
      },
      error: () => {}
    });
  }

  saveAppSettings(newSettings: any): Observable<any> {
    this.settings = { ...this.settings, ...newSettings };
    this.applyThemeClass(this.settings.activeTheme);
    this.loadMenuLayoutFromStorage();
    return this.http.post<any>(`${this.baseUrl}/settings`, this.settings);
  }

  
  buildDefaultMenuLayout(): MenuLayoutConfig {
    return {
      defaultHomeRoute: '/home',
      groups: [
        { id: 'home', label: 'Home', icon: 'bi-house-door-fill', route: '/home', visible: true, items: [] },
        {
          id: 'inventory', label: 'Inventory', icon: 'bi-box-seam-fill', visible: true,
          items: [
            { id: 'add-stock', label: 'Add New Stock', route: '/add-stock', icon: 'bi-plus-circle', iconColor: 'text-primary', visible: true },
            { id: 'stock-inventory', label: 'Stock Inventory', route: '/stock-inventory', icon: 'bi-boxes', iconColor: 'text-primary', visible: true },
            { id: 'ai-catalog', label: 'AI Product Catalog & Models', route: '/ai-product-catalog', icon: 'bi-stars', iconColor: 'text-warning', visible: true },
            { id: 'storage-places', label: 'Storage Places & Trays', route: '/storage-places', icon: 'bi-inboxes-fill', iconColor: 'text-info', visible: true }
          ]
        },
        {
          id: 'customers', label: 'Customers', icon: 'bi-people-fill', visible: true,
          items: [
            { id: 'customer-registration', label: 'Add Customer / Firm', route: '/customer-registration', icon: 'bi-person-plus-fill', iconColor: 'text-success', visible: true },
            { id: 'customer-directory', label: 'Customer Directory', route: '/customer-directory', icon: 'bi-journal-text', iconColor: 'text-success', visible: true },
            { id: 'customer-ledger', label: 'Customer Ledger', route: '/customer-ledger', icon: 'bi-journal-bookmark-fill', iconColor: 'text-primary', visible: true }
          ]
        },
        {
          id: 'sales', label: 'Sales', icon: 'bi-cart-check-fill', visible: true,
          items: [
            { id: 'purchase-entry', label: 'Sales Entry', route: '/purchase-entry', icon: 'bi-cart-plus', iconColor: 'text-danger', visible: true },
            { id: 'purchase-history', label: 'Sales History', route: '/purchase-history', icon: 'bi-clock-history', iconColor: 'text-danger', visible: true }
          ]
        },
        {
          id: 'services', label: 'Services', icon: 'bi-tools', visible: true,
          items: [
            { id: 'service-entry', label: 'New Service Entry', route: '/service-entry', icon: 'bi-wrench-adjustable', iconColor: 'text-info', visible: true },
            { id: 'service-history', label: 'Service Reports', route: '/service-history', icon: 'bi-clipboard-data', iconColor: 'text-info', visible: true },
            { id: 'collected-items', label: 'Collected Items & Returns', route: '/collected-items', icon: 'bi-bag-check-fill', iconColor: 'text-warning', visible: true }
          ]
        },
        { id: 'future-works', label: 'Future Works', icon: 'bi-calendar2-check-fill', route: '/future-works', visible: true, items: [] },
        {
          id: 'accounts', label: 'Accounts', icon: 'bi-receipt-cutoff', visible: true,
          items: [
            { id: 'print-receipt', label: 'GST & QR Receipt', route: '/print-receipt', icon: 'bi-qr-code-scan', iconColor: 'text-dark', visible: true },
            { id: 'vendor-ledger', label: 'Vendor Ledger', route: '/vendor-ledger', icon: 'bi-truck', iconColor: 'text-primary', visible: true },
            { id: 'profit-loss', label: 'Profit & Loss', route: '/profit-loss', icon: 'bi-graph-up-arrow', iconColor: 'text-success', visible: true },
            { id: 'promo-studio', label: 'WhatsApp Greeting & Promo Studio', route: '/promo-studio', icon: 'bi-film', iconColor: 'text-primary', visible: true }
          ]
        },
        {
          id: 'admin', label: 'Admin', icon: 'bi-shield-lock-fill', visible: true, adminOnly: true,
          items: [
            { id: 'product-master', label: 'Company Profile, Logo & Setup', route: '/product-master', icon: 'bi-building-gear', iconColor: 'text-primary', visible: true, adminOnly: true }
          ]
        }
      ]
    };
  }

  get menuLayout(): MenuLayoutConfig {
    return this.menuLayoutSubject.value;
  }

  loadMenuLayoutFromStorage() {
    const raw = localStorage.getItem('techHubMenuLayout');
    if (raw) this.applyMenuLayoutJson(raw);
  }

  applyMenuLayoutJson(jsonStr: string) {
    try {
      const parsed = JSON.parse(jsonStr);
      if (parsed && Array.isArray(parsed.groups) && parsed.groups.length > 0) {
        const salesGrp = parsed.groups.find((g: any) => g.id === 'sales');
        if (salesGrp && Array.isArray(salesGrp.items)) {
          for (const it of salesGrp.items) {
            if (it.id === 'purchase-entry' && (it.label === 'New Purchase Entry' || it.label === 'Purchase Entry')) {
              it.label = 'Sales Entry';
            }
            if (it.id === 'purchase-history' && it.label === 'Purchase History') {
              it.label = 'Sales History';
            }
          }
        }
        const invGrp = parsed.groups.find((g: any) => g.id === 'inventory');
        if (invGrp && Array.isArray(invGrp.items) && !invGrp.items.some((x: any) => x.id === 'ai-catalog')) {
          invGrp.items.splice(2, 0, {
            id: 'ai-catalog', label: 'AI Product Catalog & Models', route: '/ai-product-catalog',
            icon: 'bi-stars', iconColor: 'text-warning', visible: true
          });
        }
        this.menuLayoutSubject.next(parsed);
        localStorage.setItem('techHubMenuLayout', JSON.stringify(parsed));
      }
    } catch {}
  }

  saveMenuLayout(layout: MenuLayoutConfig) {
    const jsonStr = JSON.stringify(layout);
    this.menuLayoutSubject.next(layout);
    localStorage.setItem('techHubMenuLayout', jsonStr);
    this.saveAppSettings({ menuLayoutJson: jsonStr }).subscribe({
      next: () => this.showAlert('success', 'Menu & Page Structure Saved', 'Navigation order and landing page updated!'),
      error: () => this.showAlert('info', 'Saved Locally', 'Navigation layout saved to browser.')
    });
  }

  resetMenuLayout() {
    const def = this.buildDefaultMenuLayout();
    this.saveMenuLayout(def);
  }

  getCompanyPhonesDisplay(): string {
    return [this.settings.companyPhone1, this.settings.companyPhone2].filter(Boolean).join(' / ');
  }

  parseAttachments(jsonStr?: string): AttachmentItem[] {
    if (!jsonStr) return [];
    try {
      const parsed = JSON.parse(jsonStr);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  serializeAttachments(list: AttachmentItem[]): string {
    return JSON.stringify(list || []);
  }

  resolveFileUrl(url: string): string {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('blob:')) return url;
    return `${this.serverOrigin}${url.startsWith('/') ? '' : '/'}${url}`;
  }

  uploadFile(file: File, folder = 'uploads'): Observable<any> {
    const fd = new FormData();
    fd.append('file', file, file.name);
    return this.http.post<any>(`${this.baseUrl}/upload?folder=${encodeURIComponent(folder)}`, fd);
  }

  uploadDataUrl(dataUrl: string, fileName: string): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/upload-dataurl`, { dataUrl, fileName });
  }

  refreshNotifications(triggerLoginModal = false) {
    this.http.get<any[]>(`${this.baseUrl}/future-works/notifications`).subscribe({
      next: (alerts) => {
        this.notificationsSubject.next(alerts || []);
        if (triggerLoginModal) {
          const todayOrOverdue = (alerts || []).filter(a => a.dayDiff <= 0);
          if (todayOrOverdue.length > 0) {
            this.loginReminderSubject.next(todayOrOverdue);
          }
        }
      },
      error: () => {}
    });
  }

  closeLoginReminder() {
    this.loginReminderSubject.next([]);
  }

  showAlert(type: 'success' | 'error' | 'info', title: string, message: string) {
    const id = Date.now() + Math.random();
    const list = [...this.toastsSubject.value, { id, type, title, message }];
    this.toastsSubject.next(list);
    setTimeout(() => this.dismissAlert(id), 3600);
  }

  dismissAlert(id: number) { this.toastsSubject.next(this.toastsSubject.value.filter(t => t.id !== id)); }

  openConfirm(title: string, message: string, onConfirm: () => void, confirmText = 'Yes, Delete') {
    this.confirmSubject.next({ title, message, confirmText, onConfirm });
  }

  closeConfirm() { this.confirmSubject.next(null); }

  sendWhatsAppMsg(phone: string, messageText: string) {
    const digits = (phone || '').replace(/\D/g, '');
    if (!digits || digits.length < 10) {
      this.showAlert('error', 'Invalid Mobile Number', 'Customer mobile number is missing or invalid for WhatsApp.');
      return;
    }
    const formattedPhone = digits.length === 10 ? `91${digits}` : digits;
    const url = `https://wa.me/${formattedPhone}?text=${encodeURIComponent(messageText)}`;
    window.open(url, '_blank');
  }

  sendMobileSmsMsg(phone: string, messageText: string) {
    const digits = (phone || '').replace(/\D/g, '');
    if (!digits || digits.length < 10) {
      this.showAlert('error', 'Invalid Mobile Number', 'Customer mobile number is missing or invalid for SMS.');
      return;
    }
    const formattedPhone = digits.length === 10 ? `+91${digits}` : `+${digits}`;
    const smsUrl = `sms:${formattedPhone}?body=${encodeURIComponent(messageText)}`;
    window.open(smsUrl, '_self');
    this.showAlert('info', 'Mobile SMS Composer Opened', `Prepared SMS message for ${formattedPhone}`);
  }

  buildUpiPaymentLink(amount: number, note: string): string {
    const upiId = encodeURIComponent(this.settings.shopUpiId || 'techhubsystems@okaxis');
    const payee = encodeURIComponent(this.settings.shopUpiName || this.settings.companyName || 'Tech Hub Systems');
    const amt = Math.max(0, Number(amount) || 0).toFixed(2);
    const tn = encodeURIComponent(note || `${this.settings.companyName || 'Tech Hub Systems'} Payment`);
    return `upi://pay?pa=${upiId}&pn=${payee}&am=${amt}&cu=INR&tn=${tn}`;
  }

  buildQrImageUrl(upiUri: string): string {
    return `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=10&data=${encodeURIComponent(upiUri)}`;
  }

  // AI Smart Parsers & Generators
  aiParseStockText(text: string, productTypes: any[]) {
    const lower = text.toLowerCase();
    let matchedType = '';
    for (const pt of productTypes) {
      if (lower.includes(pt.name.toLowerCase())) { matchedType = pt.name; break; }
    }
    if (!matchedType) {
      if (lower.includes('pc') || lower.includes('desktop') || lower.includes('ryzen') || lower.includes('intel')) matchedType = 'Computer';
      else if (lower.includes('notebook') || lower.includes('macbook') || lower.includes('ideapad') || lower.includes('pavilion')) matchedType = 'Laptop';
      else if (lower.includes('camera') || lower.includes('dvr') || lower.includes('nvr') || lower.includes('hikvision') || lower.includes('cp plus')) matchedType = 'CCTV';
      else if (lower.includes('ups') || lower.includes('sine wave') || lower.includes('va')) matchedType = 'Inverter';
      else if (lower.includes('ah') || lower.includes('tubular') || lower.includes('exide') || lower.includes('amaron')) matchedType = 'Battery';
    }

    const brands = ['Dell', 'HP', 'Lenovo', 'Asus', 'Acer', 'Apple', 'Custom Intel', 'AMD', 'Hikvision', 'CP Plus', 'Dahua', 'Luminous', 'Microtek', 'V-Guard', 'Exide', 'Amaron'];
    const foundBrand = brands.find(b => lower.includes(b.toLowerCase())) || '';

    const qtyMatch = text.match(/(\d+)\s*(?:units?|pcs?|nos?|qty|pieces?)/i);
    const quantity = qtyMatch ? parseInt(qtyMatch[1], 10) : 1;

    const costMatch = text.match(/(?:cost|buy|purchase|@)\s*(?:rs\.?|₹)?\s*(\d+(?:\.\d+)?)/i);
    const sellMatch = text.match(/(?:sell|price|mrp|sale|for)\s*(?:rs\.?|₹)?\s*(\d+(?:\.\d+)?)/i);
    const snMatch = text.match(/(?:sn|serial)[:\s#-]*([a-z0-9-]+)/i);

    const purchaseCost = costMatch ? parseFloat(costMatch[1]) : 0;
    const sellingPrice = sellMatch ? parseFloat(sellMatch[1]) : (purchaseCost > 0 ? Math.round(purchaseCost * 1.18) : 0);
    const serialNo = snMatch ? snMatch[1].toUpperCase() : `SN-${(matchedType || 'ITM').slice(0, 2).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const specs: { [k: string]: string } = {};
    const ram = text.match(/(\d+\s*gb\s*(?:ddr\d)?\s*ram|\d+\s*gb)/i);
    const storage = text.match(/(\d+\s*(?:gb|tb)\s*(?:nvme|ssd|hdd))/i);
    const proc = text.match(/((?:core\s*)?i[3579]-?\d{4,5}[a-z]*|ryzen\s*[3579]\s*\d{4}[a-z]*)/i);
    const capVa = text.match(/(\d+\s*va)/i);
    const capAh = text.match(/(\d+\s*ah)/i);
    const res = text.match(/(\d+\s*mp|1080p|4k)/i);
    const ch = text.match(/(\d+\s*ch)/i);

    if (proc) specs['Processor'] = proc[0].toUpperCase();
    if (ram) specs['RAM'] = ram[0].toUpperCase();
    if (storage) specs['Storage'] = storage[0].toUpperCase();
    if (capVa) specs['CapacityVA'] = capVa[0].toUpperCase();
    if (capAh) specs['CapacityAh'] = capAh[0].toUpperCase();
    if (res) specs['Resolution'] = res[0].toUpperCase();
    if (ch) specs['Channels'] = ch[0].toUpperCase();

    let modelGuess = text
      .replace(new RegExp(foundBrand, 'ig'), '')
      .replace(/(?:cost|buy|purchase|sell|price|mrp|qty|units?|pcs?|rs\.?|₹)\s*\d+/ig, '')
      .replace(/[,|]+/g, ' ')
      .trim()
      .split(/\s+/)
      .slice(0, 4)
      .join(' ');

    return { productType: matchedType, brand: foundBrand, model: modelGuess || 'Standard Model', serialNo, purchaseCost, sellingPrice, quantity, specs };
  }

  aiParseCustomerText(text: string) {
    const phoneMatches = text.match(/(?:\+91[-\s]?)?[6-9]\d{9}/g) || [];
    const phone = phoneMatches[0] ? phoneMatches[0].replace(/\D/g, '').slice(-10) : '';
    const altPhone = phoneMatches[1] ? phoneMatches[1].replace(/\D/g, '').slice(-10) : '';
    const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    const gstMatch = text.match(/\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}/i);
    const pinMatch = text.match(/\b\d{6}\b/);

    const isFirm = Boolean(gstMatch) || /(pvt|ltd|llp|solutions|systems|enterprises|traders|technologies|corp|firm|agency)/i.test(text);
    const parts = text.split(/[,\n]+/).map(p => p.trim()).filter(Boolean);

    let firmName = '';
    let name = '';
    for (const part of parts) {
      if (/(pvt|ltd|llp|solutions|systems|enterprises|traders|technologies|corp|agency)/i.test(part) && !firmName) {
        firmName = part;
      } else if (!part.match(/\d{5,}/) && !part.includes('@') && !name) {
        name = part;
      }
    }
    if (isFirm && !firmName && parts.length > 0) firmName = parts[0];
    if (!name) name = parts.find(p => p !== firmName && !p.match(/\d{5,}/)) || 'Contact Person';

    const addressPart = parts.find(p => p !== name && p !== firmName && !p.includes('@') && !p.match(/^[6-9]\d{9}$/) && !(gstMatch && p.includes(gstMatch[0]))) || '';
    const cityMatch = text.match(/\b(Kochi|Ernakulam|Trivandrum|Thiruvananthapuram|Calicut|Kozhikode|Thrissur|Kannur|Kollam|Kottayam|Alappuzha|Palakkad)\b/i);

    return {
      entityType: isFirm ? 'Firm' : 'Customer',
      name,
      firmName: isFirm ? firmName : '',
      phone,
      altPhone,
      email: emailMatch ? emailMatch[0] : '',
      address: addressPart,
      city: cityMatch ? cityMatch[0] : 'Kochi',
      state: 'Kerala',
      pinCode: pinMatch ? pinMatch[0] : '',
      gstin: gstMatch ? gstMatch[0].toUpperCase() : ''
    };
  }

  aiSuggestServiceEstimate(productType: string, issueText: string) {
    const t = `${productType} ${issueText}`.toLowerCase();
    let serviceCharge = 600;
    let partsCharge = 0;
    let enhancedDesc = issueText.trim();

    if (t.includes('ssd') || t.includes('upgrade')) { serviceCharge = 800; partsCharge = 2800; enhancedDesc = 'SSD Storage Upgrade, OS Migration & System Optimization'; }
    else if (t.includes('os') || t.includes('windows') || t.includes('format')) { serviceCharge = 750; partsCharge = 0; enhancedDesc = 'Operating System Clean Installation, Drivers & Essential Software Setup'; }
    else if (t.includes('screen') || t.includes('display')) { serviceCharge = 1000; partsCharge = 4500; enhancedDesc = 'LCD/LED Display Panel Replacement & Hinge Calibration'; }
    else if (t.includes('battery')) { serviceCharge = 500; partsCharge = 3200; enhancedDesc = 'Battery Replacement, Charging Circuit & Backup Load Test'; }
    else if (t.includes('smps') || t.includes('power') || t.includes('not turning on')) { serviceCharge = 850; partsCharge = 1450; enhancedDesc = 'SMPS Power Supply Replacement & Motherboard Voltage Diagnostics'; }
    else if (t.includes('camera') || t.includes('dvr') || t.includes('nvr') || t.includes('cctv')) { serviceCharge = 1200; partsCharge = 950; enhancedDesc = 'CCTV Camera / DVR Diagnostics, BNC/DC Connector Replacement & View Alignment'; }
    else if (t.includes('thermal') || t.includes('overheat') || t.includes('clean')) { serviceCharge = 900; partsCharge = 250; enhancedDesc = 'Internal Dust Cleaning, Cooling Fan Service & High-Grade Thermal Paste Application'; }
    else if (t.includes('inverter')) { serviceCharge = 950; partsCharge = 1600; enhancedDesc = 'Inverter PCB Relay/MOSFET Repair & Pure Sine Wave Output Testing'; }

    return { serviceCharge, partsCharge, enhancedDesc };
  }

  askAiAssistant(query: string): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/ai-assist`, { query });
  }

  generateAiCardCopy(req: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/ai-card`, req);
  }
  getAiProductCatalog(productType = '', prompt = ''): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/ai-catalog`, { productType, prompt });
  }

  login(data: any): Observable<any> { return this.http.post<any>(`${this.baseUrl}/login`, data); }
  setUser(user: any) {
    localStorage.setItem('techHubUser', JSON.stringify(user));
    this.userSubject.next(user);
    this.refreshNotifications(true);
  }
  logout() {
    localStorage.removeItem('techHubUser');
    this.userSubject.next(null);
    this.notificationsSubject.next([]);
    this.loginReminderSubject.next([]);
  }
  changePassword(data: any): Observable<any> { return this.http.post<any>(`${this.baseUrl}/change-password`, data); }
  getDashboardStats(): Observable<any> { return this.http.get<any>(`${this.baseUrl}/dashboard-stats`); }

  // Product Types
  getProductTypes(): Observable<any[]> { return this.http.get<any[]>(`${this.baseUrl}/product-types`); }
  addProductType(data: any): Observable<any> { return this.http.post<any>(`${this.baseUrl}/product-types`, data); }
  updateProductType(id: number, data: any): Observable<any> { return this.http.put<any>(`${this.baseUrl}/product-types/${id}`, data); }
  deleteProductType(id: number): Observable<any> { return this.http.delete<any>(`${this.baseUrl}/product-types/${id}`); }

  // Itemized Payment History
  getPaymentHistory(parentType: string, parentId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/payment-history/${encodeURIComponent(parentType)}/${parentId}`);
  }
  addPaymentTransaction(data: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/payment-history`, data);
  }

  // Stocks
  getStocks(): Observable<any[]> { return this.http.get<any[]>(`${this.baseUrl}/stocks`); }
  addStock(data: any): Observable<any> { return this.http.post<any>(`${this.baseUrl}/stocks`, data); }
  updateStock(id: number, data: any): Observable<any> { return this.http.put<any>(`${this.baseUrl}/stocks/${id}`, data); }
  deleteStock(id: number): Observable<any> { return this.http.delete<any>(`${this.baseUrl}/stocks/${id}`); }

  // Vendors
  getVendors(): Observable<any[]> { return this.http.get<any[]>(`${this.baseUrl}/vendors`); }
  addVendor(data: any): Observable<any> { return this.http.post<any>(`${this.baseUrl}/vendors`, data); }
  updateVendor(id: number, data: any): Observable<any> { return this.http.put<any>(`${this.baseUrl}/vendors/${id}`, data); }
  deleteVendor(id: number): Observable<any> { return this.http.delete<any>(`${this.baseUrl}/vendors/${id}`); }
  getVendorLedger(id: number): Observable<any> { return this.http.get<any>(`${this.baseUrl}/vendors/${id}/ledger`); }
  getVendorPayments(): Observable<any[]> { return this.http.get<any[]>(`${this.baseUrl}/vendor-payments`); }
  addVendorPayment(data: any): Observable<any> { return this.http.post<any>(`${this.baseUrl}/vendor-payments`, data); }

  // Customers
  updateCustomerBalance(id: number, data: any): Observable<any> { return this.http.post<any>(`${this.baseUrl}/customers/${id}/update-balance`, data); }
  getCustomers(): Observable<any[]> { return this.http.get<any[]>(`${this.baseUrl}/customers`); }
  addCustomer(data: any): Observable<any> { return this.http.post<any>(`${this.baseUrl}/customers`, data); }
  updateCustomer(id: number, data: any): Observable<any> { return this.http.put<any>(`${this.baseUrl}/customers/${id}`, data); }
  deleteCustomer(id: number): Observable<any> { return this.http.delete<any>(`${this.baseUrl}/customers/${id}`); }

  // Purchases
  getPurchases(): Observable<any[]> { return this.http.get<any[]>(`${this.baseUrl}/purchases`); }
  getPurchasesByStock(stockId: number): Observable<any[]> { return this.http.get<any[]>(`${this.baseUrl}/purchases/by-stock/${stockId}`); }
  addPurchase(data: any): Observable<any> { return this.http.post<any>(`${this.baseUrl}/purchases`, data); }
  updatePurchase(id: number, data: any): Observable<any> { return this.http.put<any>(`${this.baseUrl}/purchases/${id}`, data); }
  deletePurchase(id: number): Observable<any> { return this.http.delete<any>(`${this.baseUrl}/purchases/${id}`); }

  // Services
  getServices(): Observable<any[]> { return this.http.get<any[]>(`${this.baseUrl}/services`); }
  addService(data: any): Observable<any> { return this.http.post<any>(`${this.baseUrl}/services`, data); }
  updateService(id: number, data: any): Observable<any> { return this.http.put<any>(`${this.baseUrl}/services/${id}`, data); }
  deleteService(id: number): Observable<any> { return this.http.delete<any>(`${this.baseUrl}/services/${id}`); }

  // Future Works
  getFutureWorks(): Observable<any[]> { return this.http.get<any[]>(`${this.baseUrl}/future-works`); }
  addFutureWork(data: any): Observable<any> { return this.http.post<any>(`${this.baseUrl}/future-works`, data); }
  updateFutureWork(id: number, data: any): Observable<any> { return this.http.put<any>(`${this.baseUrl}/future-works/${id}`, data); }
  closeFutureWork(id: number): Observable<any> { return this.http.post<any>(`${this.baseUrl}/future-works/${id}/close`, {}); }
  rescheduleFutureWork(id: number, data: any): Observable<any> { return this.http.post<any>(`${this.baseUrl}/future-works/${id}/reschedule`, data); }
  deleteFutureWork(id: number): Observable<any> { return this.http.delete<any>(`${this.baseUrl}/future-works/${id}`); }

  // Storage Places & Items
  getStoragePlaces(): Observable<any[]> { return this.http.get<any[]>(`${this.baseUrl}/storage-places`); }
  addStoragePlace(data: any): Observable<any> { return this.http.post<any>(`${this.baseUrl}/storage-places`, data); }
  updateStoragePlace(id: number, data: any): Observable<any> { return this.http.put<any>(`${this.baseUrl}/storage-places/${id}`, data); }
  deleteStoragePlace(id: number): Observable<any> { return this.http.delete<any>(`${this.baseUrl}/storage-places/${id}`); }

  getStoragePlaceItems(placeId?: number): Observable<any[]> {
    const q = placeId ? `?placeId=${placeId}` : '';
    return this.http.get<any[]>(`${this.baseUrl}/storage-place-items${q}`);
  }
  addStoragePlaceItem(data: any): Observable<any> { return this.http.post<any>(`${this.baseUrl}/storage-place-items`, data); }
  updateStoragePlaceItem(id: number, data: any): Observable<any> { return this.http.put<any>(`${this.baseUrl}/storage-place-items/${id}`, data); }
  deleteStoragePlaceItem(id: number): Observable<any> { return this.http.delete<any>(`${this.baseUrl}/storage-place-items/${id}`); }

  // Customer Collected Items & Return Tracker
  getCollectedItems(): Observable<any[]> { return this.http.get<any[]>(`${this.baseUrl}/collected-items`); }
  addCollectedItem(data: any): Observable<any> { return this.http.post<any>(`${this.baseUrl}/collected-items`, data); }
  updateCollectedItem(id: number, data: any): Observable<any> { return this.http.put<any>(`${this.baseUrl}/collected-items/${id}`, data); }
  markCollectedItemReturned(id: number, data: any): Observable<any> { return this.http.post<any>(`${this.baseUrl}/collected-items/${id}/mark-returned`, data); }
  deleteCollectedItem(id: number): Observable<any> { return this.http.delete<any>(`${this.baseUrl}/collected-items/${id}`); }

  // Promo Videos Gallery
  getPromoVideos(): Observable<any[]> { return this.http.get<any[]>(`${this.baseUrl}/promo-videos`); }
  addPromoVideo(data: any): Observable<any> { return this.http.post<any>(`${this.baseUrl}/promo-videos`, data); }
  deletePromoVideo(id: number): Observable<any> { return this.http.delete<any>(`${this.baseUrl}/promo-videos/${id}`); }

  // Profit & Loss
  getProfitLoss(period = ''): Observable<any> {
    const query = period ? `?period=${encodeURIComponent(period)}` : '';
    return this.http.get<any>(`${this.baseUrl}/profit-loss${query}`);
  }
}
