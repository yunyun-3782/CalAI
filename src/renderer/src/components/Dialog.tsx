import { useState, useEffect, useRef } from 'react';
import { AlertCircle, AlertTriangle, Info, HelpCircle, Pencil } from 'lucide-react';

interface DialogOptions {
  type: 'info' | 'warning' | 'error' | 'question' | 'confirm';
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
}

interface InputDialogOptions {
  title: string;
  message?: string;
  defaultValue?: string;
  placeholder?: string;
  confirmText?: string;
  cancelText?: string;
}

let dialogResolve: ((value: boolean) => void) | null = null;
let inputDialogResolve: ((value: string | null) => void) | null = null;

let dialogState: DialogOptions & { visible: boolean } = {
  type: 'info', title: '', message: '', visible: false,
};

let inputDialogState: InputDialogOptions & { visible: boolean } = {
  title: '', visible: false,
};

type Listener = () => void;
const listeners: Listener[] = [];
function notify() { listeners.forEach(l => l()); }

export function showDialog(options: Omit<DialogOptions, 'visible'>): Promise<boolean> {
  return new Promise((resolve) => {
    dialogResolve = resolve;
    dialogState = { ...options, visible: true };
    notify();
  });
}

export function showInputDialog(options: Omit<InputDialogOptions, 'visible'>): Promise<string | null> {
  return new Promise((resolve) => {
    inputDialogResolve = resolve;
    inputDialogState = { ...options, visible: true };
    notify();
  });
}

function DialogIcon({ type }: { type: string }) {
  const size = 24;
  switch (type) {
    case 'warning': return <AlertTriangle size={size} className="dialog-icon dialog-icon-warning" />;
    case 'error': return <AlertCircle size={size} className="dialog-icon dialog-icon-error" />;
    case 'question': return <HelpCircle size={size} className="dialog-icon dialog-icon-question" />;
    case 'confirm': return <HelpCircle size={size} className="dialog-icon dialog-icon-question" />;
    default: return <Info size={size} className="dialog-icon dialog-icon-info" />;
  }
}

export function Dialog() {
  const [state, setState] = useState(dialogState);
  const [inputState, setInputState] = useState(inputDialogState);
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const listener = () => {
      setState({ ...dialogState });
      setInputState({ ...inputDialogState });
    };
    listeners.push(listener);
    return () => {
      const idx = listeners.indexOf(listener);
      if (idx >= 0) listeners.splice(idx, 1);
    };
  }, []);

  useEffect(() => {
    if (inputState.visible) {
      setInputValue(inputState.defaultValue || '');
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [inputState.visible]);

  const hide = (result: boolean) => {
    dialogState = { ...dialogState, visible: false };
    notify();
    dialogResolve?.(result);
    dialogResolve = null;
  };

  const hideInput = (result: string | null) => {
    inputDialogState = { ...inputDialogState, visible: false };
    notify();
    inputDialogResolve?.(result);
    inputDialogResolve = null;
  };

  const isConfirm = state.type === 'confirm';
  const confirmLabel = state.confirmText || '确定';
  const cancelLabel = state.cancelText || '取消';

  return (
    <>
      {/* 标准对话框 */}
      {state.visible && (
        <div className="dialog-overlay" onClick={() => hide(false)}>
          <div className="dialog-box" onClick={(e) => e.stopPropagation()}>
            <div className="dialog-header">
              <DialogIcon type={state.type} />
              <h3 className="dialog-title">{state.title}</h3>
            </div>
            <div className="dialog-body">
              <p className="dialog-message">{state.message}</p>
            </div>
            <div className="dialog-footer">
              {isConfirm && (
                <button className="dialog-btn dialog-btn-secondary" onClick={() => hide(false)}>
                  {cancelLabel}
                </button>
              )}
              <button className="dialog-btn dialog-btn-primary" onClick={() => hide(true)}>
                {isConfirm ? confirmLabel : '确定'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 输入对话框 */}
      {inputState.visible && (
        <div className="dialog-overlay" onClick={() => hideInput(null)}>
          <div className="dialog-box" onClick={(e) => e.stopPropagation()}>
            <div className="dialog-header">
              <Pencil size={24} className="dialog-icon dialog-icon-info" />
              <h3 className="dialog-title">{inputState.title}</h3>
            </div>
            <div className="dialog-body">
              {inputState.message && (
                <p className="dialog-message" style={{ marginBottom: 12 }}>{inputState.message}</p>
              )}
              <input
                ref={inputRef}
                className="dialog-input"
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') hideInput(inputValue.trim());
                  if (e.key === 'Escape') hideInput(null);
                }}
                placeholder={inputState.placeholder}
              />
            </div>
            <div className="dialog-footer">
              <button className="dialog-btn dialog-btn-secondary" onClick={() => hideInput(null)}>
                {inputState.cancelText || '取消'}
              </button>
              <button className="dialog-btn dialog-btn-primary" onClick={() => hideInput(inputValue.trim() || null)}>
                {inputState.confirmText || '确定'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
