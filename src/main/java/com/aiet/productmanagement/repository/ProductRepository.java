package com.aiet.productmanagement.repository;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import com.aiet.productmanagement.entity.Product;

@Repository
public interface ProductRepository extends JpaRepository<Product, Integer> {

    /** Report: products whose price is at least minPrice. */
    List<Product> findByPriceGreaterThanEqual(BigDecimal minPrice);

    /** Report: products of a category (case-insensitive). */
    List<Product> findByCategoryIgnoreCase(String category);

    /** Report: top-N products by stock quantity (N is supplied through Pageable). */
    @Query("SELECT p FROM Product p ORDER BY p.quantity DESC, p.productId ASC")
    List<Product> findTopNByOrderByQuantityDesc(Pageable pageable);
}
