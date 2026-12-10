import {
  ClassifiedSeverity,
  DisasterIntelligenceInput,
  DisasterIntelligenceOutput,
  EmergencyAssessment,
} from './types';

const CLASSIFICATION_WEIGHT: Record<ClassifiedSeverity, number> = {
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

function classifyReportSeverity(
  reportedSeverity: ClassifiedSeverity,
  affectedCount: number,
  roadAccess: 'Clear' | 'Partial Blockage' | 'Restricted'
): ClassifiedSeverity {
  if (reportedSeverity === 'CRITICAL' || affectedCount >= 1000) return 'CRITICAL';
  if (reportedSeverity === 'HIGH' || (affectedCount >= 550 && roadAccess !== 'Clear')) return 'HIGH';
  if (reportedSeverity === 'MEDIUM' || affectedCount >= 250) return 'MEDIUM';
  return 'LOW';
}

export function runDisasterIntelligenceAgent(
  input: DisasterIntelligenceInput
): DisasterIntelligenceOutput {
  if (!Array.isArray(input.reports)) {
    throw new Error('Disaster Intelligence Agent requires an array of simulated emergency reports.');
  }

  const locationMap = new Map(input.locations.map((loc) => [loc.id, loc]));

  const assessments: EmergencyAssessment[] = input.reports.map((report) => {
    const loc = locationMap.get(report.locationId);
    const roadAccess = loc?.roadAccess ?? 'Partial Blockage';
    const estimatedAffectedPopulation = Math.max(0, Math.round(report.reportedAffected));
    const classifiedSeverity = classifyReportSeverity(
      report.reportedSeverity,
      estimatedAffectedPopulation,
      roadAccess
    );

    const accessMultiplier =
      roadAccess === 'Restricted' ? 1.2 : roadAccess === 'Partial Blockage' ? 1.1 : 1.0;

    const priorityIndex = Math.round(
      (estimatedAffectedPopulation * CLASSIFICATION_WEIGHT[classifiedSeverity] * accessMultiplier) /
        10
    );

    return {
      locationId: report.locationId,
      locationName: report.locationName,
      zoneCode: report.zoneCode,
      classifiedSeverity,
      estimatedAffectedPopulation,
      priorityIndex,
      incidentSummary: report.incidentType,
      roadAccessNote: `Simulated road status: ${roadAccess}`,
    };
  });

  assessments.sort((a, b) => b.priorityIndex - a.priorityIndex);

  const totalAffectedPopulation = assessments.reduce(
    (sum, item) => sum + item.estimatedAffectedPopulation,
    0
  );
  const criticalCount = assessments.filter((a) => a.classifiedSeverity === 'CRITICAL').length;
  const highCount = assessments.filter((a) => a.classifiedSeverity === 'HIGH').length;

  return {
    assessments,
    totalAffectedPopulation,
    criticalCount,
    highCount,
    summary: `Assessed ${assessments.length} active sector(s): ${criticalCount} CRITICAL, ${highCount} HIGH (${totalAffectedPopulation.toLocaleString()} total affected).`,
  };
}
