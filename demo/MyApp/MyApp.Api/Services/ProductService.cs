public interface IProductService
{
    Task<Product?> GetByIdAsync(int id);
}

public class ProductService(AppDbContext db) : IProductService
{
    public async Task<Product?> GetByIdAsync(int id) => 
        await db.Products.FindAsync(id);
}
