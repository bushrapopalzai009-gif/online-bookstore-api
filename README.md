# Online Bookstore Management API

REST API built with Node.js, Express, and MongoDB/Mongoose.

## Setup

1. Install Node.js and npm if they are not installed.
2. In this folder, run `npm install`.
3. Set `MONGODB_URI` in `.env`. The included value uses local MongoDB at `mongodb://127.0.0.1:27017/online_bookstore`. For Atlas, replace it with your cluster URI and credentials; keep credentials private.
4. Start MongoDB, then run `npm run dev` (auto-restarts with nodemon) or `npm start`.
5. API base URL: `http://localhost:3000/api/books`.

## Book fields

`title` (string, required), `author` (string, required), `genre` (string), `price` (number, required; >= 0), `publishedDate` (date), and `inStock` (boolean, defaults to `true`).

## Routes

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/books` | List books, with pagination |
| GET | `/api/books/:id` | Get one book |
| POST | `/api/books` | Create a book (201) |
| PUT | `/api/books/:id` | Replace/update a book; title, author, and price required |
| DELETE | `/api/books/:id` | Delete a book |

List query parameters: `author`, `genre` (case-insensitive partial matches), `page` (default 1), `limit` (default 10, maximum 100). Example: `/api/books?author=asimov&genre=science&page=1&limit=10`.

### Example create request

```http
POST /api/books
Content-Type: application/json

{
  "title": "Foundation",
  "author": "Isaac Asimov",
  "genre": "Science Fiction",
  "price": 12.99,
  "publishedDate": "1951-06-01",
  "inStock": true
}
```

Responses use JSON. List responses include `data` and `pagination`; single item responses include `data`. Errors use `{ "error": "..." }`. Invalid input/IDs return 400, missing books/routes return 404, and unexpected server/database errors return 500. Each request is logged with method, endpoint, and UTC timestamp.

Import `postman_collection.json` into Postman. Set collection variable `baseUrl` to `http://localhost:3000`, then use the requests. Create a book first and copy its returned `_id` into the `bookId` variable to use the single-book, update, and delete requests.
