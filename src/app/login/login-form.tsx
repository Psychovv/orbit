'use client'

import Link from 'next/link'
import { useActionState, useEffect } from 'react'
import { loginAction, type LoginState } from './actions'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { OrbitMark } from '@/shared/ui/orbit-mark'
import { clearClientData } from '@/shared/lib/client-session'
import { GoogleButton, OrDivider } from './google-button'

const initialState: LoginState = {}

export function LoginForm({
  googleEnabled,
  signupEnabled,
  error,
}: {
  googleEnabled: boolean
  /** Link "Criar conta" só com várias contas ligadas (`AUTH_MULTI_USER=true`). */
  signupEnabled: boolean
  error?: string
}) {
  const [state, formAction, isPending] = useActionState(loginAction, initialState)

  // Chegou aqui sem passar pelo "Sair" (sessão expirada, Voltar): não deixa dados da conta anterior na aba.
  useEffect(() => clearClientData(), [])

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#090812] text-white">
      <div className="w-full max-w-md p-8 rounded-2xl bg-[#100e1e] border border-[#231f38] shadow-2xl">
        <div className="flex justify-center mb-8">
          <OrbitMark className="w-16 h-16 text-[#844DFE]" />
        </div>
        
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold mb-2">Entrar no Orbit</h1>
          <p className="text-[#9a94b0]">Acesse seu sistema pessoal</p>
        </div>

        {googleEnabled && (
          <div className="space-y-4 mb-4">
            <GoogleButton href="/api/auth/google" />
            <OrDivider />
          </div>
        )}

        <form action={formAction} className="space-y-4">
          <div>
            <Input 
              name="email" 
              type="email" 
              placeholder="Email" 
              required 
              className="w-full bg-[#151324] border-[#231f38]"
            />
          </div>
          
          <div>
            <Input 
              name="password" 
              type="password" 
              placeholder="Senha" 
              required 
              className="w-full bg-[#151324] border-[#231f38]"
            />
          </div>

          {(state.error ?? error) && (
            <p className="text-sm text-[#f43f5e] text-center mt-2">
              {state.error ?? error}
            </p>
          )}

          <Button 
            type="submit" 
            disabled={isPending}
            className="w-full bg-[#844DFE] hover:bg-[#723ce6] text-white"
          >
            {isPending ? 'Entrando...' : 'Entrar'}
          </Button>
        </form>

        {signupEnabled && (
          <p className="text-sm text-[#9a94b0] text-center mt-6">
            Não tem conta?{' '}
            <Link href="/signup" className="font-medium text-[#844DFE] hover:underline">
              Criar conta
            </Link>
          </p>
        )}
      </div>
    </div>
  )
}
