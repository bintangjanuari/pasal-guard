import { PublicFooter } from '@/components/layout/PublicFooter';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { NeuCard } from '@/components/ui/NeuCard';

const SECTIONS = [
  {
    title: '1. Encryption at Rest & in Transit',
    body: 'All uploaded PDF and DOCX contracts are encrypted in transit using TLS 1.3 and stored inside private encrypted object storage accessible only via short-lived presigned URLs.',
  },
  {
    title: '2. Zero AI Model Training Guarantee',
    body: 'Your confidential client contracts, pricing schedules, and counterparty names are never used to train public or foundation AI models.',
  },
  {
    title: '3. Automated Lifecycle Deletion',
    body: 'Workspace owners can configure storage retention policies or permanently purge any contract version after downloading the review report.',
  },
];

export default function PrivacyPage() {
  return (
    <>
      <PublicHeader activeNav="legal" minimal />

      <main className="flex-1 max-w-4xl w-full mx-auto px-lg py-2xl flex flex-col gap-xl">
        <div className="flex flex-col gap-xs">
          <span className="font-mono text-mono-sm text-success">
            ZERO DATA RETENTION · AES-256
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            Privacy Policy &amp; Data Security
          </h1>
        </div>

        <NeuCard as="article" variant="raised" padding="xl" className="flex flex-col gap-lg">
          {SECTIONS.map((sec) => (
            <section key={sec.title} className="flex flex-col gap-xs">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                {sec.title}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {sec.body}
              </p>
            </section>
          ))}
        </NeuCard>
      </main>

      <PublicFooter variant="compact" activeLegal="privacy" />
    </>
  );
}

