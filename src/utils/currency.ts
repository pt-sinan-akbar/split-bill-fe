// rounded first so tiny leftovers like -0.001 don't show up as "-Rp0"
const roundPrice = (price: number): number => Math.round(price * 100) / 100 || 0

const idFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })

// 30000 -> "Rp30.000", 1250.5 -> "Rp1.250,5", -500 -> "-Rp500"
export const formatPrice = (price: number): string => {
  const rounded = roundPrice(price)
  return `${rounded < 0 ? '-' : ''}Rp${idFormat.format(Math.abs(rounded))}`
}

const percentageFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 })

// how much amount is of base, 3300 of 60000 -> "5,5%"
export const formatPercentage = (amount: number, base: number): string =>
  `${percentageFormat.format((amount / base) * 100)}%`

// plain text to type in, 1250.5 -> "1250,5". 0 is empty so there's nothing to clear first
export const toPriceInput = (price: number): string => {
  const rounded = roundPrice(price)
  return rounded === 0 ? '' : rounded.toString().replace('.', ',')
}

// accepts what toPriceInput and formatPrice give, and a dot as decimal separator ("12.5")
// because some phone keypads only have a dot. Anything without digits is 0
export const parsePrice = (text: string): number => {
  let digits = text.replace(/rp\.?/i, '').replace(/[^\d.,]/g, '')
  if (digits.includes(',')) {
    digits = digits.replace(/\./g, '').replace(',', '.')
  } else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(digits)) {
    digits = digits.replace(/\./g, '')
  }
  const price = roundPrice(parseFloat(digits) || 0)
  return price !== 0 && /^\D*[-−]/.test(text) ? -price : price
}
