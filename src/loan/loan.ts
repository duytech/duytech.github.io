// Bank loan repayment schedule. Monthly rate = annual rate / 12, interest on the remaining balance.

/** reducing: fixed principal, declining interest. annuity: equal total payment every month. */
export type LoanMethod = 'reducing' | 'annuity'

export interface LoanInput {
  principal: number
  /** Annual rate as a fraction, e.g. 0.12 for 12%. */
  annualRate: number
  months: number
  method: LoanMethod
}

export interface LoanRow {
  month: number
  interest: number
  principal: number
  payment: number
  balance: number
}

export interface LoanResult {
  rows: LoanRow[]
  firstPayment: number
  totalInterest: number
  totalPayment: number
}

export function calculateLoan({ principal, annualRate, months, method }: LoanInput): LoanResult {
  const monthlyRate = annualRate / 12
  const fixedPrincipal = Math.round(principal / months)

  // Annuity: the equal monthly payment that pays off the loan in `months` months.
  let annuityPayment = fixedPrincipal
  if (monthlyRate !== 0) {
    const discountOverTerm = (1 + monthlyRate) ** -months
    const annuityDivisor = 1 - discountOverTerm
    const firstMonthInterest = principal * monthlyRate
    annuityPayment = Math.round(firstMonthInterest / annuityDivisor)
  }

  const rows: LoanRow[] = []
  let balance = principal
  for (let month = 1; month <= months; month++) {
    const interest = Math.round(balance * monthlyRate)

    let plannedPrincipal = fixedPrincipal
    if (method === 'annuity') {
      plannedPrincipal = annuityPayment - interest
    }
    let principalPaid = Math.min(balance, plannedPrincipal)
    // Last month clears whatever rounding left over, so the balance ends at exactly 0.
    if (month === months) {
      principalPaid = balance
    }

    balance -= principalPaid
    const payment = principalPaid + interest
    rows.push({ month, interest, principal: principalPaid, payment, balance })
  }

  const totalInterest = rows.reduce((sum, row) => sum + row.interest, 0)
  const firstPayment = rows[0].payment
  const totalPayment = principal + totalInterest
  return { rows, firstPayment, totalInterest, totalPayment }
}
