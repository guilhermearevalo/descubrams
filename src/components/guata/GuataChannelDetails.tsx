import { Button } from '@/components/ui/button';
import type { ChannelResponse } from '@/services/guata/channelContract';
export default function GuataChannelDetails({ response, loading, error }: { response: ChannelResponse | null; loading: boolean; error: string | null }) {
  const lead = response?.lead;
  const summary = response?.stage !== 'informacional' && lead
    ? [lead.destino, lead.datas, lead.pessoas].filter(v => typeof v === 'string' || typeof v === 'number').join(' · ') : '';
  return <div className="px-4 space-y-2 text-primary-foreground">
    {loading && <p role="status" className="text-sm pb-2">Guatá está digitando...</p>}
    {error && <p role="alert" className="text-sm pb-2">{error}</p>}
    {summary && <p className="text-sm pb-2">Sua viagem: {summary}</p>}
    {response?.whatsappCta && <Button asChild className="mb-3 w-full"><a href={response.whatsappCta.url} target="_blank" rel="noopener noreferrer">{response.whatsappCta.label}</a></Button>}
  </div>;
}
