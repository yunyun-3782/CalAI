import { useState, useRef, useEffect } from 'react';

interface CustomSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface CustomSelectProps {
  options: CustomSelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function CustomSelect({ options, value, onChange, placeholder, className }: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((o) => o.value === value);
  const displayLabel = selectedOption?.label || placeholder || '请选择';

  // 点击外部关闭
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const handleTriggerClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsOpen((prev) => !prev);
  };

  const handleOptionClick = (e: React.MouseEvent, option: CustomSelectOption) => {
    e.stopPropagation();
    if (option.disabled) return;
    onChange(option.value);
    setIsOpen(false);
  };

  return (
    <div className={`custom-select ${className || ''}`} ref={containerRef}>
      <div
        className={`custom-select-trigger ${isOpen ? 'active' : ''}`}
        onClick={handleTriggerClick}
      >
        <span className="custom-select-value">{displayLabel}</span>
        <span className="custom-select-arrow">▾</span>
      </div>
      <div className={`custom-select-dropdown ${isOpen ? 'open' : ''}`}>
        {options.map((option) => (
          <div
            key={option.value}
            className={`custom-select-option ${option.value === value ? 'selected' : ''} ${option.disabled ? 'disabled' : ''}`}
            onClick={(e) => handleOptionClick(e, option)}
          >
            {option.label}
          </div>
        ))}
      </div>
    </div>
  );
}