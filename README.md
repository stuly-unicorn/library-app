# Library

A small pixel-art library for one iPhone. Every note becomes a book, and the room grows as the shelves fill.

- The garden window opens a cycle calendar on a scroll. It shows estimates as ranges of days, and must not be used for contraception.
- Four smaller places keep favourites, gift ideas and what helps on a hard day: a café corner, a card catalogue, a gift drawer and a reading nook.
- A librarian hands over one old book a day. The animal is drawn in `art/librarian.js`, so it is easy to swap.
- Works offline and installs from Safari: Share, then Add to Home Screen.
- Notes and dates are saved only on the phone. The app never contacts another site.
- Backups are files locked with a passphrase. A forgotten passphrase cannot be recovered.
- All art is drawn by code in `art/`. There are no image files apart from the app icon.

## On a computer

Needs Node 22 or newer. Nothing to install.

| Command | What it does |
| --- | --- |
| `npm start` | Opens the app at http://localhost:4175 |
| `npm test` | Runs the tests |
| `npm run stamp` | Marks a new version. Run it before publishing, or phones keep the old one |
| `npm run icons` | Draws the app icon again |

Every note and date in this repository is invented.
