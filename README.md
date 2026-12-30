# market-report

ერთი წინადადებიდან მზა ანგარიშამდე: კონკურენტები, ფასები, ჩვენთან შედარება, სამი ნაბიჯი. ფასებსა და პროცენტებს მონაცემებთან ადარებს.

From one sentence to a finished report: competitors, prices, comparison with yours, three steps. Prices and percentages are checked against the data.

## დაყენება / Install

Node.js 22+ და [price-scout](https://github.com/grafsvan/price-scout) გვერდით. / Node.js 22+ and price-scout beside it.

```
git clone https://github.com/grafsvan/market-report ~/.claude/skills/market-report
```

Windows PowerShell: `git clone https://github.com/grafsvan/market-report "$HOME\.claude\skills\market-report"`

მერე Claude Code-ში უბრალოდ დაწერე, რა გინდა. / Then just say what you want in Claude Code.

## გამოყენება ხელით / Use by hand

```
node scripts/market.mjs start my-report --prices examples/snapshots --own examples/own.json
node scripts/market.mjs check my-report
node scripts/market.mjs page my-report
```

შემოწმება / Tests: `node tests/check.mjs`

## საზღვრები / Limits

- ანგარიშის ფორმა ქართულია. / The report form is in Georgian.
- ფასსა და პროცენტს ამოწმებს, რაოდენობებსა და აზრს ვერა: ერთხელ ადამიანმა წაიკითხოს. / It checks prices and percentages, not counts or reasoning: a person should read it once.
- ფოსტას თვითონ არ აგზავნის; მხოლოდ მონახაზს ამზადებს, თუ ფოსტა დაკავშირებულია. / It never sends mail by itself.
- შემოწმებულია მხოლოდ Windows-ზე. / Tested on Windows only.

MIT licence.
