# კონსტრუქტივისტული აქტივობა: AI Assistant inside my App (SmartChef AI)

## სცენარი
ვაწყობთ **SmartChef AI** აპლიკაციას, სადაც:
1. მომხმარებელი რეგისტრირდება და შედის სისტემაში (`bcryptjs` + JWT + MongoDB Atlas).
2. Protected Route-ზე (`/chef`) შეიყვანს მაცივარში არსებულ პროდუქტებს (მაგ: *კვერცხი, პომიდორი, ყველი, რეჰანი*) და დიეტის სტილს.
3. Back End-ი Gemini API-ს მეშვეობით (`systemInstruction` + `responseJsonSchema`) აგენერირებს რეცეპტს და ინახავს მომხმარებლის MongoDB კოლექციაში (`owner: req.user._id`).
4. გენერირებულ რეცეპტზე მომხმარებელს შეუძლია ჩაშენებულ **Mini Sous-Chef Chat**-ში დასვას დამაზუსტებელი კითხვები (მაგ: *"ყველი რით შევცვალო?"*).

---

## მოსწავლის დავალება (`01-starter-broken`)
გახსენით `01-starter-broken` და შეასრულეთ `TODO` დავალებები:
1. **`server/.env`**: ჩასვით თქვენი `GEMINI_API_KEY`.
2. **`server/routes/recipeRoutes.js`**:
   - **TODO 1:** შემოიტანეთ `GoogleGenAI` და `Type` `@google/genai`-დან.
   - **TODO 2:** `POST /api/recipes/generate` მარშრუტში გამოიძახეთ `ai.models.generateContent()` `systemInstruction`-ითა და `responseMimeType: 'application/json'`-ით.
   - **TODO 3:** შეინახეთ გენერირებული რეცეპტი MongoDB-ში `owner: req.user._id`-ით.
3. **`client/src/pages/ChefStudioPage.jsx`**:
   - **TODO 4:** გააგზავნეთ `POST /recipes/generate` მოთხოვნა და დაამატეთ ახალი რეცეპტი State-ში.

---

## გაშვების ინსტრუქცია

### სტარტერის გაშვება (`01-starter-broken`)
```bash
# ტერმინალი 1 (Server)
cd 04-ai-assistant-activity/01-starter-broken/server
npm install
npm run dev

# ტერმინალი 2 (Client)
cd 04-ai-assistant-activity/01-starter-broken/client
npm install
npm run dev
```

### სრული გადაწყვეტის გაშვება (`02-solution-complete`)
```bash
# ტერმინალი 1 (Server)
cd 04-ai-assistant-activity/02-solution-complete/server
npm install
npm run dev

# ტერმინალი 2 (Client)
cd 04-ai-assistant-activity/02-solution-complete/client
npm install
npm run dev
```
