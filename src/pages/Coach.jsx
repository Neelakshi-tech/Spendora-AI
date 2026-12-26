import { Buddy } from '../components/Brand';
import ChatPanel from '../components/ChatPanel';
import { PageHeader } from '../components/ui';
import { useDocumentTitle } from '../lib/hooks';

export default function Coach() {
  useDocumentTitle('AI Money Coach');
  return (
    <div className="mx-auto flex h-[calc(100vh-14rem)] min-h-[480px] max-w-3xl flex-col lg:h-[calc(100vh-9.5rem)]">
      <PageHeader title="AI Money Coach" subtitle="Spendora Buddy answers from your own records." />
      <div className="card flex min-h-0 flex-1 flex-col p-4 sm:p-5"><ChatPanel /></div>
    </div>
  );
}
