import { useCallback, useRef, useState } from 'react';

export function useToast() {
  const [message, setMessage] = useState('');
  const timer = useRef<number>(undefined);
  const toast = useCallback((msg: string) => {
    setMessage(msg);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(''), 2600);
  }, []);
  return { message, toast };
}

export default function Toast({ message }: { message: string }) {
  return message ? <div className="toast" role="status">{message}</div> : null;
}
