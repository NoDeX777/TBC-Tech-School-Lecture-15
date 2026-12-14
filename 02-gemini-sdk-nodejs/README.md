# თემა 2: Gemini API SDK-ს გამოყენება Node.js-ში (`@google/genai`)

## რას ვსწავლობთ?
1. **ოფიციალური SDK (`@google/genai`):**
   - ინსტალაცია: `npm install @google/genai`
   - ინიციალიზაცია: `const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });`
2. **ერთჯერადი გენერაცია (`ai.models.generateContent`):**
   - `model`: `'gemini-3.8-flash'`
   - `contents`: მომხმარებლის ტექსტი ან შეტყობინებების მასივი
   - `config`: `temperature` (კრეატიულობა 0.0–2.0), `maxOutputTokens`, `systemInstruction`
3. **მრავალსვლიანი ჩატი (`ai.chats.create`) და Streaming (`generateContentStream`):**
   - ჩატის ისტორიის შენარჩუნება (`history`)
   - პასუხის რეალურ დროში ნაწილ-ნაწილ გამოტანა (Streaming / SSE), რომ მომხმარებელმა არ ელოდოს სრულ ტექსტს.

---

## მაგალითი 1: `01-basic-sdk-cli` (ტერმინალის სკრიპტები)
```bash
cd 02-gemini-sdk-nodejs/01-basic-sdk-cli
npm install
# ჩასვით GEMINI_API_KEY .env ფაილში
npm run hello
npm run config
npm run errors
```

---

## მაგალითი 2: `02-chat-and-streaming-app` (JWT + MongoDB + Streaming Chat)
მომხმარებელი გადის JWT ავტორიზაციას, მისი დიალოგის ისტორია ინახება MongoDB Atlas-ში, ხოლო Gemini-ს პასუხი მოედინება რეალურ დროში (Streaming).
```bash
# ტერმინალი 1 (Server)
cd 02-gemini-sdk-nodejs/02-chat-and-streaming-app/server
npm install
# ჩასვით GEMINI_API_KEY .env ფაილში
npm run dev

# ტერმინალი 2 (Client)
cd 02-gemini-sdk-nodejs/02-chat-and-streaming-app/client
npm install
npm run dev
```
