import { Button } from '@/components/ui/button';
import type { ChannelResponse } from '@/services/guata/channelContract';
export default function GuataChannelDetails({ response, error }: { response: ChannelResponse | null; error: string | null }) {
  return <div className="px-4 space-y-2 text-primary-foreground">
    {error && <p role="alert" className="text-sm pb-2">{error}</p>}
    {response?.whatsappCta && <Button asChild className="mb-3 w-full"><a href={response.whatsappCta.url} target="_blank" rel="noopener noreferrer">{response.whatsappCta.label}</a></Button>}
  </div>;
}
