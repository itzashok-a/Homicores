import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ChevronDown, Loader2, MapPin, X } from 'lucide-react';
import {
  filterCitySuggestions,
  filterStateSuggestions,
  inferStateFromPincode,
  normalizeIndianState,
  type StateEntry,
} from '../data/indianLocations';

export interface LocationValue {
  pincode: string;
  city: string;
  state: string;
}

interface AddressLocationFieldsProps {
  value: LocationValue;
  onChange: (next: LocationValue) => void;
}

interface PostalApiPostOffice {
  Name?: string;
  District?: string;
  Block?: string;
  Division?: string;
  State?: string;
}

interface PostalApiResponse {
  Status?: string;
  PostOffice?: PostalApiPostOffice[] | null;
}

/**
 * Shared fast Indian address location inputs:
 * - 6-digit Pincode with instant 0ms prefix State inference + live India Post district/city autofill
 * - Live searchable State/UT autocomplete dropdown (all 28 States + 8 UTs, mouse & keyboard)
 * - Smart City/District autocomplete filtered by selected State + fetched localities
 */
export const AddressLocationFields: React.FC<AddressLocationFieldsProps> = ({
  value,
  onChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const latestValueRef = useRef(value);

  useEffect(() => {
    latestValueRef.current = value;
  }, [value]);

  const [stateOpen, setStateOpen] = useState(false);
  const [cityOpen, setCityOpen] = useState(false);
  const [stateActiveIdx, setStateActiveIdx] = useState(0);
  const [cityActiveIdx, setCityActiveIdx] = useState(0);

  const [pinLoading, setPinLoading] = useState(false);
  const [pinStatus, setPinStatus] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null);
  const [pinLocalities, setPinLocalities] = useState<string[]>([]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setStateOpen(false);
        setCityOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      abortRef.current?.abort();
    };
  }, []);

  const stateSuggestions: StateEntry[] = filterStateSuggestions(value.state, 10);
  const citySuggestions: string[] = filterCitySuggestions(
    value.city,
    value.state,
    pinLocalities,
    8,
  );

  const lookupPincode = async (pin: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setPinLoading(true);
    setPinStatus(null);

    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`, {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error('PIN lookup failed');
      const data = (await res.json()) as PostalApiResponse[];
      if (controller.signal.aborted) return;

      const record = data?.[0];
      const offices = record?.Status === 'Success' && record.PostOffice ? record.PostOffice : [];

      if (offices.length === 0) {
        setPinLocalities([]);
        setPinStatus({ kind: 'warn', text: 'PIN not found — fill City & State manually' });
        return;
      }

      const first = offices[0];
      const resolvedState = normalizeIndianState(first.State || '');
      const resolvedDistrict = (first.District || first.Division || '').trim();
      const localityChoices = Array.from(
        new Set(
          offices
            .flatMap((o) => [o.Name, o.Block, o.District])
            .filter((item): item is string => Boolean(item && item.trim() && item !== 'NA'))
            .map((item) => item.trim()),
        ),
      ).slice(0, 8);

      setPinLocalities(localityChoices);
      const current = latestValueRef.current;
      // Only update if pincode still matches what was looked up
      if (current.pincode === pin) {
        onChange({
          pincode: pin,
          state: resolvedState || current.state,
          city: resolvedDistrict || localityChoices[0] || current.city,
        });
        setPinStatus({
          kind: 'ok',
          text: `${resolvedDistrict || localityChoices[0]}, ${resolvedState}`,
        });
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setPinStatus(null);
      }
    } finally {
      if (!controller.signal.aborted) {
        setPinLoading(false);
      }
    }
  };

  const handlePincodeChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 6);
    const inferredState = inferStateFromPincode(digits);

    setPinStatus(null);
    if (digits.length < 6) {
      abortRef.current?.abort();
      setPinLoading(false);
      setPinLocalities([]);
    }

    onChange({
      ...value,
      pincode: digits,
      // Auto-suggest state immediately on 2–3 digits without overwriting manually picked state unless blank
      state: !value.state || digits.length >= 2 ? inferredState || value.state : value.state,
    });

    if (digits.length === 6) {
      void lookupPincode(digits);
    }
  };

  const selectState = (stateName: string) => {
    onChange({ ...value, state: stateName });
    setStateOpen(false);
    setStateActiveIdx(0);
  };

  const selectCity = (cityName: string) => {
    onChange({ ...value, city: cityName });
    setCityOpen(false);
    setCityActiveIdx(0);
  };

  const handleStateKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!stateOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setStateOpen(true);
      return;
    }
    if (!stateOpen || stateSuggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setStateActiveIdx((prev) => (prev + 1) % stateSuggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setStateActiveIdx((prev) => (prev - 1 + stateSuggestions.length) % stateSuggestions.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = stateSuggestions[stateActiveIdx] || stateSuggestions[0];
      if (chosen) selectState(chosen.name);
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      setStateOpen(false);
    }
  };

  const handleCityKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!cityOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setCityOpen(true);
      return;
    }
    if (!cityOpen || citySuggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCityActiveIdx((prev) => (prev + 1) % citySuggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCityActiveIdx((prev) => (prev - 1 + citySuggestions.length) % citySuggestions.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = citySuggestions[cityActiveIdx] || citySuggestions[0];
      if (chosen) selectCity(chosen);
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      setCityOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="space-y-2.5">
      <div className="grid sm:grid-cols-3 gap-4">
        {/* PIN Code first: typing 6 digits auto-fills City & State */}
        <div>
          <label className="flex items-center justify-between text-xs font-bold text-neutral-700 mb-1">
            <span>PIN Code *</span>
            {pinLoading ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-500">
                <Loader2 className="w-3 h-3 animate-spin" />
                Checking…
              </span>
            ) : (
              <span className="text-[11px] font-normal text-neutral-500">Auto-fills City &amp; State</span>
            )}
          </label>
          <div className="relative">
            <input
              type="text"
              inputMode="numeric"
              autoComplete="postal-code"
              required
              maxLength={6}
              pattern="[0-9]{6}"
              title="Enter a valid 6-digit Indian PIN code"
              value={value.pincode}
              onChange={(e) => handlePincodeChange(e.target.value)}
              placeholder="401404"
              className="w-full px-3.5 py-2.5 pr-8 rounded-xl border border-neutral-300 text-sm font-medium focus:outline-none focus:border-[#171717]"
            />
            {pinStatus?.kind === 'ok' && !pinLoading && (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            )}
          </div>
          {pinStatus && (
            <p
              className={`mt-1 text-[11px] flex items-center gap-1 ${
                pinStatus.kind === 'ok' ? 'text-emerald-700 font-medium' : 'text-amber-700'
              }`}
            >
              <MapPin className="w-3 h-3 shrink-0" />
              <span className="truncate">{pinStatus.text}</span>
            </p>
          )}
        </div>

        {/* City / Town with state-scoped autocomplete */}
        <div className="relative">
          <label className="block text-xs font-bold text-neutral-700 mb-1">City / Town *</label>
          <div className="relative">
            <input
              type="text"
              required
              autoComplete="address-level2"
              role="combobox"
              aria-expanded={cityOpen}
              aria-autocomplete="list"
              value={value.city}
              onFocus={() => {
                setCityOpen(true);
                setStateOpen(false);
                setCityActiveIdx(0);
              }}
              onChange={(e) => {
                onChange({ ...value, city: e.target.value });
                setCityOpen(true);
                setCityActiveIdx(0);
              }}
              onKeyDown={handleCityKeyDown}
              placeholder="e.g. Palghar, Mumbai"
              className="w-full px-3.5 py-2.5 pr-8 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#171717]"
            />
            {value.city && (
              <button
                type="button"
                aria-label="Clear city"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onChange({ ...value, city: '' });
                  setCityOpen(true);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {cityOpen && citySuggestions.length > 0 && (
            <ul
              role="listbox"
              aria-label="City suggestions"
              className="absolute left-0 right-0 top-full mt-1 max-h-52 overflow-y-auto bg-white rounded-xl border border-neutral-200 shadow-lg z-30 py-1 text-sm"
            >
              {citySuggestions.map((city, idx) => (
                <li key={city} role="option" aria-selected={idx === cityActiveIdx}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      selectCity(city);
                    }}
                    className={`w-full text-left px-3.5 py-2 flex items-center justify-between transition-colors ${
                      idx === cityActiveIdx
                        ? 'bg-neutral-100 text-[#171717] font-semibold'
                        : 'text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    <span className="truncate">{city}</span>
                    {value.city.toLowerCase() === city.toLowerCase() && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* State / UT with live searchable dropdown */}
        <div className="relative">
          <label className="block text-xs font-bold text-neutral-700 mb-1">State *</label>
          <div className="relative">
            <input
              type="text"
              required
              autoComplete="address-level1"
              role="combobox"
              aria-expanded={stateOpen}
              aria-autocomplete="list"
              value={value.state}
              onFocus={() => {
                setStateOpen(true);
                setCityOpen(false);
                setStateActiveIdx(0);
              }}
              onChange={(e) => {
                onChange({ ...value, state: e.target.value });
                setStateOpen(true);
                setStateActiveIdx(0);
              }}
              onKeyDown={handleStateKeyDown}
              placeholder="Type state (e.g. Maharashtra)"
              className="w-full px-3.5 py-2.5 pr-12 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#171717]"
            />
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {value.state && (
                <button
                  type="button"
                  aria-label="Clear state"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onChange({ ...value, state: '' });
                    setStateOpen(true);
                  }}
                  className="text-neutral-400 hover:text-neutral-700 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                aria-label="Toggle state list"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setStateOpen((prev) => !prev);
                  setCityOpen(false);
                }}
                className="text-neutral-400 hover:text-neutral-700 p-0.5"
              >
                <ChevronDown className={`w-4 h-4 transition-transform ${stateOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>
          </div>

          {stateOpen && (
            <ul
              role="listbox"
              aria-label="State suggestions"
              className="absolute left-0 right-0 top-full mt-1 max-h-60 overflow-y-auto bg-white rounded-xl border border-neutral-200 shadow-lg z-30 py-1 text-sm"
            >
              {stateSuggestions.length === 0 ? (
                <li className="px-3.5 py-2 text-xs text-neutral-500">
                  No matching Indian state found
                </li>
              ) : (
                stateSuggestions.map((item, idx) => (
                  <li key={item.code} role="option" aria-selected={idx === stateActiveIdx}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        selectState(item.name);
                      }}
                      className={`w-full text-left px-3.5 py-2 flex items-center justify-between gap-2 transition-colors ${
                        idx === stateActiveIdx
                          ? 'bg-neutral-100 text-[#171717] font-semibold'
                          : 'text-neutral-700 hover:bg-neutral-50'
                      }`}
                    >
                      <span className="truncate">{item.name}</span>
                      <span className="text-[11px] font-mono text-neutral-400 shrink-0">
                        {item.code}
                      </span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          )}
        </div>
      </div>

      {/* Quick locality chips returned by live PIN lookup */}
      {pinLocalities.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="text-[11px] font-medium text-neutral-500">Area suggestions:</span>
          {pinLocalities.slice(0, 5).map((area) => {
            const active = value.city.toLowerCase() === area.toLowerCase();
            return (
              <button
                key={area}
                type="button"
                onClick={() => onChange({ ...value, city: area })}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                  active
                    ? 'bg-[#171717] text-white border-[#171717]'
                    : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:border-neutral-400'
                }`}
              >
                {area}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
