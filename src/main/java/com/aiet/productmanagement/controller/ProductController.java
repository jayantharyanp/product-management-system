package com.aiet.productmanagement.controller;

import java.math.BigDecimal;
import java.net.URI;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.aiet.productmanagement.dto.ProductDTO;
import com.aiet.productmanagement.service.ProductService;

import jakarta.validation.Valid;

@CrossOrigin(origins = "*")
@RestController
@RequestMapping("/api/v1/products")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    /** ProductAdd -> 201 Created */
    @PostMapping
    public ResponseEntity<ProductDTO> addProduct(@Valid @RequestBody ProductDTO dto) {
        ProductDTO saved = productService.addProduct(dto);
        return ResponseEntity.created(URI.create("/api/v1/products/" + saved.getProductId())).body(saved);
    }

    /** ProductDisplay -> 200 OK */
    @GetMapping
    public ResponseEntity<List<ProductDTO>> getAllProducts() {
        return ResponseEntity.ok(productService.getAllProducts());
    }

    /** ProductGetById -> 200 OK / 404 */
    @GetMapping("/{productId}")
    public ResponseEntity<ProductDTO> getProductById(@PathVariable("productId") Integer productId) {
        return ResponseEntity.ok(productService.getProductById(productId));
    }

    /** ProductUpdate -> 200 OK / 404 */
    @PutMapping("/{productId}")
    public ResponseEntity<ProductDTO> updateProduct(@PathVariable("productId") Integer productId,
                                                    @Valid @RequestBody ProductDTO dto) {
        return ResponseEntity.ok(productService.updateProduct(productId, dto));
    }

    /** ProductDelete -> 204 No Content / 404 */
    @DeleteMapping("/{productId}")
    public ResponseEntity<Void> deleteProduct(@PathVariable("productId") Integer productId) {
        productService.deleteProduct(productId);
        return ResponseEntity.noContent().build();
    }

    /** Report: Price -> GET /reports/price?minPrice= */
    @GetMapping("/reports/price")
    public ResponseEntity<List<ProductDTO>> reportByPrice(@RequestParam("minPrice") BigDecimal minPrice) {
        return ResponseEntity.ok(productService.getProductsByMinPrice(minPrice));
    }

    /** Report: Category -> GET /reports/category?category= */
    @GetMapping("/reports/category")
    public ResponseEntity<List<ProductDTO>> reportByCategory(@RequestParam("category") String category) {
        return ResponseEntity.ok(productService.getProductsByCategory(category));
    }

    /** Report: TopStock -> GET /reports/top-stock?limit= */
    @GetMapping("/reports/top-stock")
    public ResponseEntity<List<ProductDTO>> reportTopStock(
            @RequestParam(value = "limit", defaultValue = "5") int limit) {
        return ResponseEntity.ok(productService.getTopStockProducts(limit));
    }
}
