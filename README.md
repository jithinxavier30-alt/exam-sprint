# Exam Sprint
A 24-day study app for exams on government rules. React, Tailwind CSS and Firebase.

- Question and tracker structure: `docs/SCHEMA.md`
- Prompt for making new questions: `docs/SYSTEM_PROMPT.md` (also under Bank > Copy prompt)
- Five sample questions: `src/data/questions.json`

## Run
`npm install`, then `npm run dev`. Tests: `npm test`. Check question files: `npm run check:bank`.

## Put it online
1. Fill in `src/firebase-config.js` from the Firebase console.
2. In Firebase, turn on Google sign-in and add the `/sprints` rules from `firestore.rules`. If the project already has rules, add only that block. Do not replace the old rules.
3. Push to a GitHub repository. In Settings > Pages, choose GitHub Actions. The included workflow builds and publishes the app.

## Add questions for everyone
Put the JSON file in `public/bank/` and add its name to `public/bank/index.json`. Run `npm run check:bank` first.
