import React, { useState } from 'react';
import { Check, Edit3, MapPin, Plus, Sprout, Trash2 } from 'lucide-react';
import {
  computeRecommendedMoistureBand,
  CROP_OPTIONS,
  CROP_PROFILES,
  estimateGrowthStage,
  getCropNotes,
  getSoilDescription,
  SOIL_OPTIONS,
} from '../../data/cropProfiles';
import { cropLabel, formatNum, soilLabel, stageLabel, t } from '../../data/translations';
import { formatAcresAndGuntas, GUNTAS_PER_ACRE } from '../../lib/geoBoundary';
import { CropType, Farm, FarmBoundarySavePayload, Field, LanguageCode, SoilType } from '../../types';
import { FarmBoundaryMap } from '../FarmBoundaryMap';

interface MyFarmPageProps {
  language: LanguageCode;
  farms: Farm[];
  selectedFarm: Farm | null;
  fields: Field[];
  selectedFieldId: string | null;
  onSelectFarm: (farmId: string) => void;
  onSelectField: (fieldId: string) => void;
  onCreateFarm: (farm: Omit<Farm, 'id' | 'ownerId'>) => Promise<void>;
  onUpdateFarm: (
    farmId: string,
    updates: Pick<
      Farm,
      'name' | 'location' | 'totalArea' | 'areaUnit' | 'tankCapacityLiters' | 'baselineDailyLiters'
    > &
      Partial<FarmBoundarySavePayload>
  ) => Promise<void>;
  onSaveFarmBoundary?: (farmId: string, boundary: FarmBoundarySavePayload) => Promise<void>;
  onCreateField: (field: Omit<Field, 'id' | 'ownerId'>) => Promise<void>;
  onDeleteField: (fieldId: string) => Promise<void>;
}

export const MyFarmPage: React.FC<MyFarmPageProps> = ({
  language,
  farms,
  selectedFarm,
  fields,
  selectedFieldId,
  onSelectFarm,
  onSelectField,
  onCreateFarm,
  onUpdateFarm,
  onSaveFarmBoundary,
  onCreateField,
  onDeleteField,
}) => {
  const isKn = language === 'kn';

  const [showFarmForm, setShowFarmForm] = useState(farms.length === 0);
  const [editingFarmId, setEditingFarmId] = useState<string | null>(null);
  const [farmName, setFarmName] = useState(selectedFarm?.name || '');
  const [farmLocation, setFarmLocation] = useState(
    selectedFarm?.location || (isKn ? 'ಮೈಸೂರು, ಕರ್ನಾಟಕ' : 'Mysuru, Karnataka')
  );
  const [farmArea, setFarmArea] = useState(String(selectedFarm?.totalArea || 3.5));
  const [farmAreaUnit, setFarmAreaUnit] = useState<'acres' | 'hectares'>(
    selectedFarm?.areaUnit || 'acres'
  );
  const [tankCapacity, setTankCapacity] = useState(
    String(selectedFarm?.tankCapacityLiters || 5000)
  );
  const [baselineLiters, setBaselineLiters] = useState(
    String(selectedFarm?.baselineDailyLiters || 1400)
  );
  const [showFormMapStep, setShowFormMapStep] = useState(false);
  const [draftBoundary, setDraftBoundary] = useState<FarmBoundarySavePayload | null>(null);

  const [showFieldForm, setShowFieldForm] = useState(false);
  const [fieldName, setFieldName] = useState('');
  const [fieldArea, setFieldArea] = useState('1.5');
  const [fieldCrop, setFieldCrop] = useState<CropType>('Ragi');
  const [fieldSoil, setFieldSoil] = useState<SoilType>('Red soil');
  const [sowingDate, setSowingDate] = useState(() => {
    const d = new Date(Date.now() - 32 * 86400_000);
    return d.toISOString().slice(0, 10);
  });
  const initialBand = computeRecommendedMoistureBand('Ragi', 'Red soil');
  const [targetMin, setTargetMin] = useState(String(initialBand.min));
  const [targetMax, setTargetMax] = useState(String(initialBand.max));
  const [flowRateLpm, setFlowRateLpm] = useState('35');

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const unitLabel = (u: 'acres' | 'hectares') =>
    u === 'acres' ? t(language, 'area_acres') : t(language, 'area_hectares');

  const handleCropOrSoilChange = (nextCrop: CropType, nextSoil: SoilType) => {
    setFieldCrop(nextCrop);
    setFieldSoil(nextSoil);
    const band = computeRecommendedMoistureBand(nextCrop, nextSoil);
    setTargetMin(String(band.min));
    setTargetMax(String(band.max));
  };

  const openEditFarm = (farm: Farm) => {
    setEditingFarmId(farm.id);
    setFarmName(farm.name);
    setFarmLocation(farm.location);
    setFarmArea(String(farm.totalArea));
    setFarmAreaUnit(farm.areaUnit);
    setTankCapacity(String(farm.tankCapacityLiters));
    setBaselineLiters(String(farm.baselineDailyLiters));
    setDraftBoundary(
      farm.boundaryGeoJson &&
        typeof farm.boundaryAreaSqm === 'number' &&
        typeof farm.boundaryAreaAcres === 'number' &&
        typeof farm.boundaryAreaGuntas === 'number'
        ? {
            boundaryGeoJson: farm.boundaryGeoJson,
            boundaryAreaSqm: farm.boundaryAreaSqm,
            boundaryAreaAcres: farm.boundaryAreaAcres,
            boundaryAreaGuntas: farm.boundaryAreaGuntas,
            latitude: farm.latitude,
            longitude: farm.longitude,
          }
        : null
    );
    setShowFormMapStep(false);
    setShowFarmForm(true);
    setFormError('');
  };

  const openNewFarm = () => {
    setEditingFarmId(null);
    setFarmName('');
    setFarmLocation(isKn ? 'ಮೈಸೂರು, ಕರ್ನಾಟಕ' : 'Mysuru, Karnataka');
    setFarmArea('2.5');
    setFarmAreaUnit('acres');
    setTankCapacity('5000');
    setBaselineLiters('1200');
    setDraftBoundary(null);
    setShowFormMapStep(true);
    setShowFarmForm(true);
    setFormError('');
  };

  const handleFarmSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!farmName.trim() || !farmLocation.trim()) {
      setFormError(
        isKn ? 'ಹೊಲದ ಹೆಸರು ಮತ್ತು ಸ್ಥಳ ಅಗತ್ಯವಿದೆ.' : 'Farm name and location are required.'
      );
      return;
    }
    const parsedArea = Number(farmArea);
    const parsedTank = Number(tankCapacity);
    const parsedBaseline = Number(baselineLiters);
    if (parsedArea <= 0 || parsedTank < 50 || parsedBaseline < 10) {
      setFormError(
        isKn
          ? 'ವಿಸ್ತೀರ್ಣ, ಟ್ಯಾಂಕ್ ಸಾಮರ್ಥ್ಯ (>=50 ಲೀ) ಮತ್ತು ದಿನದ ಸಾಮಾನ್ಯ ಬಳಕೆ (>=10 ಲೀ) ಸರಿಯಾಗಿ ನಮೂದಿಸಿ.'
          : 'Please enter valid positive numbers for area, tank capacity (>=50L), and daily baseline (>=10L).'
      );
      return;
    }

    setSaving(true);
    try {
      if (editingFarmId) {
        await onUpdateFarm(editingFarmId, {
          name: farmName.trim(),
          location: farmLocation.trim(),
          totalArea: parsedArea,
          areaUnit: farmAreaUnit,
          tankCapacityLiters: parsedTank,
          baselineDailyLiters: parsedBaseline,
          ...(draftBoundary || {}),
        });
      } else {
        await onCreateFarm({
          name: farmName.trim(),
          location: farmLocation.trim(),
          totalArea: parsedArea,
          areaUnit: farmAreaUnit,
          tankCapacityLiters: parsedTank,
          baselineDailyLiters: parsedBaseline,
          ...(draftBoundary || {}),
        });
      }
      setShowFarmForm(false);
      setEditingFarmId(null);
      setDraftBoundary(null);
      setShowFormMapStep(false);
    } catch (err: any) {
      setFormError(err?.message || (isKn ? 'ಹೊಲ ಉಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.' : 'Failed to save farm.'));
    } finally {
      setSaving(false);
    }
  };

  const handleFieldSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!selectedFarm) {
      setFormError(isKn ? 'ಮೊದಲು ಹೊಲವನ್ನು ರಚಿಸಿ ಅಥವಾ ಆಯ್ಕೆಮಾಡಿ.' : 'Create or select a farm first.');
      return;
    }
    const minVal = Number(targetMin);
    const maxVal = Number(targetMax);
    const areaVal = Number(fieldArea);
    const flowVal = Number(flowRateLpm);
    if (!fieldName.trim()) {
      setFormError(isKn ? 'ತಾಕಿನ ಹೆಸರು ಅಗತ್ಯವಿದೆ.' : 'Field name is required.');
      return;
    }
    if (areaVal <= 0 || flowVal < 1) {
      setFormError(
        isKn
          ? 'ತಾಕಿನ ವಿಸ್ತೀರ್ಣ ಮತ್ತು ಪಂಪ್ ಹರಿವಿನ ದರ ಸರಿಯಾಗಿ ನಮೂದಿಸಿ.'
          : 'Enter valid field area and pump flow rate.'
      );
      return;
    }
    if (minVal < 5 || maxVal > 100 || maxVal <= minVal) {
      setFormError(
        isKn
          ? 'ಗರಿಷ್ಠ ತೇವಾಂಶವು ಕನಿಷ್ಠ ತೇವಾಂಶಕ್ಕಿಂತ ಹೆಚ್ಚಿರಬೇಕು (5% – 100%).'
          : 'Target moisture max must be greater than min (between 5% and 100%).'
      );
      return;
    }

    setSaving(true);
    try {
      await onCreateField({
        farmId: selectedFarm.id,
        name: fieldName.trim(),
        area: areaVal,
        areaUnit: selectedFarm.areaUnit,
        cropType: fieldCrop,
        soilType: fieldSoil,
        sowingDate,
        growthStage: estimateGrowthStage(sowingDate),
        targetMoistureMin: minVal,
        targetMoistureMax: maxVal,
        flowRateLpm: flowVal,
        pumpMode: 'MANUAL',
        pumpRunning: false,
      });
      setFieldName('');
      setShowFieldForm(false);
    } catch (err: any) {
      setFormError(err?.message || (isKn ? 'ತಾಕು ಸೇರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.' : 'Failed to add field.'));
    } finally {
      setSaving(false);
    }
  };

  const farmFields = selectedFarm ? fields.filter((f) => f.farmId === selectedFarm.id) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#DCE5DA]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#142019]">
            {isKn ? 'ನನ್ನ ಹೊಲ ಮತ್ತು ಬೆಳೆ ತಾಕುಗಳು' : 'My Farm & Crop Plots'}
          </h1>
          <p className="text-sm text-[#5E7064] mt-1">
            {isKn
              ? 'ನಿಮ್ಮ ಹೊಲದ ವಿವರ, ಮಣ್ಣಿನ ವಿಧ, ಭತ್ತ/ರಾಗಿ/ಕಬ್ಬು/ತೆಂಗು ಬೆಳೆಗಳ ತೇವಾಂಶ ಮಿತಿ ಮತ್ತು ಪಂಪ್ ಹರಿವನ್ನು ಹೊಂದಿಸಿ.'
              : 'Configure farms, soil types, Mysuru crop moisture thresholds (Paddy, Ragi, Sugarcane, Coconut, Vegetables), and pump flow rates.'}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={openNewFarm}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#CED9CC] bg-white text-sm font-medium text-[#142019] hover:bg-[#F2F6F1] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t(language, 'add_farm')}
          </button>
          {selectedFarm && (
            <button
              onClick={() => {
                setShowFieldForm((v) => !v);
                setFormError('');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t(language, 'add_field')}
            </button>
          )}
        </div>
      </div>

      {formError && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
          {formError}
        </div>
      )}

      {/* Farm Selector Strip */}
      {farms.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {farms.map((farm) => {
            const active = selectedFarm?.id === farm.id;
            return (
              <div
                key={farm.id}
                onClick={() => onSelectFarm(farm.id)}
                className={`p-5 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EEF6F0] border-[#1E5631]'
                    : 'bg-white border-[#DCE5DA] hover:border-[#A8C2A5]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#142019]">
                      {farm.name}
                    </h2>
                    <p className="text-xs text-[#5E7064] mt-0.5">{farm.location}</p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openEditFarm(farm);
                    }}
                    className="p-1.5 rounded-lg text-[#4A5B50] hover:bg-white cursor-pointer"
                    title={isKn ? 'ಹೊಲ ತಿದ್ದುಪಡಿ ಮಾಡಿ' : 'Edit farm'}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                </div>
                <div className="mt-4 pt-3 border-t border-black/5 grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                  <div>
                    <span className="block text-[#5E7064] font-sans">
                      {isKn ? 'ವಿಸ್ತೀರ್ಣ' : 'Area'}
                    </span>
                    <span className="font-semibold text-[#142019]">
                      {farm.totalArea} {unitLabel(farm.areaUnit)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[#5E7064] font-sans">
                      {isKn ? 'ಟ್ಯಾಂಕ್' : 'Tank'}
                    </span>
                    <span className="font-semibold text-[#142019]">
                      {formatNum(language, farm.tankCapacityLiters)} {t(language, 'liters_short')}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[#5E7064] font-sans">
                      {isKn ? 'ದಿನದ ಮಿತಿ' : 'Baseline'}
                    </span>
                    <span className="font-semibold text-[#142019]">
                      {formatNum(language, farm.baselineDailyLiters)} {t(language, 'liters_per_day')}
                    </span>
                  </div>
                </div>
                {typeof farm.boundaryAreaAcres === 'number' && farm.boundaryAreaAcres > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-black/5 flex items-center gap-1.5 text-[11px] font-medium text-[#1E5631]">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {isKn ? 'ನಕ್ಷೆ ಗಡಿ: ' : 'Map boundary: '}
                      {
                        formatAcresAndGuntas(language, {
                          acres: farm.boundaryAreaAcres,
                          wholeAcres:
                            Math.round(
                              (farm.boundaryAreaAcres - Math.floor(farm.boundaryAreaAcres)) *
                                GUNTAS_PER_ACRE *
                                10
                            ) /
                              10 >=
                            GUNTAS_PER_ACRE
                              ? Math.floor(farm.boundaryAreaAcres) + 1
                              : Math.floor(farm.boundaryAreaAcres),
                          remainingGuntas:
                            Math.round(
                              (farm.boundaryAreaAcres - Math.floor(farm.boundaryAreaAcres)) *
                                GUNTAS_PER_ACRE *
                                10
                            ) /
                              10 >=
                            GUNTAS_PER_ACRE
                              ? 0
                              : Math.round(
                                  (farm.boundaryAreaAcres - Math.floor(farm.boundaryAreaAcres)) *
                                    GUNTAS_PER_ACRE *
                                    10
                                ) / 10,
                        }).primary
                      }
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Farm Form */}
      {showFarmForm && (
        <form
          onSubmit={handleFarmSubmit}
          className="bg-white border border-[#DCE5DA] rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-[#142019]">
            {editingFarmId
              ? isKn
                ? 'ಹೊಲದ ವಿವರ ಬದಲಾಯಿಸಿ'
                : 'Edit Farm Details'
              : isKn
                ? 'ಹೊಸ ಹೊಲ ನೋಂದಾಯಿಸಿ'
                : 'Register New Farm'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                {isKn ? 'ಹೊಲದ ಹೆಸರು *' : 'Farm Name *'}
              </label>
              <input
                type="text"
                required
                value={farmName}
                onChange={(e) => setFarmName(e.target.value)}
                placeholder={isKn ? 'ಉದಾ: ಕಾವೇರಿ ಹಸಿರು ಹೊಲ' : 'e.g., Kaveri Green Acres'}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                {isKn ? 'ಸ್ಥಳ (ಹವಾಮಾನಕ್ಕಾಗಿ) *' : 'Location (for Weather) *'}
              </label>
              <input
                type="text"
                required
                value={farmLocation}
                onChange={(e) => setFarmLocation(e.target.value)}
                placeholder={isKn ? 'ಉದಾ: ನಂಜನಗೂಡು, ಮೈಸೂರು' : 'e.g., Nanjangud, Mysuru'}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                  {isKn ? 'ಒಟ್ಟು ವಿಸ್ತೀರ್ಣ *' : 'Total Area *'}
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  required
                  value={farmArea}
                  onChange={(e) => setFarmArea(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                  {isKn ? 'ಘಟಕ' : 'Unit'}
                </label>
                <select
                  value={farmAreaUnit}
                  onChange={(e) => setFarmAreaUnit(e.target.value as 'acres' | 'hectares')}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-sm bg-white"
                >
                  <option value="acres">{t(language, 'area_acres')}</option>
                  <option value="hectares">{t(language, 'area_hectares')}</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                {isKn ? 'ನೀರಿನ ಟ್ಯಾಂಕ್ ಸಾಮರ್ಥ್ಯ (ಲೀಟರ್) *' : 'Water Tank Capacity (Liters) *'}
              </label>
              <input
                type="number"
                min="50"
                required
                value={tankCapacity}
                onChange={(e) => setTankCapacity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                {isKn ? 'ದಿನದ ಸಾಮಾನ್ಯ ನೀರಿನ ಬಳಕೆ (ಲೀಟರ್) *' : 'Daily Conventional Baseline (Liters) *'}
              </label>
              <input
                type="number"
                min="10"
                required
                value={baselineLiters}
                onChange={(e) => setBaselineLiters(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-sm font-mono"
              />
            </div>
          </div>
          {/* Mark my land step inside Farm Registration / Edit Form */}
          <div className="pt-4 border-t border-[#EEF2ED] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-semibold text-[#142019] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#1E5631]" />
                  <span>
                    {isKn
                      ? 'ಹಂತ 2: ನನ್ನ ಭೂಮಿಯನ್ನು ಗುರುತಿಸಿ (ಐಚ್ಛಿಕ)'
                      : 'Step 2: Mark my land (Optional)'}
                  </span>
                </h3>
                <p className="text-xs text-[#5E7064] mt-0.5">
                  {isKn
                    ? 'ಉಪಗ್ರಹ ನಕ್ಷೆಯಲ್ಲಿ ನಿಮ್ಮ ಹೊಲದ ಮೂಲೆಗಳನ್ನು ಒತ್ತಿ ಗಡಿ ಗುರುತಿಸಿ.'
                    : 'Tap your field corners on the satellite map to save your boundary.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFormMapStep((v) => !v)}
                className="min-h-[42px] px-3.5 py-2 rounded-lg border border-[#1E5631] bg-[#EEF6F0] text-[#143D22] text-sm font-medium hover:bg-[#dfeee2] cursor-pointer whitespace-nowrap self-start sm:self-auto"
              >
                {showFormMapStep
                  ? isKn
                    ? 'ನಕ್ಷೆ ಮರೆಮಾಡಿ'
                    : 'Hide map'
                  : draftBoundary
                    ? isKn
                      ? 'ಗಡಿ ಬದಲಾಯಿಸಿ'
                      : 'Edit boundary'
                    : isKn
                      ? 'ನಕ್ಷೆ ತೆರೆಯಿರಿ'
                      : 'Open map'}
              </button>
            </div>

            {showFormMapStep && (
              <FarmBoundaryMap
                language={language}
                mode="form"
                farmName={farmName || undefined}
                initialBoundaryGeoJson={draftBoundary?.boundaryGeoJson}
                initialCenter={
                  draftBoundary?.latitude !== undefined && draftBoundary?.longitude !== undefined
                    ? { lat: draftBoundary.latitude, lng: draftBoundary.longitude }
                    : null
                }
                heightClassName="h-[320px] sm:h-[380px]"
                onBoundaryChange={(payload) => {
                  setDraftBoundary(payload);
                  if (payload && payload.boundaryAreaAcres > 0) {
                    setFarmArea(
                      farmAreaUnit === 'hectares'
                        ? (payload.boundaryAreaSqm / 10000).toFixed(2)
                        : payload.boundaryAreaAcres.toFixed(2)
                    );
                  }
                }}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] disabled:opacity-60 cursor-pointer"
            >
              {saving
                ? t(language, 'saving')
                : editingFarmId
                  ? isKn
                    ? 'ಹೊಲ ನವೀಕರಿಸಿ'
                    : 'Update Farm'
                  : isKn
                    ? 'ನನ್ನ ಹೊಲ ಉಳಿಸಿ'
                    : 'Save my farm'}
            </button>
            {farms.length > 0 && (
              <button
                type="button"
                onClick={() => setShowFarmForm(false)}
                className="min-h-[44px] px-4 py-2.5 rounded-lg border border-[#CED9CC] text-sm text-[#4A5B50] hover:bg-[#F2F6F1] cursor-pointer"
              >
                {t(language, 'cancel')}
              </button>
            )}
          </div>
        </form>
      )}

      {/* My Farm Map — Standalone Satellite Boundary Viewer & Editor */}
      {selectedFarm && !showFarmForm && onSaveFarmBoundary && (
        <section
          aria-label={isKn ? 'ನನ್ನ ಹೊಲದ ನಕ್ಷೆ' : 'My Farm Map'}
          className="bg-white border border-[#DCE5DA] rounded-xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#EEF2ED]">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#142019] flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#dc2626]" />
                <span>{isKn ? 'ನನ್ನ ಹೊಲದ ನಕ್ಷೆ' : 'My Farm Map'}</span>
              </h2>
              <p className="text-xs sm:text-sm text-[#5E7064] mt-0.5">
                {selectedFarm.boundaryGeoJson
                  ? isKn
                    ? `${selectedFarm.name} ಹೊಲದ ಉಳಿಸಲಾದ ಗಡಿ ಮತ್ತು ಅಂದಾಜು ವಿಸ್ತೀರ್ಣ.`
                    : `Saved boundary and approximate area for ${selectedFarm.name}.`
                  : isKn
                    ? `ನಿಮ್ಮ ಗ್ರಾಮವನ್ನು ಹುಡುಕಿ ಅಥವಾ "ನನ್ನ ಸ್ಥಳ ಬಳಸಿ" ಒತ್ತಿ ${selectedFarm.name} ಹೊಲದ ಮೂಲೆಗಳನ್ನು ಗುರುತಿಸಿ.`
                    : `Search your village or tap "Use my location" to mark the corners of ${selectedFarm.name}.`}
              </p>
            </div>
          </div>

          <FarmBoundaryMap
            key={selectedFarm.id}
            language={language}
            mode="standalone"
            farmName={selectedFarm.name}
            initialBoundaryGeoJson={selectedFarm.boundaryGeoJson}
            initialCenter={
              typeof selectedFarm.latitude === 'number' &&
              typeof selectedFarm.longitude === 'number'
                ? { lat: selectedFarm.latitude, lng: selectedFarm.longitude }
                : null
            }
            onSaveBoundary={async (payload) => {
              await onSaveFarmBoundary(selectedFarm.id, payload);
            }}
          />
        </section>
      )}

      {/* Add Field Form */}
      {showFieldForm && selectedFarm && (
        <form
          onSubmit={handleFieldSubmit}
          className="bg-white border border-[#DCE5DA] rounded-xl p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-[#142019]">
              {isKn
                ? `${selectedFarm.name} ಗೆ ಹೊಸ ತಾಕು ಸೇರಿಸಿ`
                : `Add New Field to ${selectedFarm.name}`}
            </h2>
            <span className="text-xs text-[#5E7064]">
              {isKn
                ? 'ಬೆಳೆ ಮತ್ತು ಮಣ್ಣಿಗೆ ತಕ್ಕಂತೆ ತೇವಾಂಶ ಮಿತಿ ಸ್ವಯಂ ಹೊಂದಿಕೆಯಾಗುತ್ತದೆ'
                : 'Auto-configured moisture targets based on crop + soil'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                {isKn ? 'ತಾಕಿನ ಹೆಸರು *' : 'Field Name *'}
              </label>
              <input
                type="text"
                required
                value={fieldName}
                onChange={(e) => setFieldName(e.target.value)}
                placeholder={isKn ? 'ಉದಾ: ಉತ್ತರ ರಾಗಿ ತಾಕು' : 'e.g., North Ragi Plot'}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                {isKn
                  ? `ತಾಕಿನ ವಿಸ್ತೀರ್ಣ (${unitLabel(selectedFarm.areaUnit)}) *`
                  : `Field Area (${unitLabel(selectedFarm.areaUnit)}) *`}
              </label>
              <input
                type="number"
                step="0.1"
                min="0.05"
                required
                value={fieldArea}
                onChange={(e) => setFieldArea(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                {isKn ? 'ಬೆಳೆಯ ಪ್ರಕಾರ *' : 'Crop Type *'}
              </label>
              <select
                value={fieldCrop}
                onChange={(e) => handleCropOrSoilChange(e.target.value as CropType, fieldSoil)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-sm bg-white"
              >
                {CROP_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {cropLabel(language, c)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                {isKn ? 'ಮಣ್ಣಿನ ವಿಧ *' : 'Soil Type *'}
              </label>
              <select
                value={fieldSoil}
                onChange={(e) => handleCropOrSoilChange(fieldCrop, e.target.value as SoilType)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-sm bg-white"
              >
                {SOIL_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {soilLabel(language, s)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                {isKn ? 'ಬಿತ್ತನೆ ದಿನಾಂಕ *' : 'Sowing Date *'}
              </label>
              <input
                type="date"
                required
                value={sowingDate}
                onChange={(e) => setSowingDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                {isKn ? 'ಕನಿಷ್ಠ ತೇವಾಂಶ ಗುರಿ (%)' : 'Target Moisture Min (%)'}
              </label>
              <input
                type="number"
                min="5"
                max="90"
                required
                value={targetMin}
                onChange={(e) => setTargetMin(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                {isKn ? 'ಗರಿಷ್ಠ ತೇವಾಂಶ ಗುರಿ (%)' : 'Target Moisture Max (%)'}
              </label>
              <input
                type="number"
                min="10"
                max="100"
                required
                value={targetMax}
                onChange={(e) => setTargetMax(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C3E32] mb-1">
                {isKn ? 'ಪಂಪ್ ಹರಿವಿನ ದರ (ಲೀ/ನಿ)' : 'Pump Flow Rate (L/min)'}
              </label>
              <input
                type="number"
                min="1"
                max="5000"
                required
                value={flowRateLpm}
                onChange={(e) => setFlowRateLpm(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CED9CC] text-sm font-mono"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-[#F6F8F5] text-xs text-[#4A5B50] space-y-1.5">
            <p>
              <strong className="text-[#142019]">{cropLabel(language, fieldCrop)}:</strong>{' '}
              {getCropNotes(fieldCrop, language)} (
              {isKn ? 'ದಿನದ ಅಂದಾಜು ನೀರಿನ ಅಗತ್ಯ:' : 'Est. water need:'}{' '}
              {CROP_PROFILES[fieldCrop].waterNeedMmPerDay} mm/{isKn ? 'ದಿನ' : 'day'})
            </p>
            <p>
              <strong className="text-[#142019]">{soilLabel(language, fieldSoil)}:</strong>{' '}
              {getSoilDescription(fieldSoil, language)}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2.5 rounded-lg bg-[#1E5631] text-white text-sm font-medium hover:bg-[#143D22] disabled:opacity-60 cursor-pointer"
            >
              {saving ? t(language, 'saving') : isKn ? 'ತಾಕು ಉಳಿಸಿ' : 'Save Field'}
            </button>
            <button
              type="button"
              onClick={() => setShowFieldForm(false)}
              className="px-4 py-2.5 rounded-lg border border-[#CED9CC] text-sm text-[#4A5B50] hover:bg-[#F2F6F1] cursor-pointer"
            >
              {t(language, 'cancel')}
            </button>
          </div>
        </form>
      )}

      {/* Fields Grid */}
      {selectedFarm && (
        <div>
          <h2 className="font-display text-lg font-semibold text-[#142019] mb-3">
            {isKn
              ? `${selectedFarm.name} ನಲ್ಲಿರುವ ತಾಕುಗಳು (${farmFields.length})`
              : `Fields in ${selectedFarm.name} (${farmFields.length})`}
          </h2>
          {farmFields.length === 0 ? (
            <div className="bg-white border border-[#DCE5DA] rounded-xl p-10 text-center">
              <Sprout className="w-8 h-8 text-[#1E5631] mx-auto mb-3" />
              <p className="text-sm font-medium text-[#142019] mb-1">
                {isKn ? 'ಇನ್ನೂ ಯಾವುದೇ ತಾಕು ಸೇರಿಸಲಾಗಿಲ್ಲ' : 'No fields configured yet'}
              </p>
              <p className="text-xs text-[#5E7064] mb-4">
                {isKn
                  ? 'ಮಣ್ಣಿನ ತೇವಾಂಶ ಮತ್ತು AI ನೀರಾವರಿ ಸಲಹೆ ಪಡೆಯಲು ಕನಿಷ್ಠ ಒಂದು ಬೆಳೆ ತಾಕು ಸೇರಿಸಿ.'
                  : 'Add at least one crop plot to enable soil monitoring and AI irrigation advice.'}
              </p>
              <button
                onClick={() => setShowFieldForm(true)}
                className="px-4 py-2.5 rounded-lg bg-[#1E5631] text-white text-sm font-medium cursor-pointer"
              >
                {isKn ? 'ಮೊದಲ ತಾಕು ಸೇರಿಸಿ' : 'Add First Field'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {farmFields.map((field) => {
                const isSelected = field.id === selectedFieldId;
                return (
                  <div
                    key={field.id}
                    className={`bg-white border rounded-xl p-5 flex flex-col justify-between ${
                      isSelected ? 'border-[#1E5631] ring-1 ring-[#1E5631]/20' : 'border-[#DCE5DA]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div>
                          <h3 className="font-display text-lg font-semibold text-[#142019]">
                            {field.name}
                          </h3>
                          <p className="text-xs text-[#5E7064]">
                            {cropLabel(language, field.cropType)} ·{' '}
                            {soilLabel(language, field.soilType)} ·{' '}
                            {stageLabel(language, field.growthStage)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => onSelectField(field.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                              isSelected
                                ? 'bg-[#E8F5E9] text-[#143D22]'
                                : 'border border-[#CED9CC] text-[#2A3D31] hover:bg-[#F2F6F1]'
                            }`}
                          >
                            {isSelected ? (
                              <span className="inline-flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" /> {t(language, 'active')}
                              </span>
                            ) : (
                              t(language, 'select')
                            )}
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(field.id)}
                            className="p-1.5 rounded-lg text-[#6E7F74] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                            title={t(language, 'delete')}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-y border-[#EEF2ED] text-xs font-mono tabular-nums">
                        <div>
                          <span className="block font-sans text-[#5E7064]">
                            {isKn ? 'ವಿಸ್ತೀರ್ಣ' : 'Area'}
                          </span>
                          <span className="font-semibold text-[#142019]">
                            {field.area} {unitLabel(field.areaUnit)}
                          </span>
                        </div>
                        <div>
                          <span className="block font-sans text-[#5E7064]">
                            {isKn ? 'ಗುರಿ ಮಿತಿ' : 'Target Band'}
                          </span>
                          <span className="font-semibold text-[#142019]">
                            {field.targetMoistureMin}–{field.targetMoistureMax}%
                          </span>
                        </div>
                        <div>
                          <span className="block font-sans text-[#5E7064]">
                            {isKn ? 'ಹರಿವು' : 'Flow Rate'}
                          </span>
                          <span className="font-semibold text-[#142019]">
                            {field.flowRateLpm} {t(language, 'liters_per_min')}
                          </span>
                        </div>
                        <div>
                          <span className="block font-sans text-[#5E7064]">
                            {isKn ? 'ಬಿತ್ತನೆ' : 'Sown On'}
                          </span>
                          <span className="font-semibold text-[#142019]">{field.sowingDate}</span>
                        </div>
                      </div>

                      <p className="text-xs text-[#5E7064] mt-3 leading-relaxed">
                        {getCropNotes(field.cropType, language)}
                      </p>
                    </div>

                    {confirmDeleteId === field.id && (
                      <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 flex items-center justify-between gap-3">
                        <span className="text-xs text-red-900 font-medium">
                          {isKn
                            ? `"${field.name}" ತಾಕನ್ನು ಶಾಶ್ವತವಾಗಿ ಅಳಿಸಬೇಕೇ?`
                            : `Delete "${field.name}" permanently?`}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={async () => {
                              await onDeleteField(field.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-3 py-1 rounded bg-red-700 text-white text-xs font-medium cursor-pointer"
                          >
                            {t(language, 'delete')}
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1 rounded bg-white border border-red-200 text-xs text-red-800 cursor-pointer"
                          >
                            {t(language, 'cancel')}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
