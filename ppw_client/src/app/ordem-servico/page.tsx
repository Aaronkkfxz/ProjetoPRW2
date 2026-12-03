// 1. Atualizado para o novo nome do componente que exportamos
import OrdensServicoPage from '@/features/ordem-servico/components/OrdemServico';

// 2. Importação da nova função de fetch que criámos
import { fetchOrdensServico } from '@/features/ordem-servico/api/fetch.ordem-servico';

export const dynamic = 'force-dynamic';

export default async function Pages() {
  try {
    const ordensServico = await fetchOrdensServico();
    return <OrdensServicoPage ordensServico={ordensServico} />;
  } catch (error) {
    console.error('Falha ao carregar Ordens de Serviço.', error);
    return (
      <OrdensServicoPage
        ordensServico={[]}
        loadError="Não foi possível carregar as Ordens de Serviço. Tente novamente mais tarde."
      />
    );
  }
}
