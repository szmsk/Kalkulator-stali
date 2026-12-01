import { useState, useEffect } from 'react';
import { Trash2, Pencil, X, FileSpreadsheet, FileText, ShoppingBag, FolderGit2, RefreshCcw } from 'lucide-react';
import { CalculationItem, ShapeType, ProfileSystem, RoundBarType } from '../types';
import { exportToExcel, exportToPDF } from '../utils/export';
import { calculateWeight } from '../utils/calculator';
import { STANDARD_CHANNELS, STANDARD_IBEAMS, findStandardProfile } from '../data/profiles';

interface CalculationListProps {
  items: CalculationItem[];
  onRemoveItem: (id: string) => void;
  onClearAll: () => void;
  onRemoveLastItem: () => void;
  onUpdateItem: (id: string, updatedItem: CalculationItem) => void;
}

export default function CalculationList({ 
  items, 
  onRemoveItem, 
  onClearAll, 
  onRemoveLastItem, 
  onUpdateItem 
}: CalculationListProps) {
  const [projectTitle, setProjectTitle] = useState('');
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);

  // Modal Editing States
  const [editingItem, setEditingItem] = useState<CalculationItem | null>(null);
  const [editingIndex, setEditingIndex] = useState<number>(-1);

  const [editType, setEditType] = useState<ShapeType>('BLACHA');
  const [editIsStandard, setEditIsStandard] = useState<boolean>(false);
  const [editProfileSystem, setEditProfileSystem] = useState<ProfileSystem>('UNP');
  const [editProfileName, setEditProfileName] = useState<string>('UNP 80');
  const [editH, setEditH] = useState<number>(8);
  const [editWidth, setEditWidth] = useState<number>(1000);
  const [editLength, setEditLength] = useState<number>(6.0); // meters
  const [editQuantity, setEditQuantity] = useState<number>(1);
  const [editWebThickness, setEditWebThickness] = useState<number | ''>('');
  const [editFlangeThickness, setEditFlangeThickness] = useState<number | ''>('');
  
  const [editPipeMode, setEditPipeMode] = useState<'pieces' | 'meters'>('pieces');
  const [editPipeType, setEditPipeType] = useState<'zwykla' | 'wiertnicza'>('zwykla');
  const [editPipeManualWeight, setEditPipeManualWeight] = useState<number | ''>('');
  const [editRoundBarType, setEditRoundBarType] = useState<RoundBarType>('zwykly');

  const [editCustomName, setEditCustomName] = useState<string>('');
  const [editCustomDimensions, setEditCustomDimensions] = useState<string>('');

  const totalWeight = items.reduce((sum, item) => sum + item.calculatedWeightTotal, 0);
  const totalWeightTonnes = totalWeight / 1000;
  const totalSheetsPieces = items.reduce((sum, item) => {
    if (item.type === 'BLACHA') return sum + item.quantity;
    if (item.type === 'RURA' && item.pipeMode === 'pieces') return sum + item.quantity;
    return sum;
  }, 0);
  const totalProfilesLength = items.reduce((sum, item) => {
    if (item.type === 'BLACHA') return sum;
    if (item.type === 'RURA' && item.pipeMode === 'pieces') return sum;
    return sum + (item.length * item.quantity);
  }, 0);

  const handleExportExcel = () => {
    if (items.length === 0) return;
    
    const modifiedItems = projectTitle 
      ? items.map(item => ({ ...item, notes: item.notes ? `${projectTitle} - ${item.notes}` : projectTitle }))
      : items;

    exportToExcel(modifiedItems, totalWeight);
  };

  const handleExportPDF = () => {
    if (items.length === 0) return;

    const modifiedItems = projectTitle 
      ? items.map(item => ({ ...item, notes: item.notes ? `${projectTitle} - ${item.notes}` : projectTitle }))
      : items;

    exportToPDF(modifiedItems, totalWeight);
  };

  // Open the edit modal and populate state values
  const startEdit = (item: CalculationItem, index: number) => {
    const isStandardType = item.type === 'CEOWNIK' || item.type === 'DWUTEOWNIK';
    setEditingItem(item);
    setEditingIndex(index);
    setEditType(item.type);
    setEditIsStandard(isStandardType ? Boolean(item.isStandard) : false);
    
    if (isStandardType && item.isStandard && item.profileSystem) {
      setEditProfileSystem(item.profileSystem);
      setEditProfileName(item.profileName || '');
    } else {
      if (item.type === 'CEOWNIK') {
        const savedSys = localStorage.getItem('biastal_pref_ceownik') as ProfileSystem || 'UNP';
        setEditProfileSystem(savedSys);
        const savedProfile = localStorage.getItem(`biastal_pref_profile_name_${savedSys}`);
        if (savedProfile && findStandardProfile(savedProfile)) {
          setEditProfileName(savedProfile);
        } else {
          const first = STANDARD_CHANNELS.find(p => p.system === savedSys);
          setEditProfileName(first ? first.name : 'UNP 80');
        }
      } else if (item.type === 'DWUTEOWNIK') {
        setEditProfileSystem('INP');
        const savedProfile = localStorage.getItem('biastal_pref_profile_name_INP');
        if (savedProfile && findStandardProfile(savedProfile)) {
          setEditProfileName(savedProfile);
        } else {
          const first = STANDARD_IBEAMS.find(p => p.system === 'INP');
          setEditProfileName(first ? first.name : 'INP 120');
        }
      }
    }
    
    setEditH(Number(item.h) || 0);
    setEditWidth(Number(item.width) || 0);
    
    // Length: BLACHA is stored in meters internally, but edited in mm (e.g. 2000 mm)
    setEditLength(item.type === 'BLACHA' ? Math.round((Number(item.length) || 0) * 1000) : (Number(item.length) || 0));
    
    setEditQuantity(Math.max(1, Number(item.quantity) || 1));
    setEditWebThickness(item.webThickness !== undefined ? item.webThickness : '');
    setEditFlangeThickness(item.flangeThickness !== undefined ? item.flangeThickness : '');
    
    setEditPipeMode(item.pipeMode === 'meters' ? 'meters' : 'pieces');
    setEditPipeType(item.pipeType === 'wiertnicza' ? 'wiertnicza' : 'zwykla');
    setEditPipeManualWeight(item.type === 'RURA' ? (item.calculatedWeightTotal ?? 0) : '');
    setEditRoundBarType(item.roundBarType === 'ciagniony' ? 'ciagniony' : item.roundBarType === 'zebrowany' ? 'zebrowany' : 'zwykly');

    setEditCustomName(item.customName || '');
    setEditCustomDimensions(item.customDimensions || '');
  };

  // Sync profile dimensions to inputs when standard profile is chosen in modal
  useEffect(() => {
    if (editIsStandard && (editType === 'CEOWNIK' || editType === 'DWUTEOWNIK')) {
      const p = findStandardProfile(editProfileName);
      if (p) {
        setEditH(p.height);
        setEditWidth(p.width);
        if (p.webThickness) setEditWebThickness(p.webThickness);
        if (p.flangeThickness) setEditFlangeThickness(p.flangeThickness);
      }
    }
  }, [editProfileName, editIsStandard, editType]);

  // Handle changing shape type inside the edit modal
  const handleEditTypeChange = (newType: ShapeType) => {
    setEditType(newType);
    if (newType === 'BLACHA') {
      setEditIsStandard(false);
      if (editLength < 100) setEditLength(2000);
    } else {
      if (editLength >= 100) setEditLength(6.0);
      if (newType === 'CEOWNIK' || newType === 'DWUTEOWNIK') {
        const sys: ProfileSystem = newType === 'CEOWNIK' ? 'UNP' : 'INP';
        setEditProfileSystem(sys);
        const first = newType === 'CEOWNIK' 
          ? STANDARD_CHANNELS.find(p => p.system === 'UNP')
          : STANDARD_IBEAMS.find(p => p.system === 'INP');
        setEditProfileName(first ? first.name : (newType === 'CEOWNIK' ? 'UNP 80' : 'INP 120'));
        setEditIsStandard(true);
      } else {
        setEditIsStandard(false);
      }
    }
  };

  const isMetersOnly = editType === 'PRET_OKRAGLY' || editType === 'PRET_KWADRATOWY' || editType === 'PRET_PLASKI' || editType === 'PROFIL_ZAMKNIETY' || editType === 'KATOWNIK' || editType === 'RURA_OKRAGLA';

  // Recalculate live weight inside modal (BLACHA editLength in mm converted to m)
  const currentCalcEdit = calculateWeight({
    type: editType,
    isStandard: editIsStandard,
    profileName: editIsStandard ? editProfileName : undefined,
    h: editH,
    width: (editType === 'PRET_OKRAGLY' || editType === 'PRET_KWADRATOWY' || editType === 'RURA' || editType === 'RURA_OKRAGLA') ? editH : editWidth,
    length: editType === 'BLACHA' ? (editLength / 1000) : ((editType === 'RURA' && editPipeMode === 'pieces') ? 0 : editLength),
    quantity: isMetersOnly ? 1 : (editType === 'RURA' ? (editPipeMode === 'pieces' ? editQuantity : 1) : editQuantity),
    webThickness: (editType === 'PROFIL_ZAMKNIETY' || editType === 'RURA' || editType === 'RURA_OKRAGLA' || editType === 'KATOWNIK') ? (editWebThickness !== '' ? Number(editWebThickness) : (editType === 'RURA_OKRAGLA' ? 3.2 : (editType === 'KATOWNIK' ? 3 : 2))) : (editWebThickness === '' ? undefined : Number(editWebThickness)),
    flangeThickness: editFlangeThickness === '' ? undefined : Number(editFlangeThickness),
    manualWeight: editType === 'RURA' ? (editPipeManualWeight !== '' ? Number(editPipeManualWeight) : 0) : undefined,
  });

  // Save changes to current editing item
  const handleSave = () => {
    if (!editingItem) return;

    const isMetersOnly = editType === 'PRET_OKRAGLY' || editType === 'PRET_KWADRATOWY' || editType === 'PRET_PLASKI' || editType === 'PROFIL_ZAMKNIETY' || editType === 'KATOWNIK' || editType === 'RURA_OKRAGLA';
    const finalLength = editType === 'BLACHA' ? (editLength / 1000) : ((editType === 'RURA' && editPipeMode === 'pieces') ? 0 : editLength);
    const finalQuantity = isMetersOnly ? 1 : (editType === 'RURA' ? (editPipeMode === 'pieces' ? editQuantity : 1) : editQuantity);
    
    let specName = '';
    if (editType === 'INNY') {
      specName = editCustomName || 'Inny element';
    } else if (editIsStandard && (editType === 'CEOWNIK' || editType === 'DWUTEOWNIK')) {
      specName = editProfileName;
    } else if (editType === 'BLACHA') {
      specName = `Blacha ${editH}x${editWidth}x${editLength} mm`;
    } else if (editType === 'PRET_OKRAGLY') {
      const rTypeLabel = editRoundBarType === 'ciagniony' ? 'ciągniony' : editRoundBarType === 'zebrowany' ? 'żebrowany' : 'zwykły';
      specName = `Pręt okr. ∅${editH}mm (${rTypeLabel})`;
    } else if (editType === 'PRET_KWADRATOWY') {
      specName = `Pręt kw. ■${editH}mm`;
    } else if (editType === 'PRET_PLASKI') {
      specName = `Płaskownik ${Math.max(editWidth, editH)}x${Math.min(editWidth, editH)}mm`;
    } else if (editType === 'RURA_OKRAGLA') {
      specName = `Rura okrągła Ø${editH}x${editWebThickness || 3.2}mm`;
    } else if (editType === 'RURA') {
      const pTypeLabel = editPipeType === 'zwykla' ? 'zwykła' : 'wiertnicza';
      if (editPipeMode === 'pieces') {
        specName = `Rura ∅${editH}mm (${pTypeLabel}, sztuki)`;
      } else {
        specName = `Rura ∅${editH}mm (${pTypeLabel}, metry)`;
      }
    } else if (editType === 'KATOWNIK') {
      specName = `Kątownik L ${editH}x${editWidth}x${editWebThickness || 3}mm`;
    } else if (editType === 'PROFIL_ZAMKNIETY') {
      specName = `Profil zamk. ${editH}x${editWidth}x${editWebThickness || 2}mm`;
    } else {
      specName = `Geom. (${editH}x${editWidth}mm, dł. ${finalLength}m)`;
    }

    let notes = '';
    if (editType === 'INNY') {
      notes = editCustomDimensions ? `Wymiary: ${editCustomDimensions}` : 'Pozycja nieliczona';
    } else if (editType === 'BLACHA') {
      notes = `Grubość: ${editH} mm`;
    } else if (editType === 'RURA') {
      if (editPipeMode === 'pieces') {
        notes = `${specName} - ${finalQuantity} szt.`;
      } else {
        notes = `${specName} - ${finalLength} m`;
      }
    } else if (isMetersOnly) {
      notes = `${specName} - ${finalLength} m`;
    } else {
      notes = `${specName} - dł. ${finalLength} m`;
    }

    const updatedItem: CalculationItem = {
      ...editingItem,
      type: editType,
      isStandard: editIsStandard,
      profileSystem: editIsStandard ? editProfileSystem : undefined,
      profileName: editIsStandard ? editProfileName : undefined,
      customName: editType === 'INNY' ? editCustomName : undefined,
      customDimensions: editType === 'INNY' ? editCustomDimensions : undefined,
      h: editH,
      width: (editType === 'PRET_OKRAGLY' || editType === 'PRET_KWADRATOWY' || editType === 'RURA' || editType === 'RURA_OKRAGLA') ? editH : editWidth,
      length: finalLength,
      quantity: finalQuantity,
      webThickness: (editType === 'PROFIL_ZAMKNIETY' || editType === 'KATOWNIK' || editType === 'RURA_OKRAGLA') ? (editWebThickness !== '' ? Number(editWebThickness) : (editType === 'RURA_OKRAGLA' ? 3.2 : (editType === 'KATOWNIK' ? 3 : 2))) : (editType === 'RURA' ? undefined : (editType !== 'BLACHA' ? currentCalcEdit.webThickness : undefined)),
      flangeThickness: (editType !== 'BLACHA' && editType !== 'PRET_OKRAGLY' && editType !== 'PRET_KWADRATOWY' && editType !== 'PRET_PLASKI' && editType !== 'PROFIL_ZAMKNIETY' && editType !== 'RURA' && editType !== 'RURA_OKRAGLA' && editType !== 'KATOWNIK') ? currentCalcEdit.flangeThickness : undefined,
      calculatedWeightPerUnit: (editType === 'RURA' || editType === 'INNY') ? 0 : currentCalcEdit.unitWeight,
      calculatedWeightTotal: (editType === 'RURA' || editType === 'INNY') ? 0 : currentCalcEdit.totalWeight,
      notes,
      pipeMode: editType === 'RURA' ? editPipeMode : undefined,
      pipeType: editType === 'RURA' ? editPipeType : undefined,
      roundBarType: editType === 'PRET_OKRAGLY' ? editRoundBarType : undefined,
    };

    onUpdateItem(editingItem.id, updatedItem);
    setEditingItem(null);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col h-full">
      {/* Title Header */}
      <div className="bg-slate-900 p-5 text-white flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShoppingBag className="text-orange-500 w-5 h-5" />
          <h2 className="font-display font-semibold text-lg">Zestawienie Obliczeń</h2>
        </div>
        <span className="bg-slate-800 text-xs text-slate-300 px-2.5 py-1 rounded-full font-mono">
          Pozycji: {items.length}
        </span>
      </div>

      <div className="p-6 flex-1 flex flex-col justify-between">
        {/* Project Name Input */}
        <div className="mb-5">
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <FolderGit2 className="w-3.5 h-3.5 text-slate-400" /> Nazwa Projektu / Klient (Opcjonalnie)
          </label>
          <input 
            type="text" 
            value={projectTitle}
            onChange={(e) => setProjectTitle(e.target.value)}
            placeholder="np. Konstrukcja dachu - Kowalski, Zlecenie #124"
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500"
          />
        </div>

        {/* Calculation List Table */}
        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-12 text-center">
            <div className="bg-slate-50 p-4 rounded-full text-slate-300 mb-3">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <p className="text-slate-500 text-sm font-medium">Brak elementów na liście</p>
            <p className="text-slate-400 text-xs mt-1 px-4 leading-relaxed max-w-xs">
              Uzupełnij wymiary w kalkulatorze po lewej stronie i kliknij "Dodaj do listy", aby rozpocząć kalkulację zbiorczą.
            </p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto max-h-[380px] border border-slate-100 rounded-lg mb-6">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider sticky top-0 border-b border-slate-100 z-10">
                <tr>
                  <th className="px-3 py-3 font-semibold whitespace-nowrap w-12 text-center">Lp.</th>
                  <th className="px-3 py-3 font-semibold">Element</th>
                  <th className="px-3 py-3 font-semibold">Specyfikacja</th>
                  <th className="px-3 py-3 font-semibold text-right">Ilość</th>
                  <th className="px-3 py-3 font-semibold text-right">Masa (kg)</th>
                  <th className="px-3 py-3 text-center"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item, index) => {
                  const typeLabel = 
                    item.type === 'BLACHA' ? 'Blacha' : 
                    item.type === 'CEOWNIK' ? 'Ceownik g/w' : 
                    item.type === 'DWUTEOWNIK' ? 'Dwuteownik' :
                    item.type === 'PRET_OKRAGLY' ? (item.roundBarType === 'ciagniony' ? 'Pręt okrągły ciągniony' : item.roundBarType === 'zebrowany' ? 'Pręt okrągły żebrowany' : 'Pręt okrągły zwykły') :
                    item.type === 'PRET_KWADRATOWY' ? 'Pręt kwadratowy' :
                    item.type === 'PRET_PLASKI' ? 'Pręt płaski / Płaskownik' :
                    item.type === 'RURA_OKRAGLA' ? 'Rura okrągła' :
                    item.type === 'RURA' ? (item.pipeType === 'wiertnicza' ? 'Rura wiertnicza' : 'Rura zwykła') :
                    item.type === 'KATOWNIK' ? 'Kątownik' :
                    item.type === 'INNY' ? 'Inne' :
                    'Profil zamknięty';
                  
                  return (
                    <tr key={item.id} className={`transition-colors ${
                      (item.type === 'INNY' || item.type === 'RURA') 
                        ? 'bg-amber-50/40 hover:bg-amber-50/70' 
                        : 'hover:bg-slate-50'
                    }`}>
                      <td className="px-3 py-3.5 font-mono text-slate-500 whitespace-nowrap text-center font-medium">{index + 1}</td>
                      <td className="px-3 py-3.5 font-medium text-slate-800">
                        {typeLabel}
                        <span className="block text-[10px] text-slate-400 font-normal">
                          {item.type === 'INNY' ? (item.customName || 'Inne') : item.isStandard ? (item.profileName || 'Standard') : 'Geom. (Custom)'}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-slate-500 leading-relaxed font-mono text-[11px]">
                        {item.type === 'INNY' ? (
                          <div>{item.customDimensions || 'Pozycja nieliczona (brak wagi)'}</div>
                        ) : item.type === 'PRET_OKRAGLY' ? (
                          <>
                            <div>Średnica: ∅ {item.h} mm | Typ: {item.roundBarType === 'ciagniony' ? 'Ciągniony' : item.roundBarType === 'zebrowany' ? 'Żebrowany' : 'Zwykły'}</div>
                            <div>Długość: {item.length} m</div>
                          </>
                        ) : item.type === 'PRET_KWADRATOWY' ? (
                          <>
                            <div>Bok: ■ {item.h} mm</div>
                            <div>Długość: {item.length} m</div>
                          </>
                        ) : item.type === 'PRET_PLASKI' ? (
                          <>
                            <div>Wymiar: {Math.max(item.width, item.h)}x{Math.min(item.width, item.h)} mm</div>
                            <div>Długość: {item.length} m</div>
                          </>
                        ) : item.type === 'RURA_OKRAGLA' ? (
                          <>
                            <div>Średnica: ∅ {item.h} mm | Ścianka: {item.webThickness || 3.2} mm</div>
                            <div>Długość: {item.length} m</div>
                          </>
                        ) : item.type === 'RURA' ? (
                          <>
                            <div>Średnica: ∅ {item.h} mm | Typ: {item.pipeType === 'wiertnicza' ? 'Wiertnicza' : 'Zwykła'}</div>
                            {item.pipeMode === 'pieces' ? (
                              <div className="text-slate-400 font-sans text-[10px]">Bez długości (sztuki)</div>
                            ) : (
                              <div>Długość: {item.length} m</div>
                            )}
                          </>
                        ) : item.type === 'PROFIL_ZAMKNIETY' ? (
                          <>
                            <div>Wymiar: {item.h}x{item.width} mm | Ścianka: {item.webThickness || 2} mm</div>
                            <div>Długość: {item.length} m</div>
                          </>
                        ) : item.type === 'KATOWNIK' ? (
                          <>
                            <div>Kątownik L: {item.h}x{item.width} mm | Ścianka: {item.webThickness || 3} mm</div>
                            <div>Długość: {item.length} m</div>
                          </>
                        ) : item.type === 'BLACHA' ? (
                          <>
                            <div>Format: {item.h}x{item.width}x{Math.round(item.length * 1000)} mm</div>
                            <div>Grubość: {item.h} mm | Szerokość: {item.width} mm | Długość: {Math.round(item.length * 1000)} mm</div>
                          </>
                        ) : (
                          <>
                            <div>H: {item.h} mm | S: {item.width} mm</div>
                            <div>Długość: {item.length} m</div>
                          </>
                        )}
                      </td>
                      <td className="px-3 py-3.5 text-right font-medium text-slate-800 whitespace-nowrap">
                        {item.type === 'INNY'
                          ? `${item.quantity ?? 1} szt.`
                          : item.type === 'BLACHA' 
                            ? `${item.quantity ?? 1} szt.` 
                            : (item.type === 'PRET_OKRAGLY' || item.type === 'PRET_KWADRATOWY' || item.type === 'PRET_PLASKI' || item.type === 'PROFIL_ZAMKNIETY' || item.type === 'KATOWNIK' || item.type === 'RURA_OKRAGLA')
                              ? `${(item.length ?? 0).toLocaleString('pl-PL', { maximumFractionDigits: 2 })} m`
                              : item.type === 'RURA'
                                ? item.pipeMode === 'pieces'
                                  ? `${item.quantity ?? 1} szt.`
                                  : `${(item.length ?? 0).toLocaleString('pl-PL', { maximumFractionDigits: 2 })} m`
                                : `${item.quantity ?? 1} szt. x ${(item.length ?? 0).toLocaleString('pl-PL', { maximumFractionDigits: 2 })} m`
                        }
                      </td>
                      <td className="px-3 py-3.5 text-right font-semibold text-slate-900 whitespace-nowrap">
                        {(item.type === 'RURA' || item.type === 'INNY') ? '-' : `${(item.calculatedWeightTotal ?? 0).toLocaleString('pl-PL', { minimumFractionDigits: 1 })} kg`}
                      </td>
                      <td className="px-3 py-3.5 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button 
                            onClick={() => startEdit(item, index)}
                            className="text-slate-400 hover:text-orange-500 p-1 rounded-md hover:bg-orange-50 transition-colors cursor-pointer"
                            title="Edytuj element"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button 
                            onClick={() => onRemoveItem(item.id)}
                            className="text-slate-400 hover:text-orange-500 p-1 rounded-md hover:bg-orange-50 transition-colors cursor-pointer"
                            title="Usuń element"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Totals Summary Card */}
        <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 mb-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Masa całkowita</p>
              <p className="font-display font-bold text-slate-800 text-lg leading-tight mt-1">
                {totalWeight.toLocaleString('pl-PL', { minimumFractionDigits: 1 })} <span className="text-sm font-medium text-slate-500">kg</span>
              </p>
              {totalWeightTonnes > 0 && (
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  ({totalWeightTonnes.toLocaleString('pl-PL', { minimumFractionDigits: 3 })} t)
                </p>
              )}
            </div>
            
            <div className="text-right">
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Ilość sumaryczna</p>
              <div className="text-xs text-slate-600 mt-1 space-y-0.5 font-mono">
                {totalSheetsPieces > 0 && (
                  <div>Blachy: <span className="font-bold text-slate-800">{totalSheetsPieces} szt.</span></div>
                )}
                {totalProfilesLength > 0 && (
                  <div>Materiały (M): <span className="font-bold text-slate-800">{totalProfilesLength.toLocaleString('pl-PL', { maximumFractionDigits: 2 })} m</span></div>
                )}
              </div>
              <p className="text-[10px] text-slate-400 mt-1">
                {items.length} pozycji asortymentowych
              </p>
            </div>
          </div>
        </div>

        {/* Action Export Buttons */}
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleExportPDF}
              disabled={items.length === 0}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                items.length === 0
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                  : 'bg-slate-800 hover:bg-slate-900 text-white shadow-sm'
              }`}
            >
              <FileText className="w-4 h-4 shrink-0 text-orange-500" /> Pobierz PDF
            </button>

            <button
              onClick={handleExportExcel}
              disabled={items.length === 0}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                items.length === 0
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4 shrink-0 text-emerald-300" /> Pobierz Excel
            </button>
          </div>

          {items.length > 0 && (
            <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={onRemoveLastItem}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-800 rounded-lg text-xs font-semibold transition-colors border border-slate-200 cursor-pointer shadow-sm"
              >
                <Trash2 className="w-3.5 h-3.5 text-slate-400" /> Usuń ostatnio dodaną pozycję
              </button>
              
              <div className="flex justify-center min-h-[28px] mt-1">
                {isConfirmingClear ? (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-500 font-medium">Na pewno wyczyścić wszystko?</span>
                    <button
                      onClick={() => {
                        onClearAll();
                        setIsConfirmingClear(false);
                      }}
                      className="px-2 py-1 bg-red-500 hover:bg-red-600 text-white rounded text-[10px] font-bold cursor-pointer transition-colors"
                    >
                      Tak
                    </button>
                    <button
                      onClick={() => setIsConfirmingClear(false)}
                      className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-[10px] font-bold cursor-pointer transition-colors"
                    >
                      Anuluj
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setIsConfirmingClear(true)}
                    className="flex items-center justify-center gap-1.5 py-1 text-slate-400 hover:text-orange-500 text-xs font-medium transition-colors bg-transparent border-none cursor-pointer"
                  >
                    <RefreshCcw className="w-3 h-3" /> Wyczyść wszystkie kalkulacje
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Edit Item Modal Backdrop & Box */}
      {editingItem && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full flex flex-col overflow-hidden max-h-[95vh] text-left">
            {/* Header */}
            <div className="bg-slate-900 px-6 py-4 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Pencil className="text-orange-500 w-5 h-5" />
                <h3 className="font-display font-semibold text-base">
                  Edycja pozycji #{editingIndex + 1}
                </h3>
              </div>
              <button 
                onClick={() => setEditingItem(null)}
                className="text-slate-400 hover:text-white transition-colors p-1.5 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form Body */}
            <div className="p-6 overflow-y-auto space-y-4 text-slate-700">
              {/* Material Type Selection */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Typ elementu
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {([
                    { type: 'CEOWNIK', label: 'Ceownik' },
                    { type: 'DWUTEOWNIK', label: 'Dwuteownik' },
                    { type: 'KATOWNIK', label: 'Kątownik' },
                    { type: 'BLACHA', label: 'Blacha' },
                    { type: 'PROFIL_ZAMKNIETY', label: 'Profil zamknięty' },
                    { type: 'PRET_PLASKI', label: 'Płaskownik' },
                    { type: 'RURA_OKRAGLA', label: 'Rura okrągła' },
                    { type: 'PRET_OKRAGLY', label: 'Pręt okrągły' },
                    { type: 'PRET_KWADRATOWY', label: 'Pręt kwadratowy' },
                    { type: 'RURA', label: 'Rura ∅90' },
                    { type: 'INNY', label: 'Inne' },
                  ] as { type: ShapeType; label: string }[]).map(({ type, label }) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => handleEditTypeChange(type)}
                      className={`py-1.5 px-2 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                        editType === type
                          ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* INNY Custom Inputs */}
              {editType === 'INNY' && (
                <div className="space-y-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Szybki wybór pozycji nieliczonej:
                    </label>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {[
                        { label: 'Blacha łezkowa (bl łezka)', value: 'Blacha łezkowa' },
                        { label: 'Holimodel (holi)', value: 'Holimodel' },
                        { label: 'Hardox', value: 'Hardox' },
                        { label: 'Zaślepka PVC', value: 'Zaślepka PVC' },
                      ].map(preset => (
                        <button
                          key={preset.value}
                          type="button"
                          onClick={() => setEditCustomName(preset.value)}
                          className={`text-[11px] px-2 py-0.5 rounded border font-medium transition-colors cursor-pointer ${
                            editCustomName === preset.value
                              ? 'bg-orange-500 text-white border-orange-600 shadow-xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Nazwa elementu
                    </label>
                    <input
                      type="text"
                      value={editCustomName}
                      onChange={(e) => setEditCustomName(e.target.value)}
                      placeholder="np. Blacha łezkowa, Holimodel, Hardox, Zaślepka PVC"
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Wymiary / Opis (opcjonalnie)
                    </label>
                    <input
                      type="text"
                      value={editCustomDimensions}
                      onChange={(e) => setEditCustomDimensions(e.target.value)}
                      placeholder="np. 2000x1000 lub gr. 4 / M16"
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-orange-500"
                    />
                  </div>
                  <div className="text-[10px] text-slate-500">
                    💡 Pozycja nieliczona (0 kg). Waga całkowita nie będzie powiększana o ten element.
                  </div>
                </div>
              )}

              {/* Standard vs Custom toggle */}
              {/* Standard vs Custom toggle (only for CEOWNIK and DWUTEOWNIK) */}
              {(editType === 'CEOWNIK' || editType === 'DWUTEOWNIK') && (
                <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setEditIsStandard(true)}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      editIsStandard 
                        ? 'bg-slate-900 text-white shadow-sm' 
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    Profil standardowy
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditIsStandard(false)}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      !editIsStandard 
                        ? 'bg-slate-900 text-white shadow-sm' 
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    Geometria (Custom)
                  </button>
                </div>
              )}

              {/* Standard Profiles selects */}
              {(editType === 'CEOWNIK' || editType === 'DWUTEOWNIK') && editIsStandard && (
                <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-150">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      System profili
                    </label>
                    <select
                      value={editProfileSystem}
                      onChange={(e) => {
                        const sys = e.target.value as ProfileSystem;
                        setEditProfileSystem(sys);
                        const first = editType === 'CEOWNIK' 
                          ? STANDARD_CHANNELS.find(p => p.system === sys)
                          : STANDARD_IBEAMS.find(p => p.system === sys);
                        if (first) setEditProfileName(first.name);
                      }}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-orange-500"
                    >
                      {editType === 'CEOWNIK' ? (
                        <option value="UNP">UNP (Ceownik standardowy)</option>
                      ) : (
                        <option value="INP">INP (Dwuteownik standardowy)</option>
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Rozmiar / Oznaczenie
                    </label>
                    <select
                      value={editProfileName}
                      onChange={(e) => setEditProfileName(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-orange-500"
                    >
                      {(editType === 'CEOWNIK' ? STANDARD_CHANNELS : STANDARD_IBEAMS)
                        .filter(p => p.system === editProfileSystem)
                        .map((p) => (
                          <option key={p.name} value={p.name}>
                            {p.name} ({p.weightPerMeter} kg/m)
                          </option>
                        ))
                      }
                    </select>
                  </div>
                </div>
              )}

              {/* Dimensions Inputs */}
              {editType === 'BLACHA' ? (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Długość arkusza (mm)
                    </label>
                    <input
                      type="number"
                      step="1"
                      value={editLength || ''}
                      onChange={(e) => {
                        const raw = e.target.value.replace(',', '.');
                        setEditLength(raw === '' ? 0 : Number(raw));
                      }}
                      placeholder="np. 2000 lub 2500"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 focus:ring-1 focus:ring-orange-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Szerokość S (mm)
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editWidth || ''}
                      onChange={(e) => {
                        const raw = e.target.value.replace(',', '.');
                        setEditWidth(raw === '' ? 0 : Number(raw));
                      }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 focus:ring-1 focus:ring-orange-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Grubość H (mm)
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editH || ''}
                      onChange={(e) => {
                        const raw = e.target.value.replace(',', '.');
                        setEditH(raw === '' ? 0 : Number(raw));
                      }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 focus:ring-1 focus:ring-orange-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Ilość (szt.)
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={editQuantity || ''}
                      onChange={(e) => setEditQuantity(Math.max(1, Math.floor(Number(e.target.value))))}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 focus:ring-1 focus:ring-orange-500 focus:outline-none"
                    />
                  </div>
                </div>
              ) : (editType === 'PROFIL_ZAMKNIETY' || editType === 'PRET_PLASKI') ? (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      {editType === 'PRET_PLASKI' ? 'Szerokość S (mm)' : 'Szerokość (mm)'}
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editWidth || ''}
                      onChange={(e) => {
                        const raw = e.target.value.replace(',', '.');
                        setEditWidth(raw === '' ? 0 : Number(raw));
                      }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 focus:ring-1 focus:ring-orange-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      {editType === 'PRET_PLASKI' ? 'Grubość H (mm)' : 'Wysokość H (mm)'}
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editH || ''}
                      onChange={(e) => {
                        const raw = e.target.value.replace(',', '.');
                        setEditH(raw === '' ? 0 : Number(raw));
                      }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 focus:ring-1 focus:ring-orange-500 focus:outline-none"
                    />
                  </div>
                </div>
              ) : editType !== 'INNY' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      {(editType === 'PRET_OKRAGLY' || editType === 'RURA' || editType === 'RURA_OKRAGLA') ? 'Średnica Ø (mm)' :
                       editType === 'PRET_KWADRATOWY' ? 'Bok kwadratu a (mm)' :
                       editType === 'KATOWNIK' ? 'Ramię H (mm)' :
                       'Wysokość H (mm)'}
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editH || ''}
                      onChange={(e) => {
                        const raw = e.target.value.replace(',', '.');
                        setEditH(raw === '' ? 0 : Number(raw));
                      }}
                      disabled={editIsStandard && (editType === 'CEOWNIK' || editType === 'DWUTEOWNIK')}
                      placeholder={editType === 'RURA_OKRAGLA' ? 'np. 60.3 lub 60,3' : ''}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 focus:ring-1 focus:ring-orange-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
                    />
                  </div>

                  {editType !== 'PRET_OKRAGLY' && editType !== 'PRET_KWADRATOWY' && editType !== 'RURA' && editType !== 'RURA_OKRAGLA' && (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        {editType === 'KATOWNIK' ? 'Ramię S (mm)' : 'Szerokość półki S (mm)'}
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={editWidth || ''}
                        onChange={(e) => {
                          const raw = e.target.value.replace(',', '.');
                          setEditWidth(raw === '' ? 0 : Number(raw));
                        }}
                        disabled={editIsStandard && (editType === 'CEOWNIK' || editType === 'DWUTEOWNIK')}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 focus:ring-1 focus:ring-orange-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Web/Flange Thickness for Custom Profiles */}
              {(editType === 'PROFIL_ZAMKNIETY' || editType === 'KATOWNIK' || editType === 'RURA_OKRAGLA') && (
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    g - Grubość ścianki (mm)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={editWebThickness}
                    onChange={(e) => {
                      const raw = e.target.value.replace(',', '.');
                      setEditWebThickness(raw === '' ? '' : Number(raw));
                    }}
                    placeholder={editType === 'RURA_OKRAGLA' ? 'np. 3.2 lub 3' : (editType === 'KATOWNIK' ? 'np. 3' : 'np. 2')}
                    className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none"
                  />
                </div>
              )}

              {/* Pipe Type Selection for Edit Modal */}
              {editType === 'RURA' && (
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Rodzaj rury
                  </label>
                  <div className="grid grid-cols-2 gap-2 bg-slate-200 p-0.5 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setEditPipeType('zwykla')}
                      className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                        editPipeType === 'zwykla'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-800'
                      }`}
                    >
                      1. Zwykła
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditPipeType('wiertnicza')}
                      className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                        editPipeType === 'wiertnicza'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-800'
                      }`}
                    >
                      2. Wiertnicza
                    </button>
                  </div>
                </div>
              )}

              {/* Round Bar Type Selection for Edit Modal */}
              {editType === 'PRET_OKRAGLY' && (
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Rodzaj pręta okrągłego
                  </label>
                  <div className="grid grid-cols-3 gap-2 bg-slate-200 p-0.5 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setEditRoundBarType('zwykly')}
                      className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        editRoundBarType === 'zwykly'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-800'
                      }`}
                    >
                      1. Zwykły
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditRoundBarType('ciagniony')}
                      className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        editRoundBarType === 'ciagniony'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-800'
                      }`}
                    >
                      2. Ciągniony
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditRoundBarType('zebrowany')}
                      className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        editRoundBarType === 'zebrowany'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-800'
                      }`}
                    >
                      3. Żebrowany
                    </button>
                  </div>
                </div>
              )}

              {!editIsStandard && editType !== 'BLACHA' && editType !== 'PROFIL_ZAMKNIETY' && editType !== 'RURA' && editType !== 'RURA_OKRAGLA' && editType !== 'KATOWNIK' && editType !== 'PRET_OKRAGLY' && editType !== 'PRET_KWADRATOWY' && editType !== 'PRET_PLASKI' && (
                <div className="grid grid-cols-2 gap-4 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      tw - Ścianka (mm)
                    </label>
                    <input
                      type="number"
                      value={editWebThickness}
                      onChange={(e) => setEditWebThickness(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder={`Sugerowana: ${Math.max(3, Math.round(editH * 0.05 * 10) / 10)}`}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      tf - Półka (mm)
                    </label>
                    <input
                      type="number"
                      value={editFlangeThickness}
                      onChange={(e) => setEditFlangeThickness(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder={`Sugerowana: ${Math.max(4, Math.round(editWidth * 0.08 * 10) / 10)}`}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* RURA Mode Section */}
              {editType === 'RURA' && (
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-col gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                      Wybierz sposób podania rury
                    </label>
                    <div className="grid grid-cols-2 gap-2 bg-slate-200 p-0.5 rounded-lg">
                      <button
                        type="button"
                        onClick={() => {
                          setEditPipeMode('pieces');
                          setEditQuantity(1);
                        }}
                        className={`py-1 text-xs font-semibold rounded-md transition-colors ${
                          editPipeMode === 'pieces'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-800'
                        }`}
                      >
                        Sztuki (szt.)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditPipeMode('meters');
                          setEditQuantity(1);
                        }}
                        className={`py-1 text-xs font-semibold rounded-md transition-colors ${
                          editPipeMode === 'meters'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-800'
                        }`}
                      >
                        Metry (m)
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Length & Quantity Inputs */}
              {editType !== 'BLACHA' && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Długość (m)
                  </label>
                  <input
                    type="number"
                    step="any"
                    disabled={editType === 'INNY' || (editType === 'RURA' && editPipeMode === 'pieces')}
                    value={(editType === 'INNY' || (editType === 'RURA' && editPipeMode === 'pieces')) ? '' : (editLength || '')}
                    onChange={(e) => {
                      const raw = e.target.value.replace(',', '.');
                      setEditLength(raw === '' ? 0 : Number(raw));
                    }}
                    placeholder={(editType === 'INNY' || (editType === 'RURA' && editPipeMode === 'pieces')) ? 'Nie dotyczy' : 'np. 6.0'}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 focus:ring-1 focus:ring-orange-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Ilość (szt.)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    disabled={isMetersOnly || (editType === 'RURA' && editPipeMode === 'meters')}
                    value={(isMetersOnly || (editType === 'RURA' && editPipeMode === 'meters')) ? 1 : (editQuantity || '')}
                    onChange={(e) => setEditQuantity(Math.max(1, Math.floor(Number(e.target.value))))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 focus:ring-1 focus:ring-orange-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>
              </div>
              )}

              {/* Live Weight Info Section */}
              <div className="bg-slate-900 text-white rounded-xl p-4 flex items-center justify-between">
                <div>
                  <span className="block text-[10px] text-slate-400 uppercase tracking-wider">Masa po zmianie</span>
                  <span className="font-display font-bold text-2xl text-orange-400">
                    {editType === 'INNY' ? '0 kg (Nieliczona)' : `${currentCalcEdit.totalWeight.toLocaleString('pl-PL', { minimumFractionDigits: 1 })} kg`}
                  </span>
                </div>
                <div className="text-right text-[10px] text-slate-400 leading-normal">
                  {editType === 'INNY' ? (
                    <div>Inny element</div>
                  ) : (
                    <>
                      <div>Jedn: {currentCalcEdit.unitWeight.toLocaleString('pl-PL', { minimumFractionDigits: 2 })} kg</div>
                      <div>Przed: {(editingItem.calculatedWeightTotal ?? 0).toLocaleString('pl-PL', { minimumFractionDigits: 1 })} kg</div>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
              >
                Anuluj
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={
                  editType === 'INNY'
                    ? !editCustomName && !editCustomDimensions
                    : editType === 'RURA'
                      ? !editH || (editPipeMode === 'pieces' ? !editQuantity : !editLength)
                      : !editH || 
                        (editType !== 'PRET_OKRAGLY' && editType !== 'PRET_KWADRATOWY' && editType !== 'RURA_OKRAGLA' && !editWidth) || 
                        !editLength || 
                        !editQuantity
                }
                className="px-4 py-2 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg text-xs font-bold cursor-pointer transition-colors"
              >
                Zapisz zmiany
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
