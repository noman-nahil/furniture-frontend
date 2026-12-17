/**
 * The three Meubles De Paris showrooms. Single source for the footer and
 * for FurnitureStore JSON-LD, so the address Google reads is always the
 * address customers see.
 *
 * Opening hours were confirmed by the business in December 2026: every
 * showroom is open every day, 10:00–20:00, holidays included (same as the
 * top bar). Keep them in step with Google Business Profile.
 */

export type OpeningHours = {
  /** schema.org day names, e.g. "Monday". */
  days: readonly string[];
  /** 24 h "HH:MM". */
  opens: string;
  closes: string;
};

const ALL_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

/** Every day 10:00–20:00. */
export const DAILY_10_TO_20: OpeningHours = {
  days: ALL_WEEK,
  opens: "10:00",
  closes: "20:00",
};

/** French label for the footer: "Ouvert tous les jours, 10h00 – 20h00". */
export function openingHoursLabel(hours: OpeningHours): string {
  const fr = (t: string) => t.replace(":", "h");
  const every = hours.days.length === 7 ? "tous les jours" : hours.days.join(", ");
  return `Ouvert ${every}, ${fr(hours.opens)} – ${fr(hours.closes)}`;
}

export type ShowroomPhone = {
  /** As printed in the footer. */
  display: string;
  /** E.164, used for tel: links and JSON-LD. */
  e164: string;
};

export type Showroom = {
  /** Stable id fragment for JSON-LD @id. */
  id: string;
  /** Label shown in the footer. */
  footerLabel: string;
  /** Address line exactly as shown in the footer. */
  displayAddress: string;
  streetAddress: string;
  postalCode: string;
  addressLocality: string;
  phones: readonly ShowroomPhone[];
  email: string;
  openingHours: OpeningHours;
};

export const SHOWROOMS: readonly Showroom[] = [
  {
    id: "la-courneuve",
    footerLabel: "Première branche",
    displayAddress:
      "160 Avenue Paul Vaillant Couturier, 93120 La Courneuve, France",
    streetAddress: "160 Avenue Paul Vaillant Couturier",
    postalCode: "93120",
    addressLocality: "La Courneuve",
    phones: [
      { display: "+33 7 53 30 51 09", e164: "+33753305109" },
      { display: "01 88 50 23 94", e164: "+33188502394" },
    ],
    email: "meublesdeparis@gmail.com",
    openingHours: DAILY_10_TO_20,
  },
  {
    id: "montreuil",
    footerLabel: "Deuxième branche",
    displayAddress: "2 Ter Bd Paul Vaillant Couturier 93100, Montreuil",
    streetAddress: "2 Ter Boulevard Paul Vaillant Couturier",
    postalCode: "93100",
    addressLocality: "Montreuil",
    phones: [
      { display: "+33 6 09 45 88 54", e164: "+33609458854" },
      { display: "01 48 38 22 24", e164: "+33148382224" },
    ],
    email: "meublesdeparis@gmail.com",
    openingHours: DAILY_10_TO_20,
  },
  {
    id: "aubervilliers",
    footerLabel: "Troisième branche",
    displayAddress: "94 Bd Félix Faure, 93300 Aubervilliers",
    streetAddress: "94 Boulevard Félix Faure",
    postalCode: "93300",
    addressLocality: "Aubervilliers",
    phones: [
      { display: "+33 6 10 84 61 33", e164: "+33610846133" },
      { display: "+33 6 10 84 61 14", e164: "+33610846114" },
    ],
    email: "meublesdeparis@gmail.com",
    openingHours: DAILY_10_TO_20,
  },
];
