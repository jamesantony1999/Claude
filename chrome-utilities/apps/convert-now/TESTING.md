# ConvertNow — Testing

## Run tests
```bash
cd apps/convert-now
pnpm test
```

## What's tested (`src/conversions.test.ts`)
- Meters → feet
- Kilometers → miles
- Celsius → Fahrenheit
- Kilograms → pounds
- GB → GiB (digital storage)
- mph → kph
- Invalid unit IDs return NaN

## Manual testing checklist
- [ ] All 13 category buttons render and are selectable
- [ ] Live update fires on every keystroke
- [ ] Swap button reverses from/to and recalculates
- [ ] Precision slider (0–8) changes displayed decimal places
- [ ] Copy button copies result text to clipboard
- [ ] History tab shows recent conversions
- [ ] Preferences persist across popup close/reopen
