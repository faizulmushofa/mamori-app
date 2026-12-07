import type { IncidentItem } from '../../types/incident';
import type { Coordinates } from '../../lib/types/geo.types';
import type { CampusZone } from '../../data/campusZones';

export interface MapViewLBSProps {
  activeCampus: CampusZone;
  campuses: CampusZone[];
  onSelectCampus: (campus: CampusZone) => void;
  userCoords: Coordinates | null;
  isInsideCampus: boolean;
  isSimulatedInside: boolean;
  onToggleSimulation: () => void;
  permissionGranted: boolean;
  isLoadingGPS: boolean;
  gpsError: string | null;
  incidents: IncidentItem[];
  selectedIncident: IncidentItem | null;
  onSelectIncident: (incident: IncidentItem | null) => void;
  onRefreshGPS: () => void;
  topInset?: number;
}
