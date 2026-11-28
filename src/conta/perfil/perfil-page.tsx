import { Skeleton } from '@/components/ui/skeleton'
import { ContaLayout } from '../conta-layout'
import { MensagemErro } from '../campos'
import { PasswordForm } from './password-form'
import { ProfileForm } from './profile-form'
import { useProfile } from './use-profile'

function PerfilSkeleton() {
  return (
    <div role="status" aria-label="Carregando perfil" className="flex flex-col gap-6">
      <div className="grid gap-x-7 gap-y-6 md:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-10 w-full" />
          </div>
        ))}
      </div>
      <Skeleton className="h-10 w-32" />
    </div>
  )
}

export function PerfilPage() {
  const query = useProfile()
  const user = query.data
  return (
    <ContaLayout active="perfil">
      <h1 className="mb-6 text-base font-bold lg:mb-7">Perfil do colecionador</h1>
      {query.isError && !user ? (
        <MensagemErro onRetry={() => void query.refetch()}>Não foi possível carregar o seu perfil.</MensagemErro>
      ) : !user ? (
        <PerfilSkeleton />
      ) : (
        <div className="flex flex-col gap-12">
          <ProfileForm key={user.id} user={user} />
          <div className="md:w-[calc(50%-14px)]">
            <PasswordForm />
          </div>
        </div>
      )}
    </ContaLayout>
  )
}
