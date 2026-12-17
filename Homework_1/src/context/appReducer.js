export const initialState = {
  theme: 'dark', evidenceList: [], loading: true, error: null,
  filterTag: '', filterStage: '', currentPage: 1, pageSize: 6, activeReelId: null,
};

export function appReducer(state, action) {
  switch (action.type) {
    case 'SET_THEME':
      return action.theme === state.theme ? state : { ...state, theme: action.theme };
    case 'LOAD_START':
      return { ...state, loading: true, error: null };
    case 'LOAD_SUCCESS':
      return { ...state, evidenceList: action.items, loading: false, error: null };
    case 'LOAD_ERROR':
      return { ...state, loading: false, error: action.error };
    case 'SET_FILTER_TAG':
      return { ...state, filterTag: action.tag, currentPage: 1 };
    case 'SET_FILTER_STAGE':
      return { ...state, filterStage: action.stage, currentPage: 1 };
    case 'SET_PAGE':
      return { ...state, currentPage: Math.max(1, Math.floor(action.page) || 1) };
    case 'SET_ACTIVE_REEL':
      return state.activeReelId === action.id ? state : { ...state, activeReelId: action.id };
    default:
      return state;
  }
}
