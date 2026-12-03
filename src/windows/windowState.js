const MIN_WIDTH = 300;
const MIN_HEIGHT = 180;

export function createWindowState() {
  return { windows: [], nextId: 1, nextZ: 10 };
}

function viewportOrDefault(viewport) {
  return {
    width: Math.max(320, Math.floor(viewport?.width ?? 1280)),
    height: Math.max(240, Math.floor(viewport?.height ?? 800)),
  };
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

export function windowReducer(state, action) {
  switch (action.type) {
    case "OPEN": {
      const existing = state.windows.find((item) => item.appId === action.appId);
      if (existing) {
        const zIndex = state.nextZ;
        return {
          ...state,
          nextZ: zIndex + 1,
          windows: state.windows.map((item) => item.id === existing.id ? { ...item, minimized: false, zIndex, ...(action.payload === undefined ? {} : { payload: action.payload }), ...(action.launchOrigin === undefined ? {} : { launchOrigin: action.launchOrigin }) } : item),
        };
      }
      const viewport = viewportOrDefault(action.viewport);
      const requested = action.size ?? { width: 620, height: 420 };
      const width = Math.min(Math.max(MIN_WIDTH, requested.width), viewport.width);
      const height = Math.min(Math.max(MIN_HEIGHT, requested.height), viewport.height - 58);
      const cascade = ((state.nextId - 1) % 5) * 24;
      const defaultPosition = { x: (viewport.width - width) / 2 + cascade, y: (viewport.height - height) / 2 + cascade };
      const position = action.position ?? defaultPosition;
      const x = clamp(position.x, 0, viewport.width - width);
      const y = clamp(position.y, 58, viewport.height - height);
      const zIndex = state.nextZ;
      const next = {
        id: `window-${state.nextId}`,
        appId: action.appId,
        openedAt: Number(action.openedAt) || Date.now(),
        ...(action.payload === undefined ? {} : { payload: action.payload }),
        launchOrigin: action.launchOrigin ?? null,
        x,
        y,
        width,
        height,
        zIndex,
        minimized: false,
        maximized: false,
        restoreRect: null,
      };
      return { ...state, windows: [...state.windows, next], nextId: state.nextId + 1, nextZ: zIndex + 1 };
    }
    case "FOCUS": {
      if (!state.windows.some((item) => item.id === action.id)) return state;
      const zIndex = state.nextZ;
      return {
        ...state,
        nextZ: zIndex + 1,
        windows: state.windows.map((item) => item.id === action.id ? { ...item, minimized: false, zIndex } : item),
      };
    }
    case "MINIMIZE":
      return { ...state, windows: state.windows.map((item) => item.id === action.id ? { ...item, minimized: true } : item) };
    case "RESTORE": {
      const zIndex = state.nextZ;
      return {
        ...state,
        nextZ: zIndex + 1,
        windows: state.windows.map((item) => item.id === action.id ? { ...item, minimized: false, zIndex } : item),
      };
    }
    case "TOGGLE_MAXIMIZE":
      return {
        ...state,
        windows: state.windows.map((item) => {
          if (item.id !== action.id) return item;
          if (item.maximized) return { ...item, maximized: false, ...(item.restoreRect ?? {}), restoreRect: null };
          const { x, y, width, height } = item;
          return { ...item, maximized: true, restoreRect: { x, y, width, height } };
        }),
      };
    case "MOVE": {
      const viewport = viewportOrDefault(action.viewport);
      return {
        ...state,
        windows: state.windows.map((item) => {
          if (item.id !== action.id || item.maximized) return item;
          return {
            ...item,
            x: clamp(Math.round(action.x), 0, viewport.width - item.width),
            y: clamp(Math.round(action.y), 0, Math.max(0, viewport.height - item.height)),
          };
        }),
      };
    }
    case "RESIZE": {
      const viewport = viewportOrDefault(action.viewport);
      return {
        ...state,
        windows: state.windows.map((item) => {
          if (item.id !== action.id || item.maximized) return item;
          const maxWidth = Math.max(1, viewport.width - item.x);
          const maxHeight = Math.max(1, viewport.height - item.y);
          return {
            ...item,
            width: clamp(Math.round(action.width), Math.min(MIN_WIDTH, maxWidth), maxWidth),
            height: clamp(Math.round(action.height), Math.min(MIN_HEIGHT, maxHeight), maxHeight),
          };
        }),
      };
    }
    case "VIEWPORT_RESIZE": {
      const viewport = viewportOrDefault(action.viewport);
      return {
        ...state,
        windows: state.windows.map((item) => {
          const width = Math.min(item.width, viewport.width);
          const height = Math.min(item.height, Math.max(1, viewport.height - 58));
          const x = clamp(item.x, 0, viewport.width - width);
          const y = clamp(item.y, 58, viewport.height - height);
          const restoreRect = item.restoreRect ? {
            ...item.restoreRect,
            width: Math.min(item.restoreRect.width, viewport.width),
            height: Math.min(item.restoreRect.height, Math.max(1, viewport.height - 58)),
            x: clamp(item.restoreRect.x, 0, viewport.width - Math.min(item.restoreRect.width, viewport.width)),
            y: clamp(item.restoreRect.y, 58, viewport.height - Math.min(item.restoreRect.height, Math.max(1, viewport.height - 58))),
          } : null;
          return { ...item, ...(item.maximized ? {} : { x, y, width, height }), restoreRect };
        }),
      };
    }
    case "CLOSE":
      return { ...state, windows: state.windows.filter((item) => item.id !== action.id) };
    case "RESET":
      return createWindowState();
    default:
      return state;
  }
}
