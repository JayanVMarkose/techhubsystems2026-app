namespace TechHubApi.Models;

public class UserModel
{
    public int Id { get; set; }
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string Role { get; set; } = "Staff";
    public string FullName { get; set; } = string.Empty;
}

public class LoginRequest
{
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
}

public class ChangePasswordRequest
{
    public string Username { get; set; } = string.Empty;
    public string OldPassword { get; set; } = string.Empty;
    public string NewPassword { get; set; } = string.Empty;
}

// Point 3 & Point 4: Light themes + Static company details, multiple phone numbers, UPI ID & Company Logo
public class AppSettingsModel
{
    public string ActiveTheme { get; set; } = "soft-sky-light";
    public string ShopUpiId { get; set; } = "techhubsystems@okaxis";
    public string ShopUpiName { get; set; } = "Tech Hub Systems";
    public string CompanyName { get; set; } = "Tech Hub Systems";
    public string Tagline { get; set; } = "Enterprise IT Sales, CCTV, Inverter & Repair Suite";
    public string CompanyAddress { get; set; } = "MG Road, Kochi, Kerala - 682016";
    public string CompanyPhone1 { get; set; } = "9847000001";
    public string CompanyPhone2 { get; set; } = "0484-2350001";
    public string CompanyEmail { get; set; } = "info@techhubsystems.in";
    public string CompanyGstin { get; set; } = "32AABCT1234F1Z5";
    public string CompanyWebsite { get; set; } = "www.techhubsystems.in";
    public string CompanyLogoBase64 { get; set; } = string.Empty;
    public string MenuLayoutJson { get; set; } = string.Empty;
}

public class ProductTypeModel
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Icon { get; set; } = "bi-box-seam";
    public decimal DefaultGstPercent { get; set; } = 18;
    public string FieldsSchema { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string AttachmentsJson { get; set; } = "[]";
}

public class VendorModel
{
    public int Id { get; set; }
    public string VendorName { get; set; } = string.Empty;
    public string ContactPerson { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string AltPhone { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string State { get; set; } = "Kerala";
    public string PinCode { get; set; } = string.Empty;
    public string Gstin { get; set; } = string.Empty;
    public string CreatedDate { get; set; } = DateTime.Now.ToString("yyyy-MM-dd");
    public decimal TotalFullAmount { get; set; }
    public decimal TotalPaidAmount { get; set; }
    public decimal TotalBalanceToGive { get; set; }
    public string AttachmentsJson { get; set; } = "[]";
}

public class VendorPaymentModel
{
    public int Id { get; set; }
    public string PaymentNo { get; set; } = string.Empty;
    public string PaymentDate { get; set; } = DateTime.Now.ToString("yyyy-MM-dd");
    public int VendorId { get; set; }
    public string VendorName { get; set; } = string.Empty;
    public string ReferenceNo { get; set; } = string.Empty;
    public decimal PaidAmount { get; set; }
    public string PaymentMode { get; set; } = "Bank Transfer / NEFT";
    public string Notes { get; set; } = string.Empty;
    public string AttachmentsJson { get; set; } = "[]";
}

public class StockModel
{
    public int Id { get; set; }
    public string ProductType { get; set; } = string.Empty;
    public string Brand { get; set; } = string.Empty;
    public string Model { get; set; } = string.Empty;
    public string Specifications { get; set; } = string.Empty;
    public string SerialNo { get; set; } = string.Empty;
    public decimal PurchaseCost { get; set; }
    public decimal SellingPrice { get; set; }
    public decimal GstPercent { get; set; } = 18;
    public int Quantity { get; set; }
    public string AddedDate { get; set; } = DateTime.Now.ToString("yyyy-MM-dd");
    public int VendorId { get; set; }
    public string VendorName { get; set; } = string.Empty;
    public decimal PaidToVendor { get; set; }
    public decimal VendorBalanceAmount { get; set; }
    public string AttachmentsJson { get; set; } = "[]";
}

public class CustomerModel
{
    public int Id { get; set; }
    public string EntityType { get; set; } = "Customer";
    public string Name { get; set; } = string.Empty;
    public string FirmName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string AltPhone { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string State { get; set; } = "Kerala";
    public string PinCode { get; set; } = string.Empty;
    public string Gstin { get; set; } = string.Empty;
    public string CreatedDate { get; set; } = DateTime.Now.ToString("yyyy-MM-dd");
    public decimal TotalBalanceToGet { get; set; }
    public int PendingDays { get; set; }
    public string AttachmentsJson { get; set; } = "[]";
}

public class CustomerBalanceUpdateRequest
{
    public decimal AmountReceived { get; set; }
    public string PaymentMode { get; set; } = "Cash";
    public string Notes { get; set; } = string.Empty;
    public string PaymentDate { get; set; } = DateTime.Now.ToString("yyyy-MM-dd");
    public string AttachmentsJson { get; set; } = "[]";
}

public class PurchaseLineItem
{
    public string ProductType { get; set; } = string.Empty;
    public int StockId { get; set; }
    public string ProductModel { get; set; } = string.Empty;
    public string SerialNo { get; set; } = string.Empty;
    public int Quantity { get; set; } = 1;
    public decimal UnitPrice { get; set; }
    public decimal TaxableAmount { get; set; }
    public decimal GstPercent { get; set; } = 18;
    public decimal GstAmount { get; set; }
    public decimal TotalAmount { get; set; }
}

public class PurchaseModel
{
    public int Id { get; set; }
    public string InvoiceNo { get; set; } = string.Empty;
    public string PurchaseDate { get; set; } = DateTime.Now.ToString("yyyy-MM-dd");
    public int CustomerId { get; set; }
    public string CustomerName { get; set; } = string.Empty;
    public string EntityType { get; set; } = "Customer";
    public string ProductType { get; set; } = string.Empty;
    public int StockId { get; set; }
    public string ProductModel { get; set; } = string.Empty;
    public string SerialNo { get; set; } = string.Empty;
    public int Quantity { get; set; } = 1;
    public decimal UnitPrice { get; set; }
    public decimal TaxableAmount { get; set; }
    public decimal GstPercent { get; set; }
    public decimal GstAmount { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal PaidAmount { get; set; }
    public decimal BalanceAmount { get; set; }
    public string PaymentMode { get; set; } = "Cash";
    public string AttachmentsJson { get; set; } = "[]";
    public string ItemsJson { get; set; } = "[]";
    public List<PurchaseLineItem> Items { get; set; } = new();
}

public class AiCatalogRequest
{
    public string ProductType { get; set; } = string.Empty;
    public string Prompt { get; set; } = string.Empty;
}

public class ServiceModel
{
    public int Id { get; set; }
    public string ServiceNo { get; set; } = string.Empty;
    public string ServiceDate { get; set; } = DateTime.Now.ToString("yyyy-MM-dd");
    public int CustomerId { get; set; }
    public string CustomerName { get; set; } = string.Empty;
    public string EntityType { get; set; } = "Customer";
    public string ProductType { get; set; } = string.Empty;
    public string DeviceModel { get; set; } = string.Empty;
    public string IssueDescription { get; set; } = string.Empty;
    public decimal ServiceCharge { get; set; }
    public decimal PartsCharge { get; set; }
    public decimal Discount { get; set; }
    public decimal TaxableAmount { get; set; }
    public decimal GstPercent { get; set; } = 18;
    public decimal GstAmount { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal PaidAmount { get; set; }
    public decimal BalanceAmount { get; set; }
    public string Status { get; set; } = "Completed";
    public string AttachmentsJson { get; set; } = "[]";
}

public class FutureWorkModel
{
    public int Id { get; set; }
    public string WorkNo { get; set; } = string.Empty;
    public int CustomerId { get; set; }
    public string CustomerName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string WorkTitle { get; set; } = string.Empty;
    public string WorkType { get; set; } = "Computer";
    public string ScheduledDate { get; set; } = DateTime.Now.ToString("yyyy-MM-dd");
    public string ScheduledTime { get; set; } = "10:30 AM";
    public string Priority { get; set; } = "Medium";
    public decimal EstimatedAmount { get; set; }
    public string AssignedTo { get; set; } = "Service Team";
    public string Notes { get; set; } = string.Empty;
    public string Status { get; set; } = "Pending";
    public string ClosedDate { get; set; } = string.Empty;
    public string AttachmentsJson { get; set; } = "[]";
}

public class RescheduleWorkRequest
{
    public string ScheduledDate { get; set; } = string.Empty;
    public string ScheduledTime { get; set; } = string.Empty;
    public string Notes { get; set; } = string.Empty;
}

// Point 2: Itemized Payment History per Parent Entry (Purchase / Service / Stock)
public class PaymentTransactionModel
{
    public int Id { get; set; }
    public string ParentType { get; set; } = "Purchase"; // Purchase | Service | Stock
    public int ParentId { get; set; }
    public string ReferenceNo { get; set; } = string.Empty;
    public string PaymentDate { get; set; } = DateTime.Now.ToString("yyyy-MM-dd");
    public decimal Amount { get; set; }
    public string PaymentMode { get; set; } = "Cash";
    public string Notes { get; set; } = string.Empty;
    public string AttachmentsJson { get; set; } = "[]";
}

// Point 7: Storage Places & Things Inside Each Storage Place
public class StoragePlaceModel
{
    public int Id { get; set; }
    public string PlaceName { get; set; } = string.Empty;
    public string PlaceCode { get; set; } = string.Empty;
    public string Category { get; set; } = "Tray"; // Tray | Table | Rack | Shelf | Locker | Bin
    public string LocationNote { get; set; } = string.Empty;
    public string CreatedDate { get; set; } = DateTime.Now.ToString("yyyy-MM-dd");
    public string AttachmentsJson { get; set; } = "[]";
}

public class StoragePlaceItemModel
{
    public int Id { get; set; }
    public int StoragePlaceId { get; set; }
    public string StoragePlaceName { get; set; } = string.Empty;
    public string ItemName { get; set; } = string.Empty;
    public string ItemCategory { get; set; } = string.Empty;
    public int Quantity { get; set; } = 1;
    public string SerialOrTag { get; set; } = string.Empty;
    public string Notes { get; set; } = string.Empty;
    public string AddedDate { get; set; } = DateTime.Now.ToString("yyyy-MM-dd");
    public string AttachmentsJson { get; set; } = "[]";
}

// Point 8: Customer Collected Items linked to Storage Place + Return Date tracking
public class CustomerCollectedItemModel
{
    public int Id { get; set; }
    public string ReceiptNo { get; set; } = string.Empty;
    public int CustomerId { get; set; }
    public string CustomerName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string ItemName { get; set; } = string.Empty;
    public string BrandModel { get; set; } = string.Empty;
    public string SerialNo { get; set; } = string.Empty;
    public string Accessories { get; set; } = string.Empty;
    public string ProblemOrPurpose { get; set; } = string.Empty;
    public string CollectedDate { get; set; } = DateTime.Now.ToString("yyyy-MM-dd");
    public int StoragePlaceId { get; set; }
    public string StoragePlaceName { get; set; } = string.Empty;
    public string Status { get; set; } = "In Custody"; // In Custody | Returned
    public string ReturnDate { get; set; } = string.Empty;
    public string ReturnNotes { get; set; } = string.Empty;
    public string AttachmentsJson { get; set; } = "[]";
}

public class MarkReturnedRequest
{
    public string ReturnDate { get; set; } = DateTime.Now.ToString("yyyy-MM-dd");
    public string ReturnNotes { get; set; } = string.Empty;
}

// Point 6: Saved Promo Videos
public class PromoVideoModel
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Theme { get; set; } = "Modern Slide";
    public string CreatedDate { get; set; } = DateTime.Now.ToString("yyyy-MM-dd");
    public string FileUrl { get; set; } = string.Empty;
    public string Caption { get; set; } = string.Empty;
}

public class DataUrlUploadRequest
{
    public string FileName { get; set; } = "capture.png";
    public string DataUrl { get; set; } = string.Empty;
}

public class AiPromptRequest
{
    public string Query { get; set; } = string.Empty;
}

public class AiCardRequest
{
    public string CardType { get; set; } = "Festival Wishes";
    public string OccasionOrTitle { get; set; } = string.Empty;
    public string OfferOrHighlight { get; set; } = string.Empty;
    public string Audience { get; set; } = "Valued Customers";
}
