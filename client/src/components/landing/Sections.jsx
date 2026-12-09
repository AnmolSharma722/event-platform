// One small component per section type. A section with no content is hidden.
import { ExternalLink, Mail, MapPin, Phone, User } from 'lucide-react';

const Paragraph = ({ text }) => <p className="whitespace-pre-line leading-relaxed opacity-90">{text}</p>;
const Picture = ({ url }) => url && <img src={url} alt="" className="mt-4 max-h-96 w-full rounded-xl object-cover" />;
const card = 'rounded-xl border border-current/15 p-4';

function TextSection({ content, fallback }) {
  const text = content.text || fallback;
  if (!text && !content.image) return null;
  return (<>{text && <Paragraph text={text} />}<Picture url={content.image} /></>);
}

function Schedule({ items }) {
  return (
    <ol className="space-y-3">
      {items.map((item, i) => (
        <li key={i} className={`${card} gap-4 @lg:flex`}>
          <span className="block w-28 shrink-0 font-semibold text-[var(--primary)]">{item.time}</span>
          <div>
            <p className="font-medium">{item.title}</p>
            {item.description && <p className="text-sm opacity-75">{item.description}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

function Speakers({ items }) {
  return (
    <div className="grid grid-cols-2 gap-4 @2xl:grid-cols-3">
      {items.map((s, i) => (
        <div key={i} className={`${card} text-center`}>
          {s.photo
            ? <img src={s.photo} alt={s.name || ''} className="mx-auto size-24 rounded-full object-cover" />
            : <span className="mx-auto flex size-24 items-center justify-center rounded-full bg-black/5"><User className="size-10 opacity-40" /></span>}
          <p className="mt-3 font-medium">{s.name}</p>
          <p className="text-sm opacity-70">{s.role}</p>
        </div>
      ))}
    </div>
  );
}

function Sponsors({ items }) {
  return (
    <div className="flex flex-wrap gap-4">
      {items.map((s, i) => {
        const body = s.logo
          ? <img src={s.logo} alt={s.name || 'Sponsor'} className="h-12 max-w-40 object-contain" />
          : <span className="font-semibold">{s.name}</span>;
        return s.website
          ? <a key={i} href={s.website} target="_blank" rel="noreferrer" className={`${card} flex items-center`}>{body}</a>
          : <div key={i} className={`${card} flex items-center`}>{body}</div>;
      })}
    </div>
  );
}

function Faqs({ items }) {
  return (
    <div className="space-y-2">
      {items.map((faq, i) => (
        <details key={i} className={card}>
          <summary className="cursor-pointer font-medium">{faq.question}</summary>
          <p className="mt-2 whitespace-pre-line text-sm opacity-80">{faq.answer}</p>
        </details>
      ))}
    </div>
  );
}

function Venue({ content, event }) {
  return (
    <div className="space-y-3">
      <p className="flex items-start gap-2 font-medium">
        <MapPin className="mt-1 size-4 shrink-0 text-[var(--primary)]" />
        {event.mode === 'online' ? 'Online event. The joining link is emailed after registration.' : event.venue}
      </p>
      {content.text && <Paragraph text={content.text} />}
      {content.mapLink && (
        <a href={content.mapLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-[var(--primary)]">
          Open in maps <ExternalLink className="size-4" />
        </a>
      )}
      <Picture url={content.image} />
    </div>
  );
}

function Contact({ content, event }) {
  const email = content.email || event.contactEmail;
  const phone = content.phone || event.contactPhone;
  return (
    <div className="space-y-2">
      {content.text && <Paragraph text={content.text} />}
      {event.organizerName && <p className="font-medium">{event.organizerName}</p>}
      {email && <a href={`mailto:${email}`} className="flex items-center gap-2 break-all"><Mail className="size-4 shrink-0" />{email}</a>}
      {phone && <a href={`tel:${phone}`} className="flex items-center gap-2"><Phone className="size-4 shrink-0" />{phone}</a>}
    </div>
  );
}

function Gallery({ images }) {
  return (
    <div className="grid grid-cols-2 gap-3 @2xl:grid-cols-3">
      {images.map((image) => <img key={image.url} src={image.url} alt="" className="aspect-4/3 w-full rounded-lg object-cover" />)}
    </div>
  );
}

// Returns the content of a section, or null when there is nothing to show.
export function renderSection(section, event) {
  const content = section.content || {};
  const items = content.items || [];

  switch (section.type) {
    case 'about': return content.text || event.description || content.image ? <TextSection content={content} fallback={event.description} /> : null;
    case 'custom': return content.text || content.image ? <TextSection content={content} /> : null;
    case 'schedule': return items.length ? <Schedule items={items} /> : null;
    case 'speakers': return items.length ? <Speakers items={items} /> : null;
    case 'sponsors': return items.length ? <Sponsors items={items} /> : null;
    case 'faqs': return items.length ? <Faqs items={items} /> : null;
    case 'venue': return <Venue content={content} event={event} />;
    case 'contact': return <Contact content={content} event={event} />;
    case 'gallery': return event.gallery?.length ? <Gallery images={event.gallery} /> : null;
    default: return null;
  }
}
