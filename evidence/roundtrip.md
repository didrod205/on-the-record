# Round trip test, 2026-12-28

12 invented comments, 60 sentences. A Sign-Speak avatar (slg.3.md) signed each comment. IRIS 5 (model iris.5.gaze, the one the app uses) read it back. Claude compared each script sentence with the English and set the label.

Limits: the signer is an avatar, not a person. A wrong line can come from the avatar's signing or from the reading; this test cannot tell which. The sample is small. The labels are one AI's judgment. No Deaf person took part. Do not read this as IRIS 5's accuracy on people.

Why no real signers: the contest rules and the API terms ask for the consent of the people in a video. Public domain government videos do not come with that consent, so we did not use them.

| Result | Count |
|---|---|
| Same meaning | 40 of 60 |
| A detail is wrong | 17 of 60 |
| Claim or request changed | 3 of 60 |
| Wrong lines that the "check closely" rules marked | 16 of 20 |
| All lines that the rules marked | 43 of 50 |
| Wrong lines that came out right after signing only that line again | 7 of 20 |
| Lines still wrong after that, with an API confidence of 0.99 or more | 8 of 13 |

The test sentences were full of names, numbers and dates on purpose, so the rules marked most lines. They show the reader which words to look at. They do not tell which line is wrong.

### Comment 1 (avatar v2-subject-2, confidence 0.989, job slrtx_ca118f17418e42d899e5d2694527e605)

Read by IRIS 5: I've lived on Maple Care for 12 years. / The bus downtown now comes only once an hour. / I don't drive, so if I miss the bus, I'm late for work. / Please bring back the 7:30 bus.

| Script | Label |
|---|---|
| I have lived on Maple Avenue for twelve years. | a detail is wrong |
| The bus to downtown now comes only once an hour. | same meaning |
| I do not drive. | same meaning |
| If I miss the bus, I am late for work. | same meaning |
| Please bring back the 7:30 bus. | same meaning |

### Comment 2 (avatar default-female, confidence 0.966, job slrtx_8031a0b8f5d0472dbdd58a4be620ca2b)

Read by IRIS 5: My daughter, Emma, is in the fourth grade. / She's the only deaf student in her school. / Her interpreter has skipped nine days this year, and nobody told us before school started. / I asked the board to hire a second interpreter.

| Script | Label |
|---|---|
| My daughter Emma is in fourth grade. | same meaning |
| She is the only Deaf student in her school. | same meaning |
| Her interpreter was absent 9 days this year. | a detail is wrong |
| Nobody told us before school started. | same meaning |
| I ask the board to hire a second interpreter. | a detail is wrong |

### Comment 3 (avatar v2-subject-1, confidence 0.982, job slrtx_489489cae5b94827b7fae092cc36c2b9)

Read by IRIS 5: I support the new park on Windermere. / The plans don't show any lights on the walking path. / I need light to see people's signing. / Please add lights before the park opens in June. / I also want a bench where people can face each other.

| Script | Label |
|---|---|
| I support the new park on River Road. | a detail is wrong |
| The plan does not show any lights on the walking path. | same meaning |
| I need light to see people sign. | same meaning |
| Please add lights before the park opens in June. | same meaning |
| I also want benches that face each other. | a detail is wrong |

### Comment 4 (avatar v2-subject-2, confidence 0.985, job slrtx_bfec1a2363f34136b6688a49e16e55ba)

Read by IRIS 5: The city sent a notice about water bills that said to call a phone number, but I can't use a voice phone. / I've gone to the office three times. / Please add text or video options by March 1.

| Script | Label |
|---|---|
| The city sent a letter about the water bill. | same meaning |
| The letter said to call a phone number. | same meaning |
| I cannot use a voice phone. | same meaning |
| I went to the office three times. | same meaning |
| Please add a text or video option by March 1. | same meaning |

### Comment 5 (avatar default-female, confidence 0.962, job slrtx_8741740eb7d444598456250204fbc06f)

Read by IRIS 5: I'm a teacher at a school in Turkey. / Our class has 28 students for the computers. / Some are cutting 15 from the library. / I'm against this. / Reading time should never be the first thing to go.

| Script | Label |
|---|---|
| I am a teacher at Lincoln School. | a detail is wrong |
| Our class has 28 students and one computer. | a detail is wrong |
| The budget cuts 15 percent from the library. | a detail is wrong |
| I am against this cut. | same meaning |
| Reading time should never be the first thing to go. | same meaning |

### Comment 6 (avatar v2-subject-1, confidence 0.864, job slrtx_9ed5e934c1914299888ef247066e4b24)

Read by IRIS 5: I went to a general hearing on Tuesday, October 26th. / I requested an interpreter two weeks in advance, and the city said yes, but no interpreter came. / I sat there for two hours and understood nothing. / Please listen again.

| Script | Label |
|---|---|
| The public hearing was on Tuesday, October 6. | a detail is wrong |
| I asked for an interpreter two weeks before. | same meaning |
| The city said yes, but no interpreter came. | same meaning |
| I sat there for two hours and understood nothing. | same meaning |
| Please hold the hearing again. | claim or request changed |

### Comment 7 (avatar v2-subject-2, confidence 0.931, job slrtx_e186063600c7499c891e282949971919)

Read by IRIS 5: The new apartment building has 40 units. / Only two of them are accessible. / That's not enough. / My mother uses a wheelchair and has been waiting since 2023. / I want the owner, Mr. Harris, to build more accessible units.

| Script | Label |
|---|---|
| The new apartment building has 40 units. | same meaning |
| Only two of them are accessible. | same meaning |
| That is not enough. | same meaning |
| My mother uses a wheelchair and has waited since 2023. | same meaning |
| I want the owner, Mr. Harris, to build more. | same meaning |

### Comment 8 (avatar default-female, confidence 0.995, job slrtx_15add0e1870042c997d6ecbf2e3b2a7d)

Read by IRIS 5: The museum has a tour every Saturday, but the tour is never in ASL. / I offered to help train Deaf guides. / The museum did not answer my email asking for an ASL tour once a month, which would be a good start.

| Script | Label |
|---|---|
| The museum has a tour every Saturday. | same meaning |
| The tour is never in ASL. | same meaning |
| I offered to help train a Deaf guide. | same meaning |
| The museum did not answer my email. | same meaning |
| One ASL tour a month would be a good start. | a detail is wrong |

### Comment 9 (avatar v2-subject-1, confidence 0.905, job slrtx_4b4014b40a0a40ba8fda3cd36b4dcb70)

Read by IRIS 5: I run a small bakery on Main Street. / Roadwork starts in May, and my business is going to drop by half. / I don't need the city to stop the work. / I just need a sign saying we're open.

| Script | Label |
|---|---|
| I own a small bakery on Main Street. | same meaning |
| The road work started in May. | a detail is wrong |
| My sales went down by half. | claim or request changed |
| I am not asking the city to stop the work. | same meaning |
| I am asking for a sign that says we are open. | same meaning |

### Comment 10 (avatar v2-subject-2, confidence 0.998, job slrtx_c8253f7695ba4b3ab4fcc7ec468df9ee)

Read by IRIS 5: The city pool closes at 7 p.m. / Many families work until 6 p.m. / We never get to swim during the week. / Please keep it open until 8 p.m. on Monday and Thursday. / My family will pay extra.

| Script | Label |
|---|---|
| The community pool closes at 5 p.m. | a detail is wrong |
| Many families work until six. | same meaning |
| We never get to swim during the week. | same meaning |
| Please keep it open until 8 p.m. on Mondays and Thursdays. | same meaning |
| My family will pay the extra dollar. | a detail is wrong |

### Comment 11 (avatar default-female, confidence 0.973, job slrtx_9e24b46c70f54f51800b3be366c2edca)

Read by IRIS 5: The agency's video has no captions, and there's no ASL version of the form, which is due on January 13th. / I didn't know about it until last Wednesday. / Please, no more feeding Deaf people nonsense.

| Script | Label |
|---|---|
| The agency video has no captions. | same meaning |
| It has no ASL version. | a detail is wrong |
| The form is due on January 15. | a detail is wrong |
| I did not know about it until last Friday. | a detail is wrong |
| Please give Deaf people 30 more days. | claim or request changed |

### Comment 12 (avatar v2-subject-1, confidence 0.927, job slrtx_34e3e77bb8744bbfb69fe237dcf8ff08)

Read by IRIS 5: Dr. Chen spoke in the last meeting. / They said the bridge is safe. / I don't agree. / I walk over the bridge every day, and I've seen a new crack. / Please check the bridge before winter.

| Script | Label |
|---|---|
| Doctor Chen spoke at the last meeting. | same meaning |
| She said the old bridge is safe. | a detail is wrong |
| I do not agree with her. | same meaning |
| I walk across it every day and I see new cracks. | same meaning |
| Please check the bridge before winter. | same meaning |

## Signing only the wrong line again

| Script | Read again | Confidence | Right now? |
|---|---|---|---|
| I have lived on Maple Avenue for twelve years. | I've lived on Maple Street for 12 years. | 0.969 | no |
| Her interpreter was absent 9 days this year. | Her interpreter skipped a French day this year. | 1.000 | no |
| I ask the board to hire a second interpreter. | I need the Board to hire a second interpreter. | 0.999 | yes |
| I support the new park on River Road. | I support a new park on a road trip. | 0.992 | no |
| I also want benches that face each other. | I also want a couch where we can face each other. | 0.983 | no |
| I am a teacher at Lincoln School. | I'm a teacher at a school in Turkey. | 0.913 | no |
| Our class has 28 students and one computer. | Our class has 28 students and one teacher. | 0.998 | no |
| The budget cuts 15 percent from the library. | The budget cut 15 percent from the library. | 0.999 | yes |
| The public hearing was on Tuesday, October 6. | Public hearing on Tuesday, October 6th. | 0.997 | yes |
| Please hold the hearing again. | Please hold on and listen again. | 0.996 | no |
| One ASL tour a month would be a good start. | I think ASL Journey Month will be a good start. | 0.981 | no |
| The road work started in May. | The roadwork starts in May. | 0.964 | no |
| My sales went down by half. | My store went down by one. | 0.997 | no |
| The community pool closes at 5 p.m. | The town pool closes at 5 p.m. | 0.996 | yes |
| My family will pay the extra dollar. | My family will pay extra dollars. | 0.999 | no |
| It has no ASL version. | He has no ASL version. | 0.993 | no |
| The form is due on January 15. | The form is due on January 15. | 0.999 | yes |
| I did not know about it until last Friday. | I didn't know about it until last Friday. | 0.923 | yes |
| Please give Deaf people 30 more days. | Please give Deaf people 30 more days! | 1.000 | yes |
| She said the old bridge is safe. | He said the old bridge was safe. | 0.997 | no |
