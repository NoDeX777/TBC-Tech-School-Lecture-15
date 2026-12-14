# პროექტი 2: EduPulse AI — სკოლის ვებსერვისი AI ტუტორითა და ქვიზ-გენერატორით

## არქიტექტურა და ფუნქციონალი
- **როლებზე დაფუძნებული JWT Auth (`bcryptjs` + `jsonwebtoken`):**
  - `student` — კითხულობს გაკვეთილებს, სვამს კითხვებს AI ტუტორთან, აგენერირებს და აბარებს AI ქვიზებს.
  - `teacher` — დამატებით შეუძლია ახალი გაკვეთილების შექმნა (`authorize('teacher')`).
- **MongoDB Atlas:** `User`, `Lesson` (ავტომატური seed 3 გაკვეთილით), `QuizAttempt` (მოსწავლის ქულების ისტორია).
- **Gemini AI ინტეგრაცია:**
  - `POST /api/lessons/:id/tutor` — გაკვეთილის კონტექსტზე დაფუძნებული AI მინი-ჩატი.
  - `POST /api/lessons/:id/quiz` — გაკვეთილის ტექსტიდან 3-კითხვიანი ტესტის გენერაცია `responseJsonSchema`-ით.

## გაშვების ინსტრუქცია
```bash
# ტერმინალი 1 (Back End)
cd 06-school-webservice-ai/server
npm install
# ჩასვით GEMINI_API_KEY .env ფაილში
npm run dev

# ტერმინალი 2 (Front End)
cd 06-school-webservice-ai/client
npm install
npm run dev
```
გახსენით `http://localhost:5173`.
