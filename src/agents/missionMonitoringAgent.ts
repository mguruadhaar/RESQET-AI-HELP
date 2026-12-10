import {
  MissionMonitoringInput,
  MissionMonitoringOutput,
  MonitoredMissionRecord,
} from './types';

export function runMissionMonitoringAgent(
  input: MissionMonitoringInput
): MissionMonitoringOutput {
  if (!Array.isArray(input.missions) || !input.routeOutput || !input.fleetOutput) {
    throw new Error('Mission Monitoring Agent requires missions, routes, and fleet output.');
  }

  const routeByLocation = new Map(
    input.routeOutput.routeAssessments.map((r) => [r.locationId, r])
  );

  const monitoringLogs: string[] = [];

  const missionRecords: MonitoredMissionRecord[] = input.missions.map((mission) => {
    const totalAllocatedUnits =
      mission.cargo.food +
      mission.cargo.water +
      mission.cargo.medical +
      mission.cargo.hygiene;

    const route = routeByLocation.get(mission.locationId);
    const isActive = mission.status === 'Preparing' || mission.status === 'En Route';
    const isIncomplete = isActive && mission.progressPercent < 100;

    let isDelayed = false;
    let delayReason: string | undefined;

    if (isActive && route && (route.condition === 'CLOSED' || route.condition === 'DELAYED')) {
      isDelayed = true;
      delayReason = `Corridor ${route.condition} (+${route.estimatedDelayMinutes}m est. delay)`;
    } else if (isActive && mission.etaMinutes >= 25 && mission.progressPercent < 50) {
      isDelayed = true;
      delayReason = `Slow convoy progress (${mission.progressPercent}%, ETA ${mission.etaMinutes}m)`;
    }

    if (isDelayed && delayReason) {
      monitoringLogs.push(
        `${mission.id} (${mission.vehicleCallSign} -> ${mission.locationName}): ${delayReason}`
      );
    }

    return {
      missionId: mission.id,
      locationName: mission.locationName,
      vehicleCallSign: mission.vehicleCallSign,
      status: mission.status,
      progressPercent: mission.progressPercent,
      etaMinutes: mission.etaMinutes,
      totalAllocatedUnits,
      isDelayed,
      delayReason,
      isIncomplete,
    };
  });

  const delayedCount = missionRecords.filter((m) => m.isDelayed).length;
  const incompleteCount = missionRecords.filter((m) => m.isIncomplete).length;
  const pendingApprovalsCount = input.fleetOutput.vehicleAssignments.filter(
    (a) => a.approvalStatus === 'PENDING_APPROVAL'
  ).length;

  monitoringLogs.push(
    `Tracked ${missionRecords.length} mission(s); ${incompleteCount} active/incomplete, ${delayedCount} delayed, ${pendingApprovalsCount} proposed dispatch(es) pending human approval.`
  );

  return {
    missionRecords,
    delayedCount,
    incompleteCount,
    pendingApprovalsCount,
    monitoringLogs,
    summary: `Monitoring ${missionRecords.length} mission(s): ${incompleteCount} active, ${delayedCount} delayed, ${pendingApprovalsCount} pending approval.`,
  };
}
