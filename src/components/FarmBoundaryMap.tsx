import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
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
  type LatLngPoint,
  parseBoundaryGeoJson,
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

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  boundingbox?: [string, string, string, string];
}

const DEFAULT_INDIA_CENTER: LatLngPoint = { lat: 12.2958, lng: 76.6394 }; // Mysuru region fallback view (no boundary drawn)

function createCornerIcon(index: number): L.DivIcon {
  return L.divIcon({
    className: 'agrismart-corner-icon',
    html: `<div style="width:22px;height:22px;border-radius:9999px;background:#dc2626;border:2px solid #ffffff;box-shadow:0 1px 4px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;color:#ffffff;font-size:10px;font-weight:700;cursor:grab;user-select:none;">${index + 1}</div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

function createSearchPinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'agrismart-search-icon',
    html: `<div style="width:24px;height:24px;border-radius:9999px 9999px 9999px 0;transform:rotate(-45deg);background:#143D22;border:2px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;"><div style="width:7px;height:7px;border-radius:9999px;background:#ffffff;transform:rotate(45deg);"></div></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 24],
  });
}

function createUserLocationIcon(): L.DivIcon {
  return L.divIcon({
    className: 'agrismart-user-icon',
    html: `<div style="width:16px;height:16px;border-radius:9999px;background:#2563eb;border:2.5px solid #ffffff;box-shadow:0 0 0 5px rgba(37,99,235,0.28),0 1px 4px rgba(0,0,0,0.35);"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

export const FarmBoundaryMap: React.FC<FarmBoundaryMapProps> = ({
  language,
  initialBoundaryGeoJson,
  initialCenter,
  farmName,
  mode = 'standalone',
  heightClassName = 'h-[450px]',
  onSaveBoundary,
  onBoundaryChange,
}) => {
  const isKn = language === 'kn';

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const polygonRef = useRef<L.Polygon | null>(null);
  const previewLineRef = useRef<L.Polyline | null>(null);
  const cornerMarkersRef = useRef<L.Marker[]>([]);
  const searchMarkerRef = useRef<L.Marker | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const lastFitTokenRef = useRef(-1);

  const onBoundaryChangeRef = useRef(onBoundaryChange);
  onBoundaryChangeRef.current = onBoundaryChange;

  const [points, setPoints] = useState<LatLngPoint[]>(() =>
    parseBoundaryGeoJson(initialBoundaryGeoJson)
  );
  const [isDrawing, setIsDrawing] = useState<boolean>(
    () => parseBoundaryGeoJson(initialBoundaryGeoJson).length < 3
  );
  const [fitToken, setFitToken] = useState(1);

  const pointsRef = useRef(points);
  pointsRef.current = points;
  const isDrawingRef = useRef(isDrawing);
  isDrawingRef.current = isDrawing;
  const isKnRef = useRef(isKn);
  isKnRef.current = isKn;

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

  // Re-sync when switching between saved farms
  useEffect(() => {
    const parsed = parseBoundaryGeoJson(initialBoundaryGeoJson);
    setPoints(parsed);
    setDirty(false);
    setErrorMessage('');
    setStatusMessage('');
    setIsDrawing(parsed.length < 3);
    if (parsed.length >= 3) {
      setFitToken((t) => t + 1);
    } else if (
      mapRef.current &&
      initialCenter &&
      Number.isFinite(initialCenter.lat) &&
      Number.isFinite(initialCenter.lng)
    ) {
      mapRef.current.setView([initialCenter.lat, initialCenter.lng], 16);
    }
  }, [initialBoundaryGeoJson, initialCenter?.lat, initialCenter?.lng]);

  // Initialize Leaflet map with OpenStreetMap tiles
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapRef.current) return;

    const initialPoints = parseBoundaryGeoJson(initialBoundaryGeoJson);
    const startCenter: LatLngPoint =
      initialPoints.length >= 1
        ? initialPoints[0]
        : initialCenter && Number.isFinite(initialCenter.lat) && Number.isFinite(initialCenter.lng)
          ? { lat: initialCenter.lat, lng: initialCenter.lng }
          : DEFAULT_INDIA_CENTER;
    const startZoom = initialPoints.length >= 3 ? 17 : initialCenter ? 15 : 12;

    const map = L.map(container, {
      center: [startCenter.lat, startCenter.lng],
      zoom: startZoom,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
    }).addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (!isDrawingRef.current) return;
      const nextPt: LatLngPoint = {
        lat: e.latlng.lat,
        lng: e.latlng.lng,
      };
      const nextPoints = [...pointsRef.current, nextPt];
      setErrorMessage('');
      emitChange(nextPoints, true);
      if (nextPoints.length < 3) {
        setStatusMessage(
          isKnRef.current
            ? `${nextPoints.length} ಮೂಲೆ ಗುರುತಿಸಲಾಗಿದೆ. ಕನಿಷ್ಠ 3 ಮೂಲೆಗಳನ್ನು ಒತ್ತಿರಿ.`
            : `${nextPoints.length} ${nextPoints.length === 1 ? 'corner' : 'corners'} placed. Tap at least ${3 - nextPoints.length} more.`
        );
      } else {
        setStatusMessage(
          isKnRef.current
            ? 'ಮೂಲೆಗಳನ್ನು ಸರಿಪಡಿಸಲು ಚುಕ್ಕೆಗಳನ್ನು ಎಳೆಯಿರಿ, ಇನ್ನಷ್ಟು ಮೂಲೆಗಳನ್ನು ಸೇರಿಸಿ ಅಥವಾ "ನನ್ನ ಹೊಲ ಉಳಿಸಿ" ಒತ್ತಿರಿ.'
            : 'Drag any red corner marker to adjust, tap to add more corners, or press "Save my farm".'
        );
      }
    });

    mapRef.current = map;

    // Ensure proper sizing inside hidden tabs, forms, or mobile screens
    const refreshSize = () => {
      map.invalidateSize({ animate: false });
    };
    const timer = window.setTimeout(refreshSize, 200);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(refreshSize);
      ro.observe(container);
    }

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          refreshSize();
        }
      });
      io.observe(container);
    }

    return () => {
      window.clearTimeout(timer);
      ro?.disconnect();
      io?.disconnect();
      cornerMarkersRef.current.forEach((m) => m.remove());
      cornerMarkersRef.current = [];
      polygonRef.current?.remove();
      polygonRef.current = null;
      previewLineRef.current?.remove();
      previewLineRef.current = null;
      searchMarkerRef.current?.remove();
      searchMarkerRef.current = null;
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep map cursor clear while drawing
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;
    container.style.cursor = isDrawing ? 'crosshair' : '';
  }, [isDrawing]);

  // Render polygon, preview line, and draggable corner markers whenever points change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const latLngs: L.LatLngExpression[] = points.map((p) => [p.lat, p.lng]);

    // Update polygon / preview polyline
    if (points.length >= 3) {
      if (previewLineRef.current) {
        previewLineRef.current.remove();
        previewLineRef.current = null;
      }
      if (!polygonRef.current) {
        polygonRef.current = L.polygon(latLngs, {
          color: '#dc2626',
          weight: 3,
          dashArray: '6 8',
          fillColor: '#ef4444',
          fillOpacity: 0.18,
          interactive: false,
        }).addTo(map);
      } else {
        polygonRef.current.setLatLngs(latLngs);
      }
    } else {
      if (polygonRef.current) {
        polygonRef.current.remove();
        polygonRef.current = null;
      }
      if (points.length === 2) {
        if (!previewLineRef.current) {
          previewLineRef.current = L.polyline(latLngs, {
            color: '#dc2626',
            weight: 3,
            dashArray: '6 8',
            interactive: false,
          }).addTo(map);
        } else {
          previewLineRef.current.setLatLngs(latLngs);
        }
      } else if (previewLineRef.current) {
        previewLineRef.current.remove();
        previewLineRef.current = null;
      }
    }

    // Rebuild draggable corner markers cleanly when point count changes,
    // or update positions in place while dragging.
    if (cornerMarkersRef.current.length !== points.length) {
      cornerMarkersRef.current.forEach((m) => m.remove());
      cornerMarkersRef.current = points.map((pt, idx) => {
        const marker = L.marker([pt.lat, pt.lng], {
          draggable: true,
          icon: createCornerIcon(idx),
          autoPan: true,
        }).addTo(map);

        marker.on('drag', () => {
          const pos = marker.getLatLng();
          const next = [...pointsRef.current];
          if (!next[idx]) return;
          next[idx] = { lat: pos.lat, lng: pos.lng };
          const updatedLatLngs: L.LatLngExpression[] = next.map((p) => [p.lat, p.lng]);
          if (polygonRef.current && next.length >= 3) {
            polygonRef.current.setLatLngs(updatedLatLngs);
          } else if (previewLineRef.current && next.length === 2) {
            previewLineRef.current.setLatLngs(updatedLatLngs);
          }
        });

        marker.on('dragend', () => {
          const pos = marker.getLatLng();
          const next = [...pointsRef.current];
          if (!next[idx]) return;
          next[idx] = { lat: pos.lat, lng: pos.lng };
          setErrorMessage('');
          emitChange(next, true);
        });

        return marker;
      });
    } else {
      points.forEach((pt, idx) => {
        const marker = cornerMarkersRef.current[idx];
        const curr = marker.getLatLng();
        if (Math.abs(curr.lat - pt.lat) > 1e-8 || Math.abs(curr.lng - pt.lng) > 1e-8) {
          marker.setLatLng([pt.lat, pt.lng]);
        }
      });
    }

    // Zoom to saved boundary when loading or switching farms
    if (points.length >= 3 && fitToken !== lastFitTokenRef.current) {
      lastFitTokenRef.current = fitToken;
      const bounds = L.latLngBounds(latLngs);
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 18 });
      }
    }
  }, [points, fitToken, emitChange]);

  const focusSearchResult = useCallback(
    (item: NominatimResult) => {
      const map = mapRef.current;
      const lat = Number(item.lat);
      const lng = Number(item.lon);
      if (!map || !Number.isFinite(lat) || !Number.isFinite(lng)) return;

      if (searchMarkerRef.current) {
        searchMarkerRef.current.setLatLng([lat, lng]);
      } else {
        searchMarkerRef.current = L.marker([lat, lng], {
          icon: createSearchPinIcon(),
        }).addTo(map);
      }
      searchMarkerRef.current.bindPopup(item.display_name);

      if (item.boundingbox && item.boundingbox.length === 4) {
        const south = Number(item.boundingbox[0]);
        const north = Number(item.boundingbox[1]);
        const west = Number(item.boundingbox[2]);
        const east = Number(item.boundingbox[3]);
        if ([south, north, west, east].every(Number.isFinite)) {
          const bounds = L.latLngBounds([south, west], [north, east]);
          if (bounds.isValid()) {
            map.fitBounds(bounds, { padding: [24, 24], maxZoom: 16 });
          } else {
            map.setView([lat, lng], 16);
          }
        } else {
          map.setView([lat, lng], 16);
        }
      } else {
        map.setView([lat, lng], 16);
      }

      setSearchResults([]);
      setErrorMessage('');
      setStatusMessage(
        isKn
          ? `${item.display_name} — ನಕ್ಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿದ ಸ್ಥಳಕ್ಕೆ ತಂದಿದ್ದೇವೆ. ಹೊಲದ ಮೂಲೆಗಳನ್ನು ಒತ್ತಿರಿ.`
          : `${item.display_name} — Map moved to this place. Zoom in if needed and tap your field corners.`
      );
    },
    [isKn]
  );

  // Nominatim search (ONLY triggered on Search button click or Enter key — no autocomplete)
  const handleSearch = async () => {
    const trimmed = searchQuery.trim();
    setErrorMessage('');
    setStatusMessage('');
    setSearchResults([]);

    if (!trimmed) {
      setErrorMessage(
        isKn
          ? 'ದಯವಿಟ್ಟು ಗ್ರಾಮ, ಪಟ್ಟಣ ಅಥವಾ ಊರಿನ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.'
          : 'Please enter a village, town, or landmark name to search.'
      );
      return;
    }

    setSearching(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&limit=5&addressdetails=0&q=${encodeURIComponent(trimmed)}`;
      const res = await fetch(url, {
        headers: {
          Accept: 'application/json',
          'Accept-Language': isKn ? 'kn,en' : 'en',
        },
      });
      if (!res.ok) {
        throw new Error('Nominatim search failed');
      }
      const data = (await res.json()) as NominatimResult[];
      if (!Array.isArray(data) || data.length === 0) {
        setErrorMessage(
          isKn
            ? `"${trimmed}" ಭಾರತದಲ್ಲಿ ಸಿಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಹತ್ತಿರದ ಗ್ರಾಮ ಅಥವಾ ತಾಲೂಕು ಹೆಸರನ್ನು ಪ್ರಯತ್ನಿಸಿ.`
            : `No results found in India for "${trimmed}". Try a nearby village, town, or taluk name.`
        );
        return;
      }

      if (data.length === 1) {
        focusSearchResult(data[0]);
      } else {
        setSearchResults(data);
        setStatusMessage(
          isKn
            ? `${data.length} ಸ್ಥಳಗಳು ಸಿಕ್ಕಿವೆ. ಕೆಳಗಿನ ಪಟ್ಟಿಯಿಂದ ನಿಮ್ಮ ಊರನ್ನು ಆಯ್ಕೆಮಾಡಿ.`
            : `Found ${data.length} matching places. Tap the correct village or location below.`
        );
      }
    } catch {
      setErrorMessage(
        isKn
          ? 'ಸ್ಥಳ ಹುಡುಕಾಟ ವಿಫಲವಾಗಿದೆ. ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'
          : 'Village search failed right now. Please check your internet connection and try again.'
      );
    } finally {
      setSearching(false);
    }
  };

  const handleUseMyLocation = () => {
    setErrorMessage('');
    setStatusMessage('');

    if (!navigator.geolocation) {
      setErrorMessage(
        isKn
          ? 'ಈ ಫೋನ್/ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಸ್ಥಳ (GPS) ಸೌಲಭ್ಯ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಮೇಲಿನ ಪೆಟ್ಟಿಗೆಯಲ್ಲಿ ಗ್ರಾಮವನ್ನು ಹುಡುಕಿ.'
          : 'Location (GPS) is not supported on this browser. Please search your village or town above.'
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
        const map = mapRef.current;
        if (map) {
          if (userMarkerRef.current) {
            userMarkerRef.current.setLatLng([loc.lat, loc.lng]);
          } else {
            userMarkerRef.current = L.marker([loc.lat, loc.lng], {
              icon: createUserLocationIcon(),
              title: isKn ? 'ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಸ್ಥಳ' : 'Your current location',
            }).addTo(map);
          }
          map.setView([loc.lat, loc.lng], 17);
        }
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
              : 'Location permission was denied. Please allow location access in your browser settings or search your village above.'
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
              ? 'ನಿಮ್ಮ ಸ್ಥಳವನ್ನು ಕಂಡುಹಿಡಿಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಗ್ರಾಮ ಅಥವಾ ಪಟ್ಟಣದ ಹೆಸರನ್ನು ಹುಡುಕಿ.'
              : 'Unable to determine your location right now. Please search a village or town.'
          );
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const handleStartMarkLand = () => {
    setErrorMessage('');
    setIsDrawing(true);
    setStatusMessage(
      isKn
        ? 'ನಿಮ್ಮ ಹೊಲದ ಪ್ರತಿ ಮೂಲೆಯನ್ನು ನಕ್ಷೆಯ ಮೇಲೆ ಒತ್ತಿರಿ (ಕನಿಷ್ಠ 3).'
        : 'Tap each corner of your field on the map (minimum 3 corners).'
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
    emitChange(nextPoints, true);
    if (nextPoints.length < 3) {
      setIsDrawing(true);
    }
    setStatusMessage(
      isKn ? 'ಕೊನೆಯ ಮೂಲೆಯನ್ನು ತೆಗೆಯಲಾಗಿದೆ.' : 'Removed the last corner point.'
    );
  };

  const handleClear = () => {
    setErrorMessage('');
    emitChange([], true);
    setIsDrawing(true);
    setStatusMessage(
      isKn
        ? 'ಹಳೆಯ ಗಡಿಯನ್ನು ಅಳಿಸಲಾಗಿದೆ. ಹೊಸ ಗಡಿ ಗುರುತಿಸಲು ಹೊಲದ ಮೂಲೆಗಳನ್ನು ಒತ್ತಿರಿ.'
        : 'Boundary cleared. Tap each corner of your field to redraw.'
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
          ? 'ಗಡಿ ಸಿದ್ಧವಾಗಿದೆ! ಕೆಳಗಿನ "ನನ್ನ ಹೊಲ ಉಳಿಸಿ" ಬಟನ್ ಒತ್ತಿ ನಿಮ್ಮ ಹೊಲವನ್ನು ಉಳಿಸಿ.'
          : 'Boundary ready! Click "Save my farm" below to save your farm and map boundary.'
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

  return (
    <div className="space-y-4">
      {/* Village Search (Nominatim — India only, manual Enter/Search only) + Use My Location */}
      <div className="space-y-2">
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
          <div className="flex flex-1 gap-2 min-w-0">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[#5E7064] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    e.stopPropagation();
                    void handleSearch();
                  }
                }}
                placeholder={
                  isKn
                    ? 'ಗ್ರಾಮ, ಪಟ್ಟಣ ಅಥವಾ ತಾಲೂಕು ಹೆಸರು ಹುಡುಕಿ...'
                    : 'Search village, town, or taluk in India...'
                }
                aria-label={isKn ? 'ಗ್ರಾಮ ಅಥವಾ ಪಟ್ಟಣ ಹುಡುಕಿ' : 'Search village or town'}
                className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-lg border border-[#CED9CC] bg-white text-sm text-[#142019] placeholder:text-[#7A8C80] focus:outline-none focus:ring-2 focus:ring-[#1E5631]/30 focus:border-[#1E5631]"
              />
            </div>

            <button
              type="button"
              onClick={() => void handleSearch()}
              disabled={searching}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] disabled:opacity-60 inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {searching ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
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

        {/* Search Results List (shown when multiple matches found) */}
        {searchResults.length > 0 && (
          <div className="rounded-lg border border-[#CED9CC] bg-white divide-y divide-[#EEF2ED] overflow-hidden shadow-xs">
            {searchResults.map((item) => (
              <button
                key={item.place_id}
                type="button"
                onClick={() => focusSearchResult(item)}
                className="w-full text-left px-3.5 py-2.5 text-xs sm:text-sm text-[#142019] hover:bg-[#EEF6F0] flex items-start gap-2 transition-colors cursor-pointer"
              >
                <MapPin className="w-4 h-4 text-[#1E5631] shrink-0 mt-0.5" />
                <span className="leading-snug">{item.display_name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Leaflet + OpenStreetMap Map Container */}
      <div
        className={`relative w-full ${heightClassName} rounded-xl overflow-hidden border border-[#CED9CC] bg-[#E8EDE7]`}
      >
        <div ref={mapContainerRef} className="w-full h-full z-0" />

        {farmName && points.length >= 3 && !isDrawing && (
          <div className="absolute top-3 right-3 z-[500] px-3 py-1.5 rounded-lg bg-white/95 border border-[#DCE5DA] shadow-sm text-xs font-medium text-[#142019] max-w-[70%] truncate pointer-events-none flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-red-600 shrink-0" />
            <span className="truncate">{farmName}</span>
          </div>
        )}

        {isDrawing && (
          <div className="absolute top-3 right-3 z-[500] px-3.5 py-2 rounded-lg bg-[#143D22]/95 text-white text-xs sm:text-sm font-medium shadow-md pointer-events-none">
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
  );
};
