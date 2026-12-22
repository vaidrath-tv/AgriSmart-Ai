/// <reference types="google.maps" />
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  Map as GoogleMap,
  type MapMouseEvent,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Loader2,
  LocateFixed,
  MapPin,
  Pentagon,
  Save,
  Search,
  Trash2,
  Undo2,
} from 'lucide-react';
import {
  buildBoundaryPayload,
  computeBoundaryMetrics,
  formatAcresAndGuntas,
  GUNTAS_PER_ACRE,
  type LatLngPoint,
  parseBoundaryGeoJson,
  SQM_PER_ACRE,
} from '../lib/geoBoundary';
import type { FarmBoundarySavePayload, LanguageCode } from '../types';

interface FarmBoundaryMapProps {
  language: LanguageCode;
  initialBoundaryGeoJson?: string | null;
  initialCenter?: { lat: number; lng: number } | null;
  farmName?: string;
  mode?: 'standalone' | 'form';
  heightClassName?: string;
  onSaveBoundary?: (payload: FarmBoundarySavePayload) => Promise<void>;
  onBoundaryChange?: (payload: FarmBoundarySavePayload | null) => void;
}

const DEFAULT_INDIA_CENTER = { lat: 12.2958, lng: 76.6394 }; // Mysuru region fallback view (no boundary drawn)
const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';

function computeMetricsFromSqm(points: LatLngPoint[], sqm: number) {
  const safeSqm = Number.isFinite(sqm) && sqm >= 0 ? sqm : 0;
  const acres = safeSqm / SQM_PER_ACRE;
  const totalGuntas = acres * GUNTAS_PER_ACRE;

  let wholeAcres = Math.floor(acres);
  let remainingGuntas = Math.round((acres - wholeAcres) * GUNTAS_PER_ACRE * 10) / 10;
  if (remainingGuntas >= GUNTAS_PER_ACRE) {
    wholeAcres += 1;
    remainingGuntas = 0;
  }

  return {
    sqm: safeSqm,
    acres,
    totalGuntas,
    wholeAcres,
    remainingGuntas,
  };
}

function buildPayloadWithOptionalSqm(
  points: LatLngPoint[],
  sphericalSqm: number | null
): FarmBoundarySavePayload | null {
  const base = buildBoundaryPayload(points);
  if (!base) return null;
  if (sphericalSqm === null || !Number.isFinite(sphericalSqm) || sphericalSqm < 0) {
    return base;
  }
  const metrics = computeMetricsFromSqm(points, sphericalSqm);
  try {
    const parsed = JSON.parse(base.boundaryGeoJson);
    if (parsed && typeof parsed === 'object' && parsed.properties) {
      parsed.properties.areaSqm = Number(metrics.sqm.toFixed(2));
      parsed.properties.areaAcres = Number(metrics.acres.toFixed(4));
      parsed.properties.areaGuntas = Number(metrics.totalGuntas.toFixed(2));
    }
    const updatedJson = JSON.stringify(parsed);
    if (updatedJson.length > 16000) return base;
    return {
      ...base,
      boundaryGeoJson: updatedJson,
      boundaryAreaSqm: Number(metrics.sqm.toFixed(2)),
      boundaryAreaAcres: Number(metrics.acres.toFixed(4)),
      boundaryAreaGuntas: Number(metrics.totalGuntas.toFixed(2)),
    };
  } catch {
    return base;
  }
}

interface PlaceSearchBoxProps {
  language: LanguageCode;
  onPlaceSelected: (loc: LatLngPoint, label: string, viewport?: google.maps.LatLngBounds | null) => void;
  onError: (msg: string) => void;
}

const PlaceSearchBox: React.FC<PlaceSearchBoxProps> = ({ language, onPlaceSelected, onError }) => {
  const isKn = language === 'kn';
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const hostRef = useRef<HTMLDivElement | null>(null);
  const autocompleteRef = useRef<google.maps.places.PlaceAutocompleteElement | null>(null);
  const onPlaceSelectedRef = useRef(onPlaceSelected);
  const onErrorRef = useRef(onError);
  onPlaceSelectedRef.current = onPlaceSelected;
  onErrorRef.current = onError;

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !placesLib) return;

    const PlaceAutocompleteCtor = placesLib.PlaceAutocompleteElement;
    if (!PlaceAutocompleteCtor) {
      onErrorRef.current(
        isKn
          ? 'ಸ್ಥಳ ಹುಡುಕಾಟ (Places API New) ಲೋಡ್ ಆಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು Google Maps ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.'
          : 'Place search (Places API New) failed to load. Please check Google Maps API settings.'
      );
      return;
    }

    let autocomplete: google.maps.places.PlaceAutocompleteElement;
    try {
      // Do NOT restrict includedPrimaryTypes so villages, hamlets, temples, schools & landmarks appear
      autocomplete = new PlaceAutocompleteCtor({
        includedRegionCodes: ['in'],
        requestedLanguage: isKn ? 'kn' : 'en',
        requestedRegion: 'in',
        placeholder: isKn
          ? 'ಗ್ರಾಮ, ಹಳ್ಳಿ, ದೇವಾಲಯ, ಶಾಲೆ ಅಥವಾ ಪಟ್ಟಣ ಹುಡುಕಿ...'
          : 'Search village, hamlet, temple, school, or landmark...',
      });
    } catch {
      onErrorRef.current(
        isKn
          ? 'ಸ್ಥಳ ಹುಡುಕಾಟ ಪ್ರಾರಂಭಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.'
          : 'Could not initialize place autocomplete search.'
      );
      return;
    }

    autocomplete.style.width = '100%';
    autocomplete.style.display = 'block';
    autocomplete.style.colorScheme = 'light';
    autocomplete.style.backgroundColor = '#ffffff';
    autocomplete.style.borderRadius = '0.5rem';
    autocomplete.style.minHeight = '44px';

    const handleSelect = async (event: Event) => {
      try {
        const selectEvent = event as unknown as {
          placePrediction?: {
            toPlace: () => google.maps.places.Place;
          };
        };
        const prediction = selectEvent.placePrediction;
        if (!prediction) return;
        const place = prediction.toPlace();
        await place.fetchFields({
          fields: ['location', 'viewport', 'displayName', 'formattedAddress'],
        });

        const location = place.location;
        if (!location) {
          onErrorRef.current(
            isKn
              ? 'ಆಯ್ಕೆಮಾಡಿದ ಸ್ಥಳದ ನಕ್ಷೆ ನಿರ್ದೇಶಾಂಕಗಳು ಸಿಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಹತ್ತಿರದ ಸ್ಥಳವನ್ನು ಹುಡುಕಿ.'
              : 'No coordinates were returned for that place. Please try a nearby village or landmark.'
          );
          return;
        }

        const lat = typeof location.lat === 'function' ? location.lat() : Number(location.lat);
        const lng = typeof location.lng === 'function' ? location.lng() : Number(location.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

        const label = place.displayName || place.formattedAddress || '';
        onPlaceSelectedRef.current({ lat, lng }, label, place.viewport || null);
      } catch {
        onErrorRef.current(
          isKn
            ? 'ಸ್ಥಳದ ವಿವರಗಳನ್ನು ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'
            : 'Unable to fetch details for the selected place. Check your connection and try again.'
        );
      }
    };

    const handleGmpError = () => {
      onErrorRef.current(
        isKn
          ? 'Google ಸ್ಥಳ ಹುಡುಕಾಟ ಸೇವೆ ತಾತ್ಕಾಲಿಕವಾಗಿ ಲಭ್ಯವಿಲ್ಲ.'
          : 'Google place search encountered an error. Please try again.'
      );
    };

    autocomplete.addEventListener('gmp-select', handleSelect);
    autocomplete.addEventListener('gmp-error', handleGmpError);

    host.innerHTML = '';
    host.appendChild(autocomplete);
    autocompleteRef.current = autocomplete;

    return () => {
      autocomplete.removeEventListener('gmp-select', handleSelect);
      autocomplete.removeEventListener('gmp-error', handleGmpError);
      if (host.contains(autocomplete)) {
        host.removeChild(autocomplete);
      }
      autocompleteRef.current = null;
    };
  }, [placesLib, isKn]);

  // Bias suggestions toward the current map view without restricting to it
  useEffect(() => {
    if (!map) return;

    const syncBias = () => {
      const ac = autocompleteRef.current;
      const bounds = map.getBounds();
      if (!ac || !bounds) return;
      try {
        ac.locationBias = bounds.toJSON();
      } catch {
        // Ignore transient bias update failures before map settles
      }
    };

    syncBias();
    const listener = map.addListener('idle', syncBias);
    return () => {
      listener.remove();
    };
  }, [map, placesLib]);

  return (
    <div className="relative flex-1 min-w-0">
      <div
        ref={hostRef}
        className="w-full min-h-[44px] rounded-lg border border-[#CED9CC] bg-white focus-within:ring-2 focus-within:ring-[#1E5631]/30 focus-within:border-[#1E5631] overflow-visible"
      />
      {!placesLib && (
        <div className="absolute inset-0 flex items-center gap-2 px-3 text-xs text-[#5E7064] bg-white rounded-lg border border-[#CED9CC] pointer-events-none">
          <Search className="w-3.5 h-3.5 shrink-0" />
          <span>{isKn ? 'ಸ್ಥಳ ಹುಡುಕಾಟ ಲೋಡ್ ಆಗುತ್ತಿದೆ...' : 'Loading place search...'}</span>
        </div>
      )}
    </div>
  );
};

interface BoundaryOverlayProps {
  points: LatLngPoint[];
  isDrawing: boolean;
  onPointsEdited: (nextPoints: LatLngPoint[]) => void;
  onSphericalArea: (sqm: number | null) => void;
  fitToken: number;
  containerEl: HTMLDivElement | null;
}

const BoundaryOverlay: React.FC<BoundaryOverlayProps> = ({
  points,
  isDrawing,
  onPointsEdited,
  onSphericalArea,
  fitToken,
  containerEl,
}) => {
  const map = useMap();
  const geometryLib = useMapsLibrary('geometry');
  const polygonRef = useRef<google.maps.Polygon | null>(null);
  const dottedOutlineRef = useRef<google.maps.Polyline | null>(null);
  const pathListenersRef = useRef<google.maps.MapsEventListener[]>([]);
  const isSyncingFromMapRef = useRef(false);
  const lastFitTokenRef = useRef(-1);

  const onPointsEditedRef = useRef(onPointsEdited);
  const onSphericalAreaRef = useRef(onSphericalArea);
  onPointsEditedRef.current = onPointsEdited;
  onSphericalAreaRef.current = onSphericalArea;

  const updateDottedLine = useCallback(
    (pts: LatLngPoint[], closeLoop: boolean) => {
      if (!map) return;
      if (pts.length < 2) {
        if (dottedOutlineRef.current) {
          dottedOutlineRef.current.setMap(null);
          dottedOutlineRef.current = null;
        }
        return;
      }
      const path = closeLoop && pts.length >= 3 ? [...pts, pts[0]] : pts;
      const dottedIcon: google.maps.IconSequence = {
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          fillOpacity: 1,
          fillColor: '#dc2626',
          strokeColor: '#ffffff',
          strokeWeight: 0.8,
          scale: 2.8,
        },
        offset: '0',
        repeat: '11px',
      };

      if (!dottedOutlineRef.current) {
        dottedOutlineRef.current = new google.maps.Polyline({
          map,
          path,
          strokeOpacity: 0,
          icons: [dottedIcon],
          clickable: false,
          zIndex: 20,
        });
      } else {
        dottedOutlineRef.current.setPath(path);
        dottedOutlineRef.current.setOptions({ icons: [dottedIcon], map });
      }
    },
    [map]
  );

  // Compute area using google.maps.geometry.spherical.computeArea whenever points or library change
  useEffect(() => {
    if (!geometryLib || points.length < 3) {
      onSphericalAreaRef.current(null);
      return;
    }
    try {
      const latLngs = points.map((p) => new google.maps.LatLng(p.lat, p.lng));
      const sqm = geometryLib.spherical.computeArea(latLngs);
      onSphericalAreaRef.current(Number.isFinite(sqm) ? sqm : null);
    } catch {
      onSphericalAreaRef.current(null);
    }
  }, [geometryLib, points]);

  // Manage editable polygon + dotted red outline overlay
  useEffect(() => {
    if (!map) return;

    const clearPathListeners = () => {
      pathListenersRef.current.forEach((l) => l.remove());
      pathListenersRef.current = [];
    };

    if (points.length < 3) {
      clearPathListeners();
      if (polygonRef.current) {
        polygonRef.current.setMap(null);
        polygonRef.current = null;
      }
      updateDottedLine(points, false);
      return;
    }

    // Create polygon once when transitioning to >= 3 corners
    if (!polygonRef.current) {
      const poly = new google.maps.Polygon({
        map,
        paths: points,
        fillColor: '#ef4444',
        fillOpacity: 0.18,
        strokeColor: '#dc2626',
        strokeOpacity: 0,
        strokeWeight: 3,
        editable: true,
        draggable: false,
        geodesic: true,
        clickable: !isDrawing,
        zIndex: 10,
      });
      polygonRef.current = poly;
    } else {
      polygonRef.current.setOptions({
        map,
        editable: true,
        clickable: !isDrawing,
      });
      // Only push path from React state when change didn't originate from dragging a vertex
      if (!isSyncingFromMapRef.current) {
        polygonRef.current.setPaths(points);
      }
    }
    isSyncingFromMapRef.current = false;
    updateDottedLine(points, true);

    clearPathListeners();
    const path = polygonRef.current.getPath();
    const readVertices = () => {
      const next: LatLngPoint[] = [];
      for (let i = 0; i < path.getLength(); i++) {
        const ll = path.getAt(i);
        next.push({ lat: ll.lat(), lng: ll.lng() });
      }
      isSyncingFromMapRef.current = true;
      updateDottedLine(next, next.length >= 3);
      onPointsEditedRef.current(next);
    };

    pathListenersRef.current = [
      path.addListener('set_at', readVertices),
      path.addListener('insert_at', readVertices),
      path.addListener('remove_at', readVertices),
    ];

    if (fitToken !== lastFitTokenRef.current) {
      lastFitTokenRef.current = fitToken;
      const bounds = new google.maps.LatLngBounds();
      points.forEach((p) => bounds.extend(p));
      if (!bounds.isEmpty()) {
        map.fitBounds(bounds, { top: 44, right: 44, bottom: 44, left: 44 });
      }
    }
  }, [map, points, isDrawing, fitToken, updateDottedLine]);

  // Ensure resize handling inside hidden tabs / modals / mobile rotations
  useEffect(() => {
    if (!map || !containerEl) return;

    const triggerResize = () => {
      google.maps.event.trigger(map, 'resize');
      if (points.length >= 3 && polygonRef.current) {
        const bounds = new google.maps.LatLngBounds();
        points.forEach((p) => bounds.extend(p));
        if (!bounds.isEmpty()) {
          map.fitBounds(bounds, { top: 44, right: 44, bottom: 44, left: 44 });
        }
      }
    };

    const t = window.setTimeout(triggerResize, 250);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        google.maps.event.trigger(map, 'resize');
      });
      ro.observe(containerEl);
    }

    let io: IntersectionObserver | null = null;
    let seenVisible = false;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          google.maps.event.trigger(map, 'resize');
          if (!seenVisible) {
            seenVisible = true;
            triggerResize();
          }
        }
      });
      io.observe(containerEl);
    }

    return () => {
      window.clearTimeout(t);
      ro?.disconnect();
      io?.disconnect();
    };
  }, [map, containerEl, points.length]);

  useEffect(() => {
    return () => {
      pathListenersRef.current.forEach((l) => l.remove());
      pathListenersRef.current = [];
      if (polygonRef.current) {
        polygonRef.current.setMap(null);
        polygonRef.current = null;
      }
      if (dottedOutlineRef.current) {
        dottedOutlineRef.current.setMap(null);
        dottedOutlineRef.current = null;
      }
    };
  }, []);

  return null;
};

interface MapCameraControllerProps {
  focusCommand: {
    id: number;
    center?: LatLngPoint;
    zoom?: number;
    viewport?: google.maps.LatLngBounds | null;
  } | null;
}

const MapCameraController: React.FC<MapCameraControllerProps> = ({ focusCommand }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || !focusCommand) return;
    if (focusCommand.viewport && !focusCommand.viewport.isEmpty()) {
      map.fitBounds(focusCommand.viewport);
      return;
    }
    if (focusCommand.center) {
      map.setCenter(focusCommand.center);
      map.setZoom(focusCommand.zoom ?? 17);
    }
  }, [map, focusCommand]);

  return null;
};

export const FarmBoundaryMap: React.FC<FarmBoundaryMapProps> = ({
  language,
  initialBoundaryGeoJson,
  initialCenter,
  farmName,
  mode = 'standalone',
  heightClassName = 'h-[360px] sm:h-[420px]',
  onSaveBoundary,
  onBoundaryChange,
}) => {
  const isKn = language === 'kn';
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const onBoundaryChangeRef = useRef(onBoundaryChange);
  onBoundaryChangeRef.current = onBoundaryChange;

  const [points, setPoints] = useState<LatLngPoint[]>(() =>
    parseBoundaryGeoJson(initialBoundaryGeoJson)
  );
  const [sphericalSqm, setSphericalSqm] = useState<number | null>(null);
  const [isDrawing, setIsDrawing] = useState<boolean>(
    () => parseBoundaryGeoJson(initialBoundaryGeoJson).length < 3
  );
  const [fitToken, setFitToken] = useState(1);
  const [focusCommand, setFocusCommand] = useState<{
    id: number;
    center?: LatLngPoint;
    zoom?: number;
    viewport?: google.maps.LatLngBounds | null;
  } | null>(null);
  const [searchPin, setSearchPin] = useState<{ pos: LatLngPoint; label: string } | null>(null);
  const [userPin, setUserPin] = useState<LatLngPoint | null>(null);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [mapsLoadError, setMapsLoadError] = useState(false);

  // Listen for Google Maps auth / quota errors dispatched from main.tsx
  useEffect(() => {
    const onQuotaOrAuth = () => setMapsLoadError(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaOrAuth);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaOrAuth);
  }, []);

  // Re-sync when switching between saved farms
  useEffect(() => {
    const parsed = parseBoundaryGeoJson(initialBoundaryGeoJson);
    setPoints(parsed);
    setSphericalSqm(null);
    setDirty(false);
    setErrorMessage('');
    setStatusMessage('');
    setIsDrawing(parsed.length < 3);
    if (parsed.length >= 3) {
      setFitToken((t) => t + 1);
    } else if (
      initialCenter &&
      Number.isFinite(initialCenter.lat) &&
      Number.isFinite(initialCenter.lng)
    ) {
      setFocusCommand({
        id: Date.now(),
        center: { lat: initialCenter.lat, lng: initialCenter.lng },
        zoom: 16,
      });
    }
  }, [initialBoundaryGeoJson, initialCenter?.lat, initialCenter?.lng]);

  const defaultCenter = useMemo<LatLngPoint>(() => {
    if (points.length >= 1) return points[0];
    if (initialCenter && Number.isFinite(initialCenter.lat) && Number.isFinite(initialCenter.lng)) {
      return { lat: initialCenter.lat, lng: initialCenter.lng };
    }
    return DEFAULT_INDIA_CENTER;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const defaultZoom = points.length >= 3 ? 17 : initialCenter ? 15 : 12;

  const fallbackMetrics = useMemo(() => computeBoundaryMetrics(points), [points]);
  const metrics = useMemo(() => {
    if (points.length < 3) return null;
    if (sphericalSqm !== null) {
      return computeMetricsFromSqm(points, sphericalSqm);
    }
    return fallbackMetrics;
  }, [points, sphericalSqm, fallbackMetrics]);

  const areaText = useMemo(
    () => (metrics ? formatAcresAndGuntas(language, metrics) : null),
    [language, metrics]
  );

  const emitChange = useCallback(
    (nextPoints: LatLngPoint[], markDirty: boolean, sqmOverride?: number | null) => {
      setPoints(nextPoints);
      if (markDirty) setDirty(true);
      const payload =
        nextPoints.length >= 3
          ? buildPayloadWithOptionalSqm(
              nextPoints,
              sqmOverride !== undefined ? sqmOverride : sphericalSqm
            )
          : null;
      onBoundaryChangeRef.current?.(payload);
    },
    [sphericalSqm]
  );

  const handleSphericalArea = useCallback(
    (sqm: number | null) => {
      setSphericalSqm(sqm);
      if (points.length >= 3 && sqm !== null) {
        const payload = buildPayloadWithOptionalSqm(points, sqm);
        onBoundaryChangeRef.current?.(payload);
      }
    },
    [points]
  );

  const handleMapClick = useCallback(
    (event: MapMouseEvent) => {
      if (!isDrawing) return;
      const latLng = event.detail.latLng;
      if (!latLng) return;
      const nextPt: LatLngPoint = { lat: latLng.lat, lng: latLng.lng };
      const nextPoints = [...points, nextPt];
      setErrorMessage('');
      emitChange(nextPoints, true, null);
      if (nextPoints.length < 3) {
        setStatusMessage(
          isKn
            ? `${nextPoints.length} ಮೂಲೆ ಗುರುತಿಸಲಾಗಿದೆ. ಕನಿಷ್ಠ 3 ಮೂಲೆಗಳನ್ನು ಒತ್ತಿರಿ.`
            : `${nextPoints.length} ${nextPoints.length === 1 ? 'corner' : 'corners'} placed. Tap at least ${3 - nextPoints.length} more.`
        );
      } else {
        setStatusMessage(
          isKn
            ? 'ಮೂಲೆಗಳನ್ನು ಸರಿಪಡಿಸಲು ಚುಕ್ಕೆಗಳನ್ನು ಎಳೆಯಿರಿ, ಇನ್ನಷ್ಟು ಮೂಲೆಗಳನ್ನು ಸೇರಿಸಿ ಅಥವಾ "ನನ್ನ ಹೊಲ ಉಳಿಸಿ" ಒತ್ತಿರಿ.'
            : 'Drag any white corner handle to fine-tune, tap to add more corners, or press "Save my farm".'
        );
      }
    },
    [isDrawing, points, emitChange, isKn]
  );

  const handlePointsEdited = useCallback(
    (nextPoints: LatLngPoint[]) => {
      setErrorMessage('');
      emitChange(nextPoints, true, null);
    },
    [emitChange]
  );

  const handleStartMarkLand = () => {
    setErrorMessage('');
    setIsDrawing(true);
    setStatusMessage(
      isKn
        ? 'ನಿಮ್ಮ ಹೊಲದ ಪ್ರತಿ ಮೂಲೆಯನ್ನು ನಕ್ಷೆಯ ಮೇಲೆ ಒತ್ತಿರಿ (ಕನಿಷ್ಠ 3).'
        : 'Tap each corner of your field on the satellite map (minimum 3 corners).'
    );
  };

  const handleFinishDrawing = () => {
    if (points.length < 3) {
      setErrorMessage(
        isKn
          ? 'ಗಡಿ ಪೂರ್ಣಗೊಳಿಸಲು ಕನಿಷ್ಠ 3 ಮೂಲೆಗಳನ್ನು ಗುರುತಿಸಿ.'
          : 'Please tap at least 3 corners of your field before finishing.'
      );
      return;
    }
    setIsDrawing(false);
    setErrorMessage('');
    setStatusMessage(
      isKn
        ? 'ಗಡಿ ಸಿದ್ಧವಾಗಿದೆ. ಸರಿಪಡಿಸಲು ಯಾವುದೇ ಮೂಲೆಯನ್ನು ಎಳೆಯಿರಿ ಅಥವಾ "ನನ್ನ ಹೊಲ ಉಳಿಸಿ" ಒತ್ತಿರಿ.'
        : 'Boundary ready. Drag any corner to adjust, or press "Save my farm".'
    );
  };

  const handleUndo = () => {
    setErrorMessage('');
    if (points.length === 0) return;
    const nextPoints = points.slice(0, -1);
    emitChange(nextPoints, true, null);
    if (nextPoints.length < 3) {
      setSphericalSqm(null);
      setIsDrawing(true);
    }
    setStatusMessage(
      isKn ? 'ಕೊನೆಯ ಮೂಲೆಯನ್ನು ತೆಗೆಯಲಾಗಿದೆ.' : 'Removed the last corner point.'
    );
  };

  const handleClear = () => {
    setErrorMessage('');
    setSphericalSqm(null);
    emitChange([], true, null);
    setIsDrawing(true);
    setStatusMessage(
      isKn
        ? 'ಹಳೆಯ ಗಡಿಯನ್ನು ಅಳಿಸಲಾಗಿದೆ. ಹೊಸ ಗಡಿ ಗುರುತಿಸಲು ಹೊಲದ ಮೂಲೆಗಳನ್ನು ಒತ್ತಿರಿ.'
        : 'Boundary cleared. Tap each corner of your field to redraw.'
    );
  };

  const handleUseMyLocation = () => {
    setErrorMessage('');
    setStatusMessage('');

    if (!navigator.geolocation) {
      setErrorMessage(
        isKn
          ? 'ಈ ಫೋನ್/ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಸ್ಥಳ (GPS) ಸೌಲಭ್ಯ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಮೇಲಿನ ಪೆಟ್ಟಿಗೆಯಲ್ಲಿ ಗ್ರಾಮವನ್ನು ಹುಡುಕಿ.'
          : 'Location (GPS) is not supported on this browser. Please search your village or landmark above.'
      );
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const loc: LatLngPoint = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setUserPin(loc);
        setFocusCommand({ id: Date.now(), center: loc, zoom: 18 });
        setStatusMessage(
          isKn
            ? 'ನಿಮ್ಮ ಸ್ಥಳಕ್ಕೆ ನಕ್ಷೆಯನ್ನು ತಂದಿದ್ದೇವೆ. ಈಗ ನಿಮ್ಮ ಹೊಲದ ಮೂಲೆಗಳನ್ನು ಒತ್ತಿರಿ.'
            : 'Centered on your location. Tap each corner of your field to mark the boundary.'
        );
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setErrorMessage(
            isKn
              ? 'ಸ್ಥಳದ ಅನುಮತಿಯನ್ನು ನಿರಾಕರಿಸಲಾಗಿದೆ. ಬ್ರೌಸರ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳಲ್ಲಿ Location ಅನುಮತಿ ನೀಡಿ ಅಥವಾ ಮೇಲಿನ ಹುಡುಕಾಟ ಪೆಟ್ಟಿಗೆಯಲ್ಲಿ ನಿಮ್ಮ ಗ್ರಾಮವನ್ನು ಹುಡುಕಿ.'
              : 'Location permission was denied. Please allow location access in your browser settings or search your village/landmark above.'
          );
        } else if (err.code === err.TIMEOUT) {
          setErrorMessage(
            isKn
              ? 'ಸ್ಥಳ ಪಡೆಯಲು ಹೆಚ್ಚು ಸಮಯ ತೆಗೆದುಕೊಂಡಿದೆ. ತೆರೆದ ಜಾಗದಲ್ಲಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಗ್ರಾಮದ ಹೆಸರನ್ನು ಹುಡುಕಿ.'
              : 'Location request timed out. Please try again outdoors or search your village name.'
          );
        } else {
          setErrorMessage(
            isKn
              ? 'ನಿಮ್ಮ ಸ್ಥಳವನ್ನು ಕಂಡುಹಿಡಿಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಗ್ರಾಮ, ದೇವಾಲಯ ಅಥವಾ ಶಾಲೆಯ ಹೆಸರನ್ನು ಹುಡುಕಿ.'
              : 'Unable to determine your location right now. Please search a village, temple, or landmark.'
          );
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const handlePlaceSelected = useCallback(
    (loc: LatLngPoint, label: string, viewport?: google.maps.LatLngBounds | null) => {
      setErrorMessage('');
      setSearchPin({ pos: loc, label });
      if (viewport && !viewport.isEmpty()) {
        setFocusCommand({ id: Date.now(), viewport });
      } else {
        setFocusCommand({ id: Date.now(), center: loc, zoom: 17 });
      }
      setStatusMessage(
        isKn
          ? `${label ? `${label} — ` : ''}ನಕ್ಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿದ ಸ್ಥಳಕ್ಕೆ ತಂದಿದ್ದೇವೆ. ಹೊಲದ ಮೂಲೆಗಳನ್ನು ಒತ್ತಿರಿ.`
          : `${label ? `${label} — ` : ''}Map moved to selected place. Zoom in if needed and tap your field corners.`
      );
    },
    [isKn]
  );

  const handleSave = async () => {
    setErrorMessage('');
    setStatusMessage('');

    if (points.length < 3) {
      setErrorMessage(
        isKn
          ? 'ಉಳಿಸುವ ಮೊದಲು ಹೊಲದ ಕನಿಷ್ಠ 3 ಮೂಲೆಗಳನ್ನು ಗುರುತಿಸಿ.'
          : 'Please mark at least 3 corners of your field before saving.'
      );
      return;
    }

    const payload = buildPayloadWithOptionalSqm(points, sphericalSqm);
    if (!payload) {
      setErrorMessage(
        isKn
          ? 'ಗಡಿಯನ್ನು ಉಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಸರಿಯಾದ ಮೂಲೆಗಳನ್ನು ಗುರುತಿಸಿ.'
          : 'Could not compute a valid boundary. Please redraw your field corners.'
      );
      return;
    }

    if (mode === 'form') {
      onBoundaryChange?.(payload);
      setDirty(false);
      setStatusMessage(
        isKn
          ? 'ಗಡಿ ಸಿದ್ಧವಾಗಿದೆ! ಕೆಳಗಿನ "ಹೊಲ ಉಳಿಸಿ" ಬಟನ್ ಒತ್ತಿ ನಿಮ್ಮ ಹೊಲವನ್ನು ಉಳಿಸಿ.'
          : 'Boundary ready! Click "Save Farm" below to save your farm and map boundary.'
      );
      return;
    }

    if (!onSaveBoundary) return;
    setSaving(true);
    try {
      await onSaveBoundary(payload);
      setDirty(false);
      setIsDrawing(false);
      setStatusMessage(
        isKn
          ? 'ನಿಮ್ಮ ಹೊಲದ ಗಡಿಯನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಉಳಿಸಲಾಗಿದೆ!'
          : 'Your farm boundary has been saved!'
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      setErrorMessage(
        msg ||
          (isKn ? 'ಹೊಲದ ಗಡಿಯನ್ನು ಉಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.' : 'Failed to save your farm boundary.')
      );
    } finally {
      setSaving(false);
    }
  };

  // Clear error state if API key is missing or Google Maps failed to load
  if (!MAPS_API_KEY || mapsLoadError) {
    return (
      <div className="p-5 rounded-xl bg-red-50 border border-red-200 text-red-950 space-y-2.5">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-sm font-semibold">
              {!MAPS_API_KEY
                ? isKn
                  ? 'Google Maps API ಕೀ ಲಭ್ಯವಿಲ್ಲ'
                  : 'Google Maps API key is missing'
                : isKn
                  ? 'Google Maps ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ'
                  : 'Google Maps failed to load'}
            </h3>
            <p className="text-xs leading-relaxed text-red-900">
              {!MAPS_API_KEY
                ? isKn
                  ? 'ದಯವಿಟ್ಟು Vercel ಪರಿಸರ ವೇರಿಯೇಬಲ್‌ಗಳಲ್ಲಿ VITE_GOOGLE_MAPS_API_KEY ಅನ್ನು ಸೇರಿಸಿ ಮತ್ತು Maps JavaScript API ಹಾಗೂ Places API (New) ಸಕ್ರಿಯಗೊಳಿಸಿ.'
                  : 'Please set the environment variable VITE_GOOGLE_MAPS_API_KEY (and enable Maps JavaScript API + Places API (New) in Google Cloud), then redeploy.'
                : isKn
                  ? 'API ಕೀ ಮಿತಿ ಮೀರಿದೆ, ತಪ್ಪಾಗಿದೆ ಅಥವಾ Maps JavaScript API / Places API (New) ಸಕ್ರಿಯವಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ನಿಮ್ಮ Google Cloud ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.'
                  : 'The Google Maps API key may be invalid, over quota, or missing Maps JavaScript API / Places API (New) access. Please check your Google Cloud Console configuration and billing.'}
            </p>
          </div>
        </div>
        {areaText && metrics && (
          <div className="pt-2 border-t border-red-200/80 text-xs text-red-900">
            {isKn ? 'ಉಳಿಸಿದ ಹೊಲದ ವಿಸ್ತೀರ್ಣ: ' : 'Saved farm area still preserved: '}
            <span className="font-semibold">{areaText.primary}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <APIProvider
      apiKey={MAPS_API_KEY}
      region="IN"
      language={isKn ? 'kn' : 'en'}
      libraries={['places', 'geometry']}
      onError={() => setMapsLoadError(true)}
    >
      <div className="space-y-4">
        {/* Search (Places API New PlaceAutocompleteElement) + Use My Location */}
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
          <PlaceSearchBox
            language={language}
            onPlaceSelected={handlePlaceSelected}
            onError={setErrorMessage}
          />

          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={locating}
            className="min-h-[44px] px-4 py-2.5 rounded-lg border border-[#1E5631] bg-[#EEF6F0] text-[#143D22] text-sm font-medium hover:bg-[#dfeee2] disabled:opacity-60 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {locating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LocateFixed className="w-4 h-4" />
            )}
            <span>{isKn ? 'ನನ್ನ ಸ್ಥಳ ಬಳಸಿ' : 'Use my location'}</span>
          </button>
        </div>

        {/* Google Maps Hybrid Satellite View */}
        <div
          ref={mapContainerRef}
          className={`relative w-full ${heightClassName} rounded-xl overflow-hidden border border-[#CED9CC] bg-[#E8EDE7]`}
        >
          <GoogleMap
            defaultCenter={defaultCenter}
            defaultZoom={defaultZoom}
            mapTypeId="hybrid"
            mapId="DEMO_MAP_ID"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            gestureHandling="greedy"
            streetViewControl={false}
            fullscreenControl={true}
            mapTypeControl={true}
            onClick={handleMapClick}
            className="w-full h-full"
          >
            <MapCameraController focusCommand={focusCommand} />
            <BoundaryOverlay
              points={points}
              isDrawing={isDrawing}
              onPointsEdited={handlePointsEdited}
              onSphericalArea={handleSphericalArea}
              fitToken={fitToken}
              containerEl={mapContainerRef.current}
            />

            {/* Show small markers while placing the first 1-2 corners */}
            {points.length > 0 &&
              points.length < 3 &&
              points.map((pt, idx) => (
                <AdvancedMarker key={`draft-pt-${idx}`} position={pt}>
                  <div className="w-4 h-4 rounded-full bg-red-600 border-2 border-white shadow-md flex items-center justify-center text-[9px] font-bold text-white">
                    {idx + 1}
                  </div>
                </AdvancedMarker>
              ))}

            {searchPin && (
              <AdvancedMarker position={searchPin.pos} title={searchPin.label || 'Selected place'}>
                <Pin background="#143D22" borderColor="#ffffff" glyphColor="#ffffff" />
              </AdvancedMarker>
            )}

            {userPin && (
              <AdvancedMarker
                position={userPin}
                title={isKn ? 'ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಸ್ಥಳ' : 'Your current location'}
              >
                <div className="w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow-md ring-4 ring-blue-500/25" />
              </AdvancedMarker>
            )}
          </GoogleMap>

          {farmName && points.length >= 3 && !isDrawing && (
            <div className="absolute top-3 left-3 z-10 px-3 py-1.5 rounded-lg bg-white/95 border border-[#DCE5DA] shadow-sm text-xs font-medium text-[#142019] max-w-[70%] truncate pointer-events-none flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-red-600 shrink-0" />
              <span className="truncate">{farmName}</span>
            </div>
          )}

          {isDrawing && (
            <div className="absolute top-3 left-3 right-3 sm:right-auto z-10 px-3.5 py-2 rounded-lg bg-[#143D22]/95 text-white text-xs sm:text-sm font-medium shadow-md pointer-events-none">
              {isKn
                ? `ಮೂಲೆಗಳನ್ನು ಒತ್ತಿರಿ: ${points.length} ಗುರುತಿಸಲಾಗಿದೆ (ಕನಿಷ್ಠ 3)`
                : `Tap field corners: ${points.length} placed (min 3)`}
            </div>
          )}
        </div>

        {/* Live Area Readout */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-4 rounded-xl bg-[#F6F8F5] border border-[#DCE5DA]">
            <p className="text-xs font-medium text-[#5E7064]">
              {isKn ? 'ಅಂದಾಜು ಹೊಲದ ವಿಸ್ತೀರ್ಣ' : 'Estimated Farm Area'}
            </p>
            {areaText && metrics ? (
              <>
                <p className="font-display text-2xl font-bold text-[#142019] mt-1 tabular-nums">
                  {areaText.primary}
                </p>
                <p className="text-xs text-[#4A5B50] mt-0.5 font-mono tabular-nums">
                  {areaText.secondary} · {Math.round(metrics.sqm).toLocaleString('en-IN')}{' '}
                  {isKn ? 'ಚ.ಮೀ' : 'm²'}
                </p>
              </>
            ) : (
              <p className="text-sm text-[#5E7064] mt-1">
                {points.length > 0 && points.length < 3
                  ? isKn
                    ? `ಇನ್ನೂ ${3 - points.length} ಮೂಲೆ ಗುರುತಿಸಿ (ಕನಿಷ್ಠ 3 ಬೇಕು).`
                    : `Tap ${3 - points.length} more ${3 - points.length === 1 ? 'corner' : 'corners'} (minimum 3 needed).`
                  : isKn
                    ? 'ನಕ್ಷೆಯ ಮೇಲೆ ಹೊಲದ ಮೂಲೆಗಳನ್ನು ಒತ್ತಿ ಗಡಿ ಗುರುತಿಸಿ.'
                    : 'Tap each corner of your field on the map to draw your boundary.'}
              </p>
            )}
          </div>

          <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-950">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                {isKn ? 'ಅಂದಾಜು ಮಾಹಿತಿ ಮಾತ್ರ' : 'Approximate Area Only'}
              </p>
              <p className="mt-0.5 leading-relaxed">
                {isKn
                  ? 'ನೀವು ಗುರುತಿಸಿದ ಗಡಿಯು ಅಂದಾಜಾಗಿದೆ ಮತ್ತು ಇದು ಕಾನೂನುಬದ್ಧ ಭೂ ಸರ್ವೆ (Survey) ಅಲ್ಲ. 1 ಎಕರೆ = 40 ಗುಂಟೆ.'
                  : 'The drawn boundary is approximate and is not a legal land survey. (1 acre = 40 guntas.)'}
              </p>
            </div>
          </div>
        </div>

        {/* Feedback Messages */}
        {errorMessage && (
          <div
            role="alert"
            className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-900"
          >
            {errorMessage}
          </div>
        )}

        {statusMessage && !errorMessage && (
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Large Farmer-Friendly Drawing Controls */}
        <div className="flex flex-wrap gap-2.5">
          {!isDrawing ? (
            <button
              type="button"
              onClick={handleStartMarkLand}
              className="min-h-[46px] px-4 py-2.5 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] inline-flex items-center gap-2 cursor-pointer"
            >
              <Pentagon className="w-4 h-4" />
              <span>
                {points.length >= 3
                  ? isKn
                    ? 'ಹೆಚ್ಚು ಮೂಲೆ ಸೇರಿಸಿ'
                    : 'Add corners'
                  : isKn
                    ? 'ಭೂಮಿ ಗುರುತಿಸಿ'
                    : 'Mark my land'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinishDrawing}
              disabled={points.length < 3}
              className="min-h-[46px] px-4 py-2.5 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{isKn ? 'ಗಡಿ ಪೂರ್ಣಗೊಳಿಸಿ' : 'Finish boundary'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleUndo}
            disabled={points.length === 0}
            className="min-h-[46px] px-4 py-2.5 rounded-lg border border-[#CED9CC] bg-white text-sm font-medium text-[#142019] hover:bg-[#F2F6F1] disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
            <span>{isKn ? 'ಕೊನೆಯ ಮೂಲೆ ತೆಗೆಯಿರಿ' : 'Undo'}</span>
          </button>

          <button
            type="button"
            onClick={handleClear}
            disabled={points.length === 0}
            className="min-h-[46px] px-4 py-2.5 rounded-lg border border-red-200 bg-red-50 text-sm font-medium text-red-800 hover:bg-red-100 disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>{isKn ? 'ಅಳಿಸಿ ಮತ್ತು ಮತ್ತೆ ಬರೆಯಿರಿ' : 'Clear'}</span>
          </button>

          {mode === 'standalone' && onSaveBoundary && (
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving || points.length < 3}
              className="min-h-[46px] px-5 py-2.5 rounded-lg bg-[#143D22] text-white text-sm font-semibold hover:bg-[#0e2a17] disabled:opacity-50 inline-flex items-center gap-2 ml-auto cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>
                {saving
                  ? isKn
                    ? 'ಉಳಿಸಲಾಗುತ್ತಿದೆ...'
                    : 'Saving...'
                  : dirty
                    ? isKn
                      ? 'ನನ್ನ ಹೊಲ ಉಳಿಸಿ'
                      : 'Save my farm'
                    : isKn
                      ? 'ನನ್ನ ಹೊಲ ಉಳಿಸಿ'
                      : 'Save my farm'}
              </span>
            </button>
          )}

          {mode === 'form' && points.length >= 3 && (
            <button
              type="button"
              onClick={() => void handleSave()}
              className="min-h-[46px] px-4 py-2.5 rounded-lg bg-[#EEF6F0] border border-[#1E5631] text-[#143D22] text-sm font-medium hover:bg-[#dfeee2] inline-flex items-center gap-2 ml-auto cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{isKn ? 'ಗಡಿ ದೃಢೀಕರಿಸಿ' : 'Confirm boundary'}</span>
            </button>
          )}
        </div>
      </div>
    </APIProvider>
  );
};
