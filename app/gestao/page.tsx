import { GestaoDashboard } from '@/components/gestao-dashboard'
import { requireStaff } from '@/lib/auth/require-staff'

// A guarda roda no servidor a cada requisição: anônimos e clientes sem papel nunca recebem o painel.
export const dynamic = 'force-dynamic'

export default async function GestaoPage() {
  const me = await requireStaff()
  return <GestaoDashboard name={me.name} role={me.role} />
}
