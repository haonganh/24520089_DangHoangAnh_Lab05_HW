export const initialChatState = {
  activeRoom: 'community-appeal-hub',
  messagesByRoom: {
    'community-appeal-hub': [],
    'hen-ho-nhung-khong-yeu': [],
  },
  user: null,
  drawerOpen: false,
  loading: false,
  error: null,
};

function upsertMessageList(list, incoming) {
  if (!incoming) return list;
  const incomingId = incoming._id || incoming.id;
  if (!incomingId) {
    return [...list, incoming];
  }
  const existingIndex = list.findIndex((item) => (item._id || item.id) === incomingId);
  if (existingIndex === -1) {
    return [...list, incoming];
  }
  const next = [...list];
  next[existingIndex] = { ...next[existingIndex], ...incoming };
  return next;
}

export function chatReducer(state, action) {
  switch (action.type) {
    case 'SET_ROOM':
      return {
        ...state,
        activeRoom: action.payload,
        drawerOpen: false,
        error: null,
      };
    case 'SET_MESSAGES': {
      const { roomId, messages } = action.payload;
      return {
        ...state,
        messagesByRoom: {
          ...state.messagesByRoom,
          [roomId]: Array.isArray(messages) ? messages : [],
        },
        loading: false,
        error: null,
      };
    }
    case 'APPEND_MESSAGE':
    case 'UPSERT_MESSAGE': {
      const msg = action.payload;
      const roomId = msg?.roomId || state.activeRoom;
      const current = state.messagesByRoom[roomId] || [];
      return {
        ...state,
        messagesByRoom: {
          ...state.messagesByRoom,
          [roomId]: upsertMessageList(current, msg),
        },
      };
    }
    case 'SET_USER':
      return {
        ...state,
        user: action.payload,
      };
    case 'TOGGLE_DRAWER':
      return {
        ...state,
        drawerOpen: !state.drawerOpen,
      };
    case 'CLOSE_DRAWER':
      return {
        ...state,
        drawerOpen: false,
      };
    case 'SET_LOADING':
      return {
        ...state,
        loading: Boolean(action.payload),
      };
    case 'SET_ERROR':
      return {
        ...state,
        error: action.payload,
        loading: false,
      };
    default:
      return state;
  }
}
