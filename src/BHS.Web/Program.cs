using BHS.Contracts;
using BHS.Infrastructure.IoC;
using BHS.Web;

var builder = WebApplication.CreateBuilder(args);

if (!AssemblyUtil.IsOpenApiGenerator)
{
    builder.AddAzureAppConfiguration();
}

builder.Services.AddBhsAuth();

builder.Services.AddControllers()
        .AddBhs400Logging();

builder.Services.AddBhsHealthChecks();
builder.Services.AddBhsSwagger();

builder.Services.AddBhsServices();


var app = builder.Build();

if (builder.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/api/error-local-development");
}
else
{
    app.UseExceptionHandler("/api/error");
    app.UseHsts();
}

app.UseDefaultFiles();
app.MapStaticAssets();

app.UseHttpsRedirection();

app.UseBhsSwagger();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapGet("/version", (HttpResponse response) =>
{
    response.Headers.CacheControl = "no-store";
    return new AppVersion(AssemblyUtil.SemVer, AssemblyUtil.InformationalVersion);
});

app.MapFallbackToFile("/index.html");

await app.RunAsync();
