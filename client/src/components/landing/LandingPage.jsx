/**
 * The public event page. The same component is used for the live page and
 * for the builder preview, so what the organizer sees is what visitors get.
 *
 * Layout breakpoints are container queries (@lg:, @2xl:) instead of screen
 * breakpoints, so a narrow preview panel shows the real mobile layout.
 */
import { Calendar, CheckCircle2, Clock, MapPin, Ticket } from 'lucide-react';
import { formatDate, formatTime, readableOn } from '../../utils/format';
import { renderSection } from './Sections';
import RegistrationForm from './RegistrationForm';

function videoEmbed(url) {
  const youtube = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (youtube) return `https://www.youtube-nocookie.com/embed/${youtube[1]}`;
  const vimeo = url.match(/vimeo\.com\/(\d+)/);
  return vimeo ? `https://player.vimeo.com/video/${vimeo[1]}` : null;
}

function Meta({ event, className = '' }) {
  const items = [
    [Calendar, formatDate(event.date)],
    [Clock, `${formatTime(event.startTime)} – ${formatTime(event.endTime)}`],
    [MapPin, event.mode === 'online' ? 'Online' : event.venue],
    [Ticket, `${event.seats.remaining} ${event.seats.remaining === 1 ? 'seat' : 'seats'} left`],
  ];
  return (
    <ul className={`flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium ${className}`}>
      {items.map(([Icon, text], i) => (
        <li key={i} className="flex items-center gap-1.5"><Icon className="size-4 shrink-0" />{text}</li>
      ))}
    </ul>
  );
}

const RegisterButton = ({ inverted }) => (
  <button
    type="button"
    onClick={(e) => e.currentTarget.closest('[data-landing]').querySelector('#register').scrollIntoView({ behavior: 'smooth' })}
    className={`mt-6 cursor-pointer rounded-full px-6 py-3 font-semibold shadow ${inverted ? 'bg-white text-slate-900' : 'bg-[var(--primary)] text-[var(--on-primary)]'}`}
  >
    Register now
  </button>
);

function Title({ event, className = '' }) {
  const page = event.landingPage;
  return (
    <>
      {event.logo?.url && <img src={event.logo.url} alt={`${event.name} logo`} className={`mb-4 h-16 rounded-lg object-contain ${className}`} />}
      <h1 className="text-3xl font-bold break-words @2xl:text-5xl">{page.heading || event.name}</h1>
      {page.subheading && <p className="mt-3 text-lg opacity-90">{page.subheading}</p>}
    </>
  );
}

const HEROES = {
  classic: ({ event }) => (
    <header className="relative flex min-h-80 items-center justify-center overflow-hidden bg-[var(--primary)] px-5 py-16 text-center text-white">
      {event.banner?.url && <img src={event.banner.url} alt="" className="absolute inset-0 size-full object-cover" />}
      <div className={`absolute inset-0 ${event.banner?.url ? 'bg-black/55' : 'bg-black/10'}`} />
      <div className="relative max-w-3xl">
        <Title event={event} className="mx-auto" />
        <Meta event={event} className="mt-5 justify-center" />
        <RegisterButton inverted />
      </div>
    </header>
  ),
  bold: ({ event }) => (
    <header className="grid @3xl:grid-cols-2">
      <div className="bg-[var(--primary)] px-6 py-14 text-[var(--on-primary)] @3xl:px-12">
        <Title event={event} />
        <Meta event={event} className="mt-6" />
        <RegisterButton inverted />
      </div>
      {event.banner?.url
        ? <img src={event.banner.url} alt="" className="h-64 w-full object-cover @3xl:h-full" />
        : <div className="hidden bg-[var(--primary)] opacity-60 @3xl:block" />}
    </header>
  ),
  minimal: ({ event }) => (
    <header className="mx-auto max-w-3xl px-5 pt-14">
      <div className="border-l-4 border-[var(--primary)] pl-5">
        <Title event={event} />
        <Meta event={event} className="mt-5" />
      </div>
      <RegisterButton />
      {event.banner?.url && <img src={event.banner.url} alt="" className="mt-8 max-h-96 w-full rounded-2xl object-cover" />}
    </header>
  ),
};

export default function LandingPage({ event, preview = false, onSeatsChanged }) {
  const { template, theme, highlights = [], sections = [] } = event.landingPage;
  const Hero = HEROES[template] || HEROES.classic;
  const style = {
    '--primary': theme.primaryColor,
    '--on-primary': readableOn(theme.primaryColor),
    backgroundColor: theme.backgroundColor,
    color: theme.textColor,
    fontFamily: `'${theme.font}', sans-serif`,
  };
  const embed = event.videoUrl && videoEmbed(event.videoUrl);
  const heading = `mb-4 text-2xl font-bold ${template === 'minimal' ? '' : 'border-b-2 border-[var(--primary)] pb-2'}`;

  return (
    <div style={style} data-landing className="@container min-h-full">
      {event.status === 'cancelled' && (
        <p className="bg-red-600 px-4 py-3 text-center font-semibold text-white">This event has been cancelled.</p>
      )}
      <Hero event={event} />

      <main className="mx-auto max-w-3xl space-y-12 px-5 py-12">
        {highlights.length > 0 && (
          <ul className="grid gap-3 @lg:grid-cols-2">
            {highlights.map((text, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[var(--primary)]" />{text}
              </li>
            ))}
          </ul>
        )}

        {sections.filter((s) => s.visible).map((section) => {
          const body = renderSection(section, event);
          if (!body) return null;
          return (
            <section key={section.id}>
              {section.title && <h2 className={heading}>{section.title}</h2>}
              {body}
            </section>
          );
        })}

        {event.videoUrl && (
          <section>
            <h2 className={heading}>Watch</h2>
            {embed
              ? <iframe src={embed} title="Promotional video" className="aspect-video w-full rounded-xl" allow="encrypted-media; picture-in-picture" allowFullScreen />
              : <a href={event.videoUrl} target="_blank" rel="noreferrer" className="font-medium text-[var(--primary)] underline">Watch the promotional video</a>}
          </section>
        )}

        <section id="register" className="scroll-mt-4 rounded-2xl border border-current/15 p-5 @lg:p-8">
          <h2 className="mb-1 text-2xl font-bold">Register</h2>
          <p className="mb-6 text-sm opacity-70">Free registration · closes on {new Date(event.registrationEndsAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
          <RegistrationForm event={event} preview={preview} onSoldOut={onSeatsChanged} />
        </section>
      </main>

      <footer className="border-t border-current/10 px-5 py-6 text-center text-sm opacity-70">
        {event.organization?.name && <>Hosted by {event.organization.name}</>}
      </footer>
    </div>
  );
}
