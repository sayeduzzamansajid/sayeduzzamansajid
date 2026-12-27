import { mkdir, writeFile } from 'node:fs/promises';

const username = 'sayeduzzamansajid';
const today = new Date();
const response = await fetch(`https://github.com/users/${username}/contributions?to=${today.toISOString().slice(0, 10)}`, {
  headers: { 'User-Agent': 'BookShelf-profile-graph' },
});
if (!response.ok) throw new Error(`GitHub contributions returned ${response.status}`);
const html = await response.text();
const counts = new Map();
for (const match of html.matchAll(/<td[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*><\/td>\s*<tool-tip[^>]*>([^<]*)<\/tool-tip>/g)) {
  counts.set(match[1], Number(match[2].match(/^(\d+) contributions?/)?.[1] || 0));
}
if (counts.size < 28) throw new Error(`Only parsed ${counts.size} contribution days`);

const days = Array.from({ length: 31 }, (_, index) => {
  const date = new Date(today);
  date.setUTCDate(date.getUTCDate() - 30 + index);
  return date.toISOString().slice(0, 10);
});
const values = days.map(date => counts.get(date) ?? 0);
const width = 800, height = 300, left = 55, right = 22, top = 45, bottom = 45;
const maximum = Math.max(5, Math.ceil(Math.max(...values) / 5) * 5);
const x = index => left + index * (width - left - right) / 30;
const y = value => height - bottom - value * (height - top - bottom) / maximum;
const points = values.map((value, index) => `${x(index).toFixed(1)},${y(value).toFixed(1)}`).join(' ');
const grid = Array.from({ length: 6 }, (_, index) => {
  const value = maximum * index / 5;
  return `<line x1="${left}" y1="${y(value)}" x2="${width - right}" y2="${y(value)}" stroke="#30363d" stroke-dasharray="2 3"/><text x="${left - 9}" y="${y(value) + 4}" text-anchor="end" fill="#8b949e" font-size="11">${Math.round(value)}</text>`;
}).join('');
const labels = days.map((date, index) => index % 3 === 0 || index === 30 ? `<text x="${x(index)}" y="${height - 17}" text-anchor="middle" fill="#8b949e" font-size="10">${date.slice(5)}</text>` : '').join('');
const dots = values.map((value, index) => `<circle cx="${x(index)}" cy="${y(value)}" r="3" fill="#d8b4fe"><title>${days[index]}: ${value} contributions</title></circle>`).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="GitHub contributions over the past 31 days">
<rect width="100%" height="100%" rx="12" fill="#0d1117"/>
<text x="${width / 2}" y="25" text-anchor="middle" fill="#d8b4fe" font-family="Arial,sans-serif" font-size="15" font-weight="bold">GitHub Contribution Activity</text>
<g font-family="Arial,sans-serif">${grid}${labels}<text transform="translate(18 ${height / 2}) rotate(-90)" text-anchor="middle" fill="#a371f7" font-size="11">Contributions</text><polyline fill="none" stroke="#a371f7" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${points}"/>${dots}</g></svg>`;
await mkdir('assets', { recursive: true });
await writeFile('assets/contribution-activity.svg', svg);
console.log(`Updated graph from ${days[0]} to ${days.at(-1)}`);
