export type Category =
  | 'length'
  | 'weight'
  | 'temperature'
  | 'area'
  | 'volume'
  | 'speed'
  | 'time'
  | 'digital'
  | 'pressure'
  | 'energy'
  | 'power'
  | 'frequency'
  | 'angle'

export interface Unit {
  id: string
  label: string
  symbol: string
  toBase: (v: number) => number
  fromBase: (v: number) => number
}

export interface CategoryDef {
  id: Category
  label: string
  icon: string
  units: Unit[]
}

function linear(factor: number): { toBase: (v: number) => number; fromBase: (v: number) => number } {
  return {
    toBase: (v) => v * factor,
    fromBase: (v) => v / factor,
  }
}

export const CATEGORIES: CategoryDef[] = [
  {
    id: 'length',
    label: 'Length',
    icon: '📏',
    units: [
      { id: 'mm', label: 'Millimeter', symbol: 'mm', ...linear(0.001) },
      { id: 'cm', label: 'Centimeter', symbol: 'cm', ...linear(0.01) },
      { id: 'm', label: 'Meter', symbol: 'm', ...linear(1) },
      { id: 'km', label: 'Kilometer', symbol: 'km', ...linear(1000) },
      { id: 'in', label: 'Inch', symbol: 'in', ...linear(0.0254) },
      { id: 'ft', label: 'Foot', symbol: 'ft', ...linear(0.3048) },
      { id: 'yd', label: 'Yard', symbol: 'yd', ...linear(0.9144) },
      { id: 'mi', label: 'Mile', symbol: 'mi', ...linear(1609.344) },
    ],
  },
  {
    id: 'weight',
    label: 'Weight',
    icon: '⚖️',
    units: [
      { id: 'mg', label: 'Milligram', symbol: 'mg', ...linear(0.000001) },
      { id: 'g', label: 'Gram', symbol: 'g', ...linear(0.001) },
      { id: 'kg', label: 'Kilogram', symbol: 'kg', ...linear(1) },
      { id: 't', label: 'Metric ton', symbol: 't', ...linear(1000) },
      { id: 'oz', label: 'Ounce', symbol: 'oz', ...linear(0.028349523125) },
      { id: 'lb', label: 'Pound', symbol: 'lb', ...linear(0.45359237) },
      { id: 'st', label: 'Stone', symbol: 'st', ...linear(6.35029318) },
    ],
  },
  {
    id: 'temperature',
    label: 'Temperature',
    icon: '🌡️',
    units: [
      {
        id: 'c',
        label: 'Celsius',
        symbol: '°C',
        toBase: (v) => v + 273.15,
        fromBase: (v) => v - 273.15,
      },
      {
        id: 'f',
        label: 'Fahrenheit',
        symbol: '°F',
        toBase: (v) => (v - 32) * (5 / 9) + 273.15,
        fromBase: (v) => (v - 273.15) * (9 / 5) + 32,
      },
      {
        id: 'k',
        label: 'Kelvin',
        symbol: 'K',
        toBase: (v) => v,
        fromBase: (v) => v,
      },
    ],
  },
  {
    id: 'area',
    label: 'Area',
    icon: '🏗️',
    units: [
      { id: 'm2', label: 'Square meter', symbol: 'm²', ...linear(1) },
      { id: 'km2', label: 'Square kilometer', symbol: 'km²', ...linear(1_000_000) },
      { id: 'ft2', label: 'Square foot', symbol: 'ft²', ...linear(0.09290304) },
      { id: 'acre', label: 'Acre', symbol: 'ac', ...linear(4046.8564224) },
      { id: 'ha', label: 'Hectare', symbol: 'ha', ...linear(10_000) },
    ],
  },
  {
    id: 'volume',
    label: 'Volume',
    icon: '🧪',
    units: [
      { id: 'ml', label: 'Milliliter', symbol: 'ml', ...linear(0.000001) },
      { id: 'l', label: 'Liter', symbol: 'L', ...linear(0.001) },
      { id: 'm3', label: 'Cubic meter', symbol: 'm³', ...linear(1) },
      { id: 'gal', label: 'US Gallon', symbol: 'gal', ...linear(0.003785411784) },
      { id: 'cup', label: 'US Cup', symbol: 'cup', ...linear(0.0002365882365) },
    ],
  },
  {
    id: 'speed',
    label: 'Speed',
    icon: '🏎️',
    units: [
      { id: 'mps', label: 'Meters/second', symbol: 'm/s', ...linear(1) },
      { id: 'kph', label: 'Km/hour', symbol: 'km/h', ...linear(1 / 3.6) },
      { id: 'mph', label: 'Miles/hour', symbol: 'mph', ...linear(0.44704) },
      { id: 'kn', label: 'Knots', symbol: 'kn', ...linear(0.514444) },
    ],
  },
  {
    id: 'time',
    label: 'Time',
    icon: '⏱️',
    units: [
      { id: 's', label: 'Second', symbol: 's', ...linear(1) },
      { id: 'min', label: 'Minute', symbol: 'min', ...linear(60) },
      { id: 'h', label: 'Hour', symbol: 'h', ...linear(3600) },
      { id: 'd', label: 'Day', symbol: 'd', ...linear(86400) },
      { id: 'wk', label: 'Week', symbol: 'wk', ...linear(604800) },
    ],
  },
  {
    id: 'digital',
    label: 'Digital',
    icon: '💾',
    units: [
      { id: 'bit', label: 'Bit', symbol: 'bit', ...linear(1) },
      { id: 'byte', label: 'Byte', symbol: 'B', ...linear(8) },
      { id: 'kb', label: 'Kilobyte (KB)', symbol: 'KB', ...linear(8_000) },
      { id: 'mb', label: 'Megabyte (MB)', symbol: 'MB', ...linear(8_000_000) },
      { id: 'gb', label: 'Gigabyte (GB)', symbol: 'GB', ...linear(8_000_000_000) },
      { id: 'tb', label: 'Terabyte (TB)', symbol: 'TB', ...linear(8_000_000_000_000) },
      { id: 'kib', label: 'Kibibyte (KiB)', symbol: 'KiB', ...linear(8 * 1024) },
      { id: 'mib', label: 'Mebibyte (MiB)', symbol: 'MiB', ...linear(8 * 1024 * 1024) },
      { id: 'gib', label: 'Gibibyte (GiB)', symbol: 'GiB', ...linear(8 * 1024 * 1024 * 1024) },
      { id: 'tib', label: 'Tebibyte (TiB)', symbol: 'TiB', ...linear(8 * 1024 ** 4) },
    ],
  },
  {
    id: 'pressure',
    label: 'Pressure',
    icon: '🎯',
    units: [
      { id: 'pa', label: 'Pascal', symbol: 'Pa', ...linear(1) },
      { id: 'kpa', label: 'Kilopascal', symbol: 'kPa', ...linear(1000) },
      { id: 'bar', label: 'Bar', symbol: 'bar', ...linear(100_000) },
      { id: 'psi', label: 'PSI', symbol: 'psi', ...linear(6894.757) },
      { id: 'atm', label: 'Atmosphere', symbol: 'atm', ...linear(101_325) },
    ],
  },
  {
    id: 'energy',
    label: 'Energy',
    icon: '⚡',
    units: [
      { id: 'j', label: 'Joule', symbol: 'J', ...linear(1) },
      { id: 'kj', label: 'Kilojoule', symbol: 'kJ', ...linear(1000) },
      { id: 'cal', label: 'Calorie', symbol: 'cal', ...linear(4.184) },
      { id: 'kcal', label: 'Kilocalorie', symbol: 'kcal', ...linear(4184) },
      { id: 'wh', label: 'Watt-hour', symbol: 'Wh', ...linear(3600) },
      { id: 'kwh', label: 'Kilowatt-hour', symbol: 'kWh', ...linear(3_600_000) },
    ],
  },
  {
    id: 'power',
    label: 'Power',
    icon: '💡',
    units: [
      { id: 'w', label: 'Watt', symbol: 'W', ...linear(1) },
      { id: 'kw', label: 'Kilowatt', symbol: 'kW', ...linear(1000) },
      { id: 'mw', label: 'Megawatt', symbol: 'MW', ...linear(1_000_000) },
      { id: 'hp', label: 'Horsepower', symbol: 'hp', ...linear(745.69987158227022) },
    ],
  },
  {
    id: 'frequency',
    label: 'Frequency',
    icon: '〰️',
    units: [
      { id: 'hz', label: 'Hertz', symbol: 'Hz', ...linear(1) },
      { id: 'khz', label: 'Kilohertz', symbol: 'kHz', ...linear(1000) },
      { id: 'mhz', label: 'Megahertz', symbol: 'MHz', ...linear(1_000_000) },
      { id: 'ghz', label: 'Gigahertz', symbol: 'GHz', ...linear(1_000_000_000) },
    ],
  },
  {
    id: 'angle',
    label: 'Angle',
    icon: '📐',
    units: [
      { id: 'deg', label: 'Degree', symbol: '°', ...linear(Math.PI / 180) },
      { id: 'rad', label: 'Radian', symbol: 'rad', ...linear(1) },
      { id: 'grad', label: 'Gradian', symbol: 'grad', ...linear(Math.PI / 200) },
      { id: 'turn', label: 'Turn', symbol: 'turn', ...linear(2 * Math.PI) },
    ],
  },
]

export function convert(value: number, fromUnitId: string, toUnitId: string, categoryId: Category): number {
  const category = CATEGORIES.find((c) => c.id === categoryId)
  if (!category) return NaN
  const fromUnit = category.units.find((u) => u.id === fromUnitId)
  const toUnit = category.units.find((u) => u.id === toUnitId)
  if (!fromUnit || !toUnit) return NaN
  const base = fromUnit.toBase(value)
  return toUnit.fromBase(base)
}

export function getCategory(id: Category): CategoryDef | undefined {
  return CATEGORIES.find((c) => c.id === id)
}
