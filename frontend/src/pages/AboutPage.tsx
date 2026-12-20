import { Card } from '../components/Card';
import { PageHeader } from '../components/PageHeader';

const PRINCIPLES = [
  {
    number: '01',
    title: 'AI extracts',
    description:
      'Language models are useful for reading messy client threads and proposing candidate requirements, ambiguities, and missing decisions. BriefReady treats their output as draft proposals—never as final truth.',
  },
  {
    number: '02',
    title: 'Python verifies',
    description:
      'In the upcoming backend service, deterministic Python verification will check that every quoted piece of evidence actually appears verbatim in the original request. Claims without verifiable evidence cannot be marked confirmed.',
  },
  {
    number: '03',
    title: 'The client decides',
    description:
      'Freelancers and small teams remain in control. Open ambiguities become clear, polite clarification questions so the client confirms what is in scope before work begins.',
  },
];

export function AboutPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="General"
        title="About BriefReady"
        description="BriefReady is an evidence-based project scope intelligence workspace built for freelancers, studios, and small teams who want fewer misunderstandings before quoting or building."
      />

      <Card tone="burgundy" padding="lg" className="space-y-3">
        <p className="text-[12.5px] font-medium text-[#EFB49A]">Guiding principle</p>
        <h2 className="font-editorial text-[clamp(1.6rem,2.6vw,2.15rem)] leading-[1.2] font-medium text-[#F7F2E9]">
          AI extracts. Python verifies. The client decides.
        </h2>
        <p className="max-w-[62ch] text-[15px] leading-[1.65] text-[#F3E9EE]/90">
          Scope creep rarely starts with bad intentions. It starts when an implied wish
          in an initial email gets treated like a confirmed requirement. BriefReady keeps
          facts, ambiguities, and missing decisions visibly apart.
        </p>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {PRINCIPLES.map((item) => (
          <Card key={item.number} padding="md" className="space-y-2.5">
            <span className="font-mono text-[13px] font-medium text-[#C76545] tabular-nums">
              {item.number}
            </span>
            <h3 className="font-editorial text-[20px] font-medium text-[#292329]">
              {item.title}
            </h3>
            <p className="text-[14px] leading-[1.65] text-[#66605D]">
              {item.description}
            </p>
          </Card>
        ))}
      </div>

      <Card padding="lg" className="space-y-4">
        <h2 className="font-editorial text-[22px] font-medium text-[#292329]">
          Delivery roadmap
        </h2>
        <div className="grid gap-6 border-t border-[#EDE6DB] pt-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <p className="text-[13px] font-semibold text-[#5C6C4F]">
              Parts 1 &amp; 2 · Completed frontend workspace
            </p>
            <p className="text-[14px] leading-[1.6] text-[#66605D]">
              Editorial dashboard shell, validated request editor, side-by-side evidence
              highlighting, deterministic vague-term and missing-decision checks,
              editable brief with “To be confirmed” safeguards, deliverables checklist,
              clarification manager, demo reply review, scope comparison, change
              requests, local history (max 10 sessions), and copy/Markdown/text exports.
            </p>
          </div>
          <div className="space-y-1.5">
            <p className="text-[13px] font-semibold text-[#8C5B4A]">
              Pending backend integration
            </p>
            <p className="text-[14px] leading-[1.6] text-[#66605D]">
              FastAPI service providing live extraction, deterministic Python quotation
              verification (populating the Trust Panel), streaming analysis, reply
              evaluation, versioned scope diffs, and server-side PDF exports via
              configured <code className="font-mono text-[13px]">VITE_API_BASE_URL</code>.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
