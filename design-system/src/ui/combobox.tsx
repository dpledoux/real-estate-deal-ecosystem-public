import * as React from 'react';
import { CheckIcon, ChevronsUpDownIcon } from 'lucide-react';

import { cn } from '@/lib/utils';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/ui/popover';

export interface ComboboxOption {
  value: string;
  label: string;
}

export interface ComboboxProps {
  options: ComboboxOption[];
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Maps to aria-invalid on the trigger for the error state. */
  'aria-invalid'?: boolean;
  className?: string;
  id?: string;
}

/**
 * Keyboard-navigable combobox built on the Radix Popover primitive — no cmdk.
 *
 * - Type-to-filter via the search Input
 * - ArrowDown / ArrowUp move the active option
 * - Enter selects the active option
 * - Escape closes the panel
 *
 * Logical spacing utilities (ps, pe, gap) keep it RTL-safe.
 */
function Combobox({
  options,
  value,
  onChange,
  placeholder = 'Select an option…',
  disabled = false,
  'aria-invalid': ariaInvalid,
  className,
  id,
}: ComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [rawActiveIndex, setActiveIndex] = React.useState(0);
  const listId = React.useId();
  const inputRef = React.useRef<HTMLInputElement>(null);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q === '') return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  const selected = React.useMemo(
    () => options.find((o) => o.value === value),
    [options, value],
  );

  // Clamp during render — no effect needed when the filtered list shrinks.
  const activeIndex =
    rawActiveIndex >= filtered.length ? 0 : rawActiveIndex;

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      // Reset filter + active option whenever the panel opens.
      setQuery('');
      setActiveIndex(0);
    }
  }

  function select(optValue: string) {
    onChange?.(optValue);
    setOpen(false);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (filtered.length === 0 ? 0 : (i + 1) % filtered.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) =>
        filtered.length === 0 ? 0 : (i - 1 + filtered.length) % filtered.length,
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const opt = filtered[activeIndex];
      if (opt) select(opt.value);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    }
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        id={id}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-invalid={ariaInvalid}
        disabled={disabled}
        data-slot="combobox-trigger"
        className={cn(
          'flex h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 py-2 text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none',
          'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
          'aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40',
          'disabled:pointer-events-none disabled:opacity-50',
          'dark:bg-input/30 dark:hover:bg-input/50',
          !selected && 'text-muted-foreground',
          className,
        )}
      >
        <span className="line-clamp-1 text-start">
          {selected ? selected.label : placeholder}
        </span>
        <ChevronsUpDownIcon className="size-4 shrink-0 opacity-50" />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-(--radix-popover-trigger-width) p-0"
        data-slot="combobox-content"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          inputRef.current?.focus();
        }}
      >
        <div className="flex items-center border-b border-input px-3">
          <input
            ref={inputRef}
            type="text"
            role="searchbox"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Filter…"
            aria-controls={listId}
            aria-autocomplete="list"
            data-slot="combobox-input"
            className="h-9 w-full bg-transparent py-1 text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
        <ul
          id={listId}
          role="listbox"
          data-slot="combobox-list"
          className="max-h-60 overflow-y-auto p-1"
        >
          {filtered.length === 0 ? (
            <li
              role="presentation"
              data-slot="combobox-empty"
              className="px-3 py-6 text-center text-sm text-muted-foreground"
            >
              No results found.
            </li>
          ) : (
            filtered.map((opt, index) => {
              const isActive = index === activeIndex;
              const isSelected = opt.value === value;
              return (
                <li
                  key={opt.value}
                  role="option"
                  aria-selected={isSelected}
                  data-slot="combobox-item"
                  data-active={isActive || undefined}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => select(opt.value)}
                  className={cn(
                    'relative flex cursor-default items-center gap-2 rounded-sm py-1.5 pe-2 ps-2 text-sm outline-none select-none',
                    isActive && 'bg-accent text-accent-foreground',
                  )}
                >
                  <CheckIcon
                    className={cn(
                      'size-4 shrink-0',
                      isSelected ? 'opacity-100' : 'opacity-0',
                    )}
                  />
                  <span className="line-clamp-1">{opt.label}</span>
                </li>
              );
            })
          )}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

export { Combobox };
