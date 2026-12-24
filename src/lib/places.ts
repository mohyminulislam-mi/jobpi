import { DIVISIONS } from './constants';
import type { Division } from './types';

/** A place with its own job page: /jobs/location/gazipur. */
export interface Place {
  slug: string;
  label: string;
  /** Divisions filter by division; districts by the job's area text. */
  division?: Division;
}

const DISTRICTS = [
  'Bagerhat', 'Bandarban', 'Barguna', 'Bhola', 'Bogura', 'Brahmanbaria', 'Chandpur', 'Chapainawabganj', 'Chuadanga', 'Cumilla',
  "Cox's Bazar", 'Dinajpur', 'Faridpur', 'Feni', 'Gaibandha', 'Gazipur', 'Gopalganj', 'Habiganj', 'Jamalpur', 'Jashore', 'Jhalokathi',
  'Jhenaidah', 'Joypurhat', 'Khagrachhari', 'Kishoreganj', 'Kurigram', 'Kushtia', 'Lakshmipur', 'Lalmonirhat', 'Madaripur', 'Magura',
  'Manikganj', 'Meherpur', 'Moulvibazar', 'Munshiganj', 'Naogaon', 'Narail', 'Narayanganj', 'Narsingdi', 'Natore', 'Netrokona',
  'Nilphamari', 'Noakhali', 'Pabna', 'Panchagarh', 'Patuakhali', 'Pirojpur', 'Rajbari', 'Rangamati', 'Satkhira', 'Shariatpur', 'Sherpur',
  'Sirajganj', 'Sunamganj', 'Tangail', 'Thakurgaon',
];

const slugOf = (s: string) => s.toLowerCase().replace(/'/g, '').replace(/\s+/g, '-');

export const PLACES: Place[] = [
  ...DIVISIONS.map((d) => ({ slug: d.key, label: d.label, division: d.key })),
  ...DISTRICTS.map((label) => ({ slug: slugOf(label), label })),
];

export const placeBySlug = (slug: string) => PLACES.find((p) => p.slug === slug);

/** Filters that select a place. */
export const placeFilter = (p: Place) => (p.division ? { division: [p.division] } : { location: p.label });
