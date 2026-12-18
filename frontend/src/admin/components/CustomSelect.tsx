import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
  badge?: string;
  icon?: React.ReactNode;
}

interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  searchable?: boolean;
  icon?: React.ReactNode;
  size?: 'sm' | 'md';
  align?: 'left' | 'right';
  className?: string;
}

export function CustomSelect({
  value,
  onChange,
  options,
  placeholder = 'Select option...',
  searchable = false,
  icon,
  size = 'md',
  align = 'left',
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
    return (
      o.label.toLowerCase().includes(q) ||
      (o.hint || '').toLowerCase().includes(q) ||
      (o.badge || '').toLowerCase().includes(q)
    );
  });

  const heightCls = size === 'sm' ? 'h-8 px-2.5 rounded-lg text-xs' : 'h-10 px-3.5 rounded-xl text-xs sm:text-[13px]';

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setSearch('');
        }}
        aria-expanded={open}
        className={`fk-select-trigger w-full ${heightCls} border bg-white text-left font-medium flex items-center justify-between gap-2 transition-all duration-150 cursor-pointer shadow-[0_1px_2px_rgba(15,17,48,0.04)] ${
          open
            ? 'border-[#8543F8] ring-3 ring-[#8543F8]/15 shadow-[0_4px_14px_rgba(133,67,248,0.12)]'
            : 'border-[#E2E8F0] hover:border-[#8543F8]/65 hover:bg-[#FDFCFF]'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {(selectedOption?.icon || icon) && (
            <span className={`shrink-0 ${open ? 'text-[#6722DD]' : 'text-[#64748B]'}`}>
              {selectedOption?.icon || icon}
            </span>
          )}
          <span className={`truncate ${selectedOption ? 'text-[#0F1028]' : 'text-[#64748B]'}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-[#6722DD]' : 'text-[#64748B]'
          }`}
        />
      </button>

      {open && (
        <div
          className={`fk-dropdown-menu absolute ${
            align === 'right' ? 'right-0' : 'left-0'
          } min-w-full w-max max-w-[320px] mt-1.5 rounded-2xl border border-[#E2E8F0] bg-white/98 backdrop-blur-md shadow-[0_18px_42px_-10px_rgba(15,17,48,0.22),0_0_0_1px_rgba(133,67,248,0.08)] z-50 overflow-hidden animate-fk-pop`}
        >
          {searchable && (
            <div className="p-2 border-b border-[#E2E8F0] bg-[#F8F9FC]">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search options..."
                  className="w-full h-8 pl-8 pr-2.5 rounded-lg border border-[#E2E8F0] bg-white text-xs focus:outline-none focus:border-[#8543F8]"
                />
              </div>
            </div>
          )}

          <div className="max-h-64 overflow-y-auto p-1.5 space-y-0.5">
            {filteredOptions.length === 0 ? (
              <div className="py-4 px-3 text-center text-xs text-[#64748B]">No matching options</div>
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
                    className={`w-full px-3 py-2 rounded-xl text-left text-xs flex items-center justify-between gap-2.5 transition-all duration-100 cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#8543F8]/14 to-[#6722DD]/8 text-[#6722DD] font-semibold'
                        : 'text-[#0F1028] hover:bg-[#F8F9FC]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {opt.icon && (
                        <span className={`shrink-0 ${isSelected ? 'text-[#6722DD]' : 'text-[#64748B]'}`}>
                          {opt.icon}
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="truncate">{opt.label}</div>
                        {opt.hint && <div className="text-[10px] text-[#64748B] truncate font-normal">{opt.hint}</div>}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {opt.badge && (
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                            isSelected ? 'bg-[#6722DD] text-white' : 'bg-[#F1F5F9] text-[#475569]'
                          }`}
                        >
                          {opt.badge}
                        </span>
                      )}
                      {isSelected && (
                        <span className="w-4 h-4 rounded-full bg-[#6722DD] text-white flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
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
