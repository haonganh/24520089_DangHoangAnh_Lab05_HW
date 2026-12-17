import React, { createContext, useContext, useEffect, useReducer } from 'react';
import { appReducer, initialState } from './appReducer.js';

export const AppStateContext = createContext(null);
export const AppDispatchContext = createContext(null);

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
  }, [state.theme]);

  useEffect(() => {
    const controller = new AbortController();
    dispatch({ type: 'LOAD_START' });
    fetch('/evidence.json', { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('Unable to load evidence');
        return response.json();
      })
      .then(items => {
        if (!Array.isArray(items)) throw new Error('Invalid evidence data');
        if (!controller.signal.aborted) dispatch({ type: 'LOAD_SUCCESS', items });
      })
      .catch(error => {
        if (!controller.signal.aborted) dispatch({ type: 'LOAD_ERROR', error: error.message });
      });
    return () => controller.abort();
  }, []);

  return (
    <AppStateContext.Provider value={state}>
      <AppDispatchContext.Provider value={dispatch}>{children}</AppDispatchContext.Provider>
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  const state = useContext(AppStateContext);
  if (state === null) throw new Error('useAppState must be used within AppProvider');
  return state;
}

export function useAppDispatch() {
  const dispatch = useContext(AppDispatchContext);
  if (dispatch === null) throw new Error('useAppDispatch must be used within AppProvider');
  return dispatch;
}
