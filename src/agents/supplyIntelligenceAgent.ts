import { SupplyCategory } from '../types/resqnet';
import {
  SupplyCategoryReport,
  SupplyIntelligenceInput,
  SupplyIntelligenceOutput,
} from './types';

export function runSupplyIntelligenceAgent(
  input: SupplyIntelligenceInput
): SupplyIntelligenceOutput {
  if (!input.disasterOutput || !Array.isArray(input.inventory)) {
    throw new Error('Supply Intelligence Agent requires disaster assessment output and inventory.');
  }

  const totalAffected = input.disasterOutput.totalAffectedPopulation;

  const availableQuantities: Record<SupplyCategory, number> = {
    food: 0,
    water: 0,
    medical: 0,
    hygiene: 0,
  };

  const categoryReports: SupplyCategoryReport[] = input.inventory.map((item) => {
    const availableQuantity = Math.max(0, Math.round(item.available));
    availableQuantities[item.id] = availableQuantity;

    const requiredQuantity = Math.ceil(totalAffected * item.perPersonRatio);
    const shortageQuantity = Math.max(0, requiredQuantity - availableQuantity);
    const surplusQuantity = Math.max(0, availableQuantity - requiredQuantity);
    const coveragePercent =
      requiredQuantity === 0
        ? 100
        : Math.min(100, Math.round((availableQuantity / requiredQuantity) * 100));

    let status: SupplyCategoryReport['status'] = 'SUFFICIENT';
    if (shortageQuantity > 0) {
      status = coveragePercent < 50 ? 'CRITICAL_SHORTAGE' : 'SHORTAGE';
    } else if (surplusQuantity > 0) {
      status = 'SURPLUS';
    }

    return {
      category: item.id,
      name: item.name,
      unit: item.unit,
      availableQuantity,
      requiredQuantity,
      shortageQuantity,
      surplusQuantity,
      coveragePercent,
      status,
    };
  });

  const totalShortageUnits = categoryReports.reduce((sum, r) => sum + r.shortageQuantity, 0);
  const totalSurplusUnits = categoryReports.reduce((sum, r) => sum + r.surplusQuantity, 0);
  const deficitCategories = categoryReports
    .filter((r) => r.shortageQuantity > 0)
    .map((r) => r.name);

  const summary =
    deficitCategories.length > 0
      ? `Detected deficits across ${deficitCategories.length} category(s) (${deficitCategories.join(', ')}); total shortage ${totalShortageUnits.toLocaleString()} units.`
      : `All supply categories meet simulated demand with ${totalSurplusUnits.toLocaleString()} surplus units.`;

  return {
    categoryReports,
    availableQuantities,
    totalShortageUnits,
    totalSurplusUnits,
    summary,
  };
}
