package com.aiet.productmanagement.config;

import java.math.BigDecimal;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import com.aiet.productmanagement.entity.Product;
import com.aiet.productmanagement.repository.ProductRepository;

/** Inserts sample rows into MySQL on first start (only when the table is empty). */
@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final ProductRepository repository;

    @Value("${app.seed-data:true}")
    private boolean seedData;

    public DataSeeder(ProductRepository repository) {
        this.repository = repository;
    }

    @Override
    public void run(String... args) {
        if (!seedData || repository.count() > 0) {
            return;
        }
        repository.saveAll(List.of(
                new Product("Dell Inspiron Laptop", "Electronics", new BigDecimal("55999.00"), 15),
                new Product("Logitech Wireless Mouse", "Electronics", new BigDecimal("799.00"), 120),
                new Product("Samsung 27in Monitor", "Electronics", new BigDecimal("14999.00"), 6),
                new Product("Office Chair Ergonomic", "Furniture", new BigDecimal("8499.50"), 25),
                new Product("Standing Desk", "Furniture", new BigDecimal("18999.00"), 4),
                new Product("A4 Printer Paper (500 sheets)", "Stationery", new BigDecimal("349.00"), 300),
                new Product("Gel Pen Pack (10)", "Stationery", new BigDecimal("120.00"), 8),
                new Product("Notebook Spiral A5", "Stationery", new BigDecimal("65.00"), 210)));
        log.info("Sample products inserted.");
    }
}
