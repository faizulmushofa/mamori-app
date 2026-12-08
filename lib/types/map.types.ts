import type { Coordinates } from './geo.types.ts';
import type { CampusId, IncidentItem } from './incident.types.ts';

export interface CampusLandmark {
  id: string;
  name: string;
  kind: 'building' | 'assembly_point' | 'mosque' | 'facility';
  coordinates: Coordinates;
}

export interface CampusZone {
  id: CampusId;
  shortName: string;
  name: string;
  address: string;
  center: Coordinates;
  zoomDelta: number;
  demoAnchor: Coordinates;
  boundary: Coordinates[];
  landmarks: CampusLandmark[];
}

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
