import React from 'react';
import { useNavigate } from "react-router-dom"
import { LoginForm } from "@/components/login-form"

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
      toast.success('Sesión iniciada');
      navigate('/seleccionar-unidad');
    } catch (error: any) {
      console.error('Failed to login:', error);
      const errorMessage = error?.data?.message || 'Error al iniciar sesión';
      toast.error(errorMessage);
    }
  };

  return (
    <div className="grid min-h-svh bg-white lg:grid-cols-[5fr_7fr]">
      {/* Formulario */}
      <div className="flex flex-col gap-4 p-6 md:p-10">
        <div className="flex items-center gap-3">
          <div className="grid size-[38px] place-items-center rounded-[11px] border border-border bg-white shadow-[0_6px_16px_-8px_rgba(16,24,40,.35)]">
            <img src="/favicon.png" alt="" className="size-7" />
          </div>
          <div className="leading-tight">
            <p className="text-[1.15rem] font-extrabold tracking-[-0.03em] text-brand-ink">
              SIG<span className="text-brand-red">CS</span>
            </p>
            <p className="text-[0.72rem] text-brand-slate">Sistema de gestión de calidad</p>
          </div>
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-sm">
            <LoginForm onSubmit={handleLogin} isLoading={isLoading} />
          </div>
        </div>
        <p className="text-center text-xs text-brand-slate md:text-left">© {new Date().getFullYear()} SIGCS · Corte Superior de Justicia del Santa</p>
      </div>

      {/* Panel decorativo (solo escritorio) */}
      <div className="relative hidden overflow-hidden bg-brand-wine lg:block">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(120% 70% at 0% 0%, rgba(200,30,10,.6) 0%, transparent 60%), linear-gradient(200deg, rgba(94,13,5,.35) 0%, rgba(58,9,4,.95) 78%), linear-gradient(180deg, #5E0D05 0%, #3A0904 100%)',
          }}
        />
        <div aria-hidden className="absolute -top-24 -right-24 size-96 rounded-full border-[40px] border-brand-gold/20" />
        <div aria-hidden className="absolute bottom-24 left-16 size-24 rounded-full bg-brand-gold/25 blur-[2px]" />
        <div className="relative flex h-full flex-col justify-end p-14 text-white">
          <span className="mb-5 h-1 w-14 rounded-full bg-brand-gold shadow-[0_0_12px_rgba(227,166,59,.7)]" />
          <p className="max-w-xl text-[2.4rem] leading-[1.1] font-extrabold tracking-[-0.035em]">
            Calidad que se mide, procesos que se cumplen.
          </p>
          <p className="mt-4 max-w-lg text-base text-white/70">
            Procedimientos, documentos, cronogramas y solicitudes de tu unidad de gestión en un solo lugar.
          </p>
        </div>
      </div>
    </div>
  )
}
