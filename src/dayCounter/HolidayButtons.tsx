import { nextHolidayDate, type Holiday } from './dayCounter.ts'
import { useText } from '../i18n.ts'

const HOLIDAYS: Holiday[] = ['newYear', 'lunarNewYear', 'hungKingsDay', 'reunificationDay', 'nationalDay', 'christmas']

interface HolidayButtonsProps {
  /** YYYY-MM-DD; each button picks the holiday's next date on or after it. */
  today: string
  /** YYYY-MM-DD; the button with this date shows as pressed. */
  selectedDate: string
  onChoose: (date: string) => void
}

export function HolidayButtons({ today, selectedDate, onChoose }: HolidayButtonsProps) {
  const text = useText()

  return (
    <div className="date-shortcuts" role="group" aria-label={text.holidayShortcutsLabel}>
      {HOLIDAYS.map((holiday) => {
        const holidayDate = nextHolidayDate(holiday, today)

        return (
          holidayDate && (
            <button
              key={holiday}
              type="button"
              aria-pressed={holidayDate === selectedDate}
              onClick={() => onChoose(holidayDate)}
            >
              {text.holidays[holiday]}
            </button>
          )
        )
      })}
    </div>
  )
}
