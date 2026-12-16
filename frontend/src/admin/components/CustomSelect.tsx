import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
}

interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  searchable?: boolean;
  icon?: React.ReactNode;
  className?: string;
}

export function CustomSelect({
  value,
  onChange,
  options,
  placeholder = 'Select option...',
  searchable = false,
  icon,
  className = ''
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const selectedOption = options.find((o) => o.value === value);
  const filteredOptions = options.filter((o) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return o.label.toLowerCase().includes(q) || (o.hint || '').toLowerCase().includes(q);
  });

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setSearch('');
        }}
        aria-expanded={open}
        className={`w-full h-10 px-3.5 rounded-xl border bg-white text-left text-xs sm:text-[13px] font-medium flex items-center justify-between gap-2 transition cursor-pointer ${
          open
            ? 'border-[#8543F8] ring-2 ring-[#8543F8]/15'
            : 'border-[#E2E8F0] hover:border-[#8543F8]/60'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {icon && <span className="text-[#64748B] shrink-0">{icon}</span>}
          <span className={`truncate ${selectedOption ? 'text-[#0F1028]' : 'text-[#64748B]'}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown className={`w-4 h-4 text-[#64748B] shrink-0 transition-transform duration-150 ${open ? 'rotate-180 text-[#6722DD]' : ''}`} />
      </button>

      {open && (
        <div className="fk-dropdown-menu absolute left-0 right-0 mt-1.5 min-w-[210px] rounded-2xl border border-[#E2E8F0] bg-white shadow-xl z-50 overflow-hidden animate-fk-in">
          {searchable && (
            <div className="p-2 border-b border-[#E2E8F0] bg-[#F8F9FC]">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search..."
                  className="w-full h-8 pl-8 pr-2.5 rounded-lg border border-[#E2E8F0] bg-white text-xs focus:outline-none focus:border-[#8543F8]"
                />
              </div>
            </div>
          )}

          <div className="max-h-60 overflow-y-auto p-1.5 space-y-0.5">
            {filteredOptions.length === 0 ? (
              <div className="py-4 text-center text-xs text-[#64748B]">No matching options</div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`w-full px-3 py-2 rounded-xl text-left text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#F3EDFF] text-[#6722DD] font-semibold'
                        : 'text-[#0F1028] hover:bg-[#F8F9FC]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate">{opt.label}</div>
                      {opt.hint && <div className="text-[10px] text-[#64748B] truncate">{opt.hint}</div>}
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#6722DD] shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
