# Database schema

## Where things are kept
| Path | What it holds |
|---|---|
| `sprints/{uid}` | One learner's settings, topics, paper counts and progress |
| `sprints/{uid}/batches/{batchId}` | One imported set of questions |
| `public/bank/*.json` | Questions given to everyone through GitHub, listed in `public/bank/index.json` as `{"files":["leave-1.json"]}` |

The 24-day plan is not stored. The app works it out from the settings, topic weightage and finished topics, so it can never go out of step.

## `sprints/{uid}`
```json
{
  "settings": {
    "name": "Office Assistant (Multi-skill)",
    "start": "2026-12-30", "examDate": "2027-01-22",
    "weekdayHours": 2, "weekendHours": 5,
    "mockMinutes": 120, "mockQuestions": 70
  },
  "topics": [
    { "id": "purchase", "name": "GFR, purchase and GeM", "kind": "study", "prior": 14, "keywords": ["gfr", "tender"] }
  ],
  "papers": [
    { "id": "2022-1735480000000", "year": 2022, "name": "Junior Assistant", "total": 100, "unmatched": 9,
      "counts": { "purchase": 20 }, "rules": { "Rule 154": 2 }, "limits": { "30 days": 3 }, "powers": 2 }
  ],
  "progress": {
    "q": { "gfr149-gem-direct": { "n": 3, "ok": 2, "run": 2, "wrong": false, "at": 1735480000000 } },
    "daily": { "2026-12-30": { "n": 25, "ok": 19 } },
    "doneDays": { "2026-12-30": true },
    "finished": { "purchase": "2027-01-02" },
    "bookmarks": { "gfr149-gem-direct": { "on": true, "at": 1735480000000 } },
    "mocks": [ { "at": 1735480000000, "date": "2027-01-18", "score": 52, "total": 70, "secs": 5400 } ]
  },
  "replanFrom": null,
  "updatedAt": 1735480000000
}
```
- `kind`: `study` topics fill the plan. `daily` topics (English, maths, reasoning, GK) take turns every day.
- `prior`: the starting estimate of weightage, before any past paper is added.
- `run`: right answers in a row. A wrong question leaves the mistakes list after 2 in a row.
- `replanFrom`: the date from which unfinished topics were planned again.
- The study streak is counted from `daily` and `doneDays`.

## Generated plan day (made in the app)
```json
{ "day": 1, "date": "2026-12-30", "weekend": false, "hours": 2, "type": "study",
  "blocks": [ { "topicId": "purchase", "hours": 1 } ], "dailyTopic": "english" }
```
`type` is `study`, `mock` or `exam`.

## Question batch
See `src/data/questions.json` for five complete examples. The rules the app checks:
- exactly 4 options and exactly 1 correct
- every option has `text`, `belongsTo`, `lesson` and `ref`
- no repeated ids or repeated option texts

The **Verified** badge shows only when `verification` has status `verified`, a date, a rule, and two different links, at least one being the latest order, a consolidated text or a cross-check. After 60 days it changes to **Check again**. The app checks that these details are present. It cannot open the links and confirm the facts itself.
