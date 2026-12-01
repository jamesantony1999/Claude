export interface CityTz { city: string; country: string; timezone: string }

export const POPULAR_CITIES: CityTz[] = [
  { city: 'New York', country: 'US', timezone: 'America/New_York' },
  { city: 'Los Angeles', country: 'US', timezone: 'America/Los_Angeles' },
  { city: 'Chicago', country: 'US', timezone: 'America/Chicago' },
  { city: 'Denver', country: 'US', timezone: 'America/Denver' },
  { city: 'Phoenix', country: 'US', timezone: 'America/Phoenix' },
  { city: 'Honolulu', country: 'US', timezone: 'Pacific/Honolulu' },
  { city: 'Anchorage', country: 'US', timezone: 'America/Anchorage' },
  { city: 'Toronto', country: 'CA', timezone: 'America/Toronto' },
  { city: 'Vancouver', country: 'CA', timezone: 'America/Vancouver' },
  { city: 'São Paulo', country: 'BR', timezone: 'America/Sao_Paulo' },
  { city: 'Mexico City', country: 'MX', timezone: 'America/Mexico_City' },
  { city: 'Buenos Aires', country: 'AR', timezone: 'America/Argentina/Buenos_Aires' },
  { city: 'London', country: 'GB', timezone: 'Europe/London' },
  { city: 'Paris', country: 'FR', timezone: 'Europe/Paris' },
  { city: 'Berlin', country: 'DE', timezone: 'Europe/Berlin' },
  { city: 'Madrid', country: 'ES', timezone: 'Europe/Madrid' },
  { city: 'Rome', country: 'IT', timezone: 'Europe/Rome' },
  { city: 'Amsterdam', country: 'NL', timezone: 'Europe/Amsterdam' },
  { city: 'Stockholm', country: 'SE', timezone: 'Europe/Stockholm' },
  { city: 'Zurich', country: 'CH', timezone: 'Europe/Zurich' },
  { city: 'Istanbul', country: 'TR', timezone: 'Europe/Istanbul' },
  { city: 'Moscow', country: 'RU', timezone: 'Europe/Moscow' },
  { city: 'Cairo', country: 'EG', timezone: 'Africa/Cairo' },
  { city: 'Lagos', country: 'NG', timezone: 'Africa/Lagos' },
  { city: 'Nairobi', country: 'KE', timezone: 'Africa/Nairobi' },
  { city: 'Johannesburg', country: 'ZA', timezone: 'Africa/Johannesburg' },
  { city: 'Riyadh', country: 'SA', timezone: 'Asia/Riyadh' },
  { city: 'Dubai', country: 'AE', timezone: 'Asia/Dubai' },
  { city: 'Karachi', country: 'PK', timezone: 'Asia/Karachi' },
  { city: 'Mumbai', country: 'IN', timezone: 'Asia/Kolkata' },
  { city: 'Delhi', country: 'IN', timezone: 'Asia/Kolkata' },
  { city: 'Kolkata', country: 'IN', timezone: 'Asia/Kolkata' },
  { city: 'Dhaka', country: 'BD', timezone: 'Asia/Dhaka' },
  { city: 'Bangkok', country: 'TH', timezone: 'Asia/Bangkok' },
  { city: 'Jakarta', country: 'ID', timezone: 'Asia/Jakarta' },
  { city: 'Singapore', country: 'SG', timezone: 'Asia/Singapore' },
  { city: 'Hong Kong', country: 'HK', timezone: 'Asia/Hong_Kong' },
  { city: 'Beijing', country: 'CN', timezone: 'Asia/Shanghai' },
  { city: 'Shanghai', country: 'CN', timezone: 'Asia/Shanghai' },
  { city: 'Seoul', country: 'KR', timezone: 'Asia/Seoul' },
  { city: 'Tokyo', country: 'JP', timezone: 'Asia/Tokyo' },
  { city: 'Sydney', country: 'AU', timezone: 'Australia/Sydney' },
  { city: 'Melbourne', country: 'AU', timezone: 'Australia/Melbourne' },
  { city: 'Auckland', country: 'NZ', timezone: 'Pacific/Auckland' },
]

export function validateTimezone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz })
    return true
  } catch {
    return false
  }
}

export function getTimeInZone(tz: string, use24h: boolean, date = new Date()): string {
  return date.toLocaleTimeString('en-US', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: !use24h,
  })
}

export function getDateInZone(tz: string, date = new Date()): string {
  return date.toLocaleDateString('en-US', {
    timeZone: tz,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

export function getOffsetLabel(tz: string, date = new Date()): string {
  const fmt = Intl.DateTimeFormat('en', { timeZone: tz, timeZoneName: 'shortOffset' })
  const parts = fmt.formatToParts(date)
  const offset = parts.find((p) => p.type === 'timeZoneName')?.value ?? ''
  return offset.replace('GMT', 'UTC')
}

export function isWorkingHour(tz: string, date = new Date()): boolean {
  const hour = parseInt(date.toLocaleString('en-US', { timeZone: tz, hour: 'numeric', hour12: false }), 10)
  return hour >= 9 && hour < 18
}

export function convertTime(fromTz: string, toTz: string, date: Date): Date {
  // Create a date string in fromTz, parse it back as UTC difference
  const fromStr = date.toLocaleString('en-US', { timeZone: fromTz })
  const fromDate = new Date(fromStr)
  const toStr = date.toLocaleString('en-US', { timeZone: toTz })
  const toDate = new Date(toStr)
  const offset = fromDate.getTime() - toDate.getTime()
  return new Date(date.getTime() + offset)
}

export function getDaysDifference(date1: Date, date2: Date): number {
  const ms = Math.abs(date2.getTime() - date1.getTime())
  return Math.floor(ms / (1000 * 60 * 60 * 24))
}
