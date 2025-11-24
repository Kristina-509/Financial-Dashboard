export interface TaxBreakdown {
  grossIncome: number;
  federalTax: number;
  socialSecurityTax: number;
  medicareTax: number;
  ohioStateTax: number;
  hamiltonCountyTax: number;
  totalTaxes: number;
  netIncome: number;
  effectiveTaxRate: number;
}

export function calculateTaxes(
  grossAnnualIncome: number,
  filingStatus: 'single' | 'married' | 'head_of_household' = 'single',
  additionalDeductions: number = 0
): TaxBreakdown {
  const standardDeduction = filingStatus === 'single' ? 14600 : filingStatus === 'married' ? 29200 : 21900;
  const taxableIncome = Math.max(0, grossAnnualIncome - standardDeduction - additionalDeductions);

  const federalTax = calculateFederalTax(taxableIncome, filingStatus);

  const socialSecurityTax = Math.min(grossAnnualIncome * 0.062, 160200 * 0.062);

  const medicareTax = grossAnnualIncome * 0.0145;
  const additionalMedicare = grossAnnualIncome > (filingStatus === 'married' ? 250000 : 200000)
    ? (grossAnnualIncome - (filingStatus === 'married' ? 250000 : 200000)) * 0.009
    : 0;

  const ohioStateTax = calculateOhioStateTax(grossAnnualIncome);

  const hamiltonCountyTax = grossAnnualIncome * 0.02;

  const totalTaxes = federalTax + socialSecurityTax + medicareTax + additionalMedicare + ohioStateTax + hamiltonCountyTax;
  const netIncome = grossAnnualIncome - totalTaxes;
  const effectiveTaxRate = (totalTaxes / grossAnnualIncome) * 100;

  return {
    grossIncome: grossAnnualIncome,
    federalTax,
    socialSecurityTax,
    medicareTax: medicareTax + additionalMedicare,
    ohioStateTax,
    hamiltonCountyTax,
    totalTaxes,
    netIncome,
    effectiveTaxRate,
  };
}

function calculateFederalTax(taxableIncome: number, filingStatus: string): number {
  const brackets2024Single = [
    { limit: 11600, rate: 0.10 },
    { limit: 47150, rate: 0.12 },
    { limit: 100525, rate: 0.22 },
    { limit: 191950, rate: 0.24 },
    { limit: 243725, rate: 0.32 },
    { limit: 609350, rate: 0.35 },
    { limit: Infinity, rate: 0.37 },
  ];

  const bracketsMarried = [
    { limit: 23200, rate: 0.10 },
    { limit: 94300, rate: 0.12 },
    { limit: 201050, rate: 0.22 },
    { limit: 383900, rate: 0.24 },
    { limit: 487450, rate: 0.32 },
    { limit: 731200, rate: 0.35 },
    { limit: Infinity, rate: 0.37 },
  ];

  const bracketsHOH = [
    { limit: 16550, rate: 0.10 },
    { limit: 63100, rate: 0.12 },
    { limit: 100500, rate: 0.22 },
    { limit: 191950, rate: 0.24 },
    { limit: 243700, rate: 0.32 },
    { limit: 609350, rate: 0.35 },
    { limit: Infinity, rate: 0.37 },
  ];

  const brackets = filingStatus === 'married' ? bracketsMarried : filingStatus === 'head_of_household' ? bracketsHOH : brackets2024Single;

  let tax = 0;
  let previousLimit = 0;

  for (const bracket of brackets) {
    if (taxableIncome > previousLimit) {
      const taxableInThisBracket = Math.min(taxableIncome, bracket.limit) - previousLimit;
      tax += taxableInThisBracket * bracket.rate;
      previousLimit = bracket.limit;
    } else {
      break;
    }
  }

  return tax;
}

function calculateOhioStateTax(grossIncome: number): number {
  const brackets = [
    { limit: 26050, rate: 0.0 },
    { limit: 46100, rate: 0.02765 },
    { limit: 92150, rate: 0.03226 },
    { limit: 115300, rate: 0.03688 },
    { limit: Infinity, rate: 0.03990 },
  ];

  let tax = 0;
  let previousLimit = 0;

  for (const bracket of brackets) {
    if (grossIncome > previousLimit) {
      const taxableInThisBracket = Math.min(grossIncome, bracket.limit) - previousLimit;
      tax += taxableInThisBracket * bracket.rate;
      previousLimit = bracket.limit;
    } else {
      break;
    }
  }

  return tax;
}

export function calculateRequiredGrossIncome(
  targetNetIncome: number,
  filingStatus: 'single' | 'married' | 'head_of_household' = 'single',
  additionalDeductions: number = 0,
  maxIterations: number = 100
): TaxBreakdown {
  let low = targetNetIncome;
  let high = targetNetIncome * 2;
  let guess = (low + high) / 2;
  let iterations = 0;

  while (iterations < maxIterations) {
    const taxes = calculateTaxes(guess, filingStatus, additionalDeductions);
    const difference = Math.abs(taxes.netIncome - targetNetIncome);

    if (difference < 1) {
      return taxes;
    }

    if (taxes.netIncome < targetNetIncome) {
      low = guess;
    } else {
      high = guess;
    }

    guess = (low + high) / 2;
    iterations++;
  }

  return calculateTaxes(guess, filingStatus, additionalDeductions);
}
