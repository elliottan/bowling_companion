# Social style

How a Headpin post looks and sounds: reels, Shorts, TikToks, carousels, covers,
Stories, captions. The app itself follows [DESIGN-LANGUAGE.md](./DESIGN-LANGUAGE.md),
and this file only adds to it. Where the two differ for a post, this file wins.

Read it before you write a script, draw a slide, or render a video. The
renderers live in `scripts/ad-content/`.

Each rule carries a mark for how well it is supported, checked December 2026:

- **[platform]** Instagram, TikTok, YouTube or Meta says so.
- **[data]** a large study or a published standard.
- **[opinion]** design or writing judgment.
- **[Elliot]** decided by the owner. It stays, whatever the research says.
  Changing one needs their own word.

## 1. The rules that matter most

1. Open on something the bowler already feels.
2. Answer the hook before the app shows up.
3. Every slide shows a lane, pins, a ball, a scorecard or an app screen. None is
   only words. [Elliot]
4. The thing you are talking about is the biggest thing on the picture.
5. One idea per slide, and the headline is a whole phrase. [Elliot]
6. Give the number and the move: "Aim for at least 80%." "If you miss high,
   move left."
7. Words stay out of the areas the apps cover (section 4).
8. Neighbors on the grid never share a screen or a layout.
9. The caption adds something the slides do not say.
10. No bowling fact without a source: `src/lib/guides.ts`, a rule book, the PBA.

## 2. Type and color

| Use | Instagram slide, 1080 x 1350 | TikTok slide and video, 1080 x 1920 |
|---|---|---|
| Headline | Inter ExtraBold, 90 to 100 px, line height 1.04 | Inter ExtraBold, 96 to 104 px, line height 1.04 |
| Supporting line | Inter Medium, 40 px, 1.35 | Inter Medium, 44 px, 1.35 |
| Labels in a drawing | 32 px or more | 34 px or more |
| Name beside the icon | Inter ExtraBold, 48 px | Inter ExtraBold, 48 px |

- One headline style for slides and videos: left-aligned on slides, letter
  spacing `-0.02em`. The reel's `-0.035em` closes the gaps between words.
  [opinion]
- Three lines at most on a slide, two in a video. Cut words before size.
- Break lines by meaning, and never leave one word alone on the last line.
- Sentence case. Do not condense the font: narrow letters read about 11% slower.
  [data] [NN/g](https://www.nngroup.com/articles/glanceable-fonts/)
- Curly quotes and apostrophes, `×`, `½`, `°`. No semicolons on screen.
- Ground `#17423b` to `#0b1221`, headlines `#f4efe6`, supporting lines
  `#d9d3c8`, teal `#5ed6c1` for a line, a made spare or the button.
- Gold is `#ffd166` to `#ff9f1c`, on one phrase of four words or fewer. [Elliot]
  The same bright gold in videos as on slides.
- Gradient text needs room below it, or `g`, `y` and `p` lose their tails: give
  the span `padding-bottom: .15em` and an equal negative margin.
- Contrast is 4.5 at least, 3 for large text. [data]
  [WCAG 1.4.3](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum)
  Every pair above passes.
- Color is never the only sign. Fill standing pins, outline the rest, label the
  line.

## 3. Slides

- Side margins are 96 px, and headline, picture and logo share that left edge.
- Every headline in a set starts at the same height: 96 px on Instagram, about
  130 px on TikTok.
- The picture takes at least half the slide. 40 to 56 px between headline and
  picture, 48 px between picture and logo.
- Five layouts, three or more of them in one post: **cover** (hook, picture, big
  logo), **lesson** (one line, one large drawing), **number** (200 px or more,
  with its target), **app screen** (a whole card, ended between rows), **end** (a
  real screen, "Get the app", big logo).
- The icon and name sit at the bottom of every slide, large on the first and
  last. No slide numbers. [Elliot]
- No small label above a headline, the same rule as the landing page.
- Five to seven slides. All slides in a set share one size, and TikTok gets its
  own 1080 x 1920 set. Change a word on one set and render both.
- Carousels carry the best lessons. Accounts of 1,000 to 5,000 followers
  averaged 993 views on a carousel, 580 on a Reel, 417 on an image. [data]
  [Socialinsider](https://www.socialinsider.io/instagram-benchmarks)

## 4. Areas the apps cover

Pixels to keep clear of words on 1080 x 1920:

| App | Top | Bottom | Left | Right | Support |
|---|---|---|---|---|---|
| Instagram Reels | 269 | 672 | 65 | 65 | [platform] [Meta](https://www.facebook.com/business/ads-guide/update/video/instagram-reels) |
| YouTube Shorts | 288 | 672 | 48 | 192 | a third party's reading, [Strike Social](https://strikesocial.com/blog/maximize-ad-visibility-and-cut-through-the-noise-with-safe-zone-guides) |
| TikTok, four caption lines | 269 | 864 | 119 | 238 | the same |
| **Headpin, all three** | **290** | **680** | **120** | **192** | |

- The profile grid crops a cover to 3:4, so a title sits between 240 and
  1680 px. [Hopper HQ](https://www.hopperhq.com/blog/instagram-reel-size/)
- The logo stays low [Elliot], with its bottom edge no lower than 1690 px on a
  TikTok slide.
- Stories: no words in the top 270 px or bottom 380 px, and room for the link
  sticker. Never draw a fake button. [opinion]

## 5. Video

- The hook and a moving or striking picture share the first frame. [platform]
  [TikTok](https://ads.tiktok.com/help/article/creative-best-practices)
- The icon and name sit low on the first frame. [Elliot]
- Something changes every 2 to 3 seconds. [opinion]
- Text stays up a third of a second per word, 1.2 seconds at least. [data]
- Show the whole phone, edge to edge. No small cards floating on black. [Elliot]
- Make each point once. Do not show the same move in score entry and then again on
  the lane: that is what "too overlappy" meant. [Elliot]
- The words sit above the phone and stay off it. Labels never touch a line, a pin
  or each other. [opinion]
- Start from a number that makes the change obvious, like a breakpoint on board
  8, and leave the old line dashed beside the new one. [Elliot]
- Show the finger on the button before the screen changes. [Elliot]
- On stats, make something happen, like scores filling in or a chart climbing,
  and end on one big number. A still page of graphs is not enough. The old stats
  screens felt wrong because they were cut out of the phone. [Elliot]
- The shot tracer is "coming to the Headpin app" in every post, and no screen
  shows its link. [Elliot]
- When one number matters, lift its card out of the phone until the number is
  120 px tall or more. Do not dim the rest of the screen to black.
- 8 to 15 seconds, the answer on screen for 2 seconds or more, the end card for
  1.5 to 2.
- Full 1080 x 1920, no borders, no other app's watermark, never muted.
  Instagram shows Reels with those faults less. [platform]
  [Instagram](https://about.instagram.com/blog/announcements/instagram-ranking-explained)
- The voice quotes only numbers that are on screen, and ends "Headpin. Get the
  app." [Elliot]
- AI video never shows a bowler throwing. [Elliot]
- No "AI voice" line on the video itself: "not for now", December 24. [Elliot]
- The AI label is on for every post with an AI voice. Instagram requires it
  [platform] ([help page](https://help.instagram.com/761121959519495)), and since
  December 2, 2026 it does not recommend realistic AI posts without one
  ([TechCrunch](https://techcrunch.com/2026/12/02/instagram-cracks-down-on-undisclosed-realistic-ai-generated-content/)).

## 6. App screens

- A real, current screen with the sample bowler: about 180 average, 40% strikes,
  75% of makeable spares, 70% on the 10 pin. [Elliot]
- Hide the backup warning and "Unnamed session". The clock reads 9:41, and
  signal and battery show in full.
- Crop between rows, never through a card, a ball, a button, a name or a number.
  Round the corners once, with nothing square behind them.
- Samples are large enough to mean something: 30 first balls or more per ball
  before you compare balls.
- Scores add up, and a drawn line agrees with the lesson beside it. On a 48-foot
  pattern the rule of 31 puts the breakpoint near board 17.

## 7. Voice

A good teammate who knows the lane. All of these are [Elliot]:

- Talk to "you". Never "I" or "we".
- Simple words, contractions, sentence case, US English.
- Whole phrases on screen. No clipped labels, no two-word sentences.
- Say what to try: "If X, try Y." Give a number to aim for.
- No slogans, no "X, not Y", no exclamation marks, no em dashes.
- No asks to save, follow, comment, share or swipe. "Send it to your team" is an
  ask. "Get the app" is the only one.
- Never mention Pro, a price, or what is free and what is not. "Free" only when
  it is true ([PRO-LAUNCH.md](./PRO-LAUNCH.md)).
- No claim without a source.

Words: *store* a line, *target* for where you aim, *spare %* rather than
conversion. "Hooks early" and "goes longer" beat "reads sooner" and "saves
energy". Explain a term the first time it appears. Posts may say "league night"
and "house", because bowlers do. App text keeps *session* and *alley*.
[opinion]

## 8. Hooks, captions, hashtags

- Rotate the shape: a problem, a number, a mistake, a how-to, a comparison,
  something a bowler says, a result. A question for one post in three at most.
  [opinion]
- Promise only what the post delivers. The key word comes early.
  [NN/g](https://www.nngroup.com/articles/headings-pickup-lines/)
- Caption, three short parts on their own lines: the topic in words people
  search for, one thing the slides do not say, the ending. Two lines show before
  "more". [platform]
  ([Social Media Today](https://socialmediatoday.com/news/instagram-stresses-the-importance-of-captions/828554/))
- Endings: Instagram "Get the app, link in bio.", TikTok "Get the app at
  headpin.app.", YouTube "Get the app: https://headpin.app". [Elliot]
- Three to five hashtags, all on topic. Instagram allows five. [platform]
  ([Social Media Today](https://www.socialmediatoday.com/news/instagram-implements-new-limits-on-hashtag-use/808309/))
  They label a post and do not add reach.

## 9. What reads as AI-made

One of these proves nothing. Several on every post do. [opinion]
([60 signs](https://supercharge.design/blog/60-signs-of-ai-slop-in-ui-design),
[925 Studios](https://www.925studios.co/blog/ai-slop-design-tells),
[Beutler Ink](https://www.beutlerink.com/blog/how-to-spot-ai-writing))

- A small capital label over every headline, and numbered slides.
- The same layout on every slide, and every post opening the same way.
- Words on a glowing dark gradient with no picture.
- Gradient words everywhere. Gold is the brand, so it goes on one phrase.
- Two-word sentences, lists of three by habit, "not X, but Y", semicolons,
  straight quotes.
- Explaining what a drawing could show.
- A number nobody can trace.

## 10. Before it goes out

- [ ] The first frame names a real problem or result, and the post answers it.
- [ ] Every slide has a picture, and its subject is big.
- [ ] Readable on a phone at arm's length.
- [ ] No words under the apps' buttons or caption.
- [ ] No cut letters, buttons, names or corners, and no lone last word.
- [ ] The cover differs from the six before it.
- [ ] Every fact is checked, and every score adds up.
- [ ] Voice, screen, caption and the TikTok set say the same thing.
- [ ] It never mentions Pro or calls a Pro feature free.
- [ ] Three to five hashtags, alt text on every slide, the AI label on.

## 11. How the owner's notes become rules

- When the reason for a note is not clear, ask, and write the answer beside the
  rule. Never write a guess as the owner's reason. [Elliot]
- Open questions go on the review board with answers to tap, not in the chat.
  [Elliot]
