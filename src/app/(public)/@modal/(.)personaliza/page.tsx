import { QuoteBlock } from "@/components/public/QuoteBlock";
import { QuoteModal } from "@/components/public/QuoteModal";

export default async function QuoteModalPage({ searchParams }: { searchParams: Promise<{ producto?: string; trabajo?: string }> }) {
  return (
    <QuoteModal>
      <QuoteBlock {...(await searchParams)} />
    </QuoteModal>
  );
}
