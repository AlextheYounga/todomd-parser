# TODO.md Parser

Minimal TypeScript parser for todo.md files that follow todo.txt-style tasks with Markdown checkboxes and headings.

## Setup

- Install deps: `npm install`
- Run tests: `npm test`

## Usage

```ts
import { parseTodoMarkdown } from './src/parser';

const markdown = `
### Todo
- [ ] (B) Write parser ~1d #feat @me 2024-01-02
- [x] (A) Ship parser 2024-01-05 2024-01-03
`;

const doc = parseTodoMarkdown(markdown);
console.log(doc.sections[0].items[0].text); // "Write parser"
```

See `example/TODO.md` and `test/parser.test.ts` for the expected format and behaviors.
