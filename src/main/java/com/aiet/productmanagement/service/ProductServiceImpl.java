package com.aiet.productmanagement.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.aiet.productmanagement.dto.ProductDTO;
import com.aiet.productmanagement.entity.Product;
import com.aiet.productmanagement.exception.BadRequestException;
import com.aiet.productmanagement.exception.ResourceNotFoundException;
import com.aiet.productmanagement.repository.ProductRepository;

@Service
public class ProductServiceImpl implements ProductService {

    private static final int MAX_LIMIT = 100;

    private final ProductRepository productRepository;

    @Value("${app.low-stock-threshold:10}")
    private int lowStockThreshold;

    public ProductServiceImpl(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    // ---------------------------------------------------------------- CRUD

    @Override
    @Transactional
    public ProductDTO addProduct(ProductDTO dto) {
        validate(dto);
        Product product = new Product();
        applyDto(product, dto);
        return toDto(productRepository.save(product));
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductDTO> getAllProducts() {
        return productRepository.findAll(Sort.by(Sort.Direction.ASC, "productId"))
                .stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public ProductDTO getProductById(Integer productId) {
        return toDto(findOrThrow(productId));
    }

    @Override
    @Transactional
    public ProductDTO updateProduct(Integer productId, ProductDTO dto) {
        validate(dto);
        Product product = findOrThrow(productId);
        applyDto(product, dto);
        return toDto(productRepository.save(product));
    }

    @Override
    @Transactional
    public void deleteProduct(Integer productId) {
        Product product = findOrThrow(productId);
        productRepository.delete(product);
    }

    // ------------------------------------------------------------- Reports

    @Override
    @Transactional(readOnly = true)
    public List<ProductDTO> getProductsByMinPrice(BigDecimal minPrice) {
        if (minPrice == null || minPrice.compareTo(BigDecimal.ZERO) < 0) {
            throw new BadRequestException("minPrice must be 0 or greater.");
        }
        return productRepository.findByPriceGreaterThanEqual(minPrice)
                .stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductDTO> getProductsByCategory(String category) {
        if (category == null || category.trim().isEmpty()) {
            throw new BadRequestException("category must not be blank.");
        }
        return productRepository.findByCategoryIgnoreCase(category.trim())
                .stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductDTO> getTopStockProducts(int limit) {
        if (limit < 1 || limit > MAX_LIMIT) {
            throw new BadRequestException("limit must be between 1 and " + MAX_LIMIT + ".");
        }
        return productRepository.findTopNByOrderByQuantityDesc(PageRequest.of(0, limit))
                .stream().map(this::toDto).collect(Collectors.toList());
    }

    // ------------------------------------------------------------- Helpers

    private Product findOrThrow(Integer productId) {
        return productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id " + productId));
    }

    /** Business-rule validation (second line of defence after bean validation). */
    private void validate(ProductDTO dto) {
        if (dto.getProductName() == null || dto.getProductName().trim().isEmpty()) {
            throw new BadRequestException("Product name is required.");
        }
        if (dto.getCategory() == null || dto.getCategory().trim().isEmpty()) {
            throw new BadRequestException("Category is required.");
        }
        if (dto.getPrice() == null || dto.getPrice().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Price must be greater than 0.00.");
        }
        if (dto.getQuantity() == null || dto.getQuantity() < 0) {
            throw new BadRequestException("Quantity must be 0 or more.");
        }
    }

    private void applyDto(Product product, ProductDTO dto) {
        product.setProductName(dto.getProductName().trim());
        product.setCategory(dto.getCategory().trim());
        product.setPrice(dto.getPrice());
        product.setQuantity(dto.getQuantity());
    }

    private ProductDTO toDto(Product product) {
        ProductDTO dto = new ProductDTO();
        dto.setProductId(product.getProductId());
        dto.setProductName(product.getProductName());
        dto.setCategory(product.getCategory());
        dto.setPrice(product.getPrice());
        dto.setQuantity(product.getQuantity());
        dto.setLowStock(product.getQuantity() != null && product.getQuantity() < lowStockThreshold);
        return dto;
    }
}
