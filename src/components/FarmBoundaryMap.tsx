import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import '@geoman-io/leaflet-geoman-free';
import '@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  LocateFixed,
  Loader2,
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
  LatLngPoint,
  parseBoundaryGeoJson,
} from '../lib/geoBoundary';
import { FarmBoundarySavePayload, LanguageCode } from '../types';

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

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

const DEFAULT_INDIA_VIEW: [number, number] = [12.2958, 76.6394]; // Mysuru region fallback view (no boundary drawn)
const ESRI_SATELLITE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const ESRI_ATTRIBUTION =
  'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community';

const BOUNDARY_STYLE: L.PathOptions = {
  color: '#dc2626',
  weight: 3,
  dashArray: '8, 6',
  fillColor: '#ef4444',
  fillOpacity: 0.18,
};

function createPinIcon(color: string): L.DivIcon {
  return L.divIcon({
    className: 'agrismart-map-pin',
    html: `<span style="display:block;width:16px;height:16px;border-radius:9999px;background:${color};border:3px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.45);"></span>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

function extractPolygonLatLngs(layer: L.Polygon): LatLngPoint[] {
  const raw = layer.getLatLngs();
  const ring = Array.isArray(raw[0]) ? (raw[0] as L.LatLng[]) : (raw as L.LatLng[]);
  if (!Array.isArray(ring)) return [];
  return ring
    .filter((ll) => ll && typeof ll.lat === 'number' && typeof ll.lng === 'number')
    .map((ll) => ({ lat: ll.lat, lng: ll.lng }));
}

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

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const polygonRef = useRef<L.Polygon | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const workingVerticesRef = useRef<LatLngPoint[]>([]);
  const onBoundaryChangeRef = useRef(onBoundaryChange);
  onBoundaryChangeRef.current = onBoundaryChange;

  const [points, setPoints] = useState<LatLngPoint[]>(() =>
    parseBoundaryGeoJson(initialBoundaryGeoJson)
  );
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawingCount, setDrawingCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<NominatimResult[]>([]);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const metrics = useMemo(() => computeBoundaryMetrics(points), [points]);
  const areaText = useMemo(
    () => (metrics ? formatAcresAndGuntas(language, metrics) : null),
    [language, metrics]
  );

  const emitChange = useCallback((nextPoints: LatLngPoint[], markDirty: boolean) => {
    setPoints(nextPoints);
    if (markDirty) setDirty(true);
    const payload = nextPoints.length >= 3 ? buildBoundaryPayload(nextPoints) : null;
    onBoundaryChangeRef.current?.(payload);
  }, []);

  const attachPolygonListeners = useCallback(
    (poly: L.Polygon) => {
      const syncFromLayer = () => {
        const nextPts = extractPolygonLatLngs(poly);
        emitChange(nextPts, true);
        setErrorMessage('');
      };

      const pmPoly = poly as unknown as {
        pm?: {
          enable: (opts?: Record<string, unknown>) => void;
          disable: () => void;
        };
      };

      pmPoly.pm?.enable({
        allowSelfIntersection: false,
        preventMarkerRemoval: false,
        snappable: true,
        snapDistance: 12,
      });

      poly.on('pm:edit', syncFromLayer);
      poly.on('pm:markerdrag', syncFromLayer);
      poly.on('pm:markerdragend', syncFromLayer);
      poly.on('pm:vertexadded', syncFromLayer);
      poly.on('pm:vertexremoved', syncFromLayer);
      poly.on('pm:dragend', syncFromLayer);
    },
    [emitChange]
  );

  const renderSavedPolygon = useCallback(
    (map: L.Map, pts: LatLngPoint[], fit: boolean) => {
      if (polygonRef.current) {
        map.removeLayer(polygonRef.current);
        polygonRef.current = null;
      }
      if (pts.length < 3) return;

      const latlngs = pts.map((p) => [p.lat, p.lng] as [number, number]);
      const poly = L.polygon(latlngs, BOUNDARY_STYLE).addTo(map);
      polygonRef.current = poly;
      attachPolygonListeners(poly);

      if (fit) {
        const bounds = poly.getBounds();
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [40, 40], maxZoom: 19 });
        }
      }
    },
    [attachPolygonListeners]
  );

  const startDrawMode = useCallback(() => {
    const map = mapRef.current as unknown as {
      pm?: {
        enableDraw: (shape: string, opts?: Record<string, unknown>) => void;
        disableDraw: () => void;
      };
    } | null;
    if (!map?.pm) return;

    setErrorMessage('');
    setStatusMessage(
      isKn
        ? 'ನಿಮ್ಮ ಹೊಲದ ಪ್ರತಿ ಮೂಲೆಯನ್ನು ನಕ್ಷೆಯ ಮೇಲೆ ಒತ್ತಿರಿ. ಮುಗಿಸಲು ಮೊದಲ ಚುಕ್ಕೆಯನ್ನು ಅಥವಾ "ಗಡಿ ಪೂರ್ಣಗೊಳಿಸಿ" ಬಟನ್ ಒತ್ತಿರಿ.'
        : 'Tap each corner of your field on the map. Tap the first dot or press "Finish boundary" when done.'
    );
    workingVerticesRef.current = [];
    setDrawingCount(0);
    setIsDrawing(true);

    map.pm.enableDraw('Polygon', {
      snappable: true,
      snapDistance: 15,
      allowSelfIntersection: false,
      finishOn: null,
      templineStyle: { color: '#dc2626', weight: 3, dashArray: '8, 6' },
      hintlineStyle: { color: '#dc2626', weight: 2, dashArray: '5, 5' },
      pathOptions: BOUNDARY_STYLE,
    });
  }, [isKn]);

  const stopDrawMode = useCallback(() => {
    const map = mapRef.current as unknown as {
      pm?: { disableDraw: () => void };
    } | null;
    map?.pm?.disableDraw();
    setIsDrawing(false);
    setDrawingCount(0);
    workingVerticesRef.current = [];
  }, []);

  // Initialize Leaflet + Geoman map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const initialPts = parseBoundaryGeoJson(initialBoundaryGeoJson);
    const centerLatLng: [number, number] =
      initialCenter && Number.isFinite(initialCenter.lat) && Number.isFinite(initialCenter.lng)
        ? [initialCenter.lat, initialCenter.lng]
        : DEFAULT_INDIA_VIEW;
    const startZoom = initialPts.length >= 3 ? 17 : initialCenter ? 15 : 12;

    const map = L.map(el, {
      center: centerLatLng,
      zoom: startZoom,
      zoomControl: true,
      attributionControl: true,
      maxZoom: 21,
      minZoom: 4,
    });

    L.tileLayer(ESRI_SATELLITE_URL, {
      attribution: ESRI_ATTRIBUTION,
      maxNativeZoom: 18,
      maxZoom: 21,
      crossOrigin: true,
    }).addTo(map);

    const pmMap = map as unknown as {
      pm?: {
        addControls: (opts: Record<string, unknown>) => void;
        setGlobalOptions: (opts: Record<string, unknown>) => void;
        disableDraw: () => void;
      };
    };

    // Keep Geoman headless — farmer-friendly large buttons drive every action
    pmMap.pm?.setGlobalOptions({
      pathOptions: BOUNDARY_STYLE,
      allowSelfIntersection: false,
    });

    map.on('pm:drawstart', (e: any) => {
      setIsDrawing(true);
      workingVerticesRef.current = [];
      setDrawingCount(0);
      const workingLayer = e?.workingLayer;
      if (workingLayer && typeof workingLayer.on === 'function') {
        const updateDraft = () => {
          const raw = workingLayer.getLatLngs?.() || [];
          const flat = Array.isArray(raw[0]) ? raw[0] : raw;
          const pts: LatLngPoint[] = Array.isArray(flat)
            ? flat
                .filter((ll: any) => ll && typeof ll.lat === 'number' && typeof ll.lng === 'number')
                .map((ll: L.LatLng) => ({ lat: ll.lat, lng: ll.lng }))
            : [];
          workingVerticesRef.current = pts;
          setDrawingCount(pts.length);
          if (pts.length >= 3) {
            setPoints(pts);
            onBoundaryChangeRef.current?.(buildBoundaryPayload(pts));
          } else {
            setPoints(pts);
            onBoundaryChangeRef.current?.(null);
          }
        };
        workingLayer.on('pm:vertexadded', updateDraft);
        workingLayer.on('pm:vertexremoved', updateDraft);
      }
    });

    map.on('pm:drawend', () => {
      setIsDrawing(false);
    });

    map.on('pm:create', (e: any) => {
      const createdLayer = e?.layer as L.Polygon | undefined;
      if (!createdLayer) return;

      // Keep only one boundary per farm
      if (polygonRef.current && polygonRef.current !== createdLayer) {
        map.removeLayer(polygonRef.current);
      }

      createdLayer.setStyle(BOUNDARY_STYLE);
      polygonRef.current = createdLayer;
      pmMap.pm?.disableDraw();
      setIsDrawing(false);
      setDrawingCount(0);
      workingVerticesRef.current = [];

      const nextPts = extractPolygonLatLngs(createdLayer);
      if (nextPts.length < 3) {
        map.removeLayer(createdLayer);
        polygonRef.current = null;
        emitChange([], true);
        setErrorMessage(
          isKn
            ? 'ಗಡಿ ರಚಿಸಲು ಕನಿಷ್ಠ 3 ಮೂಲೆಗಳನ್ನು ಗುರುತಿಸಿ.'
            : 'Please mark at least 3 corners of your field to form a boundary.'
        );
        return;
      }

      attachPolygonListeners(createdLayer);
      emitChange(nextPts, true);
      setErrorMessage('');
      setStatusMessage(
        isKn
          ? 'ಗಡಿ ಪೂರ್ಣಗೊಂಡಿದೆ. ಸರಿಪಡಿಸಲು ಯಾವುದೇ ಮೂಲೆಯನ್ನು ಎಳೆಯಿರಿ ಅಥವಾ "ನನ್ನ ಹೊಲ ಉಳಿಸಿ" ಒತ್ತಿರಿ.'
          : 'Boundary ready. Drag any corner to adjust, or press "Save my farm".'
      );
    });

    mapRef.current = map;

    if (initialPts.length >= 3) {
      renderSavedPolygon(map, initialPts, true);
    }

    // Handle rendering inside hidden tabs, accordions, or modals & mobile orientation changes
    const refreshSize = () => {
      if (!mapRef.current) return;
      mapRef.current.invalidateSize({ animate: false });
      if (polygonRef.current && polygonRef.current.getBounds().isValid()) {
        mapRef.current.fitBounds(polygonRef.current.getBounds(), {
          padding: [40, 40],
          maxZoom: 19,
        });
      }
    };

    const t1 = window.setTimeout(() => map.invalidateSize({ animate: false }), 150);
    const t2 = window.setTimeout(refreshSize, 400);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize({ animate: false });
      });
      resizeObserver.observe(el);
    }

    let intersectionObserver: IntersectionObserver | null = null;
    let hasBecomeVisible = false;
    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver((entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        if (visible) {
          map.invalidateSize({ animate: false });
          if (!hasBecomeVisible) {
            hasBecomeVisible = true;
            if (polygonRef.current && polygonRef.current.getBounds().isValid()) {
              map.fitBounds(polygonRef.current.getBounds(), {
                padding: [40, 40],
                maxZoom: 19,
              });
            }
          }
        }
      });
      intersectionObserver.observe(el);
    }

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      map.remove();
      mapRef.current = null;
      polygonRef.current = null;
      userMarkerRef.current = null;
    };
    // Intentionally initialize map once; updates handled by effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-sync when switching between saved farms
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    stopDrawMode();
    const parsed = parseBoundaryGeoJson(initialBoundaryGeoJson);
    setPoints(parsed);
    setDirty(false);
    setErrorMessage('');
    setStatusMessage('');

    if (parsed.length >= 3) {
      renderSavedPolygon(map, parsed, true);
    } else {
      if (polygonRef.current) {
        map.removeLayer(polygonRef.current);
        polygonRef.current = null;
      }
      if (
        initialCenter &&
        Number.isFinite(initialCenter.lat) &&
        Number.isFinite(initialCenter.lng)
      ) {
        map.setView([initialCenter.lat, initialCenter.lng], 15);
      }
    }
  }, [initialBoundaryGeoJson, initialCenter?.lat, initialCenter?.lng, renderSavedPolygon, stopDrawMode]);

  const handleFinishDrawing = () => {
    const map = mapRef.current as unknown as {
      pm?: {
        Draw?: {
          Polygon?: {
            _finishShape?: () => void;
          };
        };
      };
    } | null;

    if (workingVerticesRef.current.length < 3) {
      setErrorMessage(
        isKn
          ? 'ಗಡಿ ಪೂರ್ಣಗೊಳಿಸಲು ಕನಿಷ್ಠ 3 ಮೂಲೆಗಳನ್ನು ಗುರುತಿಸಿ.'
          : 'Please tap at least 3 corners of your field before finishing.'
      );
      return;
    }

    setErrorMessage('');
    if (map?.pm?.Draw?.Polygon?._finishShape) {
      map.pm.Draw.Polygon._finishShape();
    } else {
      // Fallback if Geoman internal method changes
      const pts = [...workingVerticesRef.current];
      stopDrawMode();
      if (mapRef.current && pts.length >= 3) {
        renderSavedPolygon(mapRef.current, pts, false);
        emitChange(pts, true);
      }
    }
  };

  const handleUndo = () => {
    setErrorMessage('');
    const map = mapRef.current as unknown as {
      pm?: {
        Draw?: {
          Polygon?: {
            _removeLastVertex?: () => void;
          };
        };
      };
    } | null;

    if (isDrawing) {
      if (workingVerticesRef.current.length === 0) {
        setStatusMessage(
          isKn ? 'ತೆಗೆಯಲು ಯಾವುದೇ ಮೂಲೆ ಇಲ್ಲ.' : 'No corner points to undo yet.'
        );
        return;
      }
      if (map?.pm?.Draw?.Polygon?._removeLastVertex) {
        map.pm.Draw.Polygon._removeLastVertex();
        setStatusMessage(
          isKn ? 'ಕೊನೆಯ ಮೂಲೆಯನ್ನು ತೆಗೆಯಲಾಗಿದೆ.' : 'Removed the last corner point.'
        );
      }
      return;
    }

    if (points.length === 0) return;

    if (points.length <= 3) {
      setErrorMessage(
        isKn
          ? 'ಗಡಿಗೆ ಕನಿಷ್ಠ 3 ಮೂಲೆಗಳು ಬೇಕಾಗುತ್ತವೆ. ಹೊಸದಾಗಿ ಬರೆಯಲು "ಅಳಿಸಿ ಮತ್ತು ಮತ್ತೆ ಬರೆಯಿರಿ" ಒತ್ತಿರಿ.'
          : 'A farm boundary needs at least 3 corners. Press "Clear & redraw" to start over.'
      );
      return;
    }

    const nextPts = points.slice(0, -1);
    if (mapRef.current) {
      renderSavedPolygon(mapRef.current, nextPts, false);
    }
    emitChange(nextPts, true);
    setStatusMessage(
      isKn ? 'ಕೊನೆಯ ಮೂಲೆಯನ್ನು ತೆಗೆಯಲಾಗಿದೆ.' : 'Removed the last corner point.'
    );
  };

  const handleClear = () => {
    const map = mapRef.current;
    if (!map) return;

    stopDrawMode();
    if (polygonRef.current) {
      map.removeLayer(polygonRef.current);
      polygonRef.current = null;
    }
    emitChange([], true);
    setErrorMessage('');
    setStatusMessage(
      isKn
        ? 'ಹಳೆಯ ಗಡಿಯನ್ನು ಅಳಿಸಲಾಗಿದೆ. ಹೊಸ ಗಡಿ ಗುರುತಿಸಲು ನಕ್ಷೆಯನ್ನು ಒತ್ತಿರಿ.'
        : 'Boundary cleared. Tap the map to draw a new boundary.'
    );
    startDrawMode();
  };

  const handleUseMyLocation = () => {
    setErrorMessage('');
    setStatusMessage('');

    if (!navigator.geolocation) {
      setErrorMessage(
        isKn
          ? 'ಈ ಫೋನ್/ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಸ್ಥಳ (GPS) ಸೌಲಭ್ಯ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಗ್ರಾಮದ ಹೆಸರಿನಿಂದ ಹುಡುಕಿ.'
          : 'Location (GPS) is not supported on this browser. Please search your village name instead.'
      );
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const { latitude, longitude } = pos.coords;
        const map = mapRef.current;
        if (!map) return;

        if (userMarkerRef.current) {
          map.removeLayer(userMarkerRef.current);
        }
        userMarkerRef.current = L.marker([latitude, longitude], {
          icon: createPinIcon('#2563eb'),
        })
          .addTo(map)
          .bindPopup(isKn ? 'ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಸ್ಥಳ' : 'Your current location')
          .openPopup();

        map.setView([latitude, longitude], 18);
        setStatusMessage(
          isKn
            ? 'ನಿಮ್ಮ ಸ್ಥಳಕ್ಕೆ ನಕ್ಷೆಯನ್ನು ತಂದಿದ್ದೇವೆ. ಈಗ ನಿಮ್ಮ ಹೊಲದ ಮೂಲೆಗಳನ್ನು ಒತ್ತಿರಿ.'
            : 'Centered on your location. Tap your field corners to mark the boundary.'
        );
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setErrorMessage(
            isKn
              ? 'ಸ್ಥಳದ ಅನುಮತಿಯನ್ನು ನಿರಾಕರಿಸಲಾಗಿದೆ. ಬ್ರೌಸರ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳಲ್ಲಿ Location ಅನುಮತಿ ನೀಡಿ ಅಥವಾ ಮೇಲಿನ ಹುಡುಕಾಟ ಪೆಟ್ಟಿಗೆಯಲ್ಲಿ ನಿಮ್ಮ ಗ್ರಾಮವನ್ನು ಹುಡುಕಿ.'
              : 'Location permission was denied. Please allow location access in your browser settings or search your village/town above.'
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
              ? 'ನಿಮ್ಮ ಸ್ಥಳವನ್ನು ಕಂಡುಹಿಡಿಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಗ್ರಾಮ ಅಥವಾ ತಾಲ್ಲೂಕು ಹೆಸರನ್ನು ಹುಡುಕಿ.'
              : 'Unable to determine your location right now. Please search your village or town name.'
          );
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const handleVillageSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setErrorMessage('');
    setStatusMessage('');
    setSearchResults([]);

    if (!q) {
      setErrorMessage(
        isKn
          ? 'ದಯವಿಟ್ಟು ಗ್ರಾಮ ಅಥವಾ ಊರಿನ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.'
          : 'Please enter a village, town, or taluk name to search.'
      );
      return;
    }

    setSearching(true);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 12000);

    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=in&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
        },
      });
      if (!res.ok) {
        throw new Error('Search service unavailable');
      }
      const data = (await res.json()) as NominatimResult[];
      if (!Array.isArray(data) || data.length === 0) {
        setErrorMessage(
          isKn
            ? `"${q}" ಹೆಸರಿನ ಗ್ರಾಮ ಅಥವಾ ಊರು ಭಾರತದಲ್ಲಿ ಸಿಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಹತ್ತಿರದ ಪಟ್ಟಣ ಅಥವಾ ತಾಲ್ಲೂಕು ಹೆಸರಿನೊಂದಿಗೆ ಪ್ರಯತ್ನಿಸಿ.`
            : `No village or town found in India for "${q}". Try adding your taluk or district name (e.g., Nanjangud, Karnataka).`
        );
        return;
      }

      if (data.length === 1) {
        focusSearchResult(data[0]);
      } else {
        setSearchResults(data);
        setStatusMessage(
          isKn
            ? 'ಕೆಳಗಿನ ಪಟ್ಟಿಯಿಂದ ನಿಮ್ಮ ಗ್ರಾಮವನ್ನು ಆಯ್ಕೆಮಾಡಿ.'
            : 'Select your village or town from the list below.'
        );
      }
    } catch {
      setErrorMessage(
        isKn
          ? 'ಹುಡುಕಾಟ ಸೇವೆ ತಾತ್ಕಾಲಿಕವಾಗಿ ಲಭ್ಯವಿಲ್ಲ. ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'
          : 'Village search is temporarily unavailable. Check your internet connection and try again.'
      );
    } finally {
      window.clearTimeout(timer);
      setSearching(false);
    }
  };

  const focusSearchResult = (item: NominatimResult) => {
    const lat = Number(item.lat);
    const lon = Number(item.lon);
    const map = mapRef.current;
    if (!map || !Number.isFinite(lat) || !Number.isFinite(lon)) return;

    setSearchResults([]);
    if (userMarkerRef.current) {
      map.removeLayer(userMarkerRef.current);
    }
    userMarkerRef.current = L.marker([lat, lon], {
      icon: createPinIcon('#1E5631'),
    })
      .addTo(map)
      .bindPopup(item.display_name)
      .openPopup();

    map.setView([lat, lon], 15);
    setStatusMessage(
      isKn
        ? 'ನಕ್ಷೆಯನ್ನು ನಿಮ್ಮ ಊರಿಗೆ ತಂದಿದ್ದೇವೆ. ಜೂಮ್ ಮಾಡಿ "ಭೂಮಿ ಗುರುತಿಸಿ" ಒತ್ತಿರಿ.'
        : 'Moved map to your village. Zoom in to your field and tap "Mark my land".'
    );
  };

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

    const payload = buildBoundaryPayload(points);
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
      setStatusMessage(
        isKn
          ? 'ನಿಮ್ಮ ಹೊಲದ ಗಡಿಯನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಉಳಿಸಲಾಗಿದೆ!'
          : 'Your farm boundary has been saved!'
      );
    } catch (err: any) {
      setErrorMessage(
        err?.message ||
          (isKn ? 'ಹೊಲದ ಗಡಿಯನ್ನು ಉಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.' : 'Failed to save your farm boundary.')
      );
    } finally {
      setSaving(false);
    }
  };

  const cornerCount = isDrawing ? drawingCount : points.length;

  return (
    <div className="space-y-4">
      {/* Search + Use My Location */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#5E7064] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleVillageSearch(e);
                }
              }}
              placeholder={
                isKn
                  ? 'ಗ್ರಾಮ / ಪಟ್ಟಣ ಹುಡುಕಿ (ಉದಾ: ನಂಜನಗೂಡು)'
                  : 'Search village / town (e.g., Nanjangud, Mysuru)'
              }
              className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-lg border border-[#CED9CC] bg-white text-sm text-[#142019] focus:outline-none focus:ring-2 focus:ring-[#1E5631]/30 focus:border-[#1E5631]"
            />
          </div>
          <button
            type="button"
            disabled={searching}
            onClick={(e) => void handleVillageSearch(e)}
            className="min-h-[44px] px-4 py-2.5 rounded-lg bg-[#143D22] text-white text-sm font-medium hover:bg-[#0f2e1a] disabled:opacity-60 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>{isKn ? 'ಹುಡುಕಿ' : 'Search'}</span>
          </button>
        </div>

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

      {/* Nominatim Search Results */}
      {searchResults.length > 0 && (
        <div className="rounded-lg border border-[#CED9CC] bg-white divide-y divide-[#EEF2ED] max-h-48 overflow-y-auto">
          {searchResults.map((item) => (
            <button
              key={item.place_id}
              type="button"
              onClick={() => focusSearchResult(item)}
              className="w-full px-4 py-3 text-left text-sm text-[#142019] hover:bg-[#EEF6F0] flex items-start gap-2.5 cursor-pointer"
            >
              <MapPin className="w-4 h-4 text-[#1E5631] shrink-0 mt-0.5" />
              <span className="leading-snug">{item.display_name}</span>
            </button>
          ))}
        </div>
      )}

      {/* Map Canvas */}
      <div className="relative rounded-xl overflow-hidden border border-[#CED9CC] bg-[#E8EDE7]">
        <div
          ref={containerRef}
          className={`w-full ${heightClassName} z-0`}
          style={{ touchAction: isDrawing ? 'none' : 'auto' }}
        />

        {farmName && points.length >= 3 && !isDrawing && (
          <div className="absolute top-3 left-3 z-[400] px-3 py-1.5 rounded-lg bg-white/95 border border-[#DCE5DA] shadow-sm text-xs font-medium text-[#142019] max-w-[75%] truncate">
            {farmName}
          </div>
        )}

        {isDrawing && (
          <div className="absolute top-3 left-3 right-3 sm:right-auto z-[400] px-3.5 py-2 rounded-lg bg-[#143D22]/95 text-white text-xs sm:text-sm font-medium shadow-md">
            {isKn
              ? `ಮೂಲೆಗಳನ್ನು ಒತ್ತಿರಿ: ${drawingCount} ಗುರುತಿಸಲಾಗಿದೆ (ಕನಿಷ್ಠ 3)`
              : `Tap field corners: ${drawingCount} placed (min 3)`}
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
              {cornerCount > 0 && cornerCount < 3
                ? isKn
                  ? `ಇನ್ನೂ ${3 - cornerCount} ಮೂಲೆ ಗುರುತಿಸಿ (ಕನಿಷ್ಠ 3 ಬೇಕು).`
                  : `Tap ${3 - cornerCount} more ${3 - cornerCount === 1 ? 'corner' : 'corners'} (minimum 3 needed).`
                : isKn
                  ? 'ಇನ್ನೂ ಗಡಿ ಗುರುತಿಸಿಲ್ಲ. "ಭೂಮಿ ಗುರುತಿಸಿ" ಒತ್ತಿ ಮೂಲೆಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ.'
                  : 'No boundary drawn yet. Press "Mark my land" and tap your field corners.'}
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

      {/* Feedback messages */}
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
            onClick={startDrawMode}
            className="min-h-[46px] px-4 py-2.5 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] inline-flex items-center gap-2 cursor-pointer"
          >
            <Pentagon className="w-4 h-4" />
            <span>
              {points.length >= 3
                ? isKn
                  ? 'ಹೊಸದಾಗಿ ಗಡಿ ಗುರುತಿಸಿ'
                  : 'Redraw boundary'
                : isKn
                  ? 'ಭೂಮಿ ಗುರುತಿಸಿ'
                  : 'Mark my land'}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleFinishDrawing}
            className="min-h-[46px] px-4 py-2.5 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] inline-flex items-center gap-2 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>{isKn ? 'ಗಡಿ ಪೂರ್ಣಗೊಳಿಸಿ' : 'Finish boundary'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleUndo}
          disabled={isDrawing ? drawingCount === 0 : points.length === 0}
          className="min-h-[46px] px-4 py-2.5 rounded-lg border border-[#CED9CC] bg-white text-sm font-medium text-[#142019] hover:bg-[#F2F6F1] disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
        >
          <Undo2 className="w-4 h-4" />
          <span>{isKn ? 'ಕೊನೆಯ ಮೂಲೆ ತೆಗೆಯಿರಿ' : 'Undo last point'}</span>
        </button>

        <button
          type="button"
          onClick={handleClear}
          disabled={!isDrawing && points.length === 0}
          className="min-h-[46px] px-4 py-2.5 rounded-lg border border-red-200 bg-red-50 text-sm font-medium text-red-800 hover:bg-red-100 disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          <span>{isKn ? 'ಅಳಿಸಿ ಮತ್ತು ಮತ್ತೆ ಬರೆಯಿರಿ' : 'Clear & redraw'}</span>
        </button>

        {mode === 'standalone' && onSaveBoundary && (
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving || isDrawing || points.length < 3}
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

        {mode === 'form' && points.length >= 3 && !isDrawing && (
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
  );
};
