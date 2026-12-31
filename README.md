# APlan Duigao

English | [繁體中文說明](README.zh-TW.md)

Put your draft next to the AI's draft, point at what feels wrong, and the AI fixes it. What you say is kept as cards, so next time it starts from your taste.

![Your draft on the left, the AI's on the right, with the differences underlined](docs/draft.en.jpg)

"Something feels off, but I can't say what" is the hardest thing to teach an AI. Duigao (對稿, "comparing drafts") has the AI guess how you would change its draft, then shows that guess next to what you really changed. You see the gap at a glance, explain a little at a time, and the AI gets to know you.

## What it does

- **Compare drafts**: paragraph by paragraph, with the differing words underlined. Compare with the AI's guess or with your own last version.
- **Compare pictures**: carousels and storyboards, one slide at a time. Click the spot that bothers you and type.
- **Keep every version**: see which comment led to which version, and go back whenever you like.
- **Look like you**: choose a brand and a style. If you don't have one, start from a ready-made style, let the AI read your past work, or build one from scratch.
- **Guess why**: after each change the AI guesses your reason. You say "Right" or "Not quite". Only what you confirm can be saved to your taste cards.

![Click a spot on the picture and say what's wrong](docs/image.en.jpg)

## What you need

- [Node.js](https://nodejs.org/), the LTS version. The tool itself needs nothing else installed.
- An AI that can read and write files and run commands on your computer, such as [Claude Code](https://claude.com/claude-code). The AI does the rewriting. Duigao shows you the work and passes on what you say.

We've used it on Windows 11 with Node.js 24 and Claude Code. Mac, Linux and other AI tools are untested. If you run into trouble, please open an issue.

## Getting started

1. Click the green **Code** button at the top of this page, choose **Download ZIP**, and extract it.
2. In the extracted folder, double-click **`open-duigao.cmd`** (Windows).
3. Your browser opens `http://localhost:4816/` with a sample to explore.

Keep the black window open while you use it. Closing it stops Duigao. Windows may show a security warning because the file came from the internet. You can open the file in Notepad first and run it once you're comfortable with what it does.

On Mac or Linux, open a terminal in the folder and run `node tool/start.mjs` (untested).

That's enough to look around. To have the AI actually change things, open the same folder in Claude Code and say:

> Open Duigao

![The English sample, My first jam](docs/examples.en.jpg)

The page follows your browser's language, and the button at the top right switches between English and Chinese. There is one sample in English, "My first jam". The other five are in Chinese and show more features: pointing at pictures, choosing one of three covers, reordering slides, and a video storyboard. All the people and stories are made up, and the pictures were drawn with code.

## Using it for your own work

Tell the AI what you want to write, or paste in a draft you already have:

> I want to write a post about learning to swim. Start a new piece in Duigao

It writes a first draft, then quietly guesses how you'll change it. On the page:

1. Click a paragraph, or just type, and say what's wrong. Plain words are fine: "this sounds like a lecture" is enough.
2. When it's done, read the reason it guessed on the right and choose "Right" or "Not quite".
3. If you want it that way from now on, choose "Save to taste cards".

Before the next piece, the AI reads your taste cards first.

## Making it yours

Open "Brand, style, taste cards" at the top right, then "Make a new brand". There are three ways to begin:

| What you have | Choose |
|---|---|
| Nothing yet, and you want to start quickly | **Start from a style**: paper cut, isometric, Bauhaus, watercolor or pixel art |
| A website, a page, a logo or past work | **Read my own material**: the AI turns it into your brand rules |
| You want something new | **Start from scratch**: the AI asks a few questions and makes three samples to choose from |

![Styles side by side, with how each one is drawn](docs/style.en.jpg)

The AI shows you the result first, and it only counts once you say yes. You can change brand or style for each piece.

The pictures are made by whichever AI you use. A style card only tells it how to draw, so results vary and may not match the samples.

## Where your things live

Everything is in this folder, in plain files. The tool and its folder names are written in Chinese:

| Folder | What's inside |
|---|---|
| `作品/` | Your pieces: drafts, pictures and every version |
| `訓練卡/` | Taste cards made from what you've said |
| `品牌/` | Brands: who you are, your colors, your voice |
| `風格/` | Styles: how pictures look. Five are included, and you can add your own |
| `示範/` | Samples. Delete them when you're done |

- The page only opens on your own computer, and Duigao itself doesn't send anything out.
- The AI you use does the rewriting, so your drafts are handled under that AI's terms.
- Your own pieces, taste cards, brands and styles are left out of git by default, so pushing to GitHub won't publish them by accident.

## Changing how the tool looks

The colors and feel of the page are all in `tool/look/skin.css`. Tell your AI what you'd like and ask it to change that file.

## Adding a language

The words on the page are in `tool/lang/`, one file per language. To add one, copy `en.js`, translate it, and ask your AI to add it to the language button in `tool/page.html`.

## License

[Apache License 2.0](LICENSE). Free to use, change and share, including for commercial work. Please keep the copyright notice and say which files you changed. The license doesn't cover the names "APlan" and "A計畫", so please give your own version a different name.

## Who made this

APlan (A計畫 in Chinese), a Taiwanese community for people building their own automation with AI. A Plan: Learn As you Navigate. [YouTube](https://www.youtube.com/@aplanai) | [Facebook](https://www.facebook.com/aplanai)
