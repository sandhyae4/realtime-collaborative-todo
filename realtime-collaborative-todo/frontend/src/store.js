import { configureStore, createSlice } from "@reduxjs/toolkit";
import { todoApi } from "./api/todoApi";   // ✅ fixed: ../ → ./

const saved = (() => {
  try { return JSON.parse(localStorage.getItem("auth") || "null"); } catch { return null; }
})();

const authSlice = createSlice({
  name: "auth",
  initialState: { token: saved?.token || null, user: saved?.user || null },
  reducers: {
    setCredentials: (state, action) => {
      state.token = action.payload.token;
      state.user = action.payload.user;
      localStorage.setItem("auth", JSON.stringify(action.payload));
    },
    logout: (state) => {
      state.token = null;
      state.user = null;
      localStorage.removeItem("auth");
    },
  },
});

export const { setCredentials, logout } = authSlice.actions;

export const store = configureStore({
  reducer: {
    auth: authSlice.reducer,
    [todoApi.reducerPath]: todoApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(todoApi.middleware),
});