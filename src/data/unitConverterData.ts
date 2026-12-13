export interface UnitDef {
  id: string;
  label: string;
  factorToBase?: number; // linear units
}

export interface UnitCategoryDef {
  id: string;
  label: string;
  baseUnit: string;
  units: UnitDef[];
}

export const UNIT_CATEGORIES: UnitCategoryDef[] = [
  {
    id: 'Length',
    label: 'Length (দৈর্ঘ্য)',
    baseUnit: 'm',
    units: [
      { id: 'mm', label: 'Millimetre (mm)', factorToBase: 0.001 },
      { id: 'cm', label: 'Centimetre (cm)', factorToBase: 0.01 },
      { id: 'm', label: 'Metre (m)', factorToBase: 1 },
      { id: 'km', label: 'Kilometre (km)', factorToBase: 1000 },
      { id: 'inch', label: 'Inch (in)', factorToBase: 0.0254 },
      { id: 'ft', label: 'Foot (ft)', factorToBase: 0.3048 },
      { id: 'yd', label: 'Yard / Goj (yd)', factorToBase: 0.9144 },
      { id: 'mile', label: 'Mile (mi)', factorToBase: 1609.344 },
    ],
  },
  {
    id: 'Weight',
    label: 'Weight / Mass (ওজন)',
    baseUnit: 'g',
    units: [
      { id: 'mg', label: 'Milligram (mg)', factorToBase: 0.001 },
      { id: 'g', label: 'Gram (g)', factorToBase: 1 },
      { id: 'kg', label: 'Kilogram (kg)', factorToBase: 1000 },
      { id: 'quintal', label: 'Quintal (100 kg)', factorToBase: 100000 },
      { id: 'ton', label: 'Metric Ton (1000 kg)', factorToBase: 1000000 },
      { id: 'lb', label: 'Pound (lb)', factorToBase: 453.59237 },
      { id: 'oz', label: 'Ounce (oz)', factorToBase: 28.349523125 },
      { id: 'bhori', label: 'Bhori / Tola (11.6638 g)', factorToBase: 11.6638038 },
      { id: 'ana', label: 'Ana (0.729 g)', factorToBase: 0.728987738 },
    ],
  },
  {
    id: 'Area',
    label: 'Area (ক্ষেত্রফল)',
    baseUnit: 'sqft',
    units: [
      { id: 'sqft', label: 'Square Feet (sq.ft)', factorToBase: 1 },
      { id: 'sqm', label: 'Square Metre (sq.m)', factorToBase: 10.7639104 },
      { id: 'sqyd', label: 'Square Yard (sq.yd)', factorToBase: 9 },
      { id: 'satak', label: 'Satak / Decimal (WB)', factorToBase: 435.6 },
      { id: 'katha', label: 'Katha (WB = 720 sq.ft)', factorToBase: 720 },
      { id: 'bigha', label: 'Bigha (WB = 14,400 sq.ft)', factorToBase: 14400 },
      { id: 'acre', label: 'Acre (43,560 sq.ft)', factorToBase: 43560 },
      { id: 'hectare', label: 'Hectare', factorToBase: 107639.104 },
    ],
  },
  {
    id: 'Volume',
    label: 'Volume / Liquid (আয়তন)',
    baseUnit: 'l',
    units: [
      { id: 'ml', label: 'Millilitre (ml)', factorToBase: 0.001 },
      { id: 'l', label: 'Litre (L)', factorToBase: 1 },
      { id: 'kl', label: 'Kilolitre (KL / m³)', factorToBase: 1000 },
      { id: 'gal_us', label: 'US Gallon', factorToBase: 3.785411784 },
      { id: 'gal_uk', label: 'Imperial Gallon', factorToBase: 4.54609 },
      { id: 'cuft', label: 'Cubic Foot (cu.ft)', factorToBase: 28.316846592 },
    ],
  },
  {
    id: 'Temperature',
    label: 'Temperature (তাপমাত্রা)',
    baseUnit: 'c',
    units: [
      { id: 'c', label: 'Celsius (°C)' },
      { id: 'f', label: 'Fahrenheit (°F)' },
      { id: 'k', label: 'Kelvin (K)' },
    ],
  },
  {
    id: 'Digital',
    label: 'Digital Storage (ডাটা)',
    baseUnit: 'mb',
    units: [
      { id: 'b', label: 'Bytes (B)', factorToBase: 1 / (1024 * 1024) },
      { id: 'kb', label: 'Kilobytes (KB)', factorToBase: 1 / 1024 },
      { id: 'mb', label: 'Megabytes (MB)', factorToBase: 1 },
      { id: 'gb', label: 'Gigabytes (GB)', factorToBase: 1024 },
      { id: 'tb', label: 'Terabytes (TB)', factorToBase: 1024 * 1024 },
    ],
  },
];

export function convertUnitValue(
  categoryLabelOrId: string,
  value: number,
  fromUnitLabel: string,
  toUnitLabel: string
): {
  converted: number;
  allConversions: { unit: string; value: number }[];
  category: UnitCategoryDef;
} {
  const cat =
    UNIT_CATEGORIES.find(
      (c) => c.id === categoryLabelOrId || c.label === categoryLabelOrId
    ) || UNIT_CATEGORIES[0];

  if (cat.id === 'Temperature') {
    const findTemp = (lbl: string) =>
      cat.units.find((u) => u.label === lbl || u.id === lbl) || cat.units[0];
    const fromU = findTemp(fromUnitLabel);
    const toU = findTemp(toUnitLabel);

    let celsius = value;
    if (fromU.id === 'f') celsius = ((value - 32) * 5) / 9;
    else if (fromU.id === 'k') celsius = value - 273.15;

    const fromCelsius = (targetId: string) => {
      if (targetId === 'f') return (celsius * 9) / 5 + 32;
      if (targetId === 'k') return celsius + 273.15;
      return celsius;
    };

    return {
      converted: fromCelsius(toU.id),
      allConversions: cat.units.map((u) => ({
        unit: u.label,
        value: fromCelsius(u.id),
      })),
      category: cat,
    };
  }

  const fromU =
    cat.units.find((u) => u.label === fromUnitLabel || u.id === fromUnitLabel) ||
    cat.units[0];
  const toU =
    cat.units.find((u) => u.label === toUnitLabel || u.id === toUnitLabel) ||
    cat.units[Math.min(1, cat.units.length - 1)];

  const baseValue = value * (fromU.factorToBase ?? 1);
  const converted = baseValue / (toU.factorToBase ?? 1);

  return {
    converted,
    allConversions: cat.units.map((u) => ({
      unit: u.label,
      value: baseValue / (u.factorToBase ?? 1),
    })),
    category: cat,
  };
}
