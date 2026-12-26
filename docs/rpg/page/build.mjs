// Builds docs/rpg/definition.html from definition.md, so the page never drifts from its text: `node docs/rpg/page/build.mjs`.
// A `<!-- figure: name -->` line in the Markdown becomes the drawing of that name in figures.js. No dependencies.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { render } from '../../../scripts/docs-pages.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const read = name => readFileSync(join(HERE, name), 'utf8')
const figure = name => `<figure data-figure="${name}"></figure>`

/** The page, from the Markdown as it is now. */
export function build() {
  const markdown = read('../definition.md').replace(/^# .*\n/, '').replace(/<!-- figure: (\w+) -->/g, 'FIGURE$1')
  const { html, headings } = render(markdown, 'rpg/definition.md')
  // The other specs' pages are in docs/pages.
  const body = html
    .replace(/href="([\w-]+\.html(?:#[\w-]+)?)"/g, 'href="../pages/$1"')
    .replace('<p>FIGUREbattle</p>', '')
    .replace(/<p>FIGURE(\w+)<\/p>/g, (_, name) => figure(name))
    // On a phone each table row stacks, with its column's name beside each cell.
    .replace(/<table>([\s\S]*?)<\/table>/g, (table, inner) => {
      const labels = [...inner.matchAll(/<th>([\s\S]*?)<\/th>/g)].map(match => match[1].replace(/<[^>]+>/g, '').replace(/"/g, '&quot;'))
      const rows = inner.replace(/<tr>((?:<td>[\s\S]*?<\/td>)+)<\/tr>/g, (_, cells) => {
        let column = 0
        return `<tr>${cells.replace(/<td>/g, () => `<td data-l="${labels[column++] ?? ''}">`)}</tr>`
      })
      return `<table${labels.every(label => !label) ? ' class="bare"' : ''}>${rows}</table>`
    })
  const [status, ...rest] = body.split('</blockquote>')
  const links = headings.filter(heading => heading.level === 2).map(heading => `<a href="#${heading.id}">${heading.text}</a>`).join('')

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>The Hollow, defined</title>
<meta name="claude:search" content="The design definition of the Hollow, the turn-based night half of a city game. Read how a night, a fight, a boss and a Heroine work, step through one round on a phone-sized battle screen, raise and lower the lantern on a grey street, and build a Heroine from five choices. Stained glass colours on fog grey. Also: game design document, RPG battle system.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,700;1,800&family=Barlow:wght@400;600;700&display=swap">
<style>
${read('page.css')}</style></head><body>
<header><div class="hero"><h1>The Hollow</h1><p>By day you run the city. By night you carry the lantern into its grey mirror. Step through one round.</p></div>${figure('battle')}</header>
<nav class="scroll">${links}</nav>
<main>${status}</blockquote>${rest.join('</blockquote>')}
<p class="made">Made from docs/rpg/definition.md by docs/rpg/page/build.mjs. Edit the Markdown, then run it again.</p></main>
<script>
${read('figures.js')}</script></body></html>
`
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(join(HERE, '../definition.html'), build())
  console.log('wrote docs/rpg/definition.html')
}
