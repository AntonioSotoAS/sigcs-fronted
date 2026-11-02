import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Usuario } from '../types';

interface AuthState {
  user: Usuario | null;
  token: string | null;
}

const getSavedUser = (): Usuario | null => {
  try {
    const item = localStorage.getItem('user');
    return item ? JSON.parse(item) : null;
  } catch {
    return null;
  }
};

const initialState: AuthState = {
  user: getSavedUser(),
  token: localStorage.getItem('token'),
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{ user: Usuario; token: string }>
    ) => {
      localStorage.removeItem('active_unidad_gestion');
      localStorage.removeItem('usuario');

      state.user = action.payload.user;
      state.token = action.payload.token;

      localStorage.setItem('token', action.payload.token);
      localStorage.setItem(
        'user',
        JSON.stringify(action.payload.user),
      );
    },
    updateUser: (state, action: PayloadAction<Partial<Usuario>>) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
        localStorage.setItem('user', JSON.stringify(state.user));
      }
    },
    logout: (state) => {
      state.user = null;
      state.token = null;

      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('usuario');
      localStorage.removeItem('active_unidad_gestion');
    },
  },
});

export const { setCredentials, updateUser, logout } = authSlice.actions;
export default authSlice.reducer;
