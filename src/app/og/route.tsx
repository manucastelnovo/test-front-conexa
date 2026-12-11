import { ImageResponse } from 'next/og';
import type { NextRequest } from 'next/server';
import type { ReactElement, ReactNode } from 'react';
import { getMatchupPreview, type MatchupPreview } from '@/features/episodes';
import { parseSelection } from '@/features/selection';
import { PRODUCT_LABEL, PRODUCT_NAME, PRODUCT_TAGLINE } from '@/shared/constants/brand';

/**
 * Open Graph image (1200x630) for a shared link: `/og?c1=1&c2=3` shows the pair and its three
 * counts; anything else (missing, invalid or unknown ids, an API failure) gets the generic
 * branded card. It always answers a PNG, never an error page.
 */

const SIZE = { width: 1200, height: 630 };

/*
 * Literal values of the `--po-*` tokens in `globals.css`: ImageResponse renders with Satori,
 * which has no stylesheet and cannot resolve CSS variables. Keep them in sync with the tokens.
 */
const PO = {
  canvas: '#EDF1E3',
  surface: '#F7F9F0',
  surface2: '#FFFFFF',
  ink: '#0E1A2B',
  muted: '#536170',
  first: '#8DD7E8',
  second: '#F5DC55',
  shared: '#A8DB4F',
};

const STROKE = `3px solid ${PO.ink}`;

/** Long names end in an ellipsis instead of pushing the layout out of the card. */
const ONE_LINE = { overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' } as const;

/** One day, like the API data cache: a pair's counts do not change. */
const CACHE_CONTROL = 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800';

/**
 * Image type from the file's first bytes. The API serves some avatars as PNG under a `.jpeg`
 * name and an `image/jpeg` header, and Satori trusts the declared type: a mismatch fails the
 * whole render. Anything else is skipped.
 */
function sniffImageType(bytes: Uint8Array): string | null {
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return 'image/png';
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return 'image/jpeg';
  return null;
}

/** The avatar as a data URL, or `null`: a missing picture must not break the whole image. */
async function avatarDataUrl(src: string): Promise<string | null> {
  try {
    const response = await fetch(src, { next: { revalidate: 86400 } });
    if (!response.ok) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    const type = sniffImageType(bytes);
    return type ? `data:${type};base64,${Buffer.from(bytes).toString('base64')}` : null;
  } catch {
    return null;
  }
}

function LogoMark() {
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      {[PO.first, PO.shared, PO.shared, PO.second].map((color, index) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: static decoration, two dots share a color.
          key={index}
          style={{ width: 22, height: 22, borderRadius: 11, background: color, border: STROKE }}
        />
      ))}
    </div>
  );
}

function Header() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
      <LogoMark />
      <div style={{ display: 'flex', fontSize: 24, letterSpacing: 3, color: PO.muted }}>
        {PRODUCT_LABEL.toUpperCase()}
      </div>
    </div>
  );
}

function Contender({
  name,
  avatar,
  slot,
}: {
  name: string;
  avatar: string | null;
  slot: 1 | 2;
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: slot === 1 ? 'row' : 'row-reverse',
        alignItems: 'center',
        gap: 24,
        flex: 1,
        minWidth: 0,
        padding: 24,
        border: STROKE,
        borderRadius: 28,
        background: slot === 1 ? PO.first : PO.second,
      }}
    >
      {avatar ? (
        // Satori renders plain <img> into the PNG: next/image does not apply here.
        // biome-ignore lint/performance/noImgElement: see above.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatar}
          alt=""
          width={140}
          height={140}
          style={{ borderRadius: 20, border: STROKE }}
        />
      ) : null}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: slot === 1 ? 'flex-start' : 'flex-end',
          gap: 8,
          flex: 1,
          minWidth: 0,
          overflow: 'hidden',
        }}
      >
        <div style={{ display: 'flex', fontSize: 22, letterSpacing: 3 }}>{`CHARACTER #${slot}`}</div>
        <div style={{ display: 'block', maxWidth: '100%', fontSize: 40, lineHeight: 1.1, ...ONE_LINE }}>
          {name}
        </div>
      </div>
    </div>
  );
}

const twoDigits = (value: number) => String(value).padStart(2, '0');

function Count({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        gap: 4,
        padding: '18px 24px',
        border: STROKE,
        borderRadius: 24,
        background: color,
      }}
    >
      <div style={{ display: 'flex', fontSize: 64, lineHeight: 1 }}>
        {value}
      </div>
      <div style={{ display: 'flex', fontSize: 22, letterSpacing: 2, ...ONE_LINE }}>
        {label.toUpperCase()}
      </div>
    </div>
  );
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        display: 'flex',
        width: '100%',
        height: '100%',
        padding: 32,
        background: PO.canvas,
        color: PO.ink,
        fontFamily: 'sans-serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          flex: 1,
          padding: 44,
          border: STROKE,
          borderRadius: 40,
          background: PO.surface,
        }}
      >
        {children}
      </div>
    </div>
  );
}

/** Async because of the avatars, so a plain function awaited before rendering, not a component. */
async function matchupCard({ first, second, counts }: MatchupPreview): Promise<ReactElement> {
  const [firstAvatar, secondAvatar] = await Promise.all([
    avatarDataUrl(first.image),
    avatarDataUrl(second.image),
  ]);

  return (
    <Frame>
      <Header />
      <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
        <Contender name={first.name} avatar={firstAvatar} slot={1} />
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 72,
            height: 72,
            borderRadius: 36,
            background: PO.ink,
            color: PO.surface2,
            fontSize: 26,
          }}
        >
          VS
        </div>
        <Contender name={second.name} avatar={secondAvatar} slot={2} />
      </div>
      <div style={{ display: 'flex', gap: 24 }}>
        <Count label={`Only ${first.name}`} value={twoDigits(counts.onlyA)} color={PO.first} />
        <Count label="Shared" value={twoDigits(counts.shared)} color={PO.shared} />
        <Count label={`Only ${second.name}`} value={twoDigits(counts.onlyB)} color={PO.second} />
      </div>
    </Frame>
  );
}

function GenericCard() {
  return (
    <Frame>
      <Header />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', fontSize: 104, letterSpacing: -4 }}>
          {PRODUCT_NAME}
        </div>
        <div style={{ display: 'flex', fontSize: 36, color: PO.muted }}>{PRODUCT_TAGLINE}</div>
      </div>
      <div style={{ display: 'flex', gap: 24 }}>
        {/* The color legend of the app, with no pair yet to count. */}
        <Count label="Only Character #1" value="?" color={PO.first} />
        <Count label="Shared" value="?" color={PO.shared} />
        <Count label="Only Character #2" value="?" color={PO.second} />
      </div>
    </Frame>
  );
}

/**
 * Renders the PNG up front. ImageResponse renders lazily while streaming, so a Satori error
 * would only surface after the 200 is sent and cut the connection; buffering turns it into an
 * exception the caller can still answer with the generic card.
 */
async function renderPng(element: ReactElement): Promise<Response> {
  const png = await new ImageResponse(element, SIZE).arrayBuffer();
  return new Response(png, {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': CACHE_CONTROL },
  });
}

export async function GET(request: NextRequest) {
  const { c1, c2 } = parseSelection(Object.fromEntries(request.nextUrl.searchParams));
  // Never throws: an incomplete pair or a failed request is `null`.
  const preview = await getMatchupPreview(c1, c2);
  if (preview) {
    try {
      return await renderPng(await matchupCard(preview));
    } catch (error) {
      console.error('og: matchup card failed, serving the generic card', error);
    }
  }
  return renderPng(<GenericCard />);
}
