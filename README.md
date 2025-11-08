# 🛒 Vibe Mock Cart — Full Stack Assignment

A simple full-stack e-commerce mock cart built by **Ishan Pathak** for the Vibe Commerce internship screening.

---

## 📘 Overview
This project demonstrates a complete product → cart → checkout flow with:

- **Frontend:** React (Vite/CRA) + TailwindCSS for UI
- **Backend:** Node.js + Express.js
- **Database:** SQLite (local persistence)
- **API Format:** REST
- **Deployment:** Local demo via `npm start` on ports 3000 (frontend) and 5000 (backend)

### 🎯 Features Implemented
✅ View product catalog  
✅ Add/remove/update items in cart  
✅ View cart totals  
✅ Mock checkout (name + email → receipt)  
✅ SQLite persistence for demo  
✅ Error handling + success toasts  

---

## 🧩 Folder Structure

vibe-mock-cart/
├── backend/
│ ├── server.js
│ ├── db.js
│ ├── routes/
│ ├── data/vibe.db
│ ├── package.json
├── frontend/
│ ├── src/
│ ├── public/
│ ├── package.json
├── README.md


---

## 🚀 How to Run the Project Locally

### 1️⃣ Clone the repo
```bash
git clone <repo-url>
cd vibe-mock-cart

2️⃣ Install backend dependencies
cd backend
npm install

3️⃣ Start backend server
npm run dev


Backend runs at http://localhost:5000

You should see:

Inserted sample products (if none existed).
Backend listening on http://localhost:5000

4️⃣ In a new terminal, install frontend dependencies
cd ../frontend
npm install

5️⃣ Start frontend dev server
npm start


Frontend runs at http://localhost:3000

✅ When both are running, open the browser → http://localhost:3000

🧠 Demo Script 

Use these steps when demonstrating:

Start both servers

Backend: npm run dev (port 5000)

Frontend: npm start (port 3000)

Load the homepage → products should appear.

Add a product → check “Cart” updates immediately.

Increase quantity → totals recalculate.

Click “Proceed to Checkout”

Enter Name + Email → click “Complete Purchase”

Receipt Modal → shows total, receipt ID, and timestamp.

Cart clears → checkout success.

(Optional) Use the backend API directly with:

curl http://localhost:5000/api/products
curl http://localhost:5000/api/cart

🧾 API Endpoints Summary
Method	Endpoint	Description
GET	/api/products	Fetch mock product list
GET	/api/cart	Retrieve current cart
POST	/api/cart	Add item to cart
PUT	/api/cart/:id	Update quantity
DELETE	/api/cart/:id	Remove item
POST	/api/cart/checkout	Mock checkout (returns receipt)
🧰 Tech Stack

Frontend:

React 18

TailwindCSS (CDN)

Lucide React icons

Backend:

Node.js

Express

SQLite3

UUID

CORS





Author
Ishan Pathak
Portfolio: https://portfolio-indol-tau-2mr69zzz25.vercel.app/#
Linkedin: https://www.linkedin.com/in/ishan-pathak-a741a3272/