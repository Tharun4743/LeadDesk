"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { getCountries, getCountryCallingCode, type CountryCode } from "libphonenumber-js";
import { ChevronDown, Search, X } from "lucide-react";
import "flag-icons/css/flag-icons.min.css";

interface CountryOption {
  iso: CountryCode;
  name: string;
  callingCode: string;
  flag: string;
}

function isoToFlag(iso: string): string {
  return iso
    .toUpperCase()
    .replace(/./g, (ch) => String.fromCodePoint(127397 + ch.charCodeAt(0)));
}

export function PhoneInput({
  value,
  onChange,
  required = false,
  id = "phone-input",
}: {
  value: string;
  onChange: (fullPhone: string) => void;
  required?: boolean;
  id?: string;
}) {
  const [selectedIso, setSelectedIso] = useState<CountryCode>("IN");
  const [national, setNational] = useState("");
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  const countries = useMemo<CountryOption[]>(() => {
    const displayNames = new Intl.DisplayNames(["en"], { type: "region" });
    return getCountries()
      .map((iso) => ({
        iso,
        name: displayNames.of(iso) || iso,
        callingCode: `+${getCountryCallingCode(iso)}`,
        flag: isoToFlag(iso),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, []);

  const selectedCountry = useMemo(
    () => countries.find((c) => c.iso === selectedIso) ?? countries[0],
    [countries, selectedIso]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return countries;
    const startsWith: CountryOption[] = [];
    const contains: CountryOption[] = [];
    for (const c of countries) {
      const nameLower = c.name.toLowerCase();
      if (nameLower.startsWith(q) || c.callingCode.startsWith(q) || c.iso.toLowerCase() === q) {
        startsWith.push(c);
      } else if (
        nameLower.includes(q) ||
        c.callingCode.includes(q) ||
        c.iso.toLowerCase().includes(q)
      ) {
        contains.push(c);
      }
    }
    return [...startsWith, ...contains];
  }, [countries, search]);

  useEffect(() => {
    if (!value) setNational("");
  }, [value]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  function emit(iso: CountryCode, nat: string) {
    const code = `+${getCountryCallingCode(iso)}`;
    const cleaned = nat.replace(/[^\d\s()-]/g, "");
    onChange(cleaned ? `${code} ${cleaned}` : "");
  }

  return (
    <div ref={containerRef} className="relative flex w-full">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Select country code (${selectedCountry.name} ${selectedCountry.callingCode})`}
        aria-expanded={open}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-l-lg border border-r-0 border-zinc-300 bg-zinc-50 px-2.5 py-2 text-sm text-zinc-800 hover:bg-zinc-100 focus:border-indigo-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
      >
        <span
          className={`fi fi-${selectedCountry.iso.toLowerCase()} h-3.5 w-5 shrink-0 rounded-[2px] bg-cover`}
          aria-hidden="true"
        />
        <span className="font-mono text-xs font-medium">{selectedCountry.callingCode}</span>
        <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
      </button>

      <input
        id={id}
        required={required}
        type="tel"
        inputMode="tel"
        value={national}
        onChange={(e) => {
          const val = e.target.value.replace(/[^\d\s()-]/g, "");
          setNational(val);
          emit(selectedIso, val);
        }}
        placeholder="Enter your phone number"
        className="w-full rounded-r-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-zinc-700"
      />

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 w-72 rounded-xl border border-zinc-200 bg-white shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
          <div className="border-b border-zinc-200 p-2 dark:border-zinc-800">
            <div className="relative">
              <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-zinc-400" />
              <input
                type="text"
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search country or code..."
                className="w-full rounded-lg border border-zinc-200 bg-transparent py-1.5 pl-8 pr-7 text-xs focus:border-indigo-500 focus:outline-none dark:border-zinc-700"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-2 text-zinc-400 hover:text-zinc-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
          <ul role="listbox" className="max-h-56 overflow-y-auto p-1 text-sm">
            {filtered.map((c) => (
              <li key={c.iso}>
                <button
                  type="button"
                  role="option"
                  aria-selected={c.iso === selectedIso}
                  onClick={() => {
                    setSelectedIso(c.iso);
                    setOpen(false);
                    setSearch("");
                    emit(c.iso, national);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800 ${
                    c.iso === selectedIso
                      ? "bg-indigo-50 font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                      : ""
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <span
                      className={`fi fi-${c.iso.toLowerCase()} h-3.5 w-5 shrink-0 rounded-[2px] bg-cover`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{c.name}</span>
                  </span>
                  <span className="ml-2 shrink-0 font-mono text-zinc-500">{c.callingCode}</span>
                </button>
              </li>
            ))}
            {filtered.length === 0 && (
              <li className="px-3 py-4 text-center text-xs text-zinc-500">No countries found.</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
