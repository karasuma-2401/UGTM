import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SelectOption<T = string> {
  value: T;
  label: React.ReactNode;
  disabled?: boolean;
  description?: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
}

export type RawOption<T = string> = SelectOption<T> | string | number;

const selectTriggerVariants = cva(
  'flex w-full items-center justify-between rounded-xl border border-line-input/90 bg-surface-card px-3 py-1.5 text-xs font-medium text-ink-heading shadow-2xs outline-none transition-[background-color,border-color,box-shadow] duration-150 placeholder:text-ink-subtle hover:border-line-strong focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60 text-left cursor-pointer select-none',
  {
    variants: {
      size: {
        default: 'h-9 py-2',
        sm: 'h-8 px-2.5 py-1 text-xs',
        lg: 'h-10 px-3.5 py-2 text-xs sm:text-sm',
      },
    },
    defaultVariants: {
      size: 'default',
    },
  },
);

export interface SelectProps<T = string>
  extends
    Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>,
    VariantProps<typeof selectTriggerVariants> {
  options: RawOption<T>[];
  value?: T | T[];
  defaultValue?: T | T[];
  onChange?: (value: any, option?: SelectOption<T> | SelectOption<T>[]) => void;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  error?: string;
  isInvalid?: boolean;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  searchable?: boolean;
  searchPlaceholder?: string;
  noOptionsMessage?: string;
  clearable?: boolean;
  multiple?: boolean;
  triggerClassName?: string;
  contentClassName?: string;
  optionClassName?: string;
  containerClassName?: string;
  maxMenuHeight?: number | string;
}

export function Select<T = string>({
  options = [],
  value: controlledValue,
  defaultValue,
  onChange,
  placeholder = 'Chọn một tùy chọn...',
  disabled = false,
  readOnly = false,
  error,
  isInvalid,
  helperText,
  leftIcon,
  rightIcon,
  searchable = false,
  searchPlaceholder = 'Tìm kiếm tùy chọn...',
  noOptionsMessage = 'Không tìm thấy kết quả',
  clearable = false,
  multiple = false,
  size,
  className,
  triggerClassName,
  contentClassName,
  optionClassName,
  containerClassName,
  maxMenuHeight = 260,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  ...props
}: SelectProps<T>) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const [uncontrolledValue, setUncontrolledValue] = React.useState<T | T[] | undefined>(
    defaultValue !== undefined ? defaultValue : multiple ? [] : undefined,
  );

  const listboxId = React.useId();
  const containerRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);
  const optionsListRef = React.useRef<HTMLDivElement>(null);

  const isControlled = controlledValue !== undefined;
  const currentValue = isControlled ? controlledValue : uncontrolledValue;

  const hasError = Boolean(error || isInvalid);

  const normalizedOptions = React.useMemo<SelectOption<T>[]>(() => {
    return options.map((opt) => {
      if (typeof opt === 'string' || typeof opt === 'number') {
        return { value: opt as unknown as T, label: String(opt) };
      }
      return opt;
    });
  }, [options]);

  const filteredOptions = React.useMemo(() => {
    if (!searchQuery.trim()) return normalizedOptions;
    const query = searchQuery.toLowerCase().trim();
    return normalizedOptions.filter((opt) => {
      const labelText =
        typeof opt.label === 'string'
          ? opt.label
          : typeof opt.label === 'number'
            ? String(opt.label)
            : String(opt.value);
      const descText = opt.description || '';
      return labelText.toLowerCase().includes(query) || descText.toLowerCase().includes(query);
    });
  }, [normalizedOptions, searchQuery]);

  const isOptionSelected = React.useCallback(
    (optValue: T) => {
      if (multiple && Array.isArray(currentValue)) {
        return currentValue.includes(optValue);
      }
      return currentValue === optValue;
    },
    [currentValue, multiple],
  );

  const findFirstEnabledIndex = React.useCallback(
    (list: SelectOption<T>[]) => list.findIndex((opt) => !opt.disabled),
    [],
  );

  const findLastEnabledIndex = React.useCallback((list: SelectOption<T>[]) => {
    for (let i = list.length - 1; i >= 0; i -= 1) {
      if (!list[i].disabled) return i;
    }
    return -1;
  }, []);

  const findInitialActiveIndex = React.useCallback(
    (list: SelectOption<T>[]) => {
      const selectedIdx = list.findIndex((opt) => !opt.disabled && isOptionSelected(opt.value));
      return selectedIdx >= 0 ? selectedIdx : findFirstEnabledIndex(list);
    },
    [findFirstEnabledIndex, isOptionSelected],
  );

  const closeMenu = React.useCallback((restoreFocus = false) => {
    setIsOpen(false);
    setSearchQuery('');
    setActiveIndex(-1);
    if (restoreFocus) {
      requestAnimationFrame(() => triggerRef.current?.focus());
    }
  }, []);

  const openMenu = React.useCallback(() => {
    if (disabled || readOnly) return;
    setIsOpen(true);
    setActiveIndex(findInitialActiveIndex(normalizedOptions));
  }, [disabled, readOnly, findInitialActiveIndex, normalizedOptions]);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        closeMenu(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, closeMenu]);

  React.useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu(true);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, closeMenu]);

  React.useLayoutEffect(() => {
    if (isOpen && searchable && searchInputRef.current) {
      searchInputRef.current.focus({ preventScroll: true });
    }
  }, [isOpen, searchable]);

  const safeActiveIndex =
    isOpen && activeIndex >= 0 && activeIndex < filteredOptions.length && !filteredOptions[activeIndex]?.disabled
      ? activeIndex
      : isOpen
        ? findFirstEnabledIndex(filteredOptions)
        : -1;

  React.useEffect(() => {
    if (!isOpen || safeActiveIndex < 0) return;
    const activeEl = optionsListRef.current?.querySelector<HTMLElement>(
      `[data-option-index="${safeActiveIndex}"]`,
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [isOpen, safeActiveIndex]);

  const handleToggle = () => {
    if (disabled || readOnly) return;
    if (isOpen) {
      closeMenu(false);
    } else {
      openMenu();
    }
  };

  const moveActive = (delta: 1 | -1) => {
    if (filteredOptions.length === 0) return;
    const len = filteredOptions.length;
    let cursor = safeActiveIndex >= 0 ? safeActiveIndex : delta === 1 ? -1 : len;
    for (let step = 0; step < len; step += 1) {
      cursor = (cursor + delta + len) % len;
      if (!filteredOptions[cursor].disabled) {
        setActiveIndex(cursor);
        return;
      }
    }
  };

  const handleSelectOption = (
    option: SelectOption<T>,
    e?: React.MouseEvent | React.KeyboardEvent,
    restoreFocus = false,
  ) => {
    e?.stopPropagation();
    if (option.disabled || disabled || readOnly) return;

    if (multiple) {
      const currentArr = Array.isArray(currentValue) ? [...currentValue] : [];
      const index = currentArr.indexOf(option.value);
      let nextArr: T[];
      if (index > -1) {
        nextArr = currentArr.filter((v) => v !== option.value);
      } else {
        nextArr = [...currentArr, option.value];
      }

      if (!isControlled) {
        setUncontrolledValue(nextArr);
      }
      const selectedOptions = normalizedOptions.filter((o) => nextArr.includes(o.value));
      onChange?.(nextArr, selectedOptions);
    } else {
      if (!isControlled) {
        setUncontrolledValue(option.value);
      }
      onChange?.(option.value, option);
      closeMenu(restoreFocus);
    }
  };

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled || readOnly) return;
    if (!isOpen) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openMenu();
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveActive(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveActive(-1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActiveIndex(findFirstEnabledIndex(filteredOptions));
    } else if (event.key === 'End') {
      event.preventDefault();
      setActiveIndex(findLastEnabledIndex(filteredOptions));
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const target = safeActiveIndex >= 0 ? filteredOptions[safeActiveIndex] : undefined;
      if (target) {
        handleSelectOption(target, event, !multiple);
      }
    } else if (event.key === 'Tab') {
      closeMenu(false);
    }
  };

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveActive(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveActive(-1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActiveIndex(findFirstEnabledIndex(filteredOptions));
    } else if (event.key === 'End') {
      event.preventDefault();
      setActiveIndex(findLastEnabledIndex(filteredOptions));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = safeActiveIndex >= 0 ? filteredOptions[safeActiveIndex] : undefined;
      if (target) {
        handleSelectOption(target, event, !multiple);
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu(true);
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (disabled || readOnly) return;

    const clearedValue = multiple ? [] : undefined;
    if (!isControlled) {
      setUncontrolledValue(clearedValue);
    }
    onChange?.(clearedValue as any, multiple ? [] : undefined);
    setSearchQuery('');
    triggerRef.current?.focus();
  };

  const renderTriggerContent = () => {
    if (multiple && Array.isArray(currentValue) && currentValue.length > 0) {
      const selectedLabels = normalizedOptions
        .filter((opt) => currentValue.includes(opt.value))
        .map((opt) => opt.label);

      if (selectedLabels.length === 1) {
        return <span className="text-foreground truncate">{selectedLabels[0]}</span>;
      }
      return (
        <span className="flex items-center gap-1.5 truncate">
          <span className="text-foreground font-medium truncate">{selectedLabels[0]}</span>
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary">
            +{selectedLabels.length - 1}
          </span>
        </span>
      );
    }

    if (!multiple && currentValue !== undefined && currentValue !== null) {
      const selectedOpt = normalizedOptions.find((opt) => opt.value === currentValue);
      if (selectedOpt) {
        return (
          <span className="flex items-center gap-2 text-foreground truncate">
            {selectedOpt.icon && (
              <span className="[&_svg]:size-4 text-muted-foreground shrink-0">
                {selectedOpt.icon}
              </span>
            )}
            <span className="truncate">{selectedOpt.label}</span>
            {selectedOpt.badge && <span className="ml-1 shrink-0">{selectedOpt.badge}</span>}
          </span>
        );
      }
    }

    return <span className="text-muted-foreground truncate">{placeholder}</span>;
  };

  const hasSelectedValue = multiple
    ? Array.isArray(currentValue) && currentValue.length > 0
    : currentValue !== undefined && currentValue !== null && currentValue !== '';

  const showClearButton = clearable && hasSelectedValue && !disabled && !readOnly;
  const activeOptionId =
    isOpen && safeActiveIndex >= 0 ? `${listboxId}-option-${safeActiveIndex}` : undefined;

  return (
    <div
      ref={containerRef}
      className={cn('relative w-full text-left', isOpen && 'z-50', containerClassName, className)}
      {...props}
    >
      <div className="relative flex items-center w-full">
        <button
          ref={triggerRef}
          id={id}
          type="button"
          disabled={disabled}
          onClick={handleToggle}
          onKeyDown={handleTriggerKeyDown}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={isOpen ? listboxId : undefined}
          aria-activedescendant={!searchable ? activeOptionId : undefined}
          aria-invalid={hasError ? 'true' : undefined}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          className={cn(
            selectTriggerVariants({ size }),
            showClearButton && 'pr-12',
            isOpen && 'border-primary ring-2 ring-primary/15',
            hasError &&
              'border-destructive text-destructive focus:border-destructive focus:ring-destructive/15',
            hasError && isOpen && 'ring-destructive/15',
            triggerClassName,
          )}
        >
          <div className="flex items-center gap-2 truncate flex-1 mr-2">
            {leftIcon && (
              <span className="text-muted-foreground [&_svg]:size-4 shrink-0 flex items-center justify-center">
                {leftIcon}
              </span>
            )}
            {renderTriggerContent()}
          </div>

          <div className="flex items-center gap-1 shrink-0 text-muted-foreground">
            {rightIcon !== undefined ? (
              rightIcon
            ) : (
              <ChevronDown
                className={cn(
                  'size-4 text-muted-foreground transition-transform duration-200',
                  isOpen && 'rotate-180',
                )}
              />
            )}
          </div>
        </button>

        {showClearButton && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-8 flex size-6 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-surface-muted transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            aria-label="Xóa lựa chọn"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          aria-multiselectable={multiple || undefined}
          tabIndex={-1}
          style={{ maxHeight: maxMenuHeight }}
          className={cn(
            'absolute z-50 left-0 top-full mt-1.5 w-max min-w-full max-w-[90vw] sm:max-w-md rounded-xl border border-line-input/90 bg-surface-card p-1.5 text-ink-primary shadow-lg outline-none overflow-hidden flex flex-col animate-in fade-in-0 zoom-in-95 dark:shadow-[0_16px_40px_rgba(0,0,0,0.55)]',
            contentClassName,
          )}
        >
          {searchable && (
            <div className="flex items-center border-b border-line-subtle px-2.5 py-1.5 mb-1 shrink-0">
              <Search className="size-4 text-ink-subtle mr-2 shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                role="combobox"
                aria-expanded="true"
                aria-controls={listboxId}
                aria-activedescendant={activeOptionId}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder={searchPlaceholder}
                className="w-full bg-transparent text-sm text-ink-heading placeholder:text-ink-muted outline-none"
                onClick={(e) => e.stopPropagation()}
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Xóa từ khóa lọc"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveIndex(0);
                    searchInputRef.current?.focus();
                  }}
                  className="text-ink-subtle hover:text-ink-body p-0.5 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          )}

          <div ref={optionsListRef} className="overflow-y-auto flex-1 space-y-0.5">
            {filteredOptions.length === 0 ? (
              <div className="py-6 text-center text-xs text-ink-subtle">{noOptionsMessage}</div>
            ) : (
              filteredOptions.map((opt, index) => {
                const isSelected = isOptionSelected(opt.value);
                const isActive = index === safeActiveIndex;
                return (
                  <div
                    key={String(opt.value)}
                    id={`${listboxId}-option-${index}`}
                    data-option-index={index}
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={opt.disabled}
                    onMouseEnter={() => {
                      if (!opt.disabled) setActiveIndex(index);
                    }}
                    onClick={(e) => handleSelectOption(opt, e, !multiple)}
                    className={cn(
                      'relative flex items-center justify-between gap-2 px-3 py-2 text-xs rounded-lg select-none font-medium transition-colors cursor-pointer',
                      isSelected
                        ? 'bg-tone-info-bg text-primary font-semibold'
                        : isActive
                          ? 'bg-surface-hover text-ink-primary'
                          : 'text-ink-secondary hover:bg-surface-hover hover:text-ink-primary',
                      isActive && 'ring-1 ring-inset ring-primary/30',
                      opt.disabled && 'opacity-50 cursor-not-allowed pointer-events-none',
                      optionClassName,
                    )}
                  >
                    <div className="flex items-center gap-2 truncate flex-1">
                      {opt.icon && (
                        <span className="[&_svg]:size-4 text-ink-subtle shrink-0">{opt.icon}</span>
                      )}
                      <div className="truncate">
                        <div className="truncate">{opt.label}</div>
                        {opt.description && (
                          <div className="text-[11px] text-ink-subtle font-normal truncate mt-0.5">
                            {opt.description}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {opt.badge && <span>{opt.badge}</span>}
                      {isSelected && <Check className="size-4 text-primary shrink-0" />}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {error ? (
        <p className="text-xs font-medium text-destructive mt-1.5" role="alert">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-xs text-muted-foreground mt-1.5">{helperText}</p>
      ) : null}
    </div>
  );
}

export function Combobox<T = string>(props: SelectProps<T>) {
  return <Select searchable {...props} />;
}
