-- Reference schema (Hibernate creates this automatically with ddl-auto=update)
CREATE DATABASE IF NOT EXISTS product_db;
USE product_db;

CREATE TABLE IF NOT EXISTS Products (
    ProductID   INT            NOT NULL AUTO_INCREMENT,
    ProductName VARCHAR(100)   NOT NULL,
    Category    VARCHAR(50)    NOT NULL,
    Price       DECIMAL(10,2)  NOT NULL,
    Quantity    INT            NOT NULL,
    PRIMARY KEY (ProductID)
);

-- Useful queries for report screenshots
-- SELECT * FROM Products;
-- SELECT * FROM Products WHERE Price >= 1000;
-- SELECT * FROM Products WHERE LOWER(Category) = 'electronics';
-- SELECT * FROM Products ORDER BY Quantity DESC LIMIT 5;
