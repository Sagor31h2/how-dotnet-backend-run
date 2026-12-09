using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddScoped<IProductService, ProductService>();
builder.Services.AddHealthChecks();
builder.Services.AddOpenApi();
// Not on the slides (left out for space): ProductService needs its AppDbContext.
builder.Services.AddDbContext<AppDbContext>(o => o.UseInMemoryDatabase("myapp"));
var app = builder.Build();
app.Use(async (context, next) => {
    Console.WriteLine($"→ {context.Request.Path}");
    await next();
    Console.WriteLine($"← {context.Response.StatusCode}");
});
app.UseHttpsRedirection();
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.UseSwaggerUI(o => o.SwaggerEndpoint("/openapi/v1.json", "MyApp.Api"));
}
app.MapControllers();
app.MapHealthChecks("/health");
app.Run();
