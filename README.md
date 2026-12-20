# Finnish Grammar A1 to C2

An interactive Finnish grammar web app with topics from A1 to C2. Each topic has a short summary in plain English, key forms and rules, examples with translations, a common trap to watch for, and a quick quiz.

Live app: https://mhozhabr.github.io/finnish-grammar/

## Features

- 65 grammar topics organised by level, A1 to C2, with level filters
- Search across topics, forms and examples
- Ask the notes box that finds the closest matching topics
- Quiz for every topic, plus a random quiz
- Finishing a topic quiz turns the topic green
- Mistakes list: answer a mistake correctly and it leaves the list, miss it again and it comes back
- Progress saved in your browser with localStorage, no account needed
- Black and green theme, works on mobile

## Source

Topic structure and deep-dive links are based on Uusi kielemme at https://uusikielemme.fi/finnish-grammar . The summaries in this app are written in own words and are not copied from the site. Each topic links to the matching page there if you want to read more.

## Tech

Plain HTML, CSS and JavaScript. No build step. Open `index.html` in a browser, or visit the live link above.

- `index.html` page structure
- `style.css` black and green theme
- `app.js` search, quizzes, mistakes and progress
- `data.js` grammar topic content
