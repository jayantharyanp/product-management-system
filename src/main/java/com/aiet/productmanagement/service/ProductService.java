package com.aiet.productmanagement.service;

import java.math.BigDecimal;
import java.util.List;

import com.aiet.productmanagement.dto.ProductDTO;

public interface ProductService {

    ProductDTO addProduct(ProductDTO dto);

    List<ProductDTO> getAllProducts();

    ProductDTO getProductById(Integer productId);

    ProductDTO updateProduct(Integer productId, ProductDTO dto);

    void deleteProduct(Integer productId);

    List<ProductDTO> getProductsByMinPrice(BigDecimal minPrice);

    List<ProductDTO> getProductsByCategory(String category);

    List<ProductDTO> getTopStockProducts(int limit);
}
