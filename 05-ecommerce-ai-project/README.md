# პროექტი 1: GeorgianTech Shop AI (E-Commerce + AI შოპინგ-ასისტენტი)

## არქიტექტურა და ფუნქციონალი
- **ავტორიზაცია და უსაფრთხოება:** `bcryptjs` პაროლების ჰეშირება, JWT ტოკენი, `protect` middleware, React `<ProtectedRoute />` (`/orders`).
- **MongoDB Atlas:** `User`, `Product` (სერვერის ჩართვისას ავტომატურად ივსება 6 ტექ-პროდუქტით), `Order`.
- **AI შოპინგ-ასისტენტი (`POST /api/ai/recommend`):**
  - იყენებს **Context Injection (RAG-lite)** პატერნს: Gemini-ს გადაეცემა ბაზაში არსებული რეალური პროდუქტების სია (ID, სახელი, ფასი, აღწერა).
  - აბრუნებს **Structured JSON**-ს (`reply` + `recommendedProductIds[]`), რათა AI-მ არ გამოიგონოს არარსებული პროდუქტი და React-მა პირდაპირ გამოიტანოს „კალათაში დამატების“ ღილაკი!

## გაშვების ინსტრუქცია
```bash
# ტერმინალი 1 (Back End)
cd 05-ecommerce-ai-project/server
npm install
# ჩასვით GEMINI_API_KEY .env ფაილში
npm run dev

# ტერმინალი 2 (Front End)
cd 05-ecommerce-ai-project/client
npm install
npm run dev
```
გახსენით `http://localhost:5173`.
