# AREEJ BOOKS — Book Management API

A small REST API for managing books. It uses Express and Mongoose with MongoDB. It is designed to run locally or deploy from this repository to Vercel.

## Run locally

1. Install Node.js and MongoDB, then open this project folder in VS Code.
2. In the terminal, run:

```powershell
npm install
Copy-Item .env.example .env
```

3. Open `.env` and put your MongoDB connection string in `MONGODB_URI`. Do not commit `.env` or share its password.
4. Optional: add the example books to that database:

```powershell
npm run seed
```

5. Start the API:

```powershell
npm run dev
```

It runs at **http://localhost:5100**. Open `/api/books` to see the JSON book list.

If your editor launches a static preview on port 5500, stop it and use `npm run dev`; this project is an API and must run through Node/Express.

## GitHub Pages storefront

The `public` folder is published by the GitHub Actions workflow in `.github/workflows/deploy-pages.yml`. In the repository, open **Settings → Pages** and choose **GitHub Actions** as the build and deployment source. After the workflow completes, GitHub shows the storefront URL in **Settings → Pages** (typically `https://bushrapopalzai009-gif.github.io/online-bookstore-api/`). GitHub Pages hosts the static storefront only; its sample catalogue and added books are stored in each visitor's browser. The MongoDB-backed API runs locally or on a Node.js host.

## Deploy the API to Vercel

1. Import this GitHub repository as a Vercel project. Use the repository root and select the Express framework preset. Vercel detects `server.js` as the Express app entry point; do not add a catch-all rewrite.
2. Create a MongoDB Atlas database user with access only to the AREEJ BOOKS database.
3. In Vercel project settings, add the environment variable `MONGODB_URI` with your Atlas connection string. Keep it in Vercel settings; never put the real value in GitHub.
4. Allow the Vercel deployment to connect to Atlas. Atlas's Vercel integration explains the network setup; an allowlist containing only your computer's IP is not enough for Vercel.
5. Deploy, then open `https://YOUR-VERCEL-DOMAIN/api/health` and `https://YOUR-VERCEL-DOMAIN/api/books`.

Vercel's Express support runs the exported Express app from `server.js` as a function. Keep `MONGODB_URI` in Vercel's Production environment. See the [Vercel Express guide](https://vercel.com/docs/frameworks/backend/express) and the [MongoDB Atlas Vercel integration guide](https://www.mongodb.com/docs/atlas/reference/partner-integrations/vercel/).

## API routes

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/books` | Get books; optional `author`, `genre`, `page`, and `limit` query parameters |
| GET | `/api/books?q=robot&sort=price` | Search titles/authors; sorting: `newest`, `oldest`, `title`, `price`, `-price` |
| GET | `/api/books/:id` | Get one book |
| POST | `/api/books` | Add a book; title, author, and price are required |
| PUT | `/api/books/:id` | Update a book; title, author, and price are required |
| DELETE | `/api/books/:id` | Delete a book |

Example JSON for POST or PUT:

```json
{
  "title": "The Wild Robot",
  "author": "Peter Brown",
  "genre": "Children",
  "price": 1200,
  "publishedDate": "2016-04-05",
  "inStock": true
}
```

The API returns JSON. Create returns 201; successful reads, updates, and deletes return 200; invalid input returns 400; missing books/routes return 404.

## Postman

Import `Bookstore_API_Postman_Collection.json`. Its requests use `http://localhost:5100` and include the required CRUD operations, search, and pagination.
