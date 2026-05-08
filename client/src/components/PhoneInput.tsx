import { useMemo, useState, useEffect, useRef } from "react";
import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  isValidPhoneNumber,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";

const COUNTRY_NAMES_ES: Partial<Record<CountryCode, string>> = {
  ES: "España",
  MX: "México",
  AR: "Argentina",
  CO: "Colombia",
  CL: "Chile",
  PE: "Perú",
  VE: "Venezuela",
  UY: "Uruguay",
  PY: "Paraguay",
  BO: "Bolivia",
  EC: "Ecuador",
  CR: "Costa Rica",
  PA: "Panamá",
  GT: "Guatemala",
  HN: "Honduras",
  SV: "El Salvador",
  NI: "Nicaragua",
  DO: "Rep. Dominicana",
  CU: "Cuba",
  PR: "Puerto Rico",
  US: "Estados Unidos",
  CA: "Canadá",
  BR: "Brasil",
  PT: "Portugal",
  FR: "Francia",
  IT: "Italia",
  DE: "Alemania",
  GB: "Reino Unido",
  IE: "Irlanda",
  NL: "Países Bajos",
  BE: "Bélgica",
  CH: "Suiza",
  AT: "Austria",
  SE: "Suecia",
  NO: "Noruega",
  DK: "Dinamarca",
  FI: "Finlandia",
  PL: "Polonia",
  GR: "Grecia",
  RO: "Rumanía",
  MA: "Marruecos",
  JP: "Japón",
  CN: "China",
  IN: "India",
  AU: "Australia",
  NZ: "Nueva Zelanda",
};

const PRIORITY_COUNTRIES: CountryCode[] = [
  "ES", "MX", "AR", "CO", "CL", "PE", "US", "FR", "IT", "DE", "GB", "PT", "BR",
];

function flagEmoji(cc: string): string {
  return cc
    .toUpperCase()
    .replace(/./g, (ch) => String.fromCodePoint(127397 + ch.charCodeAt(0)));
}

interface CountryOption {
  code: CountryCode;
  name: string;
  dialCode: string;
  flag: string;
}

const COUNTRY_OPTIONS: CountryOption[] = (() => {
  const all = getCountries();
  const toOption = (code: CountryCode): CountryOption => ({
    code,
    name: COUNTRY_NAMES_ES[code] ?? code,
    dialCode: `+${getCountryCallingCode(code)}`,
    flag: flagEmoji(code),
  });

  const priority = PRIORITY_COUNTRIES.map(toOption);
  const rest = all
    .filter((c) => !PRIORITY_COUNTRIES.includes(c))
    .map(toOption)
    .sort((a, b) => a.name.localeCompare(b.name, "es"));

  return [...priority, ...rest];
})();

interface Props {
  value: string;
  onChange: (value: string, isValid: boolean) => void;
  defaultCountry?: CountryCode;
  placeholder?: string;
  id?: string;
  disabled?: boolean;
}

export function PhoneInput({
  value,
  onChange,
  defaultCountry = "ES",
  placeholder = "600 000 000",
  id,
  disabled,
}: Props) {
  const initial = useMemo(() => {
    if (value) {
      const parsed = parsePhoneNumberFromString(value);
      if (parsed?.country) {
        return { country: parsed.country, national: parsed.formatNational() };
      }
    }
    return { country: defaultCountry, national: "" };
  }, []);

  const [country, setCountry] = useState<CountryCode>(initial.country);
  const [national, setNational] = useState<string>(initial.national);
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!wrapperRef.current?.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [menuOpen]);

  const current = COUNTRY_OPTIONS.find((c) => c.code === country) ?? COUNTRY_OPTIONS[0];

  const filteredCountries = useMemo(() => {
    if (!search.trim()) return COUNTRY_OPTIONS;
    const q = search.toLowerCase().trim();
    return COUNTRY_OPTIONS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.dialCode.includes(q),
    );
  }, [search]);

  function emitChange(nextCountry: CountryCode, nextNational: string) {
    const raw = nextNational.replace(/\D/g, "");
    if (!raw) {
      onChange("", true);
      return;
    }
    const parsed = parsePhoneNumberFromString(nextNational, nextCountry);
    const e164 = parsed?.number ?? `+${getCountryCallingCode(nextCountry)}${raw}`;
    const valid = isValidPhoneNumber(nextNational, nextCountry);
    onChange(e164, valid);
  }

  function handleNationalChange(raw: string) {
    const formatter = new AsYouType(country);
    const formatted = formatter.input(raw);
    setNational(formatted);
    emitChange(country, formatted);
  }

  function handleCountryChange(nextCountry: CountryCode) {
    setCountry(nextCountry);
    setMenuOpen(false);
    setSearch("");
    emitChange(nextCountry, national);
  }

  const isEmpty = national.trim() === "";
  const isValid = !isEmpty && isValidPhoneNumber(national, country);
  const showInvalid = !isEmpty && !isValid;

  return (
    <div ref={wrapperRef} className="relative">
      <div
        className={`flex items-stretch overflow-hidden rounded-lg border bg-white transition ${
          showInvalid
            ? "border-red-300 focus-within:border-red-400 focus-within:ring-2 focus-within:ring-red-100"
            : "border-stone-200 focus-within:border-amber-400 focus-within:ring-2 focus-within:ring-amber-100"
        }`}
      >
        <button
          type="button"
          disabled={disabled}
          onClick={() => setMenuOpen((o) => !o)}
          className="flex items-center gap-1.5 border-r border-stone-200 bg-stone-50 px-2.5 text-sm text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-60"
          aria-label="Seleccionar país"
        >
          <span className="text-base leading-none">{current.flag}</span>
          <span className="font-medium tabular-nums">{current.dialCode}</span>
          <svg width="10" height="10" viewBox="0 0 10 10" className="text-stone-400">
            <path d="M2 4l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <input
          id={id}
          type="tel"
          inputMode="tel"
          value={national}
          disabled={disabled}
          onChange={(e) => handleNationalChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 bg-transparent px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
        />
      </div>

      {showInvalid && (
        <p className="mt-1 text-[11px] text-red-500">Número no válido para {current.name}.</p>
      )}

      {menuOpen && (
        <div className="absolute left-0 right-0 z-20 mt-1 max-h-64 overflow-hidden rounded-lg border border-stone-200 bg-white shadow-lg">
          <div className="border-b border-stone-100 p-2">
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar país..."
              className="w-full rounded-md border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-700 placeholder:text-stone-400 focus:border-amber-400 focus:outline-none"
            />
          </div>
          <ul className="max-h-52 overflow-y-auto py-1 text-sm">
            {filteredCountries.length === 0 ? (
              <li className="px-3 py-2 text-xs text-stone-400">Sin resultados</li>
            ) : (
              filteredCountries.map((c) => (
                <li key={c.code}>
                  <button
                    type="button"
                    onClick={() => handleCountryChange(c.code)}
                    className={`flex w-full items-center gap-2 px-3 py-1.5 text-left transition hover:bg-stone-50 ${
                      c.code === country ? "bg-amber-50" : ""
                    }`}
                  >
                    <span className="text-base leading-none">{c.flag}</span>
                    <span className="flex-1 truncate text-stone-700">{c.name}</span>
                    <span className="text-xs tabular-nums text-stone-400">{c.dialCode}</span>
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
