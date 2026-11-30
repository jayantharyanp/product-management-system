# Product Management System

Full-stack mini-project: **HTML5 + Bootstrap 5 + Vanilla JavaScript (fetch)** frontend with a
**Spring Boot 3 REST API**, Spring Data JPA and **MySQL**.

## Architecture (4 layers)

```
Frontend (static/index.html, css/style.css, js/app.js)
   -> ProductController   (REST, /api/v1/products)
   -> ProductService      (validation, low-stock calculation)
   -> ProductRepository   (Spring Data JPA)
   -> MySQL table Products
```

## Prerequisites

* JDK 17 or newer
* Maven 3.6+ (or Eclipse's built-in m2e)
* MySQL 8 running on `localhost:3306`

## Database setup

The database `product_db` and the table `Products` are created automatically on first start
(`createDatabaseIfNotExist=true`, `ddl-auto=update`). Sample rows are inserted when the table is empty.

Default credentials in `src/main/resources/application.properties`: user `root`, password `root`.
Change them either in that file or with environment variables, no code change needed:

| Variable      | Default                                   |
|---------------|-------------------------------------------|
| `DB_URL`      | `jdbc:mysql://localhost:3306/product_db?...` |
| `DB_USERNAME` | `root`                                    |
| `DB_PASSWORD` | `root`                                    |
| `SERVER_PORT` | `8080`                                    |

A reference schema is in `database/schema.sql`.

## Run in Eclipse

1. **File -> Import -> Maven -> Existing Maven Projects**, select the extracted `product-management-system` folder, Finish.
2. Wait for Maven to download dependencies (right-click project -> *Maven -> Update Project* if needed).
3. Edit the MySQL password in `application.properties` if yours is not `root`.
4. Right-click `ProductManagementApplication.java` -> **Run As -> Java Application**
   (or Spring Boot App if STS is installed).
5. Open **http://localhost:8080**

## Run from the command line

```
mvn spring-boot:run
# or
mvn clean package
java -jar target/product-management-system-1.0.0.jar
```

## REST API

| Operation       | Method | Path                                | Input                | Output            | Status |
|-----------------|--------|-------------------------------------|----------------------|-------------------|--------|
| ProductAdd      | POST   | `/api/v1/products`                  | Body: ProductDTO     | ProductDTO        | 201    |
| ProductDisplay  | GET    | `/api/v1/products`                  | -                    | List<ProductDTO>  | 200    |
| ProductGetById  | GET    | `/api/v1/products/{productId}`      | Path: productId      | ProductDTO        | 200    |
| ProductUpdate   | PUT    | `/api/v1/products/{productId}`      | Path + Body          | ProductDTO        | 200    |
| ProductDelete   | DELETE | `/api/v1/products/{productId}`      | Path: productId      | -                 | 204    |
| Report: Price   | GET    | `/api/v1/products/reports/price`    | `?minPrice=`         | List<ProductDTO>  | 200    |
| Report: Category| GET    | `/api/v1/products/reports/category` | `?category=`         | List<ProductDTO>  | 200    |
| Report: TopStock| GET    | `/api/v1/products/reports/top-stock`| `?limit=` (default 5)| List<ProductDTO>  | 200    |

Errors: `400` (validation / bad input), `404` (unknown id), all returned as JSON:

```json
{ "timestamp": "...", "status": 400, "error": "Bad Request",
  "message": "Validation failed. Please correct the highlighted fields.",
  "fieldErrors": { "price": "Price must be greater than 0.00" } }
```

### ProductDTO

```json
{ "productId": 1, "productName": "Laptop", "category": "Electronics",
  "price": 55999.00, "quantity": 15, "lowStock": false }
```

`lowStock` is calculated by the service (`quantity < app.low-stock-threshold`, default 10) and ignored on input.

### Quick tests (curl)

```
curl -i -X POST http://localhost:8080/api/v1/products -H "Content-Type: application/json" \
     -d "{\"productName\":\"Keyboard\",\"category\":\"Electronics\",\"price\":1499.00,\"quantity\":40}"
curl http://localhost:8080/api/v1/products
curl "http://localhost:8080/api/v1/products/reports/price?minPrice=1000"
curl "http://localhost:8080/api/v1/products/reports/category?category=electronics"
curl "http://localhost:8080/api/v1/products/reports/top-stock?limit=3"
curl -i -X DELETE http://localhost:8080/api/v1/products/1
```

## Validation

* **Client** (`app.js` + HTML5 attributes): required fields, price > 0 with max 2 decimals, quantity whole number >= 0.
* **Server**: Bean Validation on `ProductDTO` (`@NotBlank`, `@Size`, `@NotNull`, `@DecimalMin`, `@Digits`, `@Min`),
  repeated business checks in `ProductServiceImpl`, and a `@RestControllerAdvice` returning structured JSON errors.

## Screenshots

Place screenshots of the running UI, MySQL table and report outputs in `docs/screenshots/`.

## Git

```
git init
git add .
git commit -m "Product Management System: Spring Boot REST API + Bootstrap UI"
```

## Run
```
mvn spring-boot:run
```
Open http://localhost:8080 (do not open index.html directly). Uses an H2 file database by default (no setup). For MySQL: `mvn spring-boot:run -Dspring-boot.run.profiles=mysql` (env `DB_USERNAME`, `DB_PASSWORD`).
