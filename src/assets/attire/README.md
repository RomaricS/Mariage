# Attire photos

The outfit cards in the Attire section use these files, in this order:

| File | Card |
|---|---|
| gown.jpg | Gown or formal cocktail dress |
| suit.jpg | Dark suit or tuxedo |
| evening.jpg | Evening gown |
| jumpsuit.jpg | Dressy jumpsuit ([Pexels 27954789](https://www.pexels.com/photo/a-woman-in-a-blue-jumpsuit-with-a-flower-on-her-head-27954789/), free Pexels license) |

gown.jpg, suit.jpg and evening.jpg were provided by Kalah & Jay.

To swap one, replace the file with a portrait photo (at least ~600px wide, under
~200 KB) using the same name, then redeploy. The card crops it to an arch; the
`focus` value next to it in LOOKS (src/pages/Home.tsx) picks which part stays in view.
