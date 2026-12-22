import { useCallback, useEffect, useState } from 'react';

export function useToast(durationMs = 3000) {
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    if (!toastMessage) return;
    const id = window.setTimeout(() => setToastMessage(''), durationMs);
    return () => window.clearTimeout(id);
  }, [toastMessage, durationMs]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const clearToast = useCallback(() => {
    setToastMessage('');
  }, []);

  return { toastMessage, showToast, clearToast };
}
