import { AffectedLocation } from '../types/resqnet';
import {
  ClassifiedSeverity,
  FictionalEmergencyReport,
  SimulatedRoadReport,
} from './types';

export const SIMULATED_ROAD_REPORTS: SimulatedRoadReport[] = [
  {
    corridorId: 'COR-HYD-SW01',
    locationId: 'loc-mehdipatnam',
    locationName: 'Mehdipatnam',
    primaryRouteName: 'Secunderabad -> Lakdikapul -> Masab Tank -> Mehdipatnam',
    alternateRouteName: 'Secunderabad -> Jubilee Hills Checkpost -> Mehdipatnam Ring',
    condition: 'DELAYED',
    reportedClosures: ['PVNR Expressway Ramp 4 waterlogged (simulated report)'],
    estimatedDelayMinutes: 14,
    baseTransitMinutes: 24,
    reportTimestamp: '09:15 IST',
    lat: 17.4045,
    lng: 78.454,
  },
  {
    corridorId: 'COR-HYD-W04',
    locationId: 'loc-tolichowki',
    locationName: 'Tolichowki',
    primaryRouteName: 'Banjara Hills Hub -> Jubilee Hills Rd 45 -> Tolichowki',
    alternateRouteName: 'Banjara Hills Hub -> Film Nagar Bypass -> Tolichowki',
    condition: 'CLOSED',
    reportedClosures: [
      'Shaikpet underpass closed due to simulated flash-flood accumulation',
    ],
    estimatedDelayMinutes: 22,
    baseTransitMinutes: 20,
    reportTimestamp: '09:20 IST',
    lat: 17.409,
    lng: 78.404,
  },
  {
    corridorId: 'COR-HYD-C02',
    locationId: 'loc-nampally',
    locationName: 'Nampally',
    primaryRouteName: 'Koti Medical Reserve -> Abids -> Nampally Station Rd',
    alternateRouteName: 'Koti Medical Reserve -> Mozamjahi Market -> Nampally',
    condition: 'UNKNOWN',
    reportedClosures: [],
    estimatedDelayMinutes: 0,
    baseTransitMinutes: 15,
    reportTimestamp: 'No recent telemetry in simulated feed',
    lat: 17.384,
    lng: 78.4795,
  },
];

export function mapSeverityToClassification(
  severity: AffectedLocation['severity']
): ClassifiedSeverity {
  switch (severity) {
    case 'Critical':
      return 'CRITICAL';
    case 'High':
      return 'HIGH';
    case 'Moderate':
      return 'MEDIUM';
    case 'Low':
      return 'LOW';
    case 'Resolved':
      return 'LOW';
  }
}

export function buildFictionalReportsFromLocations(
  locations: AffectedLocation[]
): FictionalEmergencyReport[] {
  return locations
    .filter((loc) => loc.severity !== 'Resolved')
    .map((loc, idx) => ({
      reportId: `RPT-HYD-${101 + idx}`,
      locationId: loc.id,
      locationName: loc.name,
      zoneCode: loc.zoneCode,
      reportedSeverity: mapSeverityToClassification(loc.severity),
      reportedAffected: loc.affectedPeople,
      incidentType: loc.incidentType,
      sourceNote: loc.notes,
      reportedAt: loc.reportedAt,
    }));
}
