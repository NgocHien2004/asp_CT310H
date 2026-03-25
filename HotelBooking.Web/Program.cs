var builder = WebApplication.CreateBuilder(args);

var app = builder.Build();

// Serve static files từ wwwroot
app.UseDefaultFiles();
app.UseStaticFiles();

// Fallback về index.html cho tất cả route không tìm thấy
app.MapFallbackToFile("index.html");

app.Run();
