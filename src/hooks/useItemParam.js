import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

/** Відкритий запис живе в адресі (?item=...), тож на картку можна дати посилання. */
export function useItemParam() {
  const [params, setParams] = useSearchParams();
  const id = params.get('item');
  const open = useCallback(
    (next) => setParams((p) => { p.set('item', next); return p; }, { preventScrollReset: true }),
    [setParams],
  );
  const close = useCallback(
    () => setParams((p) => { p.delete('item'); return p; }, { replace: true, preventScrollReset: true }),
    [setParams],
  );
  return [id, open, close];
}
