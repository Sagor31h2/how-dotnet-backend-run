using Microsoft.EntityFrameworkCore;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) =>
        Database.EnsureCreated(); // applies the HasData seed to the in-memory store

    public DbSet<Product> Products => Set<Product>();

    protected override void OnModelCreating(ModelBuilder modelBuilder) =>
        modelBuilder.Entity<Product>().HasData(new Product(42, "Laptop"), new Product(7, "Phone"));
}
