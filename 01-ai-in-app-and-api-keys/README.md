# თემა 1: როგორ ჩავრთოთ AI აპლიკაციაში და API გასაღებების მართვა

## ძირითადი კონცეფციები
1. **BFF (Backend-for-Frontend) / AI Proxy არქიტექტურა:**
   - Front End (React) **არასდროს** უკავშირდება პირდაპირ Gemini API-ს!
   - თუ React-ში გამოიყენებთ `VITE_GEMINI_API_KEY`-ს, Vite მას ჩაშენებს ბრაუზერის JavaScript ბანდლში და ნებისმიერი მომხმარებელი DevTools -> Network ტაბში მოიპარავს თქვენს გასაღებს.
   - სწორი გზა: `React UI -> ჩვენი Express Server (.env-ში დამალული GEMINI_API_KEY) -> Gemini API`.
2. **რატომ გვჭირდება JWT Auth AI მარშრუტებზე?**
   - თითოეული AI მოთხოვნა ხარჯავს ტოკენებს (ფულს/კვოტას).
   - ღია AI Endpoint-ს ბოტები წამებში დატვირთავენ.
   - `protect` (JWT) middleware უზრუნველყოფს, რომ AI-ს იყენებდნენ მხოლოდ ავტორიზებული მომხმარებლები და შეგვეძლოს ლიმიტების (Rate Limit / Quota) დაწესება.

---

## მაგალითი 1: `01-api-key-security-demo`
აჩვენებს ვიზუალურად განსხვავებას დაუცველ Front End მიდგომასა და Express Proxy სერვერს შორის.

### გაშვების ინსტრუქცია:
```bash
# ტერმინალი 1 (Server)
cd 01-ai-in-app-and-api-keys/01-api-key-security-demo/server
npm install
# ჩასვით GEMINI_API_KEY .env ფაილში
npm run dev

# ტერმინალი 2 (Client)
cd 01-ai-in-app-and-api-keys/01-api-key-security-demo/client
npm install
npm run dev
```

---

## მაგალითი 2: `02-protected-ai-gateway`
სრული JWT ავტორიზაცია (`bcryptjs` + `jsonwebtoken` + MongoDB Atlas), დაცული `/api/ai/ask` მარშრუტი და თითოეული მომხმარებლისთვის AI მოთხოვნების კვოტის (მაგ. დღიური/საერთო ლიმიტი) კონტროლი ბაზაში.

### გაშვების ინსტრუქცია:
```bash
# ტერმინალი 1 (Server)
cd 01-ai-in-app-and-api-keys/02-protected-ai-gateway/server
npm install
# ჩასვით GEMINI_API_KEY .env ფაილში
npm run dev

# ტერმინალი 2 (Client)
cd 01-ai-in-app-and-api-keys/02-protected-ai-gateway/client
npm install
npm run dev
```
