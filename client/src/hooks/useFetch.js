import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';

// Loading, error and data state for a GET request.
export function useFetch(url) {
  const [state, setState] = useState({ url: null, data: null, error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let ignore = false; // drop responses that arrive after the url changed
    api.get(url).then(
      (data) => !ignore && setState({ url, data, error: null }),
      (error) => !ignore && setState({ url, data: null, error })
    );
    return () => {
      ignore = true;
    };
  }, [url, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const setData = useCallback((data) => setState((s) => ({ ...s, data })), []);

  // While a new url is loading, the previous result is still returned.
  return { data: state.data, error: state.error, loading: state.url !== url, reload, setData };
}
