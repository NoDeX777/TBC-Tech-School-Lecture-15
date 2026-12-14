# პროექტი 3: SkillForge AI — თანამედროვე AI ტექნიკური ინტერვიუს კოპილოტი

## კონცეფცია (თანამედროვე AI SaaS მაგალითი)
თანამედროვე ვებ-აპლიკაციებში AI მხოლოდ ჩატი აღარ არის — ის მუშაობს როგორც **შემფასებელი და კარიერული კოპილოტი**.
**SkillForge AI**-ში მომხმარებელი:
1. გადის JWT ავტორიზაციას (`bcryptjs` + `jsonwebtoken` + MongoDB Atlas).
2. ირჩევს სასურველ ტექ-პოზიციას (*Frontend React*, *Node.js Backend*, *Full-Stack MERN*) და დონეს (*Junior*, *Middle*).
3. Gemini აგენერირებს რეალურ ტექნიკურ ინტერვიუს კითხვას (`POST /api/interview/question`).
4. მომხმარებელი წერს პასუხს, Gemini აფასებს **Structured JSON Output**-ით (`score` 0–100, `verdict`, `strengths[]`, `improvements[]`, `idealAnswer`) და ინახავს შედეგს MongoDB Atlas-ში (`InterviewAttempt`).

## გაშვების ინსტრუქცია
```bash
# ტერმინალი 1 (Back End)
cd 07-modern-ai-project/server
npm install
# ჩასვით GEMINI_API_KEY .env ფაილში
npm run dev

# ტერმინალი 2 (Front End)
cd 07-modern-ai-project/client
npm install
npm run dev
```
გახსენით `http://localhost:5173`.
