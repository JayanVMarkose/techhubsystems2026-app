using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using ClosedXML.Excel;
using TechHubApi.Models;

namespace TechHubApi.Services;

public class ExcelDbService
{
    private readonly string _filePath;
    private readonly object _lock = new();
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ILogger<ExcelDbService> _logger;

    public ExcelDbService(
        IWebHostEnvironment env,
        IHttpClientFactory httpClientFactory,
        ILogger<ExcelDbService> logger)
    {
        _filePath = Path.Combine(env.ContentRootPath, "Data", "TechHubDB.xlsx");
        _httpClientFactory = httpClientFactory;
        _logger = logger;
    }

    private void SaveAndSync(XLWorkbook wb, string commitMessage = "Update TechHubDB.xlsx from app")
    {
        wb.Save();
        byte[] fileBytes = File.ReadAllBytes(_filePath);
        SyncToGitHubAsync(fileBytes, commitMessage).GetAwaiter().GetResult();
    }

    private async Task SyncToGitHubAsync(byte[] fileBytes, string commitMessage)
    {
        var token = Environment.GetEnvironmentVariable("GITHUB_TOKEN");
        var owner = Environment.GetEnvironmentVariable("GITHUB_OWNER");
        var repo = Environment.GetEnvironmentVariable("GITHUB_REPO");
        var branch = Environment.GetEnvironmentVariable("GITHUB_BRANCH") ?? "main";
        var path = Environment.GetEnvironmentVariable("GITHUB_EXCEL_PATH") ?? "Data/TechHubDB.xlsx";

        if (string.IsNullOrWhiteSpace(token) ||
            string.IsNullOrWhiteSpace(owner) ||
            string.IsNullOrWhiteSpace(repo))
        {
            _logger.LogWarning("GitHub sync skipped: missing GITHUB_TOKEN, GITHUB_OWNER, or GITHUB_REPO.");
            return;
        }

        try
        {
            var client = _httpClientFactory.CreateClient();
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
            client.DefaultRequestHeaders.UserAgent.ParseAdd("TechHubApi-DotNet8");
            client.DefaultRequestHeaders.Accept.ParseAdd("application/vnd.github+json");

            var getUrl = $"https://api.github.com/repos/{owner}/{repo}/contents/{path}?ref={branch}";
            string? sha = null;

            var getResp = await client.GetAsync(getUrl);
            if (getResp.IsSuccessStatusCode)
            {
                var getJson = await getResp.Content.ReadAsStringAsync();
                using var doc = JsonDocument.Parse(getJson);
                if (doc.RootElement.TryGetProperty("sha", out var shaProp))
                    sha = shaProp.GetString();
            }
            else if ((int)getResp.StatusCode != 404)
            {
                var err = await getResp.Content.ReadAsStringAsync();
                _logger.LogError("GitHub GET failed ({Status}): {Error}", (int)getResp.StatusCode, err);
                return;
            }

            var putUrl = $"https://api.github.com/repos/{owner}/{repo}/contents/{path}";
            var payload = sha != null
                ? (object)new
                {
                    message = commitMessage,
                    content = Convert.ToBase64String(fileBytes),
                    branch = branch,
                    sha = sha
                }
                : new
                {
                    message = commitMessage,
                    content = Convert.ToBase64String(fileBytes),
                    branch = branch
                };

            var jsonContent = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
            var putResp = await client.PutAsync(putUrl, jsonContent);

            if (putResp.IsSuccessStatusCode)
            {
                _logger.LogInformation("GitHub sync succeeded for {Path} on branch {Branch}.", path, branch);
            }
            else
            {
                var err = await putResp.Content.ReadAsStringAsync();
                _logger.LogError("GitHub PUT failed ({Status}): {Error}", (int)putResp.StatusCode, err);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "GitHub sync threw an exception.");
        }
    }
    public void SaveUploadToGitHub(string fileName, byte[] fileBytes)
{
    var token = Environment.GetEnvironmentVariable("GITHUB_TOKEN");
    var owner = Environment.GetEnvironmentVariable("GITHUB_OWNER");
    var repo = Environment.GetEnvironmentVariable("GITHUB_REPO");
    var branch = Environment.GetEnvironmentVariable("GITHUB_BRANCH") ?? "main";

    if (string.IsNullOrWhiteSpace(token) ||
        string.IsNullOrWhiteSpace(owner) ||
        string.IsNullOrWhiteSpace(repo) ||
        string.IsNullOrWhiteSpace(fileName) ||
        fileBytes.Length == 0)
    {
        return;
    }

    var safeName = Path.GetFileName(fileName);
    var repoPath = $"wwwroot/uploads/{safeName}";
    var commitMessage = $"Upload image {safeName}";

    Task.Run(async () =>
    {
        try
        {
            var client = _httpClientFactory.CreateClient();
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
            client.DefaultRequestHeaders.UserAgent.ParseAdd("TechHubApi-DotNet8");
            client.DefaultRequestHeaders.Accept.ParseAdd("application/vnd.github+json");

            var getUrl = $"https://api.github.com/repos/{owner}/{repo}/contents/{repoPath}?ref={branch}";
            string? sha = null;

            var getResp = await client.GetAsync(getUrl);
            if (getResp.IsSuccessStatusCode)
            {
                var getJson = await getResp.Content.ReadAsStringAsync();
                using var doc = JsonDocument.Parse(getJson);
                if (doc.RootElement.TryGetProperty("sha", out var shaProp))
                    sha = shaProp.GetString();
            }

            var putUrl = $"https://api.github.com/repos/{owner}/{repo}/contents/{repoPath}";
            var payload = sha != null
                ? (object)new
                {
                    message = commitMessage,
                    content = Convert.ToBase64String(fileBytes),
                    branch = branch,
                    sha = sha
                }
                : new
                {
                    message = commitMessage,
                    content = Convert.ToBase64String(fileBytes),
                    branch = branch
                };

            var content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
            var putResp = await client.PutAsync(putUrl, content);

            if (putResp.IsSuccessStatusCode)
                _logger.LogInformation("Uploaded {Path} to GitHub.", repoPath);
            else
                _logger.LogError("GitHub image upload failed ({Status}): {Err}", (int)putResp.StatusCode, await putResp.Content.ReadAsStringAsync());
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "GitHub image upload error for {Path}.", repoPath);
        }
    }).GetAwaiter().GetResult();
}

    private static string ReadDateCell(IXLCell cell)
    {
        if (cell.IsEmpty()) return "";
        if (cell.DataType == XLDataType.DateTime)
            return cell.GetDateTime().ToString("yyyy-MM-dd");
        var str = cell.GetString().Trim();
        if (DateTime.TryParse(str, out var dt))
            return dt.ToString("yyyy-MM-dd");
        return str;
    }

    private static string ReadJsonCol(IXLRow row, int col, string fallback = "[]")
    {
        if (row.Cell(col).IsEmpty()) return fallback;
        var val = row.Cell(col).GetString().Trim();
        return string.IsNullOrWhiteSpace(val) ? fallback : val;
    }

    // =========================================================================
    // AUTH & PASSWORD
    // =========================================================================
    public UserModel? Authenticate(string username, string password)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = wb.Worksheet("Users");
            foreach (var row in ws.RowsUsed().Skip(1))
            {
                var u = row.Cell(2).GetString().Trim();
                var p = row.Cell(3).GetString().Trim();
                if (u.Equals(username.Trim(), StringComparison.OrdinalIgnoreCase) && p == password.Trim())
                {
                    return new UserModel
                    {
                        Id = row.Cell(1).GetValue<int>(),
                        Username = u,
                        Role = row.Cell(4).GetString().Trim(),
                        FullName = row.Cell(5).GetString().Trim()
                    };
                }
            }
            return null;
        }
    }

    public bool ChangePassword(string username, string oldPwd, string newPwd)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = wb.Worksheet("Users");
            foreach (var row in ws.RowsUsed().Skip(1))
            {
                if (row.Cell(2).GetString().Trim().Equals(username.Trim(), StringComparison.OrdinalIgnoreCase) &&
                    row.Cell(3).GetString().Trim() == oldPwd.Trim())
                {
                    row.Cell(3).Value = newPwd.Trim();
                    SaveAndSync(wb);
                    return true;
                }
            }
            return false;
        }
    }

    // =========================================================================
    // APP SETTINGS: LIGHT THEMES + STATIC COMPANY PROFILE, PHONES, UPI & LOGO
    // =========================================================================
    private static string NormalizeTheme(string? raw)
    {
        var t = (raw ?? "").Trim().ToLowerInvariant();
        return t switch
        {
            "soft-sky-light" or "sky-blue" or "ocean-blue" => "soft-sky-light",
            "mint-breeze-light" or "emerald-teal" => "mint-breeze-light",
            "lavender-cloud-light" or "royal-indigo" => "lavender-cloud-light",
            "warm-sand-light" or "peach-blossom-light" or "sunset-amber" => "warm-sand-light",
            "pearl-white-light" or "ivory-pearl-light" or "slate-graphite" => "pearl-white-light",
            "midnight-obsidian-dark" => "midnight-obsidian-dark",
            "cyber-neon-dark" => "cyber-neon-dark",
            "emerald-night-dark" => "emerald-night-dark",
            "royal-indigo-dark" => "royal-indigo-dark",
            "crimson-carbon-dark" => "crimson-carbon-dark",
            _ => string.IsNullOrWhiteSpace(t) ? "soft-sky-light" : t
        };
    }

    public AppSettingsModel GetSettings()
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            if (!wb.Worksheets.Contains("AppSettings")) return new AppSettingsModel();
            var ws = wb.Worksheet("AppSettings");
            var dict = ws.RowsUsed().Skip(1)
                .ToDictionary(r => r.Cell(1).GetString().Trim(), r => r.Cell(2).GetString().Trim(), StringComparer.OrdinalIgnoreCase);

            return new AppSettingsModel
            {
                ActiveTheme = NormalizeTheme(dict.GetValueOrDefault("ActiveTheme", "soft-sky-light")),
                ShopUpiId = dict.GetValueOrDefault("ShopUpiId", "techhubsystems@okaxis"),
                ShopUpiName = dict.GetValueOrDefault("ShopUpiName", dict.GetValueOrDefault("CompanyName", "Tech Hub Systems")),
                CompanyName = dict.GetValueOrDefault("CompanyName", "Tech Hub Systems"),
                Tagline = dict.GetValueOrDefault("Tagline", "Enterprise IT Sales, CCTV, Inverter & Repair Suite"),
                CompanyAddress = dict.GetValueOrDefault("CompanyAddress", "MG Road, Kochi, Kerala - 682016"),
                CompanyPhone1 = dict.GetValueOrDefault("CompanyPhone1", "9847000001"),
                CompanyPhone2 = dict.GetValueOrDefault("CompanyPhone2", "0484-2350001"),
                CompanyEmail = dict.GetValueOrDefault("CompanyEmail", "info@techhubsystems.in"),
                CompanyGstin = dict.GetValueOrDefault("CompanyGstin", "32AABCT1234F1Z5"),
                CompanyWebsite = dict.GetValueOrDefault("CompanyWebsite", "www.techhubsystems.in"),
                CompanyLogoBase64 = dict.GetValueOrDefault("CompanyLogoBase64", ""),
                MenuLayoutJson = dict.GetValueOrDefault("MenuLayoutJson", "")
            };
        }
    }

    public AppSettingsModel SaveSettings(AppSettingsModel model)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            IXLWorksheet ws;
            if (!wb.Worksheets.Contains("AppSettings"))
            {
                ws = wb.Worksheets.Add("AppSettings");
                ws.Cell(1, 1).Value = "Key";
                ws.Cell(1, 2).Value = "Value";
            }
            else
            {
                ws = wb.Worksheet("AppSettings");
            }

            model.ActiveTheme = NormalizeTheme(model.ActiveTheme);
            if (string.IsNullOrWhiteSpace(model.ShopUpiName) && !string.IsNullOrWhiteSpace(model.CompanyName))
                model.ShopUpiName = model.CompanyName;

            SetKeyVal(ws, "ActiveTheme", model.ActiveTheme);
            SetKeyVal(ws, "ShopUpiId", model.ShopUpiId ?? "");
            SetKeyVal(ws, "ShopUpiName", model.ShopUpiName ?? "");
            SetKeyVal(ws, "CompanyName", model.CompanyName ?? "Tech Hub Systems");
            SetKeyVal(ws, "Tagline", model.Tagline ?? "");
            SetKeyVal(ws, "CompanyAddress", model.CompanyAddress ?? "");
            SetKeyVal(ws, "CompanyPhone1", model.CompanyPhone1 ?? "");
            SetKeyVal(ws, "CompanyPhone2", model.CompanyPhone2 ?? "");
            SetKeyVal(ws, "CompanyEmail", model.CompanyEmail ?? "");
            SetKeyVal(ws, "CompanyGstin", model.CompanyGstin ?? "");
            SetKeyVal(ws, "CompanyWebsite", model.CompanyWebsite ?? "");
            SetKeyVal(ws, "CompanyLogoBase64", model.CompanyLogoBase64 ?? "");
            SetKeyVal(ws, "MenuLayoutJson", model.MenuLayoutJson ?? "");
            SaveAndSync(wb);
            return model;
        }
    }

    private static void SetKeyVal(IXLWorksheet ws, string key, string value)
    {
        var row = ws.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetString().Trim().Equals(key, StringComparison.OrdinalIgnoreCase));
        if (row != null)
        {
            row.Cell(2).Value = value;
        }
        else
        {
            int newRow = (ws.LastRowUsed()?.RowNumber() ?? 1) + 1;
            ws.Cell(newRow, 1).Value = key;
            ws.Cell(newRow, 2).Value = value;
        }
    }

    // =========================================================================
    // PRODUCT TYPES (WITH ATTACHMENTS)
    // =========================================================================
    public List<ProductTypeModel> GetProductTypes()
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = wb.Worksheet("ProductTypes");
            return ws.RowsUsed().Skip(1).Select(r => new ProductTypeModel
            {
                Id = r.Cell(1).GetValue<int>(),
                Name = r.Cell(2).GetString(),
                Icon = r.Cell(3).GetString(),
                DefaultGstPercent = r.Cell(4).GetValue<decimal>(),
                FieldsSchema = r.Cell(5).GetString(),
                Description = r.Cell(6).GetString(),
                AttachmentsJson = ReadJsonCol(r, 7)
            }).ToList();
        }
    }

    public ProductTypeModel AddProductType(ProductTypeModel item)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = wb.Worksheet("ProductTypes");
            if (ws.Cell(1, 7).IsEmpty()) ws.Cell(1, 7).Value = "AttachmentsJson";
            int nextId = ws.RowsUsed().Skip(1).Select(r => r.Cell(1).GetValue<int>()).DefaultIfEmpty(0).Max() + 1;
            item.Id = nextId;
            int newRow = ws.LastRowUsed()!.RowNumber() + 1;
            ws.Cell(newRow, 1).Value = item.Id;
            ws.Cell(newRow, 2).Value = item.Name;
            ws.Cell(newRow, 3).Value = string.IsNullOrWhiteSpace(item.Icon) ? "bi-cpu" : item.Icon;
            ws.Cell(newRow, 4).Value = item.DefaultGstPercent;
            ws.Cell(newRow, 5).Value = item.FieldsSchema;
            ws.Cell(newRow, 6).Value = item.Description;
            ws.Cell(newRow, 7).Value = string.IsNullOrWhiteSpace(item.AttachmentsJson) ? "[]" : item.AttachmentsJson;
            SaveAndSync(wb);
            return item;
        }
    }

    public bool UpdateProductType(int id, ProductTypeModel item)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = wb.Worksheet("ProductTypes");
            if (ws.Cell(1, 7).IsEmpty()) ws.Cell(1, 7).Value = "AttachmentsJson";
            var row = ws.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == id);
            if (row == null) return false;
            row.Cell(2).Value = item.Name;
            row.Cell(3).Value = item.Icon;
            row.Cell(4).Value = item.DefaultGstPercent;
            row.Cell(5).Value = item.FieldsSchema;
            row.Cell(6).Value = item.Description;
            row.Cell(7).Value = string.IsNullOrWhiteSpace(item.AttachmentsJson) ? "[]" : item.AttachmentsJson;
            SaveAndSync(wb);
            return true;
        }
    }

    public bool DeleteProductType(int id) => DeleteRowById("ProductTypes", id);

    // =========================================================================
    // ITEMIZED PAYMENT TRANSACTIONS (POINT 2)
    // =========================================================================
    private static IXLWorksheet EnsurePaymentTransactionsSheet(XLWorkbook wb)
    {
        if (wb.Worksheets.Contains("PaymentTransactions")) return wb.Worksheet("PaymentTransactions");
        var ws = wb.Worksheets.Add("PaymentTransactions");
        ws.Cell(1, 1).Value = "Id";
        ws.Cell(1, 2).Value = "ParentType";
        ws.Cell(1, 3).Value = "ParentId";
        ws.Cell(1, 4).Value = "ReferenceNo";
        ws.Cell(1, 5).Value = "PaymentDate";
        ws.Cell(1, 6).Value = "Amount";
        ws.Cell(1, 7).Value = "PaymentMode";
        ws.Cell(1, 8).Value = "Notes";
        ws.Cell(1, 9).Value = "AttachmentsJson";
        return ws;
    }

    private static void AppendPaymentTx(XLWorkbook wb, string parentType, int parentId, string referenceNo, string date, decimal amount, string mode, string notes, string attachmentsJson = "[]")
    {
        if (amount <= 0) return;
        var ws = EnsurePaymentTransactionsSheet(wb);
        int nextId = ws.RowsUsed().Skip(1).Select(r => r.Cell(1).GetValue<int>()).DefaultIfEmpty(0).Max() + 1;
        int newRow = (ws.LastRowUsed()?.RowNumber() ?? 1) + 1;
        ws.Cell(newRow, 1).Value = nextId;
        ws.Cell(newRow, 2).Value = parentType;
        ws.Cell(newRow, 3).Value = parentId;
        ws.Cell(newRow, 4).Value = referenceNo;
        ws.Cell(newRow, 5).Value = string.IsNullOrWhiteSpace(date) ? DateTime.Now.ToString("yyyy-MM-dd") : date;
        ws.Cell(newRow, 6).Value = amount;
        ws.Cell(newRow, 7).Value = string.IsNullOrWhiteSpace(mode) ? "Cash" : mode;
        ws.Cell(newRow, 8).Value = notes ?? "";
        ws.Cell(newRow, 9).Value = string.IsNullOrWhiteSpace(attachmentsJson) ? "[]" : attachmentsJson;
    }

    public List<PaymentTransactionModel> GetPaymentHistory(string parentType, int parentId)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = EnsurePaymentTransactionsSheet(wb);
            var list = ws.RowsUsed().Skip(1)
                .Where(r => r.Cell(2).GetString().Equals(parentType, StringComparison.OrdinalIgnoreCase) &&
                            r.Cell(3).GetValue<int>() == parentId)
                .Select(r => new PaymentTransactionModel
                {
                    Id = r.Cell(1).GetValue<int>(),
                    ParentType = r.Cell(2).GetString(),
                    ParentId = r.Cell(3).GetValue<int>(),
                    ReferenceNo = r.Cell(4).GetString(),
                    PaymentDate = ReadDateCell(r.Cell(5)),
                    Amount = r.Cell(6).GetValue<decimal>(),
                    PaymentMode = r.Cell(7).GetString(),
                    Notes = r.Cell(8).GetString(),
                    AttachmentsJson = ReadJsonCol(r, 9)
                })
                .OrderBy(t => t.PaymentDate)
                .ThenBy(t => t.Id)
                .ToList();

            // Backfill legacy single initial payment if no itemized transaction rows exist yet
            if (!list.Any())
            {
                if (parentType.Equals("Purchase", StringComparison.OrdinalIgnoreCase))
                {
                    var pRow = wb.Worksheet("Purchases").RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == parentId);
                    if (pRow != null && pRow.Cell(17).GetValue<decimal>() > 0)
                    {
                        list.Add(new PaymentTransactionModel
                        {
                            Id = 1,
                            ParentType = "Purchase",
                            ParentId = parentId,
                            ReferenceNo = pRow.Cell(2).GetString(),
                            PaymentDate = ReadDateCell(pRow.Cell(3)),
                            Amount = pRow.Cell(17).GetValue<decimal>(),
                            PaymentMode = pRow.Cell(19).GetString(),
                            Notes = "Recorded Invoice Payment",
                            AttachmentsJson = "[]"
                        });
                    }
                }
                else if (parentType.Equals("Service", StringComparison.OrdinalIgnoreCase))
                {
                    var sRow = wb.Worksheet("Services").RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == parentId);
                    if (sRow != null && sRow.Cell(17).GetValue<decimal>() > 0)
                    {
                        list.Add(new PaymentTransactionModel
                        {
                            Id = 1,
                            ParentType = "Service",
                            ParentId = parentId,
                            ReferenceNo = sRow.Cell(2).GetString(),
                            PaymentDate = ReadDateCell(sRow.Cell(3)),
                            Amount = sRow.Cell(17).GetValue<decimal>(),
                            PaymentMode = "Cash / UPI",
                            Notes = "Recorded Service Payment",
                            AttachmentsJson = "[]"
                        });
                    }
                }
                else if (parentType.Equals("Stock", StringComparison.OrdinalIgnoreCase))
                {
                    var stRow = wb.Worksheet("Stocks").RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == parentId);
                    if (stRow != null && !stRow.Cell(14).IsEmpty() && stRow.Cell(14).GetValue<decimal>() > 0)
                    {
                        list.Add(new PaymentTransactionModel
                        {
                            Id = 1,
                            ParentType = "Stock",
                            ParentId = parentId,
                            ReferenceNo = $"STK-{parentId:D3}",
                            PaymentDate = ReadDateCell(stRow.Cell(11)),
                            Amount = stRow.Cell(14).GetValue<decimal>(),
                            PaymentMode = "Vendor Settlement",
                            Notes = "Initial Paid to Vendor",
                            AttachmentsJson = "[]"
                        });
                    }
                }
            }
            return list;
        }
    }

    public PaymentTransactionModel AddPaymentTransaction(PaymentTransactionModel tx)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            if (string.IsNullOrWhiteSpace(tx.PaymentDate))
                tx.PaymentDate = DateTime.Now.ToString("yyyy-MM-dd");

            if (tx.ParentType.Equals("Purchase", StringComparison.OrdinalIgnoreCase))
            {
                var pRow = wb.Worksheet("Purchases").RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == tx.ParentId);
                if (pRow != null)
                {
                    tx.ReferenceNo = pRow.Cell(2).GetString();
                    decimal paid = pRow.Cell(17).GetValue<decimal>() + tx.Amount;
                    decimal total = pRow.Cell(16).GetValue<decimal>();
                    pRow.Cell(17).Value = paid;
                    pRow.Cell(18).Value = Math.Max(0, total - paid);
                    if (!string.IsNullOrWhiteSpace(tx.PaymentMode)) pRow.Cell(19).Value = tx.PaymentMode;
                }
            }
            else if (tx.ParentType.Equals("Service", StringComparison.OrdinalIgnoreCase))
            {
                var sRow = wb.Worksheet("Services").RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == tx.ParentId);
                if (sRow != null)
                {
                    tx.ReferenceNo = sRow.Cell(2).GetString();
                    decimal paid = sRow.Cell(17).GetValue<decimal>() + tx.Amount;
                    decimal total = sRow.Cell(16).GetValue<decimal>();
                    sRow.Cell(17).Value = paid;
                    sRow.Cell(18).Value = Math.Max(0, total - paid);
                }
            }
            else if (tx.ParentType.Equals("Stock", StringComparison.OrdinalIgnoreCase))
            {
                var stRow = wb.Worksheet("Stocks").RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == tx.ParentId);
                if (stRow != null)
                {
                    tx.ReferenceNo = $"STK-{tx.ParentId:D3}";
                    decimal cost = stRow.Cell(7).GetValue<decimal>() * stRow.Cell(10).GetValue<int>();
                    decimal paid = (stRow.Cell(14).IsEmpty() ? 0 : stRow.Cell(14).GetValue<decimal>()) + tx.Amount;
                    stRow.Cell(14).Value = paid;
                    stRow.Cell(15).Value = Math.Max(0, cost - paid);
                }
            }

            AppendPaymentTx(wb, tx.ParentType, tx.ParentId, tx.ReferenceNo, tx.PaymentDate, tx.Amount, tx.PaymentMode, tx.Notes, tx.AttachmentsJson);
            SaveAndSync(wb);
            return tx;
        }
    }

    // =========================================================================
    // VENDORS & VENDOR LEDGER (WITH ATTACHMENTS)
    // =========================================================================
    private static IXLWorksheet EnsureVendorsSheet(XLWorkbook wb)
    {
        if (wb.Worksheets.Contains("Vendors"))
        {
            var existing = wb.Worksheet("Vendors");
            if (existing.Cell(1, 13).IsEmpty()) existing.Cell(1, 13).Value = "AttachmentsJson";
            return existing;
        }
        var ws = wb.Worksheets.Add("Vendors");
        ws.Cell(1, 1).Value = "Id";
        ws.Cell(1, 2).Value = "VendorName";
        ws.Cell(1, 3).Value = "ContactPerson";
        ws.Cell(1, 4).Value = "Phone";
        ws.Cell(1, 5).Value = "AltPhone";
        ws.Cell(1, 6).Value = "Email";
        ws.Cell(1, 7).Value = "Address";
        ws.Cell(1, 8).Value = "City";
        ws.Cell(1, 9).Value = "State";
        ws.Cell(1, 10).Value = "PinCode";
        ws.Cell(1, 11).Value = "Gstin";
        ws.Cell(1, 12).Value = "CreatedDate";
        ws.Cell(1, 13).Value = "AttachmentsJson";
        return ws;
    }

    private static IXLWorksheet EnsureVendorPaymentsSheet(XLWorkbook wb)
    {
        if (wb.Worksheets.Contains("VendorPayments"))
        {
            var existing = wb.Worksheet("VendorPayments");
            if (existing.Cell(1, 10).IsEmpty()) existing.Cell(1, 10).Value = "AttachmentsJson";
            return existing;
        }
        var ws = wb.Worksheets.Add("VendorPayments");
        ws.Cell(1, 1).Value = "Id";
        ws.Cell(1, 2).Value = "PaymentNo";
        ws.Cell(1, 3).Value = "PaymentDate";
        ws.Cell(1, 4).Value = "VendorId";
        ws.Cell(1, 5).Value = "VendorName";
        ws.Cell(1, 6).Value = "ReferenceNo";
        ws.Cell(1, 7).Value = "PaidAmount";
        ws.Cell(1, 8).Value = "PaymentMode";
        ws.Cell(1, 9).Value = "Notes";
        ws.Cell(1, 10).Value = "AttachmentsJson";
        return ws;
    }

    public List<VendorModel> GetVendors()
    {
        var stocks = GetStocks();
        var payments = GetVendorPayments();
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = EnsureVendorsSheet(wb);
            var list = ws.RowsUsed().Skip(1).Select(r => new VendorModel
            {
                Id = r.Cell(1).GetValue<int>(),
                VendorName = r.Cell(2).GetString(),
                ContactPerson = r.Cell(3).GetString(),
                Phone = r.Cell(4).GetString(),
                AltPhone = r.Cell(5).GetString(),
                Email = r.Cell(6).GetString(),
                Address = r.Cell(7).GetString(),
                City = r.Cell(8).GetString(),
                State = r.Cell(9).GetString(),
                PinCode = r.Cell(10).GetString(),
                Gstin = r.Cell(11).GetString(),
                CreatedDate = ReadDateCell(r.Cell(12)),
                AttachmentsJson = ReadJsonCol(r, 13)
            }).ToList();

            foreach (var v in list)
            {
                var vStocks = stocks.Where(s => s.VendorId == v.Id).ToList();
                var vPays = payments.Where(p => p.VendorId == v.Id).ToList();
                decimal fullAmt = vStocks.Sum(s => s.PurchaseCost * s.Quantity);
                decimal paidAtStock = vStocks.Sum(s => s.PaidToVendor);
                decimal paidLater = vPays.Sum(p => p.PaidAmount);
                v.TotalFullAmount = fullAmt;
                v.TotalPaidAmount = paidAtStock + paidLater;
                v.TotalBalanceToGive = Math.Max(0, fullAmt - v.TotalPaidAmount);
            }
            return list;
        }
    }

    public VendorModel AddVendor(VendorModel item)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = EnsureVendorsSheet(wb);
            int nextId = ws.RowsUsed().Skip(1).Select(r => r.Cell(1).GetValue<int>()).DefaultIfEmpty(0).Max() + 1;
            item.Id = nextId;
            if (string.IsNullOrWhiteSpace(item.CreatedDate))
                item.CreatedDate = DateTime.Now.ToString("yyyy-MM-dd");
            int newRow = (ws.LastRowUsed()?.RowNumber() ?? 1) + 1;
            ws.Cell(newRow, 1).Value = item.Id;
            ws.Cell(newRow, 2).Value = item.VendorName;
            ws.Cell(newRow, 3).Value = item.ContactPerson;
            ws.Cell(newRow, 4).Value = item.Phone;
            ws.Cell(newRow, 5).Value = item.AltPhone;
            ws.Cell(newRow, 6).Value = item.Email;
            ws.Cell(newRow, 7).Value = item.Address;
            ws.Cell(newRow, 8).Value = item.City;
            ws.Cell(newRow, 9).Value = item.State;
            ws.Cell(newRow, 10).Value = item.PinCode;
            ws.Cell(newRow, 11).Value = item.Gstin;
            ws.Cell(newRow, 12).Value = item.CreatedDate;
            ws.Cell(newRow, 13).Value = string.IsNullOrWhiteSpace(item.AttachmentsJson) ? "[]" : item.AttachmentsJson;
            SaveAndSync(wb);
            return item;
        }
    }

    public bool UpdateVendor(int id, VendorModel item)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = EnsureVendorsSheet(wb);
            var row = ws.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == id);
            if (row == null) return false;
            row.Cell(2).Value = item.VendorName;
            row.Cell(3).Value = item.ContactPerson;
            row.Cell(4).Value = item.Phone;
            row.Cell(5).Value = item.AltPhone;
            row.Cell(6).Value = item.Email;
            row.Cell(7).Value = item.Address;
            row.Cell(8).Value = item.City;
            row.Cell(9).Value = item.State;
            row.Cell(10).Value = item.PinCode;
            row.Cell(11).Value = item.Gstin;
            row.Cell(13).Value = string.IsNullOrWhiteSpace(item.AttachmentsJson) ? "[]" : item.AttachmentsJson;
            SaveAndSync(wb);
            return true;
        }
    }

    public bool DeleteVendor(int id) => DeleteRowById("Vendors", id);

    public List<VendorPaymentModel> GetVendorPayments()
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = EnsureVendorPaymentsSheet(wb);
            return ws.RowsUsed().Skip(1).Select(r => new VendorPaymentModel
            {
                Id = r.Cell(1).GetValue<int>(),
                PaymentNo = r.Cell(2).GetString(),
                PaymentDate = ReadDateCell(r.Cell(3)),
                VendorId = r.Cell(4).GetValue<int>(),
                VendorName = r.Cell(5).GetString(),
                ReferenceNo = r.Cell(6).GetString(),
                PaidAmount = r.Cell(7).GetValue<decimal>(),
                PaymentMode = r.Cell(8).GetString(),
                Notes = r.Cell(9).GetString(),
                AttachmentsJson = ReadJsonCol(r, 10)
            }).ToList();
        }
    }

    public VendorPaymentModel AddVendorPayment(VendorPaymentModel item)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = EnsureVendorPaymentsSheet(wb);
            int nextId = ws.RowsUsed().Skip(1).Select(r => r.Cell(1).GetValue<int>()).DefaultIfEmpty(0).Max() + 1;
            item.Id = nextId;
            item.PaymentNo = $"VPAY-{DateTime.Now.Year}-{nextId:D3}";
            if (string.IsNullOrWhiteSpace(item.PaymentDate))
                item.PaymentDate = DateTime.Now.ToString("yyyy-MM-dd");

            int newRow = (ws.LastRowUsed()?.RowNumber() ?? 1) + 1;
            ws.Cell(newRow, 1).Value = item.Id;
            ws.Cell(newRow, 2).Value = item.PaymentNo;
            ws.Cell(newRow, 3).Value = item.PaymentDate;
            ws.Cell(newRow, 4).Value = item.VendorId;
            ws.Cell(newRow, 5).Value = item.VendorName;
            ws.Cell(newRow, 6).Value = item.ReferenceNo;
            ws.Cell(newRow, 7).Value = item.PaidAmount;
            ws.Cell(newRow, 8).Value = item.PaymentMode;
            ws.Cell(newRow, 9).Value = item.Notes;
            ws.Cell(newRow, 10).Value = string.IsNullOrWhiteSpace(item.AttachmentsJson) ? "[]" : item.AttachmentsJson;
            SaveAndSync(wb);
            return item;
        }
    }

    public object? GetVendorLedger(int vendorId)
    {
        var vendor = GetVendors().FirstOrDefault(v => v.Id == vendorId);
        if (vendor == null) return null;
        var stocks = GetStocks().Where(s => s.VendorId == vendorId).ToList();
        var payments = GetVendorPayments().Where(p => p.VendorId == vendorId).ToList();

        return new
        {
            vendor,
            stocks,
            payments,
            summary = new
            {
                fullAmount = vendor.TotalFullAmount,
                totalPaid = vendor.TotalPaidAmount,
                balanceToGive = vendor.TotalBalanceToGive
            }
        };
    }

    // =========================================================================
    // STOCKS (WITH ATTACHMENTS & PAYMENT HISTORY)
    // =========================================================================
    public List<StockModel> GetStocks()
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = wb.Worksheet("Stocks");
            return ws.RowsUsed().Skip(1).Select(r =>
            {
                decimal cost = r.Cell(7).GetValue<decimal>();
                int qty = r.Cell(10).GetValue<int>();
                decimal paidToVendor = r.Cell(14).IsEmpty() ? 0 : r.Cell(14).GetValue<decimal>();
                decimal fullAmt = cost * qty;
                decimal bal = r.Cell(15).IsEmpty() ? Math.Max(0, fullAmt - paidToVendor) : r.Cell(15).GetValue<decimal>();

                return new StockModel
                {
                    Id = r.Cell(1).GetValue<int>(),
                    ProductType = r.Cell(2).GetString(),
                    Brand = r.Cell(3).GetString(),
                    Model = r.Cell(4).GetString(),
                    Specifications = r.Cell(5).GetString(),
                    SerialNo = r.Cell(6).GetString(),
                    PurchaseCost = cost,
                    SellingPrice = r.Cell(8).GetValue<decimal>(),
                    GstPercent = r.Cell(9).GetValue<decimal>(),
                    Quantity = qty,
                    AddedDate = ReadDateCell(r.Cell(11)),
                    VendorId = r.Cell(12).IsEmpty() ? 0 : r.Cell(12).GetValue<int>(),
                    VendorName = r.Cell(13).GetString(),
                    PaidToVendor = paidToVendor,
                    VendorBalanceAmount = bal,
                    AttachmentsJson = ReadJsonCol(r, 16)
                };
            }).ToList();
        }
    }

    public StockModel AddStock(StockModel item)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = wb.Worksheet("Stocks");
            if (ws.Cell(1, 12).IsEmpty())
            {
                ws.Cell(1, 12).Value = "VendorId";
                ws.Cell(1, 13).Value = "VendorName";
                ws.Cell(1, 14).Value = "PaidToVendor";
                ws.Cell(1, 15).Value = "VendorBalanceAmount";
            }
            if (ws.Cell(1, 16).IsEmpty()) ws.Cell(1, 16).Value = "AttachmentsJson";

            int nextId = ws.RowsUsed().Skip(1).Select(r => r.Cell(1).GetValue<int>()).DefaultIfEmpty(0).Max() + 1;
            item.Id = nextId;
            decimal fullCost = item.PurchaseCost * item.Quantity;
            item.VendorBalanceAmount = Math.Max(0, fullCost - item.PaidToVendor);

            int newRow = ws.LastRowUsed()!.RowNumber() + 1;
            ws.Cell(newRow, 1).Value = item.Id;
            ws.Cell(newRow, 2).Value = item.ProductType;
            ws.Cell(newRow, 3).Value = item.Brand;
            ws.Cell(newRow, 4).Value = item.Model;
            ws.Cell(newRow, 5).Value = item.Specifications;
            ws.Cell(newRow, 6).Value = item.SerialNo;
            ws.Cell(newRow, 7).Value = item.PurchaseCost;
            ws.Cell(newRow, 8).Value = item.SellingPrice;
            ws.Cell(newRow, 9).Value = item.GstPercent;
            ws.Cell(newRow, 10).Value = item.Quantity;
            ws.Cell(newRow, 11).Value = item.AddedDate;
            ws.Cell(newRow, 12).Value = item.VendorId;
            ws.Cell(newRow, 13).Value = item.VendorName;
            ws.Cell(newRow, 14).Value = item.PaidToVendor;
            ws.Cell(newRow, 15).Value = item.VendorBalanceAmount;
            ws.Cell(newRow, 16).Value = string.IsNullOrWhiteSpace(item.AttachmentsJson) ? "[]" : item.AttachmentsJson;

            if (item.PaidToVendor > 0)
            {
                AppendPaymentTx(wb, "Stock", item.Id, $"STK-{item.Id:D3}", item.AddedDate, item.PaidToVendor, "Initial Vendor Payment", "Paid at Stock Entry");
            }

            SaveAndSync(wb);
            return item;
        }
    }

    public bool UpdateStock(int id, StockModel item)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = wb.Worksheet("Stocks");
            if (ws.Cell(1, 16).IsEmpty()) ws.Cell(1, 16).Value = "AttachmentsJson";
            var row = ws.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == id);
            if (row == null) return false;

            decimal prevPaid = row.Cell(14).IsEmpty() ? 0 : row.Cell(14).GetValue<decimal>();
            decimal fullCost = item.PurchaseCost * item.Quantity;
            item.VendorBalanceAmount = Math.Max(0, fullCost - item.PaidToVendor);

            row.Cell(2).Value = item.ProductType;
            row.Cell(3).Value = item.Brand;
            row.Cell(4).Value = item.Model;
            row.Cell(5).Value = item.Specifications;
            row.Cell(6).Value = item.SerialNo;
            row.Cell(7).Value = item.PurchaseCost;
            row.Cell(8).Value = item.SellingPrice;
            row.Cell(9).Value = item.GstPercent;
            row.Cell(10).Value = item.Quantity;
            row.Cell(11).Value = item.AddedDate;
            row.Cell(12).Value = item.VendorId;
            row.Cell(13).Value = item.VendorName;
            row.Cell(14).Value = item.PaidToVendor;
            row.Cell(15).Value = item.VendorBalanceAmount;
            row.Cell(16).Value = string.IsNullOrWhiteSpace(item.AttachmentsJson) ? "[]" : item.AttachmentsJson;

            if (item.PaidToVendor > prevPaid)
            {
                AppendPaymentTx(wb, "Stock", id, $"STK-{id:D3}", DateTime.Now.ToString("yyyy-MM-dd"), item.PaidToVendor - prevPaid, "Vendor Payment Update", "Updated Paid to Vendor");
            }

            SaveAndSync(wb);
            return true;
        }
    }

    public bool DeleteStock(int id) => DeleteRowById("Stocks", id);

    // =========================================================================
    // CUSTOMERS & CUSTOMER BALANCE UPDATE (WITH ATTACHMENTS & PAYMENT HISTORY)
    // =========================================================================
    public List<CustomerModel> GetCustomers()
    {
        var purchases = GetPurchases();
        var services = GetServices();
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = wb.Worksheet("Customers");
            var list = ws.RowsUsed().Skip(1).Select(r => new CustomerModel
            {
                Id = r.Cell(1).GetValue<int>(),
                EntityType = r.Cell(2).GetString(),
                Name = r.Cell(3).GetString(),
                FirmName = r.Cell(4).GetString(),
                Phone = r.Cell(5).GetString(),
                AltPhone = r.Cell(6).GetString(),
                Email = r.Cell(7).GetString(),
                Address = r.Cell(8).GetString(),
                City = r.Cell(9).GetString(),
                State = r.Cell(10).GetString(),
                PinCode = r.Cell(11).GetString(),
                Gstin = r.Cell(12).GetString(),
                CreatedDate = ReadDateCell(r.Cell(13)),
                AttachmentsJson = ReadJsonCol(r, 14)
            }).ToList();

            foreach (var c in list)
            {
                var pDue = purchases.Where(p => p.CustomerId == c.Id && p.BalanceAmount > 0).ToList();
                var sDue = services.Where(s => s.CustomerId == c.Id && s.BalanceAmount > 0).ToList();
                c.TotalBalanceToGet = pDue.Sum(x => x.BalanceAmount) + sDue.Sum(x => x.BalanceAmount);

                var pendingDates = pDue.Select(x => x.PurchaseDate)
                    .Concat(sDue.Select(x => x.ServiceDate))
                    .Where(d => DateTime.TryParse(d, out _))
                    .Select(d => DateTime.Parse(d))
                    .ToList();

                c.PendingDays = (c.TotalBalanceToGet > 0 && pendingDates.Any())
                    ? Math.Max(0, (DateTime.Now.Date - pendingDates.Min().Date).Days)
                    : 0;
            }
            return list;
        }
    }

    public (bool Success, string Message, decimal RemainingBalance) UpdateCustomerBalance(int customerId, CustomerBalanceUpdateRequest req)
    {
        if (req.AmountReceived <= 0)
            return (false, "Received amount must be greater than zero.", 0);

        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            decimal remainingPayment = req.AmountReceived;
            string payDate = string.IsNullOrWhiteSpace(req.PaymentDate) ? DateTime.Now.ToString("yyyy-MM-dd") : req.PaymentDate;

            var pWs = wb.Worksheet("Purchases");
            var pRows = pWs.RowsUsed().Skip(1)
                .Where(r => r.Cell(4).GetValue<int>() == customerId && r.Cell(18).GetValue<decimal>() > 0)
                .OrderBy(r => ReadDateCell(r.Cell(3)))
                .ToList();

            foreach (var row in pRows)
            {
                if (remainingPayment <= 0) break;
                int pId = row.Cell(1).GetValue<int>();
                string invNo = row.Cell(2).GetString();
                decimal paid = row.Cell(17).GetValue<decimal>();
                decimal bal = row.Cell(18).GetValue<decimal>();
                decimal deduct = Math.Min(bal, remainingPayment);
                row.Cell(17).Value = paid + deduct;
                row.Cell(18).Value = Math.Max(0, bal - deduct);
                if (!string.IsNullOrWhiteSpace(req.PaymentMode))
                    row.Cell(19).Value = req.PaymentMode;
                remainingPayment -= deduct;

                AppendPaymentTx(wb, "Purchase", pId, invNo, payDate, deduct, req.PaymentMode, string.IsNullOrWhiteSpace(req.Notes) ? "Customer Balance Settlement" : req.Notes, req.AttachmentsJson);
            }

            var sWs = wb.Worksheet("Services");
            var sRows = sWs.RowsUsed().Skip(1)
                .Where(r => r.Cell(4).GetValue<int>() == customerId && r.Cell(18).GetValue<decimal>() > 0)
                .OrderBy(r => ReadDateCell(r.Cell(3)))
                .ToList();

            foreach (var row in sRows)
            {
                if (remainingPayment <= 0) break;
                int sId = row.Cell(1).GetValue<int>();
                string srvNo = row.Cell(2).GetString();
                decimal paid = row.Cell(17).GetValue<decimal>();
                decimal bal = row.Cell(18).GetValue<decimal>();
                decimal deduct = Math.Min(bal, remainingPayment);
                row.Cell(17).Value = paid + deduct;
                row.Cell(18).Value = Math.Max(0, bal - deduct);
                remainingPayment -= deduct;

                AppendPaymentTx(wb, "Service", sId, srvNo, payDate, deduct, req.PaymentMode, string.IsNullOrWhiteSpace(req.Notes) ? "Customer Balance Settlement" : req.Notes, req.AttachmentsJson);
            }

            SaveAndSync(wb);

            decimal newPurchaseDue = pWs.RowsUsed().Skip(1)
                .Where(r => r.Cell(4).GetValue<int>() == customerId)
                .Sum(r => r.Cell(18).GetValue<decimal>());
            decimal newServiceDue = sWs.RowsUsed().Skip(1)
                .Where(r => r.Cell(4).GetValue<int>() == customerId)
                .Sum(r => r.Cell(18).GetValue<decimal>());

            return (true, $"Payment of ₹{req.AmountReceived:N2} applied successfully!", newPurchaseDue + newServiceDue);
        }
    }

    public CustomerModel AddCustomer(CustomerModel item)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = wb.Worksheet("Customers");
            if (ws.Cell(1, 14).IsEmpty()) ws.Cell(1, 14).Value = "AttachmentsJson";
            int nextId = ws.RowsUsed().Skip(1).Select(r => r.Cell(1).GetValue<int>()).DefaultIfEmpty(0).Max() + 1;
            item.Id = nextId;
            int newRow = ws.LastRowUsed()!.RowNumber() + 1;
            ws.Cell(newRow, 1).Value = item.Id;
            ws.Cell(newRow, 2).Value = item.EntityType;
            ws.Cell(newRow, 3).Value = item.Name;
            ws.Cell(newRow, 4).Value = item.FirmName;
            ws.Cell(newRow, 5).Value = item.Phone;
            ws.Cell(newRow, 6).Value = item.AltPhone;
            ws.Cell(newRow, 7).Value = item.Email;
            ws.Cell(newRow, 8).Value = item.Address;
            ws.Cell(newRow, 9).Value = item.City;
            ws.Cell(newRow, 10).Value = item.State;
            ws.Cell(newRow, 11).Value = item.PinCode;
            ws.Cell(newRow, 12).Value = item.Gstin;
            ws.Cell(newRow, 13).Value = item.CreatedDate;
            ws.Cell(newRow, 14).Value = string.IsNullOrWhiteSpace(item.AttachmentsJson) ? "[]" : item.AttachmentsJson;
            SaveAndSync(wb);
            return item;
        }
    }

    public bool UpdateCustomer(int id, CustomerModel item)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = wb.Worksheet("Customers");
            if (ws.Cell(1, 14).IsEmpty()) ws.Cell(1, 14).Value = "AttachmentsJson";
            var row = ws.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == id);
            if (row == null) return false;
            row.Cell(2).Value = item.EntityType;
            row.Cell(3).Value = item.Name;
            row.Cell(4).Value = item.FirmName;
            row.Cell(5).Value = item.Phone;
            row.Cell(6).Value = item.AltPhone;
            row.Cell(7).Value = item.Email;
            row.Cell(8).Value = item.Address;
            row.Cell(9).Value = item.City;
            row.Cell(10).Value = item.State;
            row.Cell(11).Value = item.PinCode;
            row.Cell(12).Value = item.Gstin;
            row.Cell(14).Value = string.IsNullOrWhiteSpace(item.AttachmentsJson) ? "[]" : item.AttachmentsJson;
            SaveAndSync(wb);
            return true;
        }
    }

    public bool DeleteCustomer(int id) => DeleteRowById("Customers", id);

    // =========================================================================
    // SALES / PURCHASES (MULTI-ITEM SUPPORT, ATTACHMENTS & PAYMENT HISTORY)
    // =========================================================================
    private static readonly JsonSerializerOptions _jsonOpts = new() { PropertyNameCaseInsensitive = true };

    private static List<PurchaseLineItem> ParsePurchaseItems(string json, PurchaseModel fallback)
    {
        try
        {
            if (!string.IsNullOrWhiteSpace(json) && json.Trim() != "[]")
            {
                var parsed = JsonSerializer.Deserialize<List<PurchaseLineItem>>(json, _jsonOpts);
                if (parsed != null && parsed.Count > 0) return parsed;
            }
        }
        catch { }

        if (fallback.StockId > 0 || !string.IsNullOrWhiteSpace(fallback.ProductModel))
        {
            return new List<PurchaseLineItem>
            {
                new PurchaseLineItem
                {
                    ProductType = fallback.ProductType,
                    StockId = fallback.StockId,
                    ProductModel = fallback.ProductModel,
                    SerialNo = fallback.SerialNo,
                    Quantity = fallback.Quantity,
                    UnitPrice = fallback.UnitPrice,
                    TaxableAmount = fallback.TaxableAmount,
                    GstPercent = fallback.GstPercent,
                    GstAmount = fallback.GstAmount,
                    TotalAmount = fallback.TotalAmount
                }
            };
        }
        return new List<PurchaseLineItem>();
    }

    public List<PurchaseModel> GetPurchases()
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = wb.Worksheet("Purchases");
            return ws.RowsUsed().Skip(1).Select(r =>
            {
                var model = new PurchaseModel
                {
                    Id = r.Cell(1).GetValue<int>(),
                    InvoiceNo = r.Cell(2).GetString(),
                    PurchaseDate = ReadDateCell(r.Cell(3)),
                    CustomerId = r.Cell(4).GetValue<int>(),
                    CustomerName = r.Cell(5).GetString(),
                    EntityType = r.Cell(6).GetString(),
                    ProductType = r.Cell(7).GetString(),
                    StockId = r.Cell(8).GetValue<int>(),
                    ProductModel = r.Cell(9).GetString(),
                    SerialNo = r.Cell(10).GetString(),
                    Quantity = r.Cell(11).GetValue<int>(),
                    UnitPrice = r.Cell(12).GetValue<decimal>(),
                    TaxableAmount = r.Cell(13).GetValue<decimal>(),
                    GstPercent = r.Cell(14).GetValue<decimal>(),
                    GstAmount = r.Cell(15).GetValue<decimal>(),
                    TotalAmount = r.Cell(16).GetValue<decimal>(),
                    PaidAmount = r.Cell(17).GetValue<decimal>(),
                    BalanceAmount = r.Cell(18).GetValue<decimal>(),
                    PaymentMode = r.Cell(19).GetString(),
                    AttachmentsJson = ReadJsonCol(r, 20),
                    ItemsJson = ReadJsonCol(r, 21)
                };
                model.Items = ParsePurchaseItems(model.ItemsJson, model);
                return model;
            }).ToList();
        }
    }

    public (bool Success, string Message, PurchaseModel? Data) AddPurchase(PurchaseModel item)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var stockWs = wb.Worksheet("Stocks");

            var lineItems = (item.Items != null && item.Items.Count > 0)
                ? item.Items
                : ParsePurchaseItems(item.ItemsJson, item);

            if (lineItems.Count == 0)
                return (false, "Please add at least one product item to the sales invoice.", null);

            var neededByStock = lineItems.GroupBy(x => x.StockId).ToDictionary(g => g.Key, g => g.Sum(i => i.Quantity));
            foreach (var kv in neededByStock)
            {
                var stockRow = stockWs.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == kv.Key);
                if (stockRow == null)
                    return (false, $"Selected stock item (ID {kv.Key}) not found.", null);
                int currentQty = stockRow.Cell(10).GetValue<int>();
                if (currentQty < kv.Value)
                {
                    var label = $"{stockRow.Cell(3).GetString()} {stockRow.Cell(4).GetString()}";
                    return (false, $"Insufficient stock for {label}! Only {currentQty} unit(s) available.", null);
                }
            }

            foreach (var kv in neededByStock)
            {
                var stockRow = stockWs.RowsUsed().Skip(1).First(r => r.Cell(1).GetValue<int>() == kv.Key);
                stockRow.Cell(10).Value = stockRow.Cell(10).GetValue<int>() - kv.Value;
            }

            foreach (var li in lineItems)
            {
                li.TaxableAmount = Math.Round(li.Quantity * li.UnitPrice, 2);
                li.GstAmount = Math.Round(li.TaxableAmount * (li.GstPercent / 100m), 2);
                li.TotalAmount = Math.Round(li.TaxableAmount + li.GstAmount, 2);
            }

            var first = lineItems[0];
            item.StockId = first.StockId;
            item.ProductType = lineItems.Count == 1 ? first.ProductType : string.Join(", ", lineItems.Select(x => x.ProductType).Distinct());
            item.ProductModel = lineItems.Count == 1
                ? first.ProductModel
                : $"{first.ProductModel} (+{lineItems.Count - 1} more item{(lineItems.Count > 2 ? "s" : "")})";
            item.SerialNo = string.Join(", ", lineItems.Select(x => x.SerialNo).Where(s => !string.IsNullOrWhiteSpace(s)));
            item.Quantity = lineItems.Sum(x => x.Quantity);
            item.UnitPrice = first.UnitPrice;
            item.TaxableAmount = Math.Round(lineItems.Sum(x => x.TaxableAmount), 2);
            item.GstAmount = Math.Round(lineItems.Sum(x => x.GstAmount), 2);
            item.TotalAmount = Math.Round(lineItems.Sum(x => x.TotalAmount), 2);
            item.GstPercent = item.TaxableAmount > 0 ? Math.Round((item.GstAmount / item.TaxableAmount) * 100m, 2) : first.GstPercent;
            item.BalanceAmount = Math.Max(0, Math.Round(item.TotalAmount - item.PaidAmount, 2));
            item.Items = lineItems;
            item.ItemsJson = JsonSerializer.Serialize(lineItems);

            var ws = wb.Worksheet("Purchases");
            if (ws.Cell(1, 20).IsEmpty()) ws.Cell(1, 20).Value = "AttachmentsJson";
            if (ws.Cell(1, 21).IsEmpty()) ws.Cell(1, 21).Value = "ItemsJson";
            int nextId = ws.RowsUsed().Skip(1).Select(r => r.Cell(1).GetValue<int>()).DefaultIfEmpty(0).Max() + 1;
            item.Id = nextId;
            item.InvoiceNo = $"INV-{DateTime.Now.Year}-{nextId:D3}";

            int newRow = ws.LastRowUsed()!.RowNumber() + 1;
            ws.Cell(newRow, 1).Value = item.Id;
            ws.Cell(newRow, 2).Value = item.InvoiceNo;
            ws.Cell(newRow, 3).Value = item.PurchaseDate;
            ws.Cell(newRow, 4).Value = item.CustomerId;
            ws.Cell(newRow, 5).Value = item.CustomerName;
            ws.Cell(newRow, 6).Value = item.EntityType;
            ws.Cell(newRow, 7).Value = item.ProductType;
            ws.Cell(newRow, 8).Value = item.StockId;
            ws.Cell(newRow, 9).Value = item.ProductModel;
            ws.Cell(newRow, 10).Value = item.SerialNo;
            ws.Cell(newRow, 11).Value = item.Quantity;
            ws.Cell(newRow, 12).Value = item.UnitPrice;
            ws.Cell(newRow, 13).Value = item.TaxableAmount;
            ws.Cell(newRow, 14).Value = item.GstPercent;
            ws.Cell(newRow, 15).Value = item.GstAmount;
            ws.Cell(newRow, 16).Value = item.TotalAmount;
            ws.Cell(newRow, 17).Value = item.PaidAmount;
            ws.Cell(newRow, 18).Value = item.BalanceAmount;
            ws.Cell(newRow, 19).Value = item.PaymentMode;
            ws.Cell(newRow, 20).Value = string.IsNullOrWhiteSpace(item.AttachmentsJson) ? "[]" : item.AttachmentsJson;
            ws.Cell(newRow, 21).Value = item.ItemsJson;

            if (item.PaidAmount > 0)
            {
                AppendPaymentTx(wb, "Purchase", item.Id, item.InvoiceNo, item.PurchaseDate, item.PaidAmount, item.PaymentMode, "Initial Payment at Sales Billing");
            }

            SaveAndSync(wb);
            return (true, "Sales invoice saved and stock updated.", item);
        }
    }

    public (bool Success, string Message) UpdatePurchase(int id, PurchaseModel item)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = wb.Worksheet("Purchases");
            if (ws.Cell(1, 20).IsEmpty()) ws.Cell(1, 20).Value = "AttachmentsJson";
            if (ws.Cell(1, 21).IsEmpty()) ws.Cell(1, 21).Value = "ItemsJson";
            var row = ws.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == id);
            if (row == null) return (false, "Sales invoice not found.");

            var stockWs = wb.Worksheet("Stocks");

            var oldFallback = new PurchaseModel
            {
                StockId = row.Cell(8).GetValue<int>(),
                Quantity = row.Cell(11).GetValue<int>()
            };
            var oldItems = ParsePurchaseItems(ReadJsonCol(row, 21), oldFallback);
            foreach (var oldLi in oldItems)
            {
                var oldStockRow = stockWs.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == oldLi.StockId);
                if (oldStockRow != null)
                    oldStockRow.Cell(10).Value = oldStockRow.Cell(10).GetValue<int>() + oldLi.Quantity;
            }

            var lineItems = (item.Items != null && item.Items.Count > 0)
                ? item.Items
                : ParsePurchaseItems(item.ItemsJson, item);

            if (lineItems.Count == 0)
                return (false, "Please include at least one item in the sales invoice.");

            var neededByStock = lineItems.GroupBy(x => x.StockId).ToDictionary(g => g.Key, g => g.Sum(i => i.Quantity));
            foreach (var kv in neededByStock)
            {
                var stockRow = stockWs.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == kv.Key);
                if (stockRow == null)
                    return (false, $"Selected stock item (ID {kv.Key}) not found.");
                int availQty = stockRow.Cell(10).GetValue<int>();
                if (availQty < kv.Value)
                {
                    var label = $"{stockRow.Cell(3).GetString()} {stockRow.Cell(4).GetString()}";
                    return (false, $"Insufficient stock for {label}! Only {availQty} unit(s) available.");
                }
            }

            foreach (var kv in neededByStock)
            {
                var stockRow = stockWs.RowsUsed().Skip(1).First(r => r.Cell(1).GetValue<int>() == kv.Key);
                stockRow.Cell(10).Value = stockRow.Cell(10).GetValue<int>() - kv.Value;
            }

            foreach (var li in lineItems)
            {
                li.TaxableAmount = Math.Round(li.Quantity * li.UnitPrice, 2);
                li.GstAmount = Math.Round(li.TaxableAmount * (li.GstPercent / 100m), 2);
                li.TotalAmount = Math.Round(li.TaxableAmount + li.GstAmount, 2);
            }

            decimal prevPaid = row.Cell(17).GetValue<decimal>();
            string invNo = row.Cell(2).GetString();

            var first = lineItems[0];
            item.StockId = first.StockId;
            item.ProductType = lineItems.Count == 1 ? first.ProductType : string.Join(", ", lineItems.Select(x => x.ProductType).Distinct());
            item.ProductModel = lineItems.Count == 1
                ? first.ProductModel
                : $"{first.ProductModel} (+{lineItems.Count - 1} more item{(lineItems.Count > 2 ? "s" : "")})";
            item.SerialNo = string.Join(", ", lineItems.Select(x => x.SerialNo).Where(s => !string.IsNullOrWhiteSpace(s)));
            item.Quantity = lineItems.Sum(x => x.Quantity);
            item.UnitPrice = first.UnitPrice;
            item.TaxableAmount = Math.Round(lineItems.Sum(x => x.TaxableAmount), 2);
            item.GstAmount = Math.Round(lineItems.Sum(x => x.GstAmount), 2);
            item.TotalAmount = Math.Round(lineItems.Sum(x => x.TotalAmount), 2);
            item.GstPercent = item.TaxableAmount > 0 ? Math.Round((item.GstAmount / item.TaxableAmount) * 100m, 2) : first.GstPercent;
            item.BalanceAmount = Math.Max(0, Math.Round(item.TotalAmount - item.PaidAmount, 2));
            item.Items = lineItems;
            item.ItemsJson = JsonSerializer.Serialize(lineItems);

            row.Cell(3).Value = item.PurchaseDate;
            row.Cell(4).Value = item.CustomerId;
            row.Cell(5).Value = item.CustomerName;
            row.Cell(6).Value = item.EntityType;
            row.Cell(7).Value = item.ProductType;
            row.Cell(8).Value = item.StockId;
            row.Cell(9).Value = item.ProductModel;
            row.Cell(10).Value = item.SerialNo;
            row.Cell(11).Value = item.Quantity;
            row.Cell(12).Value = item.UnitPrice;
            row.Cell(13).Value = item.TaxableAmount;
            row.Cell(14).Value = item.GstPercent;
            row.Cell(15).Value = item.GstAmount;
            row.Cell(16).Value = item.TotalAmount;
            row.Cell(17).Value = item.PaidAmount;
            row.Cell(18).Value = item.BalanceAmount;
            row.Cell(19).Value = item.PaymentMode;
            row.Cell(20).Value = string.IsNullOrWhiteSpace(item.AttachmentsJson) ? "[]" : item.AttachmentsJson;
            row.Cell(21).Value = item.ItemsJson;

            if (item.PaidAmount > prevPaid)
            {
                AppendPaymentTx(wb, "Purchase", id, invNo, DateTime.Now.ToString("yyyy-MM-dd"), item.PaidAmount - prevPaid, item.PaymentMode, "Invoice Payment Update");
            }

            SaveAndSync(wb);
            return (true, "Sales invoice updated and stock adjusted.");
        }
    }

    public bool DeletePurchase(int id)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = wb.Worksheet("Purchases");
            var row = ws.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == id);
            if (row == null) return false;

            var stockWs = wb.Worksheet("Stocks");
            var fallback = new PurchaseModel
            {
                StockId = row.Cell(8).GetValue<int>(),
                Quantity = row.Cell(11).GetValue<int>()
            };
            var items = ParsePurchaseItems(ReadJsonCol(row, 21), fallback);
            foreach (var li in items)
            {
                var stockRow = stockWs.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == li.StockId);
                if (stockRow != null)
                    stockRow.Cell(10).Value = stockRow.Cell(10).GetValue<int>() + li.Quantity;
            }

            row.Delete();
            SaveAndSync(wb);
            return true;
        }
    }

    // =========================================================================
    // SERVICES (WITH ATTACHMENTS & ITEMIZED PAYMENT HISTORY)
    // =========================================================================
    public List<ServiceModel> GetServices()
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = wb.Worksheet("Services");
            return ws.RowsUsed().Skip(1).Select(r => new ServiceModel
            {
                Id = r.Cell(1).GetValue<int>(),
                ServiceNo = r.Cell(2).GetString(),
                ServiceDate = ReadDateCell(r.Cell(3)),
                CustomerId = r.Cell(4).GetValue<int>(),
                CustomerName = r.Cell(5).GetString(),
                EntityType = r.Cell(6).GetString(),
                ProductType = r.Cell(7).GetString(),
                DeviceModel = r.Cell(8).GetString(),
                IssueDescription = r.Cell(9).GetString(),
                ServiceCharge = r.Cell(10).GetValue<decimal>(),
                PartsCharge = r.Cell(11).GetValue<decimal>(),
                Discount = r.Cell(12).GetValue<decimal>(),
                TaxableAmount = r.Cell(13).GetValue<decimal>(),
                GstPercent = r.Cell(14).GetValue<decimal>(),
                GstAmount = r.Cell(15).GetValue<decimal>(),
                TotalAmount = r.Cell(16).GetValue<decimal>(),
                PaidAmount = r.Cell(17).GetValue<decimal>(),
                BalanceAmount = r.Cell(18).GetValue<decimal>(),
                Status = r.Cell(19).GetString(),
                AttachmentsJson = ReadJsonCol(r, 20)
            }).ToList();
        }
    }

    public ServiceModel AddService(ServiceModel item)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = wb.Worksheet("Services");
            if (ws.Cell(1, 20).IsEmpty()) ws.Cell(1, 20).Value = "AttachmentsJson";
            int nextId = ws.RowsUsed().Skip(1).Select(r => r.Cell(1).GetValue<int>()).DefaultIfEmpty(0).Max() + 1;
            item.Id = nextId;
            item.ServiceNo = $"SRV-{DateTime.Now.Year}-{nextId:D3}";
            if (string.IsNullOrWhiteSpace(item.ServiceDate))
                item.ServiceDate = DateTime.Now.ToString("yyyy-MM-dd");
            item.BalanceAmount = Math.Max(0, item.TotalAmount - item.PaidAmount);

            int newRow = ws.LastRowUsed()!.RowNumber() + 1;
            ws.Cell(newRow, 1).Value = item.Id;
            ws.Cell(newRow, 2).Value = item.ServiceNo;
            ws.Cell(newRow, 3).Value = item.ServiceDate;
            ws.Cell(newRow, 4).Value = item.CustomerId;
            ws.Cell(newRow, 5).Value = item.CustomerName;
            ws.Cell(newRow, 6).Value = item.EntityType;
            ws.Cell(newRow, 7).Value = item.ProductType;
            ws.Cell(newRow, 8).Value = item.DeviceModel;
            ws.Cell(newRow, 9).Value = item.IssueDescription;
            ws.Cell(newRow, 10).Value = item.ServiceCharge;
            ws.Cell(newRow, 11).Value = item.PartsCharge;
            ws.Cell(newRow, 12).Value = item.Discount;
            ws.Cell(newRow, 13).Value = item.TaxableAmount;
            ws.Cell(newRow, 14).Value = item.GstPercent;
            ws.Cell(newRow, 15).Value = item.GstAmount;
            ws.Cell(newRow, 16).Value = item.TotalAmount;
            ws.Cell(newRow, 17).Value = item.PaidAmount;
            ws.Cell(newRow, 18).Value = item.BalanceAmount;
            ws.Cell(newRow, 19).Value = item.Status;
            ws.Cell(newRow, 20).Value = string.IsNullOrWhiteSpace(item.AttachmentsJson) ? "[]" : item.AttachmentsJson;

            if (item.PaidAmount > 0)
            {
                AppendPaymentTx(wb, "Service", item.Id, item.ServiceNo, item.ServiceDate, item.PaidAmount, "Cash / UPI", "Initial Payment at Service Entry");
            }

            SaveAndSync(wb);
            return item;
        }
    }

    public bool UpdateService(int id, ServiceModel item)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = wb.Worksheet("Services");
            if (ws.Cell(1, 20).IsEmpty()) ws.Cell(1, 20).Value = "AttachmentsJson";
            var row = ws.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == id);
            if (row == null) return false;

            decimal prevPaid = row.Cell(17).GetValue<decimal>();
            string srvNo = row.Cell(2).GetString();
            item.BalanceAmount = Math.Max(0, item.TotalAmount - item.PaidAmount);

            row.Cell(3).Value = item.ServiceDate;
            row.Cell(4).Value = item.CustomerId;
            row.Cell(5).Value = item.CustomerName;
            row.Cell(6).Value = item.EntityType;
            row.Cell(7).Value = item.ProductType;
            row.Cell(8).Value = item.DeviceModel;
            row.Cell(9).Value = item.IssueDescription;
            row.Cell(10).Value = item.ServiceCharge;
            row.Cell(11).Value = item.PartsCharge;
            row.Cell(12).Value = item.Discount;
            row.Cell(13).Value = item.TaxableAmount;
            row.Cell(14).Value = item.GstPercent;
            row.Cell(15).Value = item.GstAmount;
            row.Cell(16).Value = item.TotalAmount;
            row.Cell(17).Value = item.PaidAmount;
            row.Cell(18).Value = item.BalanceAmount;
            row.Cell(19).Value = item.Status;
            row.Cell(20).Value = string.IsNullOrWhiteSpace(item.AttachmentsJson) ? "[]" : item.AttachmentsJson;

            if (item.PaidAmount > prevPaid)
            {
                AppendPaymentTx(wb, "Service", id, srvNo, DateTime.Now.ToString("yyyy-MM-dd"), item.PaidAmount - prevPaid, "Cash / UPI", "Service Payment Update");
            }

            SaveAndSync(wb);
            return true;
        }
    }

    public bool DeleteService(int id) => DeleteRowById("Services", id);

    // =========================================================================
    // FUTURE WORKS & NOTIFICATIONS (WITH ATTACHMENTS)
    // =========================================================================
    public List<FutureWorkModel> GetFutureWorks()
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            if (!wb.Worksheets.Contains("FutureWorks")) return new List<FutureWorkModel>();
            var ws = wb.Worksheet("FutureWorks");
            return ws.RowsUsed().Skip(1).Select(r => new FutureWorkModel
            {
                Id = r.Cell(1).GetValue<int>(),
                WorkNo = r.Cell(2).GetString(),
                CustomerId = r.Cell(3).GetValue<int>(),
                CustomerName = r.Cell(4).GetString(),
                Phone = r.Cell(5).GetString(),
                WorkTitle = r.Cell(6).GetString(),
                WorkType = r.Cell(7).GetString(),
                ScheduledDate = ReadDateCell(r.Cell(8)),
                ScheduledTime = r.Cell(9).GetString(),
                Priority = r.Cell(10).GetString(),
                EstimatedAmount = r.Cell(11).GetValue<decimal>(),
                AssignedTo = r.Cell(12).GetString(),
                Notes = r.Cell(13).GetString(),
                Status = r.Cell(14).GetString(),
                ClosedDate = ReadDateCell(r.Cell(15)),
                AttachmentsJson = ReadJsonCol(r, 16)
            }).OrderBy(w => w.Status == "Closed").ThenBy(w => w.ScheduledDate).ToList();
        }
    }

    public FutureWorkModel AddFutureWork(FutureWorkModel item)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            IXLWorksheet ws;
            if (!wb.Worksheets.Contains("FutureWorks"))
            {
                ws = wb.Worksheets.Add("FutureWorks");
                ws.Cell(1, 1).Value = "Id";
                ws.Cell(1, 2).Value = "WorkNo";
                ws.Cell(1, 3).Value = "CustomerId";
                ws.Cell(1, 4).Value = "CustomerName";
                ws.Cell(1, 5).Value = "Phone";
                ws.Cell(1, 6).Value = "WorkTitle";
                ws.Cell(1, 7).Value = "WorkType";
                ws.Cell(1, 8).Value = "ScheduledDate";
                ws.Cell(1, 9).Value = "ScheduledTime";
                ws.Cell(1, 10).Value = "Priority";
                ws.Cell(1, 11).Value = "EstimatedAmount";
                ws.Cell(1, 12).Value = "AssignedTo";
                ws.Cell(1, 13).Value = "Notes";
                ws.Cell(1, 14).Value = "Status";
                ws.Cell(1, 15).Value = "ClosedDate";
                ws.Cell(1, 16).Value = "AttachmentsJson";
            }
            else
            {
                ws = wb.Worksheet("FutureWorks");
                if (ws.Cell(1, 16).IsEmpty()) ws.Cell(1, 16).Value = "AttachmentsJson";
            }

            int nextId = ws.RowsUsed().Skip(1).Select(r => r.Cell(1).GetValue<int>()).DefaultIfEmpty(0).Max() + 1;
            item.Id = nextId;
            item.WorkNo = $"WRK-{DateTime.Now.Year}-{nextId:D3}";
            if (string.IsNullOrWhiteSpace(item.Status)) item.Status = "Pending";

            int newRow = (ws.LastRowUsed()?.RowNumber() ?? 1) + 1;
            ws.Cell(newRow, 1).Value = item.Id;
            ws.Cell(newRow, 2).Value = item.WorkNo;
            ws.Cell(newRow, 3).Value = item.CustomerId;
            ws.Cell(newRow, 4).Value = item.CustomerName;
            ws.Cell(newRow, 5).Value = item.Phone;
            ws.Cell(newRow, 6).Value = item.WorkTitle;
            ws.Cell(newRow, 7).Value = item.WorkType;
            ws.Cell(newRow, 8).Value = item.ScheduledDate;
            ws.Cell(newRow, 9).Value = item.ScheduledTime;
            ws.Cell(newRow, 10).Value = item.Priority;
            ws.Cell(newRow, 11).Value = item.EstimatedAmount;
            ws.Cell(newRow, 12).Value = item.AssignedTo;
            ws.Cell(newRow, 13).Value = item.Notes;
            ws.Cell(newRow, 14).Value = item.Status;
            ws.Cell(newRow, 15).Value = item.ClosedDate;
            ws.Cell(newRow, 16).Value = string.IsNullOrWhiteSpace(item.AttachmentsJson) ? "[]" : item.AttachmentsJson;

            SaveAndSync(wb);
            return item;
        }
    }

    public bool UpdateFutureWork(int id, FutureWorkModel item)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            if (!wb.Worksheets.Contains("FutureWorks")) return false;
            var ws = wb.Worksheet("FutureWorks");
            if (ws.Cell(1, 16).IsEmpty()) ws.Cell(1, 16).Value = "AttachmentsJson";
            var row = ws.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == id);
            if (row == null) return false;

            row.Cell(3).Value = item.CustomerId;
            row.Cell(4).Value = item.CustomerName;
            row.Cell(5).Value = item.Phone;
            row.Cell(6).Value = item.WorkTitle;
            row.Cell(7).Value = item.WorkType;
            row.Cell(8).Value = item.ScheduledDate;
            row.Cell(9).Value = item.ScheduledTime;
            row.Cell(10).Value = item.Priority;
            row.Cell(11).Value = item.EstimatedAmount;
            row.Cell(12).Value = item.AssignedTo;
            row.Cell(13).Value = item.Notes;
            row.Cell(14).Value = item.Status;
            row.Cell(15).Value = item.ClosedDate;
            row.Cell(16).Value = string.IsNullOrWhiteSpace(item.AttachmentsJson) ? "[]" : item.AttachmentsJson;

            SaveAndSync(wb);
            return true;
        }
    }

    public bool CloseFutureWork(int id)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            if (!wb.Worksheets.Contains("FutureWorks")) return false;
            var ws = wb.Worksheet("FutureWorks");
            var row = ws.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == id);
            if (row == null) return false;

            row.Cell(14).Value = "Closed";
            row.Cell(15).Value = DateTime.Now.ToString("yyyy-MM-dd");
            SaveAndSync(wb);
            return true;
        }
    }

    public bool RescheduleFutureWork(int id, RescheduleWorkRequest req)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            if (!wb.Worksheets.Contains("FutureWorks")) return false;
            var ws = wb.Worksheet("FutureWorks");
            var row = ws.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == id);
            if (row == null) return false;

            if (!string.IsNullOrWhiteSpace(req.ScheduledDate)) row.Cell(8).Value = req.ScheduledDate;
            if (!string.IsNullOrWhiteSpace(req.ScheduledTime)) row.Cell(9).Value = req.ScheduledTime;
            if (!string.IsNullOrWhiteSpace(req.Notes)) row.Cell(13).Value = req.Notes;
            row.Cell(14).Value = "Pending";
            row.Cell(15).Value = "";
            SaveAndSync(wb);
            return true;
        }
    }

    public bool DeleteFutureWork(int id) => DeleteRowById("FutureWorks", id);

    public List<object> GetWorkNotifications()
    {
        var works = GetFutureWorks().Where(w => !w.Status.Equals("Closed", StringComparison.OrdinalIgnoreCase)).ToList();
        var today = DateTime.Now.Date;
        var alerts = new List<object>();

        foreach (var w in works)
        {
            if (!DateTime.TryParse(w.ScheduledDate, out var schedDate)) continue;
            int dayDiff = (schedDate.Date - today).Days;

            if (dayDiff <= 1)
            {
                string windowTag = dayDiff == 1
                    ? "1 Day Before (Tomorrow)"
                    : dayDiff == 0
                        ? "Due Today"
                        : dayDiff == -1
                            ? "1 Day Overdue (Yesterday)"
                            : $"{Math.Abs(dayDiff)} Days Overdue";

                string severity = dayDiff < 0 ? "overdue" : (dayDiff == 0 ? "today" : "upcoming");

                alerts.Add(new
                {
                    work = w,
                    dayDiff,
                    windowTag,
                    severity
                });
            }
        }
        return alerts;
    }

    // =========================================================================
    // POINT 7: STORAGE PLACES & ITEMS INSIDE EACH STORAGE PLACE
    // =========================================================================
    private static IXLWorksheet EnsureStoragePlacesSheet(XLWorkbook wb)
    {
        if (wb.Worksheets.Contains("StoragePlaces")) return wb.Worksheet("StoragePlaces");
        var ws = wb.Worksheets.Add("StoragePlaces");
        ws.Cell(1, 1).Value = "Id";
        ws.Cell(1, 2).Value = "PlaceName";
        ws.Cell(1, 3).Value = "PlaceCode";
        ws.Cell(1, 4).Value = "Category";
        ws.Cell(1, 5).Value = "LocationNote";
        ws.Cell(1, 6).Value = "CreatedDate";
        ws.Cell(1, 7).Value = "AttachmentsJson";

        // Seed 3 helpful default places
        ws.Cell(2, 1).Value = 1;
        ws.Cell(2, 2).Value = "Service Bench Tray 1";
        ws.Cell(2, 3).Value = "TRY-01";
        ws.Cell(2, 4).Value = "Tray";
        ws.Cell(2, 5).Value = "Front Repair Counter";
        ws.Cell(2, 6).Value = DateTime.Now.ToString("yyyy-MM-dd");
        ws.Cell(2, 7).Value = "[]";

        ws.Cell(3, 1).Value = 2;
        ws.Cell(3, 2).Value = "Diagnostics Table A";
        ws.Cell(3, 3).Value = "TBL-A";
        ws.Cell(3, 4).Value = "Table";
        ws.Cell(3, 5).Value = "Main Lab Room";
        ws.Cell(3, 6).Value = DateTime.Now.ToString("yyyy-MM-dd");
        ws.Cell(3, 7).Value = "[]";

        ws.Cell(4, 1).Value = 3;
        ws.Cell(4, 2).Value = "Ready-for-Delivery Rack B";
        ws.Cell(4, 3).Value = "RCK-B";
        ws.Cell(4, 4).Value = "Rack";
        ws.Cell(4, 5).Value = "Billing Desk Shelf";
        ws.Cell(4, 6).Value = DateTime.Now.ToString("yyyy-MM-dd");
        ws.Cell(4, 7).Value = "[]";
        return ws;
    }

    private static IXLWorksheet EnsureStoragePlaceItemsSheet(XLWorkbook wb)
    {
        if (wb.Worksheets.Contains("StoragePlaceItems")) return wb.Worksheet("StoragePlaceItems");
        var ws = wb.Worksheets.Add("StoragePlaceItems");
        ws.Cell(1, 1).Value = "Id";
        ws.Cell(1, 2).Value = "StoragePlaceId";
        ws.Cell(1, 3).Value = "StoragePlaceName";
        ws.Cell(1, 4).Value = "ItemName";
        ws.Cell(1, 5).Value = "ItemCategory";
        ws.Cell(1, 6).Value = "Quantity";
        ws.Cell(1, 7).Value = "SerialOrTag";
        ws.Cell(1, 8).Value = "Notes";
        ws.Cell(1, 9).Value = "AddedDate";
        ws.Cell(1, 10).Value = "AttachmentsJson";
        return ws;
    }

    public List<StoragePlaceModel> GetStoragePlaces()
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = EnsureStoragePlacesSheet(wb);
            wb.Save();
            return ws.RowsUsed().Skip(1).Select(r => new StoragePlaceModel
            {
                Id = r.Cell(1).GetValue<int>(),
                PlaceName = r.Cell(2).GetString(),
                PlaceCode = r.Cell(3).GetString(),
                Category = r.Cell(4).GetString(),
                LocationNote = r.Cell(5).GetString(),
                CreatedDate = ReadDateCell(r.Cell(6)),
                AttachmentsJson = ReadJsonCol(r, 7)
            }).ToList();
        }
    }

    public StoragePlaceModel AddStoragePlace(StoragePlaceModel item)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = EnsureStoragePlacesSheet(wb);
            int nextId = ws.RowsUsed().Skip(1).Select(r => r.Cell(1).GetValue<int>()).DefaultIfEmpty(0).Max() + 1;
            item.Id = nextId;
            if (string.IsNullOrWhiteSpace(item.PlaceCode)) item.PlaceCode = $"PLC-{nextId:D2}";
            if (string.IsNullOrWhiteSpace(item.CreatedDate)) item.CreatedDate = DateTime.Now.ToString("yyyy-MM-dd");

            int newRow = (ws.LastRowUsed()?.RowNumber() ?? 1) + 1;
            ws.Cell(newRow, 1).Value = item.Id;
            ws.Cell(newRow, 2).Value = item.PlaceName;
            ws.Cell(newRow, 3).Value = item.PlaceCode;
            ws.Cell(newRow, 4).Value = item.Category;
            ws.Cell(newRow, 5).Value = item.LocationNote;
            ws.Cell(newRow, 6).Value = item.CreatedDate;
            ws.Cell(newRow, 7).Value = string.IsNullOrWhiteSpace(item.AttachmentsJson) ? "[]" : item.AttachmentsJson;
            SaveAndSync(wb);
            return item;
        }
    }

    public bool UpdateStoragePlace(int id, StoragePlaceModel item)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = EnsureStoragePlacesSheet(wb);
            var row = ws.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == id);
            if (row == null) return false;
            row.Cell(2).Value = item.PlaceName;
            row.Cell(3).Value = item.PlaceCode;
            row.Cell(4).Value = item.Category;
            row.Cell(5).Value = item.LocationNote;
            row.Cell(7).Value = string.IsNullOrWhiteSpace(item.AttachmentsJson) ? "[]" : item.AttachmentsJson;
            SaveAndSync(wb);
            return true;
        }
    }

    public bool DeleteStoragePlace(int id) => DeleteRowById("StoragePlaces", id);

    public List<StoragePlaceItemModel> GetStoragePlaceItems(int? placeId = null)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = EnsureStoragePlaceItemsSheet(wb);
            var all = ws.RowsUsed().Skip(1).Select(r => new StoragePlaceItemModel
            {
                Id = r.Cell(1).GetValue<int>(),
                StoragePlaceId = r.Cell(2).GetValue<int>(),
                StoragePlaceName = r.Cell(3).GetString(),
                ItemName = r.Cell(4).GetString(),
                ItemCategory = r.Cell(5).GetString(),
                Quantity = r.Cell(6).GetValue<int>(),
                SerialOrTag = r.Cell(7).GetString(),
                Notes = r.Cell(8).GetString(),
                AddedDate = ReadDateCell(r.Cell(9)),
                AttachmentsJson = ReadJsonCol(r, 10)
            }).ToList();

            return placeId.HasValue ? all.Where(x => x.StoragePlaceId == placeId.Value).ToList() : all;
        }
    }

    public StoragePlaceItemModel AddStoragePlaceItem(StoragePlaceItemModel item)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = EnsureStoragePlaceItemsSheet(wb);
            var placesWs = EnsureStoragePlacesSheet(wb);
            var pRow = placesWs.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == item.StoragePlaceId);
            if (pRow != null) item.StoragePlaceName = pRow.Cell(2).GetString();

            int nextId = ws.RowsUsed().Skip(1).Select(r => r.Cell(1).GetValue<int>()).DefaultIfEmpty(0).Max() + 1;
            item.Id = nextId;
            if (string.IsNullOrWhiteSpace(item.AddedDate)) item.AddedDate = DateTime.Now.ToString("yyyy-MM-dd");

            int newRow = (ws.LastRowUsed()?.RowNumber() ?? 1) + 1;
            ws.Cell(newRow, 1).Value = item.Id;
            ws.Cell(newRow, 2).Value = item.StoragePlaceId;
            ws.Cell(newRow, 3).Value = item.StoragePlaceName;
            ws.Cell(newRow, 4).Value = item.ItemName;
            ws.Cell(newRow, 5).Value = item.ItemCategory;
            ws.Cell(newRow, 6).Value = item.Quantity;
            ws.Cell(newRow, 7).Value = item.SerialOrTag;
            ws.Cell(newRow, 8).Value = item.Notes;
            ws.Cell(newRow, 9).Value = item.AddedDate;
            ws.Cell(newRow, 10).Value = string.IsNullOrWhiteSpace(item.AttachmentsJson) ? "[]" : item.AttachmentsJson;
            SaveAndSync(wb);
            return item;
        }
    }

    public bool UpdateStoragePlaceItem(int id, StoragePlaceItemModel item)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = EnsureStoragePlaceItemsSheet(wb);
            var row = ws.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == id);
            if (row == null) return false;
            var placesWs = EnsureStoragePlacesSheet(wb);
            var pRow = placesWs.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == item.StoragePlaceId);
            if (pRow != null) item.StoragePlaceName = pRow.Cell(2).GetString();

            row.Cell(2).Value = item.StoragePlaceId;
            row.Cell(3).Value = item.StoragePlaceName;
            row.Cell(4).Value = item.ItemName;
            row.Cell(5).Value = item.ItemCategory;
            row.Cell(6).Value = item.Quantity;
            row.Cell(7).Value = item.SerialOrTag;
            row.Cell(8).Value = item.Notes;
            row.Cell(10).Value = string.IsNullOrWhiteSpace(item.AttachmentsJson) ? "[]" : item.AttachmentsJson;
            SaveAndSync(wb);
            return true;
        }
    }

    public bool DeleteStoragePlaceItem(int id) => DeleteRowById("StoragePlaceItems", id);

    // =========================================================================
    // POINT 8: CUSTOMER COLLECTED ITEMS & STORAGE PLACE RETURN TRACKER
    // =========================================================================
    private static IXLWorksheet EnsureCollectedItemsSheet(XLWorkbook wb)
    {
        if (wb.Worksheets.Contains("CustomerCollectedItems")) return wb.Worksheet("CustomerCollectedItems");
        var ws = wb.Worksheets.Add("CustomerCollectedItems");
        ws.Cell(1, 1).Value = "Id";
        ws.Cell(1, 2).Value = "ReceiptNo";
        ws.Cell(1, 3).Value = "CustomerId";
        ws.Cell(1, 4).Value = "CustomerName";
        ws.Cell(1, 5).Value = "Phone";
        ws.Cell(1, 6).Value = "ItemName";
        ws.Cell(1, 7).Value = "BrandModel";
        ws.Cell(1, 8).Value = "SerialNo";
        ws.Cell(1, 9).Value = "Accessories";
        ws.Cell(1, 10).Value = "ProblemOrPurpose";
        ws.Cell(1, 11).Value = "CollectedDate";
        ws.Cell(1, 12).Value = "StoragePlaceId";
        ws.Cell(1, 13).Value = "StoragePlaceName";
        ws.Cell(1, 14).Value = "Status";
        ws.Cell(1, 15).Value = "ReturnDate";
        ws.Cell(1, 16).Value = "ReturnNotes";
        ws.Cell(1, 17).Value = "AttachmentsJson";
        return ws;
    }

    public List<CustomerCollectedItemModel> GetCollectedItems()
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = EnsureCollectedItemsSheet(wb);
            return ws.RowsUsed().Skip(1).Select(r => new CustomerCollectedItemModel
            {
                Id = r.Cell(1).GetValue<int>(),
                ReceiptNo = r.Cell(2).GetString(),
                CustomerId = r.Cell(3).GetValue<int>(),
                CustomerName = r.Cell(4).GetString(),
                Phone = r.Cell(5).GetString(),
                ItemName = r.Cell(6).GetString(),
                BrandModel = r.Cell(7).GetString(),
                SerialNo = r.Cell(8).GetString(),
                Accessories = r.Cell(9).GetString(),
                ProblemOrPurpose = r.Cell(10).GetString(),
                CollectedDate = ReadDateCell(r.Cell(11)),
                StoragePlaceId = r.Cell(12).GetValue<int>(),
                StoragePlaceName = r.Cell(13).GetString(),
                Status = r.Cell(14).GetString(),
                ReturnDate = ReadDateCell(r.Cell(15)),
                ReturnNotes = r.Cell(16).GetString(),
                AttachmentsJson = ReadJsonCol(r, 17)
            }).OrderBy(x => x.Status == "Returned").ThenByDescending(x => x.Id).ToList();
        }
    }

    private void SyncCollectedItemToStoragePlace(XLWorkbook wb, CustomerCollectedItemModel item)
    {
        var itemsWs = EnsureStoragePlaceItemsSheet(wb);
        var placesWs = EnsureStoragePlacesSheet(wb);
        var existingRow = itemsWs.RowsUsed().Skip(1)
            .FirstOrDefault(r => string.Equals(r.Cell(7).GetString(), item.ReceiptNo, StringComparison.OrdinalIgnoreCase));

        if (item.Status == "Returned" || item.StoragePlaceId <= 0)
        {
            if (existingRow != null) existingRow.Delete();
            return;
        }

        var pRow = placesWs.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == item.StoragePlaceId);
        var placeName = pRow != null ? pRow.Cell(2).GetString() : item.StoragePlaceName;
        var displayItemName = string.IsNullOrWhiteSpace(item.BrandModel)
            ? $"{item.ItemName} (Customer: {item.CustomerName})"
            : $"{item.ItemName} - {item.BrandModel} ({item.CustomerName})";
        var noteText = $"Custody Receipt {item.ReceiptNo} | Phone: {item.Phone} | Acc: {item.Accessories} | Purpose: {item.ProblemOrPurpose}";

        if (existingRow != null)
        {
            existingRow.Cell(2).Value = item.StoragePlaceId;
            existingRow.Cell(3).Value = placeName;
            existingRow.Cell(4).Value = displayItemName;
            existingRow.Cell(5).Value = "Customer Custody";
            existingRow.Cell(6).Value = 1;
            existingRow.Cell(7).Value = item.ReceiptNo;
            existingRow.Cell(8).Value = noteText;
            existingRow.Cell(10).Value = string.IsNullOrWhiteSpace(item.AttachmentsJson) ? "[]" : item.AttachmentsJson;
        }
        else
        {
            int nextId = itemsWs.RowsUsed().Skip(1).Select(r => r.Cell(1).GetValue<int>()).DefaultIfEmpty(0).Max() + 1;
            int newRow = (itemsWs.LastRowUsed()?.RowNumber() ?? 1) + 1;
            itemsWs.Cell(newRow, 1).Value = nextId;
            itemsWs.Cell(newRow, 2).Value = item.StoragePlaceId;
            itemsWs.Cell(newRow, 3).Value = placeName;
            itemsWs.Cell(newRow, 4).Value = displayItemName;
            itemsWs.Cell(newRow, 5).Value = "Customer Custody";
            itemsWs.Cell(newRow, 6).Value = 1;
            itemsWs.Cell(newRow, 7).Value = item.ReceiptNo;
            itemsWs.Cell(newRow, 8).Value = noteText;
            itemsWs.Cell(newRow, 9).Value = string.IsNullOrWhiteSpace(item.CollectedDate) ? DateTime.Now.ToString("yyyy-MM-dd") : item.CollectedDate;
            itemsWs.Cell(newRow, 10).Value = string.IsNullOrWhiteSpace(item.AttachmentsJson) ? "[]" : item.AttachmentsJson;
        }
    }

    public CustomerCollectedItemModel AddCollectedItem(CustomerCollectedItemModel item)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = EnsureCollectedItemsSheet(wb);
            var placesWs = EnsureStoragePlacesSheet(wb);
            var pRow = placesWs.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == item.StoragePlaceId);
            if (pRow != null) item.StoragePlaceName = pRow.Cell(2).GetString();

            int nextId = ws.RowsUsed().Skip(1).Select(r => r.Cell(1).GetValue<int>()).DefaultIfEmpty(0).Max() + 1;
            item.Id = nextId;
            item.ReceiptNo = $"COL-{DateTime.Now.Year}-{nextId:D3}";
            if (string.IsNullOrWhiteSpace(item.CollectedDate)) item.CollectedDate = DateTime.Now.ToString("yyyy-MM-dd");
            if (string.IsNullOrWhiteSpace(item.Status)) item.Status = "In Custody";

            int newRow = (ws.LastRowUsed()?.RowNumber() ?? 1) + 1;
            ws.Cell(newRow, 1).Value = item.Id;
            ws.Cell(newRow, 2).Value = item.ReceiptNo;
            ws.Cell(newRow, 3).Value = item.CustomerId;
            ws.Cell(newRow, 4).Value = item.CustomerName;
            ws.Cell(newRow, 5).Value = item.Phone;
            ws.Cell(newRow, 6).Value = item.ItemName;
            ws.Cell(newRow, 7).Value = item.BrandModel;
            ws.Cell(newRow, 8).Value = item.SerialNo;
            ws.Cell(newRow, 9).Value = item.Accessories;
            ws.Cell(newRow, 10).Value = item.ProblemOrPurpose;
            ws.Cell(newRow, 11).Value = item.CollectedDate;
            ws.Cell(newRow, 12).Value = item.StoragePlaceId;
            ws.Cell(newRow, 13).Value = item.StoragePlaceName;
            ws.Cell(newRow, 14).Value = item.Status;
            ws.Cell(newRow, 15).Value = item.ReturnDate;
            ws.Cell(newRow, 16).Value = item.ReturnNotes;
            ws.Cell(newRow, 17).Value = string.IsNullOrWhiteSpace(item.AttachmentsJson) ? "[]" : item.AttachmentsJson;

            SyncCollectedItemToStoragePlace(wb, item);
            SaveAndSync(wb);
            return item;
        }
    }

    public bool UpdateCollectedItem(int id, CustomerCollectedItemModel item)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = EnsureCollectedItemsSheet(wb);
            var row = ws.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == id);
            if (row == null) return false;
            var placesWs = EnsureStoragePlacesSheet(wb);
            var pRow = placesWs.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == item.StoragePlaceId);
            if (pRow != null) item.StoragePlaceName = pRow.Cell(2).GetString();

            item.ReceiptNo = row.Cell(2).GetString();
            row.Cell(3).Value = item.CustomerId;
            row.Cell(4).Value = item.CustomerName;
            row.Cell(5).Value = item.Phone;
            row.Cell(6).Value = item.ItemName;
            row.Cell(7).Value = item.BrandModel;
            row.Cell(8).Value = item.SerialNo;
            row.Cell(9).Value = item.Accessories;
            row.Cell(10).Value = item.ProblemOrPurpose;
            row.Cell(11).Value = item.CollectedDate;
            row.Cell(12).Value = item.StoragePlaceId;
            row.Cell(13).Value = item.StoragePlaceName;
            row.Cell(14).Value = item.Status;
            row.Cell(15).Value = item.ReturnDate;
            row.Cell(16).Value = item.ReturnNotes;
            row.Cell(17).Value = string.IsNullOrWhiteSpace(item.AttachmentsJson) ? "[]" : item.AttachmentsJson;

            SyncCollectedItemToStoragePlace(wb, item);
            SaveAndSync(wb);
            return true;
        }
    }

    public bool MarkCollectedItemReturned(int id, MarkReturnedRequest req)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = EnsureCollectedItemsSheet(wb);
            var row = ws.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == id);
            if (row == null) return false;

            row.Cell(14).Value = "Returned";
            row.Cell(15).Value = string.IsNullOrWhiteSpace(req.ReturnDate) ? DateTime.Now.ToString("yyyy-MM-dd") : req.ReturnDate;
            if (!string.IsNullOrWhiteSpace(req.ReturnNotes))
                row.Cell(16).Value = req.ReturnNotes;

            var receiptNo = row.Cell(2).GetString();
            SyncCollectedItemToStoragePlace(wb, new CustomerCollectedItemModel { ReceiptNo = receiptNo, Status = "Returned", StoragePlaceId = 0 });
            SaveAndSync(wb);
            return true;
        }
    }

    public bool DeleteCollectedItem(int id)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            if (!wb.Worksheets.Contains("CustomerCollectedItems")) return false;
            var ws = wb.Worksheet("CustomerCollectedItems");
            var row = ws.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == id);
            if (row == null) return false;
            var receiptNo = row.Cell(2).GetString();
            SyncCollectedItemToStoragePlace(wb, new CustomerCollectedItemModel { ReceiptNo = receiptNo, Status = "Returned", StoragePlaceId = 0 });
            row.Delete();
            SaveAndSync(wb);
            return true;
        }
    }

    // =========================================================================
    // POINT 6: PROMO VIDEOS GALLERY
    // =========================================================================
    private static IXLWorksheet EnsurePromoVideosSheet(XLWorkbook wb)
    {
        if (wb.Worksheets.Contains("PromoVideos")) return wb.Worksheet("PromoVideos");
        var ws = wb.Worksheets.Add("PromoVideos");
        ws.Cell(1, 1).Value = "Id";
        ws.Cell(1, 2).Value = "Title";
        ws.Cell(1, 3).Value = "Theme";
        ws.Cell(1, 4).Value = "CreatedDate";
        ws.Cell(1, 5).Value = "FileUrl";
        ws.Cell(1, 6).Value = "Caption";
        return ws;
    }

    public List<PromoVideoModel> GetPromoVideos()
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = EnsurePromoVideosSheet(wb);
            return ws.RowsUsed().Skip(1).Select(r => new PromoVideoModel
            {
                Id = r.Cell(1).GetValue<int>(),
                Title = r.Cell(2).GetString(),
                Theme = r.Cell(3).GetString(),
                CreatedDate = ReadDateCell(r.Cell(4)),
                FileUrl = r.Cell(5).GetString(),
                Caption = r.Cell(6).GetString()
            }).OrderByDescending(v => v.Id).ToList();
        }
    }

    public PromoVideoModel AddPromoVideo(PromoVideoModel item)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            var ws = EnsurePromoVideosSheet(wb);
            int nextId = ws.RowsUsed().Skip(1).Select(r => r.Cell(1).GetValue<int>()).DefaultIfEmpty(0).Max() + 1;
            item.Id = nextId;
            if (string.IsNullOrWhiteSpace(item.CreatedDate)) item.CreatedDate = DateTime.Now.ToString("yyyy-MM-dd");
            int newRow = (ws.LastRowUsed()?.RowNumber() ?? 1) + 1;
            ws.Cell(newRow, 1).Value = item.Id;
            ws.Cell(newRow, 2).Value = item.Title;
            ws.Cell(newRow, 3).Value = item.Theme;
            ws.Cell(newRow, 4).Value = item.CreatedDate;
            ws.Cell(newRow, 5).Value = item.FileUrl;
            ws.Cell(newRow, 6).Value = item.Caption;
            SaveAndSync(wb);
            return item;
        }
    }

    public bool DeletePromoVideo(int id) => DeleteRowById("PromoVideos", id);

    private bool DeleteRowById(string sheetName, int id)
    {
        lock (_lock)
        {
            using var wb = new XLWorkbook(_filePath);
            if (!wb.Worksheets.Contains(sheetName)) return false;
            var ws = wb.Worksheet(sheetName);
            var row = ws.RowsUsed().Skip(1).FirstOrDefault(r => r.Cell(1).GetValue<int>() == id);
            if (row == null) return false;
            row.Delete();
            SaveAndSync(wb);
            return true;
        }
    }

    // =========================================================================
    // POINT 5: AI CARD COPY & SHOP AI ASSISTANT
    // =========================================================================
    public object GenerateAiCardCopy(AiCardRequest req)
    {
        var settings = GetSettings();
        var comp = string.IsNullOrWhiteSpace(settings.CompanyName) ? "Tech Hub Systems" : settings.CompanyName;
        var phones = string.Join(" | ", new[] { settings.CompanyPhone1, settings.CompanyPhone2 }.Where(x => !string.IsNullOrWhiteSpace(x)));
        var type = (req.CardType ?? "Festival Wishes").Trim();
        var title = string.IsNullOrWhiteSpace(req.OccasionOrTitle) ? type : req.OccasionOrTitle.Trim();
        var offer = string.IsNullOrWhiteSpace(req.OfferOrHighlight)
            ? "Special Festive Savings on Laptops, CCTV Security, Inverters & Express Repair Services"
            : req.OfferOrHighlight.Trim();
        var aud = string.IsNullOrWhiteSpace(req.Audience) ? "Our Valued Customers" : req.Audience.Trim();

        if (type.Contains("Anniversary", StringComparison.OrdinalIgnoreCase))
        {
            return new
            {
                headline = $"Celebrating {title} with {comp}!",
                subheadline = $"A Heartfelt Thank You to {aud}",
                bodyText = $"Thank you for trusting {comp} on our journey of delivering reliable IT hardware, smart security, and power solutions. To celebrate this milestone, enjoy {offer}!",
                ctaText = $"Visit {settings.CompanyAddress} • Call {phones}",
                suggestedSearchTags = new[] { "anniversary celebration gold confetti", "corporate milestone balloons", "technology store celebration" }
            };
        }
        if (type.Contains("Brochure", StringComparison.OrdinalIgnoreCase))
        {
            return new
            {
                headline = $"{comp} — {title}",
                subheadline = "Complete Sales • Installation • AMC & Chip-Level Service",
                bodyText = $"{offer}. Authorized multi-brand desktops, laptops, HD/IP CCTV surveillance, pure sine-wave inverters, and rapid on-site support for {aud}.",
                ctaText = $"Book Free Consultation: {phones} • {settings.CompanyWebsite}",
                suggestedSearchTags = new[] { "modern laptop computer workspace", "cctv security camera smart home", "inverter battery power backup" }
            };
        }

        return new
        {
            headline = $"Warm {title} Greetings!",
            subheadline = $"Wishing {aud} Joy, Prosperity & Bright Beginnings",
            bodyText = $"May this auspicious occasion bring happiness, success, and peace to you and your family. From all of us at {comp} — {offer}.",
            ctaText = $"{comp} • {settings.CompanyAddress} • {phones}",
            suggestedSearchTags = new[] { "festive lights diwali lamps", "onam pookalam kerala festival", "christmas new year celebration lights" }
        };
    }

    public object GenerateAiProductCatalog(AiCatalogRequest req)
    {
        var productTypes = GetProductTypes();
        var stocks = GetStocks();
        var targetType = (req.ProductType ?? "").Trim();
        var prompt = (req.Prompt ?? "").Trim().ToLowerInvariant();

        var recommendations = new List<object>();

        void AddRec(string pType, string brand, string model, string specs, decimal estPrice, decimal gst, string badge, string reason)
        {
            if (!string.IsNullOrEmpty(targetType) && !pType.Equals(targetType, StringComparison.OrdinalIgnoreCase))
                return;
            if (!string.IsNullOrEmpty(prompt) &&
                !pType.ToLowerInvariant().Contains(prompt) &&
                !brand.ToLowerInvariant().Contains(prompt) &&
                !model.ToLowerInvariant().Contains(prompt) &&
                !specs.ToLowerInvariant().Contains(prompt) &&
                !reason.ToLowerInvariant().Contains(prompt))
                return;

            var inStock = stocks.FirstOrDefault(s =>
                s.ProductType.Equals(pType, StringComparison.OrdinalIgnoreCase) &&
                (s.Model.Contains(model, StringComparison.OrdinalIgnoreCase) || model.Contains(s.Model, StringComparison.OrdinalIgnoreCase)));

            recommendations.Add(new
            {
                productType = pType,
                brand,
                model,
                specifications = specs,
                estimatedPrice = inStock != null ? inStock.SellingPrice : estPrice,
                gstPercent = inStock != null ? inStock.GstPercent : gst,
                badge,
                aiInsight = reason,
                inStockQty = inStock?.Quantity ?? 0,
                stockId = inStock?.Id ?? 0
            });
        }

        AddRec("Laptop", "HP", "ProBook 450 G11 AI", "Intel Core Ultra 7 155U, 16GB DDR5, 1TB NVMe SSD, 15.6\" FHD Anti-Glare, Win 11 Pro", 74500m, 18m, "2026 AI Business Pick", "High-demand enterprise notebook with NPU acceleration and strong corporate margin.");
        AddRec("Laptop", "Dell", "Latitude 5450 Ultra", "Intel Core Ultra 5 135U, 16GB RAM, 512GB Gen4 SSD, Backlit KB, 3-Yr ProSupport", 68900m, 18m, "New Arrival", "Popular commercial upgrade model with extended battery life and fast serviceability.");
        AddRec("Laptop", "Lenovo", "ThinkPad E14 Gen 6", "AMD Ryzen 7 7735U, 16GB DDR5, 512GB NVMe, Aluminum Chassis, Fingerprint", 62500m, 18m, "Best Value", "Top seller for SMB offices and accounting workstations.");
        AddRec("Computer", "ASUS", "ExpertCenter D5 Mini Tower", "Intel Core i5-14400 (14th Gen), 16GB DDR5, 512GB NVMe + 1TB HDD, Wi-Fi 6", 48500m, 18m, "2026 Desktop Model", "Compact office tower with dual-drive storage and tool-free expansion.");
        AddRec("Computer", "HP", "Pro Tower 280 G9", "Intel Core i7-13700, 16GB RAM, 1TB NVMe SSD, Keyboard & Mouse Combo", 56900m, 18m, "High Performance", "Ideal for CAD, billing counters, and multi-monitor office setups.");
        AddRec("CCTV", "Hikvision", "DS-2CD1343G2-LIU 4MP Smart Hybrid", "4MP Turret IP Camera, Smart Hybrid Light (IR + ColorVu), Built-in Mic, PoE, IP67", 4250m, 18m, "2026 Smart Security", "Switches automatically from IR to full-color night vision upon human/vehicle detection.");
        AddRec("CCTV", "CP Plus", "CP-UNC-TA41PL3C-Y 4MP Full-Color", "4MP Bullet IP Camera, 30m Warm LED, Human Detection, WDR, PoE Support", 3650m, 18m, "Fast Mover", "Cost-effective outdoor IP camera for shops, warehouses, and apartments.");
        AddRec("Inverter", "Luminous", "Zelio+ 1700 Pure Sine Wave", "1500VA / 24V Pure Sine Wave, Smart LCD Display, 32-bit DSP, Fast Battery Charging", 11800m, 18m, "Top Home & Office Pick", "Zero-flicker switchover for computers, routers, and home appliances.");
        AddRec("Inverter", "Microtek", "Heavy Duty 2350 DG 24V", "1950VA / 24V Pure Sine Wave, High Surge Load Support, Smart Overload Protection", 14200m, 18m, "Heavy Load Model", "Built for clinics, retail stores, and multi-PC office backups.");
        AddRec("Battery", "Exide", "InvaTubular IT500 150Ah", "150Ah C20 Tall Tubular Battery, Torr Tubular Gauntlet Tech, 60-Month Warranty", 15900m, 28m, "Long Life Champion", "Deep-cycle tubular plate design built for frequent power cuts.");
        AddRec("Battery", "Amaron", "Current CR16500T 165Ah", "165Ah Tall Tubular Inverter Battery, High Heat Tolerance, 66-Month Warranty", 16800m, 28m, "2026 Extended Warranty", "Ultra-low maintenance tall tubular model with high recharge efficiency.");

        foreach (var pt in productTypes)
        {
            bool hasAny = recommendations.Any(r => ((dynamic)r).productType.Equals(pt.Name, StringComparison.OrdinalIgnoreCase));
            if (!hasAny && (string.IsNullOrEmpty(targetType) || pt.Name.Equals(targetType, StringComparison.OrdinalIgnoreCase)))
            {
                var ptStocks = stocks.Where(s => s.ProductType.Equals(pt.Name, StringComparison.OrdinalIgnoreCase)).ToList();
                decimal basePrice = ptStocks.Any() ? ptStocks.Max(s => s.SellingPrice) : 9500m;
                AddRec(pt.Name, "TechHub Pro", $"{pt.Name} 2026 Next-Gen Series",
                    string.IsNullOrWhiteSpace(pt.FieldsSchema) ? $"Latest {pt.Name} edition with commercial warranty" : pt.FieldsSchema,
                    basePrice, pt.DefaultGstPercent, "AI Suggested Series",
                    $"Generated for your custom category '{pt.Name}' based on your store catalog.");
            }
        }

        return new
        {
            generatedAt = DateTime.Now.ToString("yyyy-MM-dd HH:mm"),
            filterType = string.IsNullOrEmpty(targetType) ? "ALL" : targetType,
            summary = $"AI Catalog Assistant curated {recommendations.Count} latest model(s) across {(string.IsNullOrEmpty(targetType) ? "all product types" : targetType)} with live stock sync.",
            items = recommendations
        };
    }

    public object AskShopAi(string query)
    {
        var q = (query ?? "").Trim().ToLowerInvariant();
        var stocks = GetStocks();
        var customers = GetCustomers();
        var vendors = GetVendors();
        var purchases = GetPurchases();
        var services = GetServices();
        var futureWorks = GetFutureWorks().Where(w => w.Status != "Closed").ToList();
        var collected = GetCollectedItems().Where(c => c.Status != "Returned").ToList();

        if (q.Contains("collected") || q.Contains("custody") || q.Contains("tray") || q.Contains("storage") || q.Contains("rack"))
        {
            var places = GetStoragePlaces();
            return new
            {
                answer = $"You have {places.Count} configured storage place(s) and {collected.Count} customer item(s) currently in custody awaiting return.",
                actionRoute = "/collected-items",
                actionLabel = "Open Collected Items"
            };
        }

        if (q.Contains("vendor") || q.Contains("supplier"))
        {
            var totalPayable = vendors.Sum(v => v.TotalBalanceToGive);
            var msg = vendors.Any()
                ? $"You have {vendors.Count} registered vendor(s). Total Balance to Give Vendors: ₹{totalPayable:N2}."
                : "No vendors registered yet.";
            return new { answer = msg, actionRoute = "/vendor-ledger", actionLabel = "Open Vendor Ledger" };
        }

        if (q.Contains("work") || q.Contains("schedule") || q.Contains("reminder") || q.Contains("future"))
        {
            var msg = futureWorks.Any()
                ? $"You have {futureWorks.Count} active scheduled work(s): " +
                  string.Join("; ", futureWorks.Take(3).Select(w => $"{w.WorkTitle} for {w.CustomerName} on {w.ScheduledDate} ({w.ScheduledTime})"))
                : "All scheduled future works are closed! Zero pending tasks.";
            return new { answer = msg, actionRoute = "/future-works", actionLabel = "Open Future Works" };
        }

        if (q.Contains("low stock") || q.Contains("reorder") || q.Contains("stock alert") || q.Contains("out of stock"))
        {
            var low = stocks.Where(s => s.Quantity <= 4).OrderBy(s => s.Quantity).ToList();
            var msg = low.Any()
                ? $"Found {low.Count} item(s) running low in stock (4 or fewer units): " +
                  string.Join(", ", low.Select(x => $"{x.Brand} {x.Model} ({x.Quantity} left)"))
                : "All stock items currently have healthy inventory levels (>4 units).";
            return new { answer = msg, actionRoute = "/add-stock", actionLabel = "Restock Inventory", items = low };
        }

        if (q.Contains("ledger") || q.Contains("statement") || q.Contains("customer history"))
        {
            var dueCount = customers.Count(c => c.TotalBalanceToGet > 0);
            return new
            {
                answer = $"Customer Ledger tracks full purchase history, service history, and pending dues across {customers.Count} registered accounts ({dueCount} with pending balance).",
                actionRoute = "/customer-ledger",
                actionLabel = "Open Customer Ledger"
            };
        }

        if (q.Contains("pending") || q.Contains("due") || q.Contains("balance") || q.Contains("receivable") || q.Contains("unpaid"))
        {
            var dueCustomers = customers.Where(c => c.TotalBalanceToGet > 0).OrderByDescending(c => c.TotalBalanceToGet).ToList();
            var totalDue = dueCustomers.Sum(c => c.TotalBalanceToGet);
            var msg = dueCustomers.Any()
                ? $"Total Receivable Balance is ₹{totalDue:N2} across {dueCustomers.Count} account(s). Top pending: " +
                  string.Join("; ", dueCustomers.Take(3).Select(c => $"{(string.IsNullOrEmpty(c.FirmName) ? c.Name : c.FirmName)} — ₹{c.TotalBalanceToGet:N2} ({c.PendingDays} days)"))
                : "Great news! There are zero pending customer balances right now.";
            return new { answer = msg, actionRoute = "/customer-directory", actionLabel = "View Pending Balances", items = dueCustomers };
        }

        if (q.Contains("profit") || q.Contains("revenue") || q.Contains("sales") || q.Contains("earning"))
        {
            var salesTaxable = purchases.Sum(p => p.TaxableAmount);
            var soldCost = purchases.Sum(p => (stocks.FirstOrDefault(s => s.Id == p.StockId)?.PurchaseCost ?? 0) * p.Quantity);
            var srvTaxable = services.Sum(s => s.TaxableAmount);
            var grossProfit = (salesTaxable - soldCost) + srvTaxable;
            var msg = $"Live Business Snapshot: Product Sales (Taxable) = ₹{salesTaxable:N2}, Service Revenue (Taxable) = ₹{srvTaxable:N2}, Estimated Gross Profit = ₹{grossProfit:N2} across {purchases.Count} invoices & {services.Count} service jobs.";
            return new { answer = msg, actionRoute = "/profit-loss", actionLabel = "Open Full P&L Report" };
        }

        return new
        {
            answer = $"Tech Hub AI Summary: {futureWorks.Count} active future works, {collected.Count} customer items in storage custody, {stocks.Sum(s => s.Quantity)} stock units across {stocks.Count} models, {vendors.Count} vendors (₹{vendors.Sum(v => v.TotalBalanceToGive):N2} payable), and ₹{customers.Sum(c => c.TotalBalanceToGet):N2} in customer receivables.",
            actionRoute = "/future-works",
            actionLabel = "View Future Works"
        };
    }
}
