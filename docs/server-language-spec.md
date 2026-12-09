# Spec: questions and answers in the user's language

For the developer of the knowledge-base server (`claude-flask-react-api`, Flask).

## Goal

The moler mobile app lets the user choose English, Serbian or Spanish. Questions and answers on the server are stored in one language, whichever the workspace owner wrote them in. The server should return them in the language the app asks for, translating with Claude the first time and reusing the stored translation afterwards.

## What the app sends

The app already adds a `lang` query parameter to two requests. Nothing else in the requests changes.

```
GET /api/questions/search?q=<typed text>&lang=<en|sr|es>
GET /api/questions/<id>/answers?lang=<en|sr|es>
```

Both are sent with the session cookie, as today. The website sends neither parameter and must keep working unchanged.

## Rules for `lang`

| `lang` value | Behaviour |
|---|---|
| missing or empty | Exactly as today: stored text, no translation. |
| `en`, `sr`, `es` | Return text in that language (see below). |
| anything else | Treat as missing. Do not return an error. |

Serbian is written in Latin script (`sr` means `sr-Latn`), as on the website.

## Response format

The response shape does not change. Only the text values are translated.

Search, today and after:

```json
[{ "id": 12, "text": "How do I reset my password?" }]
```

With `lang=sr`:

```json
[{ "id": 12, "text": "Kako da promenim lozinku?" }]
```

Answers: translate `short_desc` and `description`. Never translate `link` or `id`.

```json
[{ "id": 7, "short_desc": "...", "description": "...", "link": "https://..." }]
```

Extra fields the endpoints return today stay as they are.

## Translation

### Source language

Each question and answer needs a known source language, so the server can tell when no translation is needed.

- Add a `lang` column to questions and to answers (`en`, `sr`, `es`, or null for unknown).
- New rows: set it from the language of the website when the row is saved.
- Existing rows: leave null and detect on first use. Ask Claude for the language in the same call that translates.

If the source language equals the requested language, return the stored text. Do not call Claude.

### Storing translations

Store each translation, so Claude is called once per text and language.

Suggested table `translations`:

| Column | Meaning |
|---|---|
| `entity_type` | `question` or `answer` |
| `entity_id` | id of the question or answer |
| `lang` | `en`, `sr` or `es` |
| `fields` | JSON with the translated fields: `{"text": ...}` for a question, `{"short_desc": ..., "description": ...}` for an answer |
| `source_hash` | hash of the source fields the translation was made from |
| `created_at` | timestamp |

Unique key: (`entity_type`, `entity_id`, `lang`).

A translation is valid only while `source_hash` matches the current source text. When the owner edits a question or answer, the hash no longer matches, and the next request translates again and overwrites the row. Delete the rows when the question or answer is deleted.

### Calling Claude

- Translate all missing items of one request in a single Claude call, not one call per item.
- Ask for JSON back, keyed by id, with the same field names.
- Instruct Claude to translate only, to keep product names, code, numbers and URLs unchanged, and to keep line breaks and Markdown.
- Use a small, fast model. Translation does not need the largest one.

### If translation fails

If Claude is unavailable, times out or returns something unusable, return the stored text for the affected items with HTTP 200. A user reading the answer in the wrong language is better than an error. Log the failure. Do not store anything for the failed items, so the next request tries again.

## Search

Search runs while the user types, so it must stay fast and must not call Claude for every keystroke.

With `lang` given:

1. Match `q` against the stored question text, as today.
2. Also match `q` against stored translations of questions in language `lang`.
3. Merge the two result lists, without duplicates, same limit and order as today.
4. For each result, return the text in `lang` if a valid translation is stored, else the stored text. Do not translate during search.

This means a question is found by Serbian words only after it has a Serbian translation. To get there, translate ahead of time:

- When a question or answer is created or edited, translate it into the other two languages in the background.
- Run a one-time job that translates all existing questions and answers.

With both in place, step 4 almost always finds a stored translation.

## Answers

With `lang` given:

1. Load the assigned answers, as today.
2. For each answer whose source language differs from `lang`, use the stored translation if it is valid.
3. Translate the rest in one Claude call, store the results, and return them.

This endpoint may wait for Claude, because the user has chosen a question and expects a short delay. Set a timeout of about 10 seconds; after it, fall back as described under "If translation fails".

## Access rules

Unchanged. Translations belong to their question or answer and follow the same workspace checks. A user must never receive a translation of a question or answer they could not read in the original.

## Cost

Translations are made once per text and language and reused by every user. If the server records Claude usage per workspace (as it does for "Ask Claude"), record translation usage the same way.

## Test cases

1. No `lang`: both endpoints return exactly what they return today.
2. `lang=xx` (unsupported): same as no `lang`.
3. `lang` equal to the source language: stored text, no Claude call.
4. Answers with `lang=sr` for an English answer: Serbian `short_desc` and `description`, `link` unchanged. A second request makes no Claude call.
5. Owner edits the answer: the next `lang=sr` request returns a new translation.
6. Claude unavailable: answers return stored text with HTTP 200.
7. Search `q` in Serbian with `lang=sr` finds a question stored in English, once its translation exists.
8. Search with `lang=sr` returns Serbian `text` for translated questions and stored text for the rest.
9. A user from another workspace gets no result and no translation for a question outside their workspace.
10. Not logged in: 401, as today.
