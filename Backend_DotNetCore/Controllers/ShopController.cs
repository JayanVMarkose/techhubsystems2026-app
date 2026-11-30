using TechHubApi.Models;
using TechHubApi.Services;
using Microsoft.AspNetCore.Mvc;

namespace TechHubApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ShopController : ControllerBase
{
    private readonly ExcelDbService _db;
    private readonly IWebHostEnvironment _env;

    public ShopController(ExcelDbService db, IWebHostEnvironment env)
    {
        _db = db;
        _env = env;
    }

    [HttpPost("login")]
    public IActionResult Login([FromBody] LoginRequest req)
    {
        var user = _db.Authenticate(req.Username, req.Password);
        if (user == null) return Unauthorized(new { message = "Invalid username or password." });
        return Ok(user);
    }

    [HttpPost("change-password")]
    public IActionResult ChangePassword([FromBody] ChangePasswordRequest req)
    {
        bool ok = _db.ChangePassword(req.Username, req.OldPassword, req.NewPassword);
        if (!ok) return BadRequest(new { message = "Current password is incorrect." });
        return Ok(new { message = "Password updated successfully in Excel!" });
    }

    [HttpGet("settings")]
    public IActionResult GetSettings() => Ok(_db.GetSettings());

    [HttpPost("settings")]
    public IActionResult SaveSettings([FromBody] AppSettingsModel model) => Ok(_db.SaveSettings(model));

    [HttpPost("ai-assist")]
    public IActionResult AiAssist([FromBody] AiPromptRequest req)
    {
        return Ok(_db.AskShopAi(req.Query));
    }

    [HttpPost("ai-card")]
    public IActionResult AiCard([FromBody] AiCardRequest req)
    {
        return Ok(_db.GenerateAiCardCopy(req));
    }

    [HttpPost("ai-catalog")]
    public IActionResult AiCatalog([FromBody] AiCatalogRequest req)
    {
        return Ok(_db.GenerateAiProductCatalog(req));
    }

    // =========================================================================
    // FILE / CAMERA / VIDEO UPLOADS
    // =========================================================================
    [HttpPost("upload")]
    [RequestSizeLimit(104_857_600)]
    public async Task<IActionResult> UploadFile([FromForm] IFormFile file, [FromQuery] string folder = "uploads")
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { message = "No file received." });

        var safeFolder = folder == "videos" ? "videos" : "uploads";
        var webRoot = _env.WebRootPath ?? Path.Combine(_env.ContentRootPath, "wwwroot");
        var targetDir = Path.Combine(webRoot, safeFolder);
        Directory.CreateDirectory(targetDir);

        var ext = Path.GetExtension(file.FileName);
        if (string.IsNullOrWhiteSpace(ext)) ext = ".bin";
        var storedName = $"{DateTime.Now:yyyyMMdd_HHmmss}_{Guid.NewGuid():N}{ext}";
        var fullPath = Path.Combine(targetDir, storedName);

        await using (var stream = new FileStream(fullPath, FileMode.Create))
        {
            await file.CopyToAsync(stream);
        }

        return Ok(new
        {
            fileName = file.FileName,
            storedName,
            url = $"/{safeFolder}/{storedName}",
            contentType = file.ContentType,
            size = file.Length,
            uploadedAt = DateTime.Now.ToString("yyyy-MM-dd HH:mm")
        });
    }

    [HttpPost("upload-dataurl")]
    [RequestSizeLimit(52_428_800)]
    public async Task<IActionResult> UploadDataUrl([FromBody] DataUrlUploadRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.DataUrl) || !req.DataUrl.Contains(","))
            return BadRequest(new { message = "Invalid data URL payload." });

        var parts = req.DataUrl.Split(',', 2);
        var header = parts[0];
        var base64Data = parts[1];

        string mime = "image/png";
        string ext = ".png";
        if (header.Contains("image/jpeg") || header.Contains("image/jpg")) { mime = "image/jpeg"; ext = ".jpg"; }
        else if (header.Contains("image/webp")) { mime = "image/webp"; ext = ".webp"; }
        else if (header.Contains("application/pdf")) { mime = "application/pdf"; ext = ".pdf"; }

        byte[] bytes;
        try { bytes = Convert.FromBase64String(base64Data); }
        catch { return BadRequest(new { message = "Corrupt base64 data." }); }

        var webRoot = _env.WebRootPath ?? Path.Combine(_env.ContentRootPath, "wwwroot");
        var targetDir = Path.Combine(webRoot, "uploads");
        Directory.CreateDirectory(targetDir);

        var storedName = $"{DateTime.Now:yyyyMMdd_HHmmss}_{Guid.NewGuid():N}{ext}";
        var fullPath = Path.Combine(targetDir, storedName);
        await System.IO.File.WriteAllBytesAsync(fullPath, bytes);

        return Ok(new
        {
            fileName = string.IsNullOrWhiteSpace(req.FileName) ? $"capture{ext}" : req.FileName,
            storedName,
            url = $"/uploads/{storedName}",
            contentType = mime,
            size = bytes.Length,
            uploadedAt = DateTime.Now.ToString("yyyy-MM-dd HH:mm")
        });
    }

    [HttpGet("dashboard-stats")]
    public IActionResult GetDashboardStats()
    {
        var services = _db.GetServices();
        var stocks = _db.GetStocks();
        var purchases = _db.GetPurchases();
        var vendors = _db.GetVendors();
        var collected = _db.GetCollectedItems();
        var currentMonthPrefix = DateTime.Now.ToString("yyyy-MM");

        int currentMonthServiceCount = services.Count(s => s.ServiceDate.StartsWith(currentMonthPrefix));
        decimal totalReceivable = purchases.Sum(p => p.BalanceAmount) + services.Sum(s => s.BalanceAmount);
        decimal totalVendorPayable = vendors.Sum(v => v.TotalBalanceToGive);
        int activeFutureWorks = _db.GetFutureWorks().Count(w => w.Status != "Closed");
        int itemsInCustody = collected.Count(c => c.Status != "Returned");

        return Ok(new
        {
            currentMonthServiceCount,
            totalStockUnits = stocks.Sum(s => s.Quantity),
            totalReceivable,
            totalVendorPayable,
            totalCustomers = _db.GetCustomers().Count,
            totalVendors = vendors.Count,
            activeFutureWorks,
            itemsInCustody
        });
    }

    // PRODUCT TYPES
    [HttpGet("product-types")]
    public IActionResult GetProductTypes() => Ok(_db.GetProductTypes());

    [HttpPost("product-types")]
    public IActionResult AddProductType([FromBody] ProductTypeModel model) => Ok(_db.AddProductType(model));

    [HttpPut("product-types/{id}")]
    public IActionResult UpdateProductType(int id, [FromBody] ProductTypeModel model) => _db.UpdateProductType(id, model) ? Ok(new { message = "Product type updated!" }) : NotFound();

    [HttpDelete("product-types/{id}")]
    public IActionResult DeleteProductType(int id) => _db.DeleteProductType(id) ? Ok() : NotFound();

    // ITEMIZED PAYMENT HISTORY
    [HttpGet("payment-history/{parentType}/{parentId}")]
    public IActionResult GetPaymentHistory(string parentType, int parentId) => Ok(_db.GetPaymentHistory(parentType, parentId));

    [HttpPost("payment-history")]
    public IActionResult AddPaymentTransaction([FromBody] PaymentTransactionModel tx) => Ok(_db.AddPaymentTransaction(tx));

    // VENDORS & VENDOR LEDGER
    [HttpGet("vendors")]
    public IActionResult GetVendors() => Ok(_db.GetVendors());

    [HttpPost("vendors")]
    public IActionResult AddVendor([FromBody] VendorModel model) => Ok(_db.AddVendor(model));

    [HttpPut("vendors/{id}")]
    public IActionResult UpdateVendor(int id, [FromBody] VendorModel model) => _db.UpdateVendor(id, model) ? Ok(new { message = "Vendor updated successfully!" }) : NotFound();

    [HttpDelete("vendors/{id}")]
    public IActionResult DeleteVendor(int id) => _db.DeleteVendor(id) ? Ok() : NotFound();

    [HttpGet("vendors/{id}/ledger")]
    public IActionResult GetVendorLedger(int id)
    {
        var ledger = _db.GetVendorLedger(id);
        return ledger == null ? NotFound() : Ok(ledger);
    }

    [HttpGet("vendor-payments")]
    public IActionResult GetVendorPayments() => Ok(_db.GetVendorPayments());

    [HttpPost("vendor-payments")]
    public IActionResult AddVendorPayment([FromBody] VendorPaymentModel model) => Ok(_db.AddVendorPayment(model));

    // STOCKS
    [HttpGet("stocks")]
    public IActionResult GetStocks() => Ok(_db.GetStocks());

    [HttpPost("stocks")]
    public IActionResult AddStock([FromBody] StockModel model) => Ok(_db.AddStock(model));

    [HttpPut("stocks/{id}")]
    public IActionResult UpdateStock(int id, [FromBody] StockModel model) => _db.UpdateStock(id, model) ? Ok(new { message = "Stock updated successfully!" }) : NotFound();

    [HttpDelete("stocks/{id}")]
    public IActionResult DeleteStock(int id) => _db.DeleteStock(id) ? Ok() : NotFound();

    // CUSTOMERS
    [HttpGet("customers")]
    public IActionResult GetCustomers() => Ok(_db.GetCustomers());

    [HttpPost("customers")]
    public IActionResult AddCustomer([FromBody] CustomerModel model) => Ok(_db.AddCustomer(model));

    [HttpPut("customers/{id}")]
    public IActionResult UpdateCustomer(int id, [FromBody] CustomerModel model) => _db.UpdateCustomer(id, model) ? Ok(new { message = "Customer/Firm updated successfully!" }) : NotFound();

    [HttpPost("customers/{id}/update-balance")]
    public IActionResult UpdateCustomerBalance(int id, [FromBody] CustomerBalanceUpdateRequest req)
    {
        var res = _db.UpdateCustomerBalance(id, req);
        if (!res.Success) return BadRequest(new { message = res.Message });
        return Ok(new { message = res.Message, remainingBalance = res.RemainingBalance });
    }

    [HttpDelete("customers/{id}")]
    public IActionResult DeleteCustomer(int id) => _db.DeleteCustomer(id) ? Ok() : NotFound();

    // PURCHASES
    [HttpGet("purchases")]
    public IActionResult GetPurchases() => Ok(_db.GetPurchases());

    [HttpGet("purchases/by-stock/{stockId}")]
    public IActionResult GetPurchasesByStock(int stockId)
    {
        var list = _db.GetPurchases().Where(p => p.StockId == stockId || (p.Items != null && p.Items.Any(i => i.StockId == stockId))).ToList();
        return Ok(list);
    }

    [HttpPost("purchases")]
    public IActionResult AddPurchase([FromBody] PurchaseModel model)
    {
        var result = _db.AddPurchase(model);
        if (!result.Success) return BadRequest(new { message = result.Message });
        return Ok(result.Data);
    }

    [HttpPut("purchases/{id}")]
    public IActionResult UpdatePurchase(int id, [FromBody] PurchaseModel model)
    {
        var result = _db.UpdatePurchase(id, model);
        if (!result.Success) return BadRequest(new { message = result.Message });
        return Ok(new { message = result.Message });
    }

    [HttpDelete("purchases/{id}")]
    public IActionResult DeletePurchase(int id) => _db.DeletePurchase(id) ? Ok() : NotFound();

    // SERVICES
    [HttpGet("services")]
    public IActionResult GetServices() => Ok(_db.GetServices());

    [HttpPost("services")]
    public IActionResult AddService([FromBody] ServiceModel model) => Ok(_db.AddService(model));

    [HttpPut("services/{id}")]
    public IActionResult UpdateService(int id, [FromBody] ServiceModel model) => _db.UpdateService(id, model) ? Ok(new { message = "Service entry updated!" }) : NotFound();

    [HttpDelete("services/{id}")]
    public IActionResult DeleteService(int id) => _db.DeleteService(id) ? Ok() : NotFound();

    // FUTURE WORKS
    [HttpGet("future-works")]
    public IActionResult GetFutureWorks() => Ok(_db.GetFutureWorks());

    [HttpGet("future-works/notifications")]
    public IActionResult GetWorkNotifications() => Ok(_db.GetWorkNotifications());

    [HttpPost("future-works")]
    public IActionResult AddFutureWork([FromBody] FutureWorkModel model) => Ok(_db.AddFutureWork(model));

    [HttpPut("future-works/{id}")]
    public IActionResult UpdateFutureWork(int id, [FromBody] FutureWorkModel model) => _db.UpdateFutureWork(id, model) ? Ok(new { message = "Future work updated!" }) : NotFound();

    [HttpPost("future-works/{id}/close")]
    public IActionResult CloseFutureWork(int id) => _db.CloseFutureWork(id) ? Ok(new { message = "Work closed! Notifications cleared." }) : NotFound();

    [HttpPost("future-works/{id}/reschedule")]
    public IActionResult RescheduleFutureWork(int id, [FromBody] RescheduleWorkRequest req) => _db.RescheduleFutureWork(id, req) ? Ok(new { message = "Work schedule adjusted!" }) : NotFound();

    [HttpDelete("future-works/{id}")]
    public IActionResult DeleteFutureWork(int id) => _db.DeleteFutureWork(id) ? Ok() : NotFound();

    // STORAGE PLACES & ITEMS INSIDE EACH STORAGE PLACE
    [HttpGet("storage-places")]
    public IActionResult GetStoragePlaces() => Ok(_db.GetStoragePlaces());

    [HttpPost("storage-places")]
    public IActionResult AddStoragePlace([FromBody] StoragePlaceModel model) => Ok(_db.AddStoragePlace(model));

    [HttpPut("storage-places/{id}")]
    public IActionResult UpdateStoragePlace(int id, [FromBody] StoragePlaceModel model) => _db.UpdateStoragePlace(id, model) ? Ok(new { message = "Storage place updated!" }) : NotFound();

    [HttpDelete("storage-places/{id}")]
    public IActionResult DeleteStoragePlace(int id) => _db.DeleteStoragePlace(id) ? Ok() : NotFound();

    [HttpGet("storage-place-items")]
    public IActionResult GetStoragePlaceItems([FromQuery] int? placeId = null) => Ok(_db.GetStoragePlaceItems(placeId));

    [HttpPost("storage-place-items")]
    public IActionResult AddStoragePlaceItem([FromBody] StoragePlaceItemModel model) => Ok(_db.AddStoragePlaceItem(model));

    [HttpPut("storage-place-items/{id}")]
    public IActionResult UpdateStoragePlaceItem(int id, [FromBody] StoragePlaceItemModel model) => _db.UpdateStoragePlaceItem(id, model) ? Ok(new { message = "Storage item updated!" }) : NotFound();

    [HttpDelete("storage-place-items/{id}")]
    public IActionResult DeleteStoragePlaceItem(int id) => _db.DeleteStoragePlaceItem(id) ? Ok() : NotFound();

    // CUSTOMER COLLECTED ITEMS & RETURN TRACKER
    [HttpGet("collected-items")]
    public IActionResult GetCollectedItems() => Ok(_db.GetCollectedItems());

    [HttpPost("collected-items")]
    public IActionResult AddCollectedItem([FromBody] CustomerCollectedItemModel model) => Ok(_db.AddCollectedItem(model));

    [HttpPut("collected-items/{id}")]
    public IActionResult UpdateCollectedItem(int id, [FromBody] CustomerCollectedItemModel model) => _db.UpdateCollectedItem(id, model) ? Ok(new { message = "Collected item updated!" }) : NotFound();

    [HttpPost("collected-items/{id}/mark-returned")]
    public IActionResult MarkCollectedItemReturned(int id, [FromBody] MarkReturnedRequest req) => _db.MarkCollectedItemReturned(id, req) ? Ok(new { message = "Item marked as returned!" }) : NotFound();

    [HttpDelete("collected-items/{id}")]
    public IActionResult DeleteCollectedItem(int id) => _db.DeleteCollectedItem(id) ? Ok() : NotFound();

    // PROMO VIDEOS GALLERY
    [HttpGet("promo-videos")]
    public IActionResult GetPromoVideos() => Ok(_db.GetPromoVideos());

    [HttpPost("promo-videos")]
    public IActionResult AddPromoVideo([FromBody] PromoVideoModel model) => Ok(_db.AddPromoVideo(model));

    [HttpDelete("promo-videos/{id}")]
    public IActionResult DeletePromoVideo(int id) => _db.DeletePromoVideo(id) ? Ok() : NotFound();

    // PROFIT & LOSS REPORT
    [HttpGet("profit-loss")]
    public IActionResult GetProfitLossReport([FromQuery] string? period = null)
    {
        var allStocks = _db.GetStocks();
        var allPurchases = _db.GetPurchases();
        var allServices = _db.GetServices();
        var allVendors = _db.GetVendors();

        var stocks = string.IsNullOrWhiteSpace(period) ? allStocks : allStocks.Where(s => s.AddedDate.StartsWith(period)).ToList();
        var purchases = string.IsNullOrWhiteSpace(period) ? allPurchases : allPurchases.Where(p => p.PurchaseDate.StartsWith(period)).ToList();
        var services = string.IsNullOrWhiteSpace(period) ? allServices : allServices.Where(s => s.ServiceDate.StartsWith(period)).ToList();

        decimal currentStockCostValue = stocks.Sum(s => s.PurchaseCost * s.Quantity);
        decimal currentStockRetailValue = stocks.Sum(s => s.SellingPrice * s.Quantity);

        decimal totalProductSalesTaxable = purchases.Sum(p => p.TaxableAmount);
        decimal totalProductSalesWithGst = purchases.Sum(p => p.TotalAmount);
        decimal totalSoldCost = purchases.Sum(p =>
        {
            if (p.Items != null && p.Items.Count > 0)
            {
                return p.Items.Sum(li =>
                {
                    var st = allStocks.FirstOrDefault(x => x.Id == li.StockId);
                    return (st != null ? st.PurchaseCost : 0) * li.Quantity;
                });
            }
            var singleSt = allStocks.FirstOrDefault(x => x.Id == p.StockId);
            return (singleSt != null ? singleSt.PurchaseCost : 0) * p.Quantity;
        });

        decimal totalServiceTaxable = services.Sum(s => s.TaxableAmount);
        decimal totalServiceWithGst = services.Sum(s => s.TotalAmount);
        decimal totalServicePartsCost = services.Sum(s => s.PartsCharge);
        decimal totalServiceLabor = services.Sum(s => s.ServiceCharge - s.Discount);

        decimal productGrossProfit = totalProductSalesTaxable - totalSoldCost;
        decimal grossProfit = productGrossProfit + totalServiceTaxable;

        return Ok(new
        {
            period = string.IsNullOrWhiteSpace(period) ? "ALL" : period,
            stocks,
            purchases,
            services,
            vendors = allVendors,
            summary = new
            {
                currentStockCostValue,
                currentStockRetailValue,
                totalProductSalesTaxable,
                totalProductSalesWithGst,
                totalSoldCost,
                productGrossProfit,
                totalServiceTaxable,
                totalServiceWithGst,
                totalServicePartsCost,
                totalServiceLabor,
                totalRevenueWithGst = totalProductSalesWithGst + totalServiceWithGst,
                totalTaxableRevenue = totalProductSalesTaxable + totalServiceTaxable,
                grossProfit,
                totalVendorPayable = allVendors.Sum(v => v.TotalBalanceToGive)
            }
        });
    }
}
