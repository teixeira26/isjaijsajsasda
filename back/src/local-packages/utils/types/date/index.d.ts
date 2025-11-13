export const todayStringES: any;
export const currentYear: number;
export function buildDateES(date: Date): string;
export function buildFullDateES(date: Date): string;
export function formatTime(time: number): string;
export function dateToTime(date: Date): string;
export function dateToUTC(date: Date): Date;
export function formatDate(
  date: Date,
  locale: string,
  timeZone?: string
): string;
export function formatDateES(date: Date): string;
export function addYears(date: Date, years: number): Date;
export function addDays(date: Date, days: number): Date;
export function addHours(date: Date, hours: number): Date;
export function addMinutes(date: Date, minutes: number): Date;
export function mapDatesToYears(dates: any[]): any[];
export function isDateTimeBefore(
  startDateTime: Date,
  endDateTime: Date
): boolean;
export function isBefore(date: Date, compareDate: Date): boolean;
export function isAfter(date: Date, compareDate: Date): boolean;
export function isBeforeNow(date: Date): boolean;
export function isAfterNow(date: Date): boolean;
export function isFromCurrentYear(date: Date): boolean;
export function isSameWeekDay(date: Date, day: number): boolean;
export function isAValidDay(date: Date, validDays: any[]): boolean;
export function isWeekendDay(date: Date): boolean;
export function isWorkingDay(date: Date): boolean;
export function isSameDate(date: Date, compareDate: Date): boolean;
export function passedMoreThanNdays(date: Date, numberOfDays: number): boolean;
export function isOutOfRange(
  date: Date,
  initialDate: Date,
  endDate: Date
): boolean;
export function getDatesRange(startDate: any, endDate: any): any[];
export function getFilteredDatesRange(
  startDate: Date,
  endDate: Date,
  filter: Function
): any[];
export function getWorkingDatesRange(startDate: Date, endDate: Date): any[];
export function getTimeRange(startDate: string, endDate: string): string;
export function getNumberOfDaysBetween(startDate: Date, endDate: Date): number;
export function isValidDate(date: Date): boolean;
export function buildDateAndHour(date: Date): string;
