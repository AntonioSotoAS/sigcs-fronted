import React from 'react';
import { useNavigate } from "react-router-dom"
import { LoginForm } from "@/components/login-form"
import { GalleryVerticalEnd } from "lucide-react"

import { useLoginMutation } from '@/modules/auth/api/authApi';
import { setCredentials } from '@/modules/auth/store/authSlice';
import { baseApi } from '@/store/api/baseApi';
import { useAppDispatch } from '@/store/hooks';
import toast from 'react-hot-toast';

export function LoginPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [login, { isLoading }] = useLoginMutation();

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const username = (formData.get('username') || formData.get('email')) as string;
    const password = formData.get('password') as string;

    if (!username) {
      toast.error('Por favor ingresa tu nombre de usuario');
      return;
    }

    try {
      const result = await login({ username, password }).unwrap();
      // Limpiar cache anterior de RTK Query para asegurar que las vistas y estados correspondan al nuevo usuario
      dispatch(baseApi.util.resetApiState());
      dispatch(setCredentials({ user: result.usuario, token: result.access_token }));
      window.dispatchEvent(new CustomEvent('sigcs:permissions-updated'));
      toast.success('¡Bienvenido!');
      navigate('/seleccionar-unidad');
    } catch (error: any) {
      console.error('Failed to login:', error);
      const errorMessage = error?.data?.message || 'Error al iniciar sesión';
      toast.error(errorMessage);
    }
  };

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col gap-4 p-6 md:p-10">
        <div className="flex justify-center gap-2 md:justify-start">
          <a href="#" className="flex items-center gap-2 font-medium text-lg">
            <div className="flex size-7 items-center justify-center rounded-md bg-red-700 text-white font-bold">
              <GalleryVerticalEnd className="size-4" />
            </div>
            <span className="font-bold tracking-wider text-red-700">SIGCS</span>
          </a>
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-xs">
            <LoginForm onSubmit={handleLogin} isLoading={isLoading} />
          </div>
        </div>
      </div>
      <div className="relative hidden bg-muted lg:block">
        <img
          src="/placeholder.svg"
          alt="Image"
          className="absolute inset-0 h-full w-full object-cover dark:brightness-[0.2] dark:grayscale"
        />
      </div>
    </div>
  )
}
