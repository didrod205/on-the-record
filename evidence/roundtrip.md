# Round trip tests, 2026-12-28

An avatar (slg.3.md) signed invented comments. IRIS 5 (iris.5.gaze, the model whose English the app shows) read them back. Two sets, 120 sentences in all.

## Limits, first

- The signers are avatars, not people. A wrong line can come from the avatar's signing or from the reading. This test cannot tell which. Do not read it as IRIS 5's accuracy on people.
- Claude, an AI, compared each sentence with the script and set the labels. No Deaf person took part.
- The sets are small.
- We did not use real signers. The contest rules and the API terms ask for the consent of the people in a video, and public government videos do not come with that consent.

## Did the meaning come through?

| Result | Set 1 | Set 2 | Both |
|---|---|---|---|
| Same meaning | 40 of 60 | 39 of 60 | 79 of 120 |
| A detail is wrong | 17 of 60 | 17 of 60 | 34 of 120 |
| Claim or request changed | 3 of 60 | 4 of 60 | 7 of 120 |

## Which marks help?

First rule: mark lines with numbers, dates, names, or words like "not". Two readings: a second model (iris.5.glance) reads the same video, and the app marks the words where the two differ.

### Set 1. We wrote the two-readings rule while looking at this set, so its numbers here are not a fair test.

| | First rule | Two readings |
|---|---|---|
| Wrong sentences that got a mark | 16 of 20 | 13 of 20 |
| Right sentences that got a mark | 37 of 40 | 16 of 40 |
| All English lines that got a mark | 43 of 50 | 22 of 50 |

### Set 2. New sentences. We fixed the rule before the videos were made and did not change it after. Labels were set before the second reading was seen.

| | First rule | Two readings |
|---|---|---|
| Wrong sentences that got a mark | 13 of 21 | 13 of 21 |
| Right sentences that got a mark | 33 of 39 | 16 of 39 |
| All English lines that got a mark | 40 of 52 | 22 of 52 |

On set 2 both rules marked the same number of wrong sentences, but the two-readings rule put far fewer marks on right ones. So the app now uses two readings. **It still missed 8 of 21 wrong sentences. A line without a mark can be wrong.** That is why every line needs a yes.

We also tried slr.4.md as the second reader on set 2: 17 of 21 wrong and 18 of 39 right sentences marked. We did not switch, because we saw that result only after the test, and the API docs list that model as much slower on long video.

## Signing only the wrong line again (set 1)

7 of 20 came out right. Of the 13 still wrong, 8 had an API confidence of 0.99 or more.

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

## Every sentence, set 1

| No. | Script | English line that carries it (IRIS 5, iris.5.gaze) | Label | First rule | Two readings |
|---|---|---|---|---|---|
| 1.1 | I have lived on Maple Avenue for twelve years. | I've lived on Maple Care for 12 years. | a detail is wrong | marked | no mark |
| 1.2 | The bus to downtown now comes only once an hour. | The bus downtown now comes only once an hour. | same meaning | marked | no mark |
| 1.3 | I do not drive. | I don't drive, so if I miss the bus, I'm late for work. | same meaning | marked | no mark |
| 1.4 | If I miss the bus, I am late for work. | I don't drive, so if I miss the bus, I'm late for work. | same meaning | marked | no mark |
| 1.5 | Please bring back the 7:30 bus. | Please bring back the 7:30 bus. | same meaning | marked | no mark |
| 2.1 | My daughter Emma is in fourth grade. | My daughter, Emma, is in the fourth grade. | same meaning | marked | no mark |
| 2.2 | She is the only Deaf student in her school. | She's the only deaf student in her school. | same meaning | marked | no mark |
| 2.3 | Her interpreter was absent 9 days this year. | Her interpreter has skipped nine days this year, and nobody told us before school started. | a detail is wrong | marked | marked |
| 2.4 | Nobody told us before school started. | Her interpreter has skipped nine days this year, and nobody told us before school started. | same meaning | marked | marked |
| 2.5 | I ask the board to hire a second interpreter. | I asked the board to hire a second interpreter. | a detail is wrong | marked | marked |
| 3.1 | I support the new park on River Road. | I support the new park on Windermere. | a detail is wrong | marked | marked |
| 3.2 | The plan does not show any lights on the walking path. | The plans don't show any lights on the walking path. | same meaning | marked | marked |
| 3.3 | I need light to see people sign. | I need light to see people's signing. | same meaning | no mark | marked |
| 3.4 | Please add lights before the park opens in June. | Please add lights before the park opens in June. | same meaning | marked | no mark |
| 3.5 | I also want benches that face each other. | I also want a bench where people can face each other. | a detail is wrong | no mark | marked |
| 4.1 | The city sent a letter about the water bill. | The city sent a notice about water bills that said to call a phone number, but I can't use a voice phone. | same meaning | marked | marked |
| 4.2 | The letter said to call a phone number. | The city sent a notice about water bills that said to call a phone number, but I can't use a voice phone. | same meaning | marked | marked |
| 4.3 | I cannot use a voice phone. | The city sent a notice about water bills that said to call a phone number, but I can't use a voice phone. | same meaning | marked | marked |
| 4.4 | I went to the office three times. | I've gone to the office three times. | same meaning | marked | no mark |
| 4.5 | Please add a text or video option by March 1. | Please add text or video options by March 1. | same meaning | marked | no mark |
| 5.1 | I am a teacher at Lincoln School. | I'm a teacher at a school in Turkey. | a detail is wrong | marked | no mark |
| 5.2 | Our class has 28 students and one computer. | Our class has 28 students for the computers. | a detail is wrong | marked | no mark |
| 5.3 | The budget cuts 15 percent from the library. | Some are cutting 15 from the library. | a detail is wrong | marked | marked |
| 5.4 | I am against this cut. | I'm against this. | same meaning | marked | no mark |
| 5.5 | Reading time should never be the first thing to go. | Reading time should never be the first thing to go. | same meaning | marked | no mark |
| 6.1 | The public hearing was on Tuesday, October 6. | I went to a general hearing on Tuesday, October 26th. | a detail is wrong | marked | marked |
| 6.2 | I asked for an interpreter two weeks before. | I requested an interpreter two weeks in advance, and the city said yes, but no interpreter came. | same meaning | marked | marked |
| 6.3 | The city said yes, but no interpreter came. | I requested an interpreter two weeks in advance, and the city said yes, but no interpreter came. | same meaning | marked | marked |
| 6.4 | I sat there for two hours and understood nothing. | I sat there for two hours and understood nothing. | same meaning | marked | no mark |
| 6.5 | Please hold the hearing again. | Please listen again. | claim or request changed | no mark | marked |
| 7.1 | The new apartment building has 40 units. | The new apartment building has 40 units. | same meaning | marked | no mark |
| 7.2 | Only two of them are accessible. | Only two of them are accessible. | same meaning | marked | no mark |
| 7.3 | That is not enough. | That's not enough. | same meaning | marked | no mark |
| 7.4 | My mother uses a wheelchair and has waited since 2023. | My mother uses a wheelchair and has been waiting since 2023. | same meaning | marked | no mark |
| 7.5 | I want the owner, Mr. Harris, to build more. | I want the owner, Mr. Harris, to build more accessible units. | same meaning | marked | marked |
| 8.1 | The museum has a tour every Saturday. | The museum has a tour every Saturday, but the tour is never in ASL. | same meaning | marked | marked |
| 8.2 | The tour is never in ASL. | The museum has a tour every Saturday, but the tour is never in ASL. | same meaning | marked | marked |
| 8.3 | I offered to help train a Deaf guide. | I offered to help train Deaf guides. | same meaning | no mark | no mark |
| 8.4 | The museum did not answer my email. | The museum did not answer my email asking for an ASL tour once a month, which would be a good start. | same meaning | marked | marked |
| 8.5 | One ASL tour a month would be a good start. | The museum did not answer my email asking for an ASL tour once a month, which would be a good start. | a detail is wrong | marked | marked |
| 9.1 | I own a small bakery on Main Street. | I run a small bakery on Main Street. | same meaning | marked | marked |
| 9.2 | The road work started in May. | Roadwork starts in May, and my business is going to drop by half. | a detail is wrong | marked | marked |
| 9.3 | My sales went down by half. | Roadwork starts in May, and my business is going to drop by half. | claim or request changed | marked | marked |
| 9.4 | I am not asking the city to stop the work. | I don't need the city to stop the work. | same meaning | marked | no mark |
| 9.5 | I am asking for a sign that says we are open. | I just need a sign saying we're open. | same meaning | no mark | no mark |
| 10.1 | The community pool closes at 5 p.m. | The city pool closes at 7 p.m. | a detail is wrong | marked | no mark |
| 10.2 | Many families work until six. | Many families work until 6 p.m. | same meaning | marked | no mark |
| 10.3 | We never get to swim during the week. | We never get to swim during the week. | same meaning | marked | marked |
| 10.4 | Please keep it open until 8 p.m. on Mondays and Thursdays. | Please keep it open until 8 p.m. on Monday and Thursday. | same meaning | marked | no mark |
| 10.5 | My family will pay the extra dollar. | My family will pay extra. | a detail is wrong | no mark | no mark |
| 11.1 | The agency video has no captions. | The agency's video has no captions, and there's no ASL version of the form, which is due on January 13th. | same meaning | marked | no mark |
| 11.2 | It has no ASL version. | The agency's video has no captions, and there's no ASL version of the form, which is due on January 13th. | a detail is wrong | marked | no mark |
| 11.3 | The form is due on January 15. | The agency's video has no captions, and there's no ASL version of the form, which is due on January 13th. | a detail is wrong | marked | no mark |
| 11.4 | I did not know about it until last Friday. | I didn't know about it until last Wednesday. | a detail is wrong | marked | marked |
| 11.5 | Please give Deaf people 30 more days. | Please, no more feeding Deaf people nonsense. | claim or request changed | marked | marked |
| 12.1 | Doctor Chen spoke at the last meeting. | Dr. Chen spoke in the last meeting. | same meaning | marked | no mark |
| 12.2 | She said the old bridge is safe. | They said the bridge is safe. | a detail is wrong | no mark | marked |
| 12.3 | I do not agree with her. | I don't agree. | same meaning | marked | marked |
| 12.4 | I walk across it every day and I see new cracks. | I walk over the bridge every day, and I've seen a new crack. | same meaning | marked | marked |
| 12.5 | Please check the bridge before winter. | Please check the bridge before winter. | same meaning | marked | no mark |

## Every sentence, set 2

| No. | Script | English line that carries it (IRIS 5, iris.5.gaze) | Label | First rule | Two readings |
|---|---|---|---|---|---|
| 1.1 | I use the library on Oak Street every day. | I use the library on Oak Street every day. | same meaning | marked | no mark |
| 1.2 | The new hours start on Monday, April 5. | The new hours start on Monday, April 5th. | same meaning | marked | no mark |
| 1.3 | The library will close at 4 p.m. | The library will close at 4 p.m. | same meaning | marked | no mark |
| 1.4 | I finish work at five. | I finish work at 5 p.m. | same meaning | marked | no mark |
| 1.5 | Please keep it open until 7 p.m. | Please keep it open until 7 p.m. | same meaning | marked | no mark |
| 2.1 | My son Daniel rides bus number 12. | My son Daniel rode bus number 12, and it was late 15 times last month. | a detail is wrong | marked | marked |
| 2.2 | The bus was late 15 times last month. | My son Daniel rode bus number 12, and it was late 15 times last month. | same meaning | marked | marked |
| 2.3 | The driver does not know any signs. | The driver doesn't know any sign language. | same meaning | marked | marked |
| 2.4 | My son missed his lunch twice. | My son missed his lunch twice. | same meaning | marked | no mark |
| 2.5 | Please train the drivers. | Please train the driver. | a detail is wrong | no mark | no mark |
| 3.1 | The city will cut down 200 trees. | The city will cut down 200 trees. | same meaning | marked | marked |
| 3.2 | I do not support this plan. | I don't support this plan. | same meaning | marked | no mark |
| 3.3 | Nobody asked the people who live here. | No one asked the people who live here. | same meaning | marked | marked |
| 3.4 | The trees keep our street cool. | Trees keep our streets cool. | same meaning | no mark | marked |
| 3.5 | Please plant new trees first. | Please plant new trees first. | same meaning | marked | no mark |
| 4.1 | I have three questions about the budget. | I have three questions about the budget. | same meaning | marked | no mark |
| 4.2 | Why did the cost go up by 30 percent? | Why did the fees go up by 30%? | a detail is wrong | marked | marked |
| 4.3 | Who will pay for it? | Who will pay for the report? | a detail is wrong | no mark | no mark |
| 4.4 | The report does not say. | Don't say anything yet. | claim or request changed | marked | marked |
| 4.5 | I want an answer before the vote on Thursday. | I want to answer before the vote on Thursday. | claim or request changed | marked | marked |
| 5.1 | The senior center has no videophone. | The senior center has no videophone. | same meaning | marked | marked |
| 5.2 | My father is Deaf and he is 82 years old. | My dad is Deaf and 72 years old. | a detail is wrong | marked | no mark |
| 5.3 | He eats lunch there every Wednesday. | He eats lunch there every Wednesday. | same meaning | marked | no mark |
| 5.4 | He cannot call me when he needs a ride. | He can't call me when he needs a ride. | same meaning | marked | no mark |
| 5.5 | One videophone would help many people. | A videophone would help many people. | same meaning | no mark | marked |
| 6.1 | I am a nurse and I work at night. | I'm a nurse, and I work at night. | same meaning | no mark | marked |
| 6.2 | The last train leaves at 11 p.m. | The last train leaves at 11 p.m. | same meaning | marked | no mark |
| 6.3 | I need a train after midnight. | I need a seat after midnight, and that costs me forty dollars. | a detail is wrong | marked | marked |
| 6.4 | A taxi costs me 40 dollars. | I need a seat after midnight, and that costs me forty dollars. | a detail is wrong | marked | marked |
| 6.5 | Please add one late train. | Please add one late seat. | claim or request changed | marked | no mark |
| 7.1 | The school play was last Friday. | The school play was last Wednesday. | a detail is wrong | marked | no mark |
| 7.2 | There was one interpreter for two stages. | There was an interpreter for only one stage, and my daughter Lily was on the other stage. | a detail is wrong | marked | marked |
| 7.3 | My daughter Lily was on the other stage. | There was an interpreter for only one stage, and my daughter Lily was on the other stage. | same meaning | marked | marked |
| 7.4 | I did not understand her lines. | I couldn't understand her lines. | same meaning | marked | no mark |
| 7.5 | Next year, please hire two interpreters. | Next year, please hire two interpreters. | same meaning | marked | no mark |
| 8.1 | The sidewalk on Pine Street is broken. | The sidewalk was broken. | a detail is wrong | no mark | marked |
| 8.2 | My neighbor fell there in December. | My neighbor fell and broke his arm. | a detail is wrong | no mark | marked |
| 8.3 | She broke her arm. | My neighbor fell and broke his arm. | a detail is wrong | no mark | marked |
| 8.4 | I wrote to the city five times. | I wrote to the city five times. | same meaning | marked | no mark |
| 8.5 | No one has fixed it. | No one fixed it. | same meaning | marked | no mark |
| 9.1 | I agree with the new bike lane. | I agree with the new bike lane. | same meaning | no mark | no mark |
| 9.2 | It should be wider. | Large cars drive too fast near the school. | claim or request changed | no mark | no mark |
| 9.3 | Cars drive too fast near the school. | Large cars drive too fast near the school. | a detail is wrong | no mark | no mark |
| 9.4 | Children cross there every morning. | Children are there every morning. | same meaning | no mark | no mark |
| 9.5 | Please lower the speed limit to 20. | Please lower the speed limit to 20. | same meaning | marked | no mark |
| 10.1 | The meeting video is on your website. | The conference video is on your website. | a detail is wrong | no mark | no mark |
| 10.2 | It has captions, but they are wrong. | It has captions, but they incorrectly said taxes are going down, when Tony actually said taxes are going up. | same meaning | marked | marked |
| 10.3 | It says the tax goes down. | It has captions, but they incorrectly said taxes are going down, when Tony actually said taxes are going up. | same meaning | marked | marked |
| 10.4 | The mayor said the tax goes up. | It has captions, but they incorrectly said taxes are going down, when Tony actually said taxes are going up. | a detail is wrong | marked | marked |
| 10.5 | Please correct the captions this week. | Please correct the captions this week. | same meaning | marked | no mark |
| 11.1 | Our farmers market opens in March. | Our farmers market opened in March, and we sell there on weekends. | a detail is wrong | marked | marked |
| 11.2 | I sell honey there on weekends. | Our farmers market opened in March, and we sell there on weekends. | a detail is wrong | marked | marked |
| 11.3 | The new fee is 90 dollars a day. | The new price is $90 a day. | same meaning | marked | marked |
| 11.4 | Last year it was 50. | Last year it was $50 a day. | same meaning | marked | marked |
| 11.5 | Small sellers cannot pay that much. | Small sellers can't afford that. | same meaning | marked | marked |
| 12.1 | I have voted here since 1998. | I've been voting here since 1998. | same meaning | marked | marked |
| 12.2 | This year my polling place moved. | This year, my polling place moved. | same meaning | no mark | no mark |
| 12.3 | I never got a letter about it. | I never received a letter about the change. | same meaning | marked | marked |
| 12.4 | I waited in line for three hours. | I waited in line for three hours. | same meaning | marked | no mark |
| 12.5 | Please send the letters before September. | Please send a letter before September. | same meaning | marked | no mark |

Run it again: `node evidence/compare.mjs`. The readings are in set1.json and set2.json, the labels in labels.json.
