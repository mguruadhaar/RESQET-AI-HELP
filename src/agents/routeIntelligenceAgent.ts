import {
  RouteAssessment,
  RouteIntelligenceInput,
  RouteIntelligenceOutput,
} from './types';

export function runRouteIntelligenceAgent(
  input: RouteIntelligenceInput
): RouteIntelligenceOutput {
  if (!Array.isArray(input.allocations) || !Array.isArray(input.roadReports)) {
    throw new Error('Route Intelligence Agent requires allocations and simulated road reports.');
  }

  const reportByLocation = new Map(input.roadReports.map((r) => [r.locationId, r]));
  const locationById = new Map(input.locations.map((l) => [l.id, l]));

  const routeAssessments: RouteAssessment[] = input.allocations.map((alloc) => {
    const report = reportByLocation.get(alloc.locationId);
    const loc = locationById.get(alloc.locationId);

    if (!report) {
      // Unknown road condition when no simulated road report is supplied for a sector
      return {
        locationId: alloc.locationId,
        locationName: alloc.locationName,
        corridorId: `COR-UNKNOWN-${alloc.locationName.slice(0, 3).toUpperCase()}`,
        recommendedRouteName: `Unverified Corridor to ${alloc.locationName} (No supplied road report)`,
        condition: 'UNKNOWN',
        reportedClosures: [],
        estimatedDelayMinutes: 0,
        estimatedTotalTransitMinutes: 35,
        unknownConditionFlag: true,
        disclaimer:
          'Road condition UNKNOWN in supplied simulation data. Do not assume route is open or safe; field verification required.',
      };
    }

    const isUnknown = report.condition === 'UNKNOWN';
    const isClosed = report.condition === 'CLOSED';
    const isDelayed = report.condition === 'DELAYED';

    // Select alternate route if primary is CLOSED
    const chosenRoute = isClosed ? report.alternateRouteName : report.primaryRouteName;

    const accessDelay = loc?.roadAccess === 'Restricted' ? 10 : 0;
    const totalDelay = report.estimatedDelayMinutes + accessDelay;
    const totalTransit = report.baseTransitMinutes + totalDelay;

    let disclaimer =
      'Based solely on supplied fictional simulation data; not verified as live-open or physically safe.';
    if (isUnknown) {
      disclaimer =
        'UNKNOWN road condition in supplied simulation data. Corridor safety and passability are unconfirmed.';
    } else if (isClosed) {
      disclaimer = `Primary corridor reported CLOSED (${report.reportedClosures.join('; ')}); alternate simulated route suggested, unverified in field.`;
    } else if (isDelayed) {
      disclaimer = `Simulated delay of ~${totalDelay} min reported; route passability is not guaranteed.`;
    }

    return {
      locationId: alloc.locationId,
      locationName: alloc.locationName,
      corridorId: report.corridorId,
      recommendedRouteName: chosenRoute,
      condition: report.condition,
      reportedClosures: report.reportedClosures,
      estimatedDelayMinutes: totalDelay,
      estimatedTotalTransitMinutes: totalTransit,
      unknownConditionFlag: isUnknown,
      disclaimer,
    };
  });

  const unknownCount = routeAssessments.filter((r) => r.unknownConditionFlag).length;
  const closureOrDelayCount = routeAssessments.filter(
    (r) => r.condition === 'CLOSED' || r.condition === 'DELAYED'
  ).length;

  return {
    routeAssessments,
    unknownCount,
    closureOrDelayCount,
    summary: `Evaluated ${routeAssessments.length} corridor(s): ${closureOrDelayCount} reported delayed/closed, ${unknownCount} flagged UNKNOWN.`,
  };
}
