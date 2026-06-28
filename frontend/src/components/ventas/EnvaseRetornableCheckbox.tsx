import { useEffect, useRef } from 'react';

interface EnvaseRetornableCheckboxProps {
  checked: boolean;
  disabled: boolean;
  showPopover: boolean;
  onChange: (checked: boolean) => void;
}

export function EnvaseRetornableCheckbox({
  checked,
  disabled,
  showPopover,
  onChange,
}: EnvaseRetornableCheckboxProps) {
  const wrapperRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = wrapperRef.current;
    const Popover = window.bootstrap?.Popover;

    if (!root || !Popover || !showPopover) {
      return;
    }

    const popover = Popover.getOrCreateInstance(root, {
      content: 'El envase no es retornable',
      trigger: 'hover focus',
      placement: 'top',
    });

    return () => {
      popover.dispose();
    };
  }, [showPopover]);

  const checkbox = (
    <input
      type="checkbox"
      className="form-check-input"
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
      aria-label="Incluir envase retornable"
    />
  );

  if (showPopover) {
    return (
      <span
        ref={wrapperRef}
        className="d-inline-block"
        tabIndex={0}
        data-bs-toggle="popover"
      >
        {checkbox}
      </span>
    );
  }

  return checkbox;
}
