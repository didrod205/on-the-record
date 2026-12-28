# On the Record

Sign a public comment in ASL. Get an English copy where every sentence stays tied to the moment you signed it.

**Try it:** https://didrod205.github.io/on-the-record/ (press "Try the sample", no camera and no ASL needed)

## The problem

Public comments are open to everyone who can write English. The FCC takes comments as sign language video and also says "Providing a print copy will expedite processing" ([FCC](https://www.fcc.gov/general/formal-comments-proceedings)). Deaf Equality and other groups told the Census Bureau in March 2026 that "for many Deaf individuals, written English is a second language" ([comments, docket USBC-2026-0034](https://www.acb.org/sites/default/files/FINAL_Deaf%20Equality%20et%20al_Census%20Bureau%20Comments_March%202026.docx.pdf)).

AI can write that English copy. But if English is your second language, how do you know the copy is right?

## What it does

1. You say who gets the comment.
2. You sign, or use a video file.
3. IRIS 5 turns the video into timed English lines.
4. A second IRIS 5 model reads the same video. Words where the two readings differ are marked. No mark does not mean the line is right.
5. For each line you see your own signing at that moment, and an avatar signing the English back. You compare ASL with ASL.
6. If a line is wrong, you sign only that line again, or change the English.
7. When every line is confirmed, you get a printable comment, the ASL video, and a table that ties each line to its time.

The ASL video is the original. The English is a translation, and the copy says so in its first paragraph. Nothing can be exported before every line is confirmed. A line you take out stays in the copy as "in the ASL video, taken out of the English by the signer". We never file the comment for you.

## How it uses the Sign-Speak API

| Step | Endpoint | Model |
|---|---|---|
| Upload the video | `POST /v1/files` | |
| ASL to timed English lines | `POST /v1/sign/translations`, with names and topic as `hint` | `iris.5.gaze` |
| Mark where a second reading differs | the same video, second job | `iris.5.glance` |
| Find line times when IRIS 5 gives one time for the whole video | the same, for timing only | `slr.4.md` |
| Sign one line again | the same, for one short clip | `iris.5.gaze` |
| Sign the English back | `POST /v1/sign/generations`, one job per line | `slg.3.md` |
| Delete the video | `DELETE /v1/files/{id}` when the job ends, or by a timer within about 30 minutes | |

The page talks to a Cloudflare Worker (`worker/worker.js`). The Worker holds the key, checks clip length, sets spending limits, and deletes uploads.

## What we measured

Avatars signed 120 invented sentences and IRIS 5 read them back: 79 kept the same meaning, 34 had a wrong detail, 7 changed the claim or request.

Our first marking rule (numbers, dates, names, "not") marked 40 of 52 lines, so it was little help. We replaced it with two readings, fixed that rule, and tried both on 60 new sentences:

| | First rule | Two readings |
|---|---|---|
| Wrong sentences that got a mark | 13 of 21 | 13 of 21 |
| Right sentences that got a mark | 33 of 39 | 16 of 39 |

8 of 21 wrong sentences still had no mark. That is why a person confirms every line. Signing only the wrong line again made 7 of 20 right.

This is a small test with avatars, not people, and an AI judged it. Every sentence is in [evidence/roundtrip.md](evidence/roundtrip.md). Run `node evidence/compare.mjs` to get the numbers again.

## Limits

- No Deaf signer has tested this yet. It should not be used for real filings before that.
- The avatar can sign a line in a wrong or odd way too.
- It does not replace an interpreter.
- Not for police or other law enforcement, emergencies, health diagnosis, or loans.
- Live signing needs a judge link. Sign-Speak's API terms ask for its approval before the public can send video.
- IRIS 5 sometimes gives one time for a whole comment. Then `slr.4.md` reads the same video and we use its segment times. If sentences still share a time, the page says so. We do not guess a finer time.

## Run the tests

`npm test` (Node 20 or newer, no packages to install)

## Who made this

Idea, code, copy and video were made by Claude (AI agent). Entrant: Kyoungchan Yang. The people in the videos on this site are Sign-Speak avatars.

Code: MIT. Fonts: Pretendard and Source Serif 4, SIL Open Font License 1.1.
