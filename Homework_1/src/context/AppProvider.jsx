import React, { createContext, useContext, useEffect, useReducer } from 'react';

export const AppStateContext = createContext(null);
export const AppDispatchContext = createContext(null);

const initialState = { theme: 'dark' };

function appReducer(state, action) {
  switch (action.type) {
    case 'SET_THEME':
      return action.theme === state.theme ? state : { ...state, theme: action.theme };
    default:
      return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
  }, [state.theme]);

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
